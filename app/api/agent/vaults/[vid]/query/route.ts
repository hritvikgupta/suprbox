import { NextResponse } from 'next/server';
import { and, eq, inArray } from 'drizzle-orm';
import { authenticateAgent, requireScope, requireVault } from '@/lib/middleware/with-agent-key';
import { evaluateForRequest } from '@/lib/middleware/with-rule-evaluation';
import { writeAuditAndMonitor, countRecentVaultReads } from '@/lib/middleware/with-audit';
import { recordApproval } from '@/lib/approvals/record';
import { denied, leaseExpired, ok, pending, throttled } from '@/lib/api/responses';
import { getDb } from '@/lib/db';
import { vaults, documents, vaultDocuments } from '@/lib/db/schema';
import { verifyAgentSession } from '@/lib/auth/agent-sessions';
import { retrieveAndRerank, synthesizeFromChunks } from '@/lib/memories/query';
import type { Reranked } from '@/lib/memories/rerank';
import { applyDecisionToContent } from '@/lib/rules/effects';
import { runAllDetectors } from '@/lib/documents/detectors';

type RouteContext = { params: Promise<{ vid: string }> };

const OPERATION = 'query.vault';

export async function GET(request: Request, ctx: RouteContext) {
  const auth = await authenticateAgent(request);
  if (!auth.ok) return auth.response;
  const scopeFail = requireScope(auth.key, 'read');
  if (scopeFail) return scopeFail;

  const { vid } = await ctx.params;
  const vaultId = Number(vid);
  if (!Number.isInteger(vaultId)) {
    return NextResponse.json({ error: 'invalid_vault' }, { status: 400 });
  }
  const vaultFail = requireVault(auth.key, vaultId);
  if (vaultFail) return vaultFail;

  const url = new URL(request.url);
  const question = (url.searchParams.get('q') || '').trim();
  if (!question) {
    return NextResponse.json({ error: 'missing_question', message: 'Pass ?q=' }, { status: 400 });
  }
  const topK = Math.max(1, Math.min(20, Number(url.searchParams.get('top_k')) || 8));

  const db = getDb();
  const vault = await db
    .select({ id: vaults.id, name: vaults.name })
    .from(vaults)
    .where(and(eq(vaults.id, vaultId), eq(vaults.userId, auth.key.userId)))
    .then((__r) => __r[0]);
  if (!vault) return NextResponse.json({ error: 'vault_not_found' }, { status: 404 });

  const sessionHeader = request.headers.get('x-session-id');
  let session: { sessionId: string; expiresAt: Date } | null = null;
  if (sessionHeader) {
    const verified = await verifyAgentSession(sessionHeader);
    if (verified.valid && verified.expiresAt && (!verified.vaultId || verified.vaultId === vaultId)) {
      session = { sessionId: sessionHeader, expiresAt: verified.expiresAt };
    }
  }

  // ── 1. Vault-level rule evaluation (no documentId yet) ────────────
  const vaultEvaluated = await evaluateForRequest({
    userId: auth.key.userId,
    vaultId: vault.id,
    operation: OPERATION,
    agentKeyId: auth.key.id,
  });
  const vaultDecision = vaultEvaluated.decision;

  if (vaultDecision.capabilities.leaseSeconds && !session) return leaseExpired(vaultDecision);

  if (vaultDecision.capabilities.rateLimitPerHour) {
    const recent = await countRecentVaultReads(vault.name, 60 * 60 * 1000);
    if (recent >= vaultDecision.capabilities.rateLimitPerHour) {
      const throttledDecision = {
        ...vaultDecision,
        appliedRuleIds: [...vaultDecision.rateLimitRuleIds],
      };
      await writeAuditAndMonitor({
        userId: auth.key.userId,
        agentKey: auth.key.keyId,
        agentName: auth.key.agentName,
        vaultId: vault.id,
        vaultName: vault.name,
        documentId: 0,
        documentName: `query:${question.slice(0, 60)}`,
        operation: OPERATION,
        decision: throttledDecision,
      });
      return throttled(throttledDecision);
    }
  }

  if (vaultDecision.outcome === 'deny') {
    await writeAuditAndMonitor({
      userId: auth.key.userId,
      agentKey: auth.key.keyId,
      agentName: auth.key.agentName,
      vaultId: vault.id,
      vaultName: vault.name,
      documentId: 0,
      documentName: `query:${question.slice(0, 60)}`,
      operation: OPERATION,
      decision: vaultDecision,
    });
    return denied(vaultDecision);
  }
  if (vaultDecision.outcome === 'require_approval') {
    const approvalId = await recordApproval({
      userId: auth.key.userId,
      agentKeyId: auth.key.id,
      ruleId: vaultDecision.appliedRuleIds[0],
      documentId: 0,
      operation: OPERATION,
      snapshot: { vault: vault.name, question: question.slice(0, 280) },
    });
    return pending(approvalId, vaultDecision);
  }
  if (vaultDecision.outcome === 'throttle') return throttled(vaultDecision);

  // ── 2. Retrieve + rerank candidate chunks ─────────────────────────
  let retrieved;
  try {
    retrieved = await retrieveAndRerank({
      userId: auth.key.userId,
      vaultId: vault.id,
      question,
      topK,
    });
  } catch (err) {
    return NextResponse.json(
      { error: 'query_failed', message: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }
  const reranked = retrieved.reranked;

  // ── 3. Per-document rule evaluation for every cited document ──────
  const uniqueDocIds = [...new Set(reranked.map((c) => c.documentId))];
  const docRows = uniqueDocIds.length
    ? await db
        .select({
          id: documents.id,
          name: documents.name,
          tag: documents.tag,
          sensitivity: documents.sensitivity,
        })
        .from(documents)
        .innerJoin(vaultDocuments, eq(vaultDocuments.documentId, documents.id))
        .where(
          and(
            eq(documents.userId, auth.key.userId),
            eq(vaultDocuments.vaultId, vault.id),
            inArray(documents.id, uniqueDocIds),
          ),
        )
    : [];
  const docMap = new Map<number, { name: string; tag: string }>();
  for (const d of docRows) {
    docMap.set(d.id, { name: d.name, tag: d.sensitivity ?? d.tag });
  }

  // Evaluate rules per cited document; collect each decision so we can
  // (a) filter chunks and (b) compute the strictest combined capabilities
  // for the answer text.
  const perDocDecisions: Array<{
    documentId: number;
    decision: typeof vaultDecision;
  }> = [];
  const allowedDocIds = new Set<number>();
  const allRedactTypes = new Set<string>(vaultDecision.capabilities.redactTypes);
  let combinedWatermark = vaultDecision.capabilities.watermark;
  let combinedNoDownload = vaultDecision.capabilities.noDownload;
  let combinedNoRawBytes = vaultDecision.capabilities.noRawBytes;
  const combinedRuleIds = new Set<number>(vaultDecision.appliedRuleIds);
  let metadataOnly = false; // if ANY cited doc clamps to metadata, we drop it

  for (const docId of uniqueDocIds) {
    const meta = docMap.get(docId);
    if (!meta) continue;
    const ev = await evaluateForRequest({
      userId: auth.key.userId,
      vaultId: vault.id,
      documentId: docId,
      documentName: meta.name,
      documentTag: meta.tag,
      operation: 'read.content',
      agentKeyId: auth.key.id,
    });
    perDocDecisions.push({ documentId: docId, decision: ev.decision });
    for (const rid of ev.decision.appliedRuleIds) combinedRuleIds.add(rid);

    if (ev.decision.outcome === 'deny') continue;
    if (ev.decision.outcome === 'require_approval') continue;
    if (ev.decision.capabilities.read === 'metadata') {
      // metadata-only docs can't surface their content in a query answer
      metadataOnly = true;
      continue;
    }
    allowedDocIds.add(docId);
    for (const t of ev.decision.capabilities.redactTypes) allRedactTypes.add(t);
    combinedWatermark = combinedWatermark || ev.decision.capabilities.watermark;
    combinedNoDownload = combinedNoDownload || ev.decision.capabilities.noDownload;
    combinedNoRawBytes = combinedNoRawBytes || ev.decision.capabilities.noRawBytes;
  }

  // ── 4. Drop chunks from non-allowed documents ────────────────────
  const filteredChunks: Reranked[] = reranked.filter((c) => allowedDocIds.has(c.documentId));

  // ── 5. Synthesize from the surviving chunks ──────────────────────
  let synth;
  try {
    synth = await synthesizeFromChunks(question, filteredChunks);
  } catch (err) {
    return NextResponse.json(
      { error: 'query_failed', message: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }

  // ── 6. Apply redaction / shaping to the synthesized answer ────────
  const combinedDecision = {
    ...vaultDecision,
    appliedRuleIds: [...combinedRuleIds],
    capabilities: {
      ...vaultDecision.capabilities,
      redactTypes: [...allRedactTypes],
      watermark: combinedWatermark,
      noDownload: combinedNoDownload,
      noRawBytes: combinedNoRawBytes,
    },
  };

  let shapedText = synth.answer;
  let redactedTypes: string[] | undefined;
  if (allRedactTypes.size > 0 && synth.answer.length > 0) {
    const findings = await runAllDetectors(synth.answer, [[0, synth.answer.length]]);
    const shaped = applyDecisionToContent(
      { text: synth.answer, pageOffsets: [[0, synth.answer.length]], findings },
      combinedDecision,
      auth.key.agentName,
    );
    shapedText = shaped.text;
    redactedTypes = shaped.redactedTypes;
  }

  // ── 7. Audit per cited document ───────────────────────────────────
  const citationsForResponse = synth.citations.filter((c) => allowedDocIds.has(c.documentId));
  const seen = new Set<number>();
  for (const c of citationsForResponse) {
    if (seen.has(c.documentId)) continue;
    seen.add(c.documentId);
    const dec = perDocDecisions.find((p) => p.documentId === c.documentId)?.decision ?? combinedDecision;
    await writeAuditAndMonitor({
      userId: auth.key.userId,
      agentKey: auth.key.keyId,
      agentName: auth.key.agentName,
      vaultId: vault.id,
      vaultName: vault.name,
      documentId: c.documentId,
      documentName: `query:${question.slice(0, 60)}`,
      operation: OPERATION,
      decision: dec,
    });
  }
  if (citationsForResponse.length === 0) {
    await writeAuditAndMonitor({
      userId: auth.key.userId,
      agentKey: auth.key.keyId,
      agentName: auth.key.agentName,
      vaultId: vault.id,
      vaultName: vault.name,
      documentId: 0,
      documentName: `query:${question.slice(0, 60)}`,
      operation: OPERATION,
      decision: combinedDecision,
    });
  }

  return ok(
    {
      answer: shapedText,
      citations: citationsForResponse,
      trace: {
        ...retrieved.entities ? { queryEntities: retrieved.entities } : {},
        candidates: retrieved.candidates.length,
        reranked: reranked.length,
        cited_docs_seen: uniqueDocIds.length,
        cited_docs_allowed: allowedDocIds.size,
        cited_docs_blocked: uniqueDocIds.length - allowedDocIds.size,
        metadata_only_present: metadataOnly,
        cited: citationsForResponse.length,
      },
    },
    combinedDecision,
    { leaseExpiresAt: session?.expiresAt, redacted: redactedTypes },
  );
}
