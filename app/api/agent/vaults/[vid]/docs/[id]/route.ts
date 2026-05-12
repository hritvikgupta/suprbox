import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { approvals, documents, vaultDocuments } from '@/lib/db/schema';
import { authenticateAgent, requireScope } from '@/lib/middleware/with-agent-key';
import { resolveAgentDocument } from '@/lib/middleware/with-document';
import { evaluateForRequest } from '@/lib/middleware/with-rule-evaluation';
import { applyDecisionToContent } from '@/lib/rules/effects';
import { writeAuditAndMonitor, countRecentVaultReads } from '@/lib/middleware/with-audit';
import { denied, leaseExpired, ok, okText, pending, throttled } from '@/lib/api/responses';
import { storeBlob } from '@/lib/documents/storage';
import { indexDocument } from '@/lib/documents/index-doc';
import { ingestIntoMemories } from '@/lib/documents/memories';
import { humanFileSize, relativeTime } from '@/lib/utils/format';
import { parseTags } from '@/lib/documents/metadata';

type RouteContext = { params: Promise<{ vid: string; id: string }> };

async function recordApproval(input: {
  userId: number;
  agentKeyId: number;
  ruleId?: number;
  documentId: number;
  operation: string;
  snapshot: Record<string, unknown>;
}) {
  const db = getDb();
  const [created] = await db
    .insert(approvals)
    .values({
      userId: input.userId,
      agentKeyId: input.agentKeyId,
      ruleId: input.ruleId ?? null,
      documentId: input.documentId,
      operation: input.operation,
      requestSnapshot: JSON.stringify(input.snapshot),
      status: 'pending',
    })
    .returning();
  return created.id;
}

function parseIds(vidRaw: string, idRaw: string) {
  return { vaultId: Number(vidRaw), documentId: Number(idRaw) };
}

export async function GET(request: Request, ctx: RouteContext) {
  const auth = await authenticateAgent(request);
  if (!auth.ok) return auth.response;
  const scopeFail = requireScope(auth.key, 'read');
  if (scopeFail) return scopeFail;

  const { vid, id } = await ctx.params;
  const { vaultId, documentId } = parseIds(vid, id);
  const resolved = await resolveAgentDocument(request, auth.key, vaultId, documentId);
  if (!resolved.ok) return resolved.response;
  const { document, vault, session } = resolved.data;

  // SDK sends an explicit X-Suprbox-Op header so the route can distinguish
  // read.metadata from read.content (both hit this same URL). Default to read.content
  // if the header isn't present (e.g. raw HTTP callers).
  const opHeader = request.headers.get('x-suprbox-op');
  const operation = opHeader === 'read.metadata' ? 'read.metadata' : 'read.content';

  const evaluated = await evaluateForRequest({
    userId: auth.key.userId,
    vaultId: vault.id,
    documentId: document.id,
    documentName: document.name,
    documentTag: document.tag,
    operation,
    agentKeyId: auth.key.id,
  });
  const decision = evaluated.decision;

  if (decision.capabilities.leaseSeconds && !session) {
    await writeAuditAndMonitor({
      userId: auth.key.userId,
      agentKey: auth.key.keyId,
      agentName: auth.key.agentName,
      vaultId: vault.id,
      vaultName: vault.name,
      documentId: document.id,
      documentName: document.name,
      operation,
      decision: { ...decision, outcome: 'deny' },
    });
    return leaseExpired(decision);
  }

  if (decision.capabilities.rateLimitPerHour) {
    const recent = await countRecentVaultReads(vault.name, 60 * 60 * 1000);
    if (recent >= decision.capabilities.rateLimitPerHour) {
      // Throttle drove the response — credit hits only to the rate-limit rule(s),
      // not to other rules that happened to match but didn't drive this outcome.
      const throttledDecision = {
        ...decision,
        appliedRuleIds: [...decision.rateLimitRuleIds],
      };
      await writeAuditAndMonitor({
        userId: auth.key.userId,
        agentKey: auth.key.keyId,
        agentName: auth.key.agentName,
        vaultId: vault.id,
        vaultName: vault.name,
        documentId: document.id,
        documentName: document.name,
        operation,
        decision: throttledDecision,
      });
      return throttled(throttledDecision);
    }
  }

  await writeAuditAndMonitor({
    userId: auth.key.userId,
    agentKey: auth.key.keyId,
    agentName: auth.key.agentName,
    vaultId: vault.id,
    vaultName: vault.name,
    documentId: document.id,
    documentName: document.name,
    operation,
    decision,
  });

  if (decision.outcome === 'deny') return denied(decision);
  if (decision.outcome === 'require_approval') {
    const approvalId = await recordApproval({
      userId: auth.key.userId,
      agentKeyId: auth.key.id,
      ruleId: decision.appliedRuleIds[0],
      documentId: document.id,
      operation,
      snapshot: { document: document.name, vault: vault.name },
    });
    return pending(approvalId, decision);
  }

  if (decision.capabilities.read === 'metadata') {
    return ok(
      {
        id: document.id,
        name: document.name,
        modified: document.modified,
        size: document.size,
        tag: document.tag,
        sensitivity: document.sensitivity ?? document.tag,
        tags: parseTags(document.tags),
        vault: { id: vault.id, name: vault.name },
        policy_applied: { capability: 'metadata', appliedRuleIds: decision.appliedRuleIds },
      },
      decision,
      { leaseExpiresAt: session?.expiresAt },
    );
  }

  const index = evaluated.index;
  if (!index || !index.text) {
    return ok(
      {
        id: document.id,
        name: document.name,
        text: '',
        warning: 'No extracted text available for this document yet.',
        policy_applied: { capability: decision.capabilities.read || 'content', appliedRuleIds: decision.appliedRuleIds },
      },
      decision,
      { leaseExpiresAt: session?.expiresAt },
    );
  }

  const shaped = applyDecisionToContent(
    { text: index.text, pageOffsets: index.pageOffsets, findings: index.findings },
    decision,
    auth.key.agentName,
  );

  return okText(shaped.text, decision, {
    leaseExpiresAt: session?.expiresAt,
    redacted: shaped.redactedTypes,
  });
}

