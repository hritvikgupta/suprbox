import { authenticateAgent, requireScope } from '@/lib/middleware/with-agent-key';
import { resolveAgentDocument } from '@/lib/middleware/with-document';
import { evaluateForRequest } from '@/lib/middleware/with-rule-evaluation';
import { applyDecisionToContent } from '@/lib/rules/effects';
import { writeAuditAndMonitor, countRecentVaultReads } from '@/lib/middleware/with-audit';
import { recordApproval } from '@/lib/approvals/record';
import { denied, leaseExpired, ok, okText, pending, throttled } from '@/lib/api/responses';
import { sliceByPages } from '@/lib/documents/extract';
import { parseTags } from '@/lib/documents/metadata';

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

  const url = new URL(request.url);
  const requestedMaxPages = Number(url.searchParams.get('maxPages')) || 1;

  const evaluated = await evaluateForRequest({
    userId: auth.key.userId,
    vaultId: vault.id,
    documentId: document.id,
    documentName: document.name,
    documentTag: document.tag,
    operation: 'read.excerpt',
    agentKeyId: auth.key.id,
  });
  const decision = evaluated.decision;

  if (decision.capabilities.leaseSeconds && !session) return leaseExpired(decision);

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
        operation: 'read.excerpt',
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
    operation: 'read.excerpt',
    decision,
  });

  if (decision.outcome === 'deny') return denied(decision);
  if (decision.outcome === 'require_approval') {
    const approvalId = await recordApproval({
      userId: auth.key.userId,
      agentKeyId: auth.key.id,
      ruleId: decision.appliedRuleIds[0],
      documentId: document.id,
      operation: 'read.excerpt',
      snapshot: { document: document.name, vault: vault.name },
    });
    return pending(approvalId, decision);
  }
  if (decision.outcome === 'throttle') return throttled(decision);

  // Honor read-scope capability: if a rule clamps the agent to metadata, the
  // excerpt endpoint must not return text either.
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
    return okText('', decision, { leaseExpiresAt: session?.expiresAt });
  }

  const policyMax = decision.capabilities.maxPages || requestedMaxPages;
  const effectiveMax = Math.min(policyMax, requestedMaxPages);
  const sliced = sliceByPages(index.text, index.pageOffsets, effectiveMax);
  const shaped = applyDecisionToContent(
    { text: sliced, pageOffsets: index.pageOffsets, findings: index.findings },
    { ...decision, capabilities: { ...decision.capabilities, read: 'excerpt', maxPages: effectiveMax } },
    auth.key.agentName,
  );

  return okText(shaped.text, decision, {
    leaseExpiresAt: session?.expiresAt,
    redacted: shaped.redactedTypes,
  });
}
