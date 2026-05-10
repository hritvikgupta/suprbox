import { NextResponse } from 'next/server';
import { authenticateAgent, requireScope } from '@/lib/middleware/with-agent-key';
import { resolveAgentDocument } from '@/lib/middleware/with-document';
import { evaluateForRequest } from '@/lib/middleware/with-rule-evaluation';
import { writeAuditAndMonitor, countRecentVaultReads } from '@/lib/middleware/with-audit';
import { recordApproval } from '@/lib/approvals/record';
import { denied, leaseExpired, okBinary, pending, throttled } from '@/lib/api/responses';
import { readBlob } from '@/lib/documents/storage';
import { buildPolicyHeaders } from '@/lib/api/headers';

type RouteContext = { params: Promise<{ vid: string; id: string }> };

export async function GET(request: Request, ctx: RouteContext) {
  const auth = await authenticateAgent(request);
  if (!auth.ok) return auth.response;
  const scopeFail = requireScope(auth.key, 'read');
  if (scopeFail) return scopeFail;

  const { vid, id } = await ctx.params;
  const vaultId = Number(vid);
  const documentId = Number(id);
  const resolved = await resolveAgentDocument(request, auth.key, vaultId, documentId);
  if (!resolved.ok) return resolved.response;
  const { document, vault, session } = resolved.data;

  const evaluated = await evaluateForRequest({
    userId: auth.key.userId,
    vaultId: vault.id,
    documentId: document.id,
    documentName: document.name,
    documentTag: document.tag,
    operation: 'download',
    agentKeyId: auth.key.id,
  });
  const decision = evaluated.decision;

  if (decision.capabilities.rateLimitPerHour) {
    const recent = await countRecentVaultReads(vault.name, 60 * 60 * 1000);
    if (recent >= decision.capabilities.rateLimitPerHour) {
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
        operation: 'download',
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
    operation: 'download',
    decision,
  });

  if (decision.capabilities.leaseSeconds && !session) return leaseExpired(decision);
  if (decision.capabilities.noDownload) return denied(decision, 'Download blocked by Copy & download policy.');
  if (decision.capabilities.read === 'metadata') {
    return denied(decision, 'Download blocked by Read-scope policy: this document is metadata-only for agents.');
  }
  if (decision.capabilities.read === 'excerpt') {
    return denied(decision, 'Download blocked by Read-scope policy: this document is excerpt-only for agents.');
  }
  if (decision.outcome === 'deny') return denied(decision);
  if (decision.outcome === 'require_approval') {
    const approvalId = await recordApproval({
      userId: auth.key.userId,
      agentKeyId: auth.key.id,
      ruleId: decision.appliedRuleIds[0],
      documentId: document.id,
      operation: 'download',
      snapshot: { document: document.name, vault: vault.name },
    });
    return pending(approvalId, decision);
  }
  if (decision.outcome === 'throttle') return throttled(decision);

  const blob = await readBlob(document.id);
  if (!blob) {
    return NextResponse.json(
      { error: 'no_blob', message: 'No file content stored for this document.' },
      { status: 404, headers: buildPolicyHeaders(decision) },
    );
  }

  return okBinary(Buffer.from(blob.content), blob.mimeType, decision, {
    leaseExpiresAt: session?.expiresAt,
  });
}