export async function POST(request: Request, ctx: RouteContext) {
  const auth = await authenticateAgent(request);
  if (!auth.ok) return auth.response;
  const scopeFail = requireScope(auth.key, 'write');
  if (scopeFail) return scopeFail;

  const { vid, id } = await ctx.params;
  const { vaultId, documentId } = parseIds(vid, id);
  const resolved = await resolveAgentDocument(request, auth.key, vaultId, documentId);
  if (!resolved.ok) return resolved.response;
  const { document, vault } = resolved.data;

  const evaluated = await evaluateForRequest({
    userId: auth.key.userId,
    vaultId: vault.id,
    documentId: document.id,
    documentName: document.name,
    documentTag: document.tag,
    operation: 'write',
    agentKeyId: auth.key.id,
  });
  const decision = evaluated.decision;

  await writeAuditAndMonitor({
    userId: auth.key.userId,
    agentKey: auth.key.keyId,
    agentName: auth.key.agentName,
    vaultId: vault.id,
    vaultName: vault.name,
    documentId: document.id,
    documentName: document.name,
    operation: 'write',
    decision,
  });

  if (decision.outcome === 'deny') return denied(decision);
  if (decision.outcome === 'require_approval') {
    const approvalId = await recordApproval({
      userId: auth.key.userId,
      agentKeyId: auth.key.id,
      ruleId: decision.appliedRuleIds[0],
      documentId: document.id,
      operation: 'write',
      snapshot: { document: document.name, vault: vault.name },
    });
    return pending(approvalId, decision);
  }
  if (decision.outcome === 'throttle') return throttled(decision);

  const body = await request.json().catch(() => null);
  if (!body || typeof body.content !== 'string') {
    return NextResponse.json({ error: 'invalid_body', message: 'Expected { content: string }' }, { status: 400 });
  }
  const buffer = Buffer.from(body.content, 'utf-8');
  const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'text/plain';
  await storeBlob({ documentId: document.id, userId: auth.key.userId, mimeType, buffer });
  await indexDocument({ documentId: document.id, buffer, mimeType, filename: document.name });
  await ingestIntoMemories({ documentId: document.id, userId: auth.key.userId });

  const db = getDb();
  await db
    .update(documents)
    .set({ size: humanFileSize(buffer.byteLength), modified: relativeTime(new Date()) })
    .where(and(eq(documents.id, document.id), eq(documents.userId, auth.key.userId)));

  return ok(
    {
      id: document.id,
      name: document.name,
      sizeBytes: buffer.byteLength,
      policy_applied: { operation: 'write', appliedRuleIds: decision.appliedRuleIds },
    },
    decision,
  );
}

export async function DELETE(request: Request, ctx: RouteContext) {
  const auth = await authenticateAgent(request);
  if (!auth.ok) return auth.response;
  const scopeFail = requireScope(auth.key, 'delete');
  if (scopeFail) return scopeFail;

  const { vid, id } = await ctx.params;
  const { vaultId, documentId } = parseIds(vid, id);
  const resolved = await resolveAgentDocument(request, auth.key, vaultId, documentId);
  if (!resolved.ok) return resolved.response;
  const { document, vault } = resolved.data;

  const evaluated = await evaluateForRequest({
    userId: auth.key.userId,
    vaultId: vault.id,
    documentId: document.id,
    documentName: document.name,
    documentTag: document.tag,
    operation: 'delete',
    agentKeyId: auth.key.id,
  });
  const decision = evaluated.decision;

  await writeAuditAndMonitor({
    userId: auth.key.userId,
    agentKey: auth.key.keyId,
    agentName: auth.key.agentName,
    vaultId: vault.id,
    vaultName: vault.name,
    documentId: document.id,
    documentName: document.name,
    operation: 'delete',
    decision,
  });

  if (decision.outcome === 'deny') return denied(decision);
  if (decision.outcome === 'require_approval') {
    const approvalId = await recordApproval({
      userId: auth.key.userId,
      agentKeyId: auth.key.id,
      ruleId: decision.appliedRuleIds[0],
      documentId: document.id,
      operation: 'delete',
      snapshot: { document: document.name, vault: vault.name },
    });
    return pending(approvalId, decision);
  }
  if (decision.outcome === 'throttle') return throttled(decision);

  const db = getDb();
  await db
    .delete(vaultDocuments)
    .where(and(eq(vaultDocuments.vaultId, vault.id), eq(vaultDocuments.documentId, document.id)));
  // Doc itself stays in storage and other vaults; agent's "delete" is scoped to this vault.
  // Owner uses the /documents UI to erase a file completely.
  return NextResponse.json({ ok: true, removed_from_vault: { id: document.id, name: document.name } });
}
