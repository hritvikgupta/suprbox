import { gt, inArray, sql, and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { auditLogs, monitorEvents, rules } from '@/lib/db/schema';
import { relativeTime } from '@/lib/utils/format';
import type { MergedDecision } from '@/lib/rules/merge';

export type AuditInput = {
  userId: number;
  agentKey: string;
  agentName: string;
  vaultId: number;
  vaultName: string;
  documentId?: number;
  documentName: string;
  operation: string;
  decision: MergedDecision;
};

function badgeFor(outcome: MergedDecision['outcome']): { badge: string; label: string; type: string; icon: string } {
  switch (outcome) {
    case 'allow':
      return { badge: 'badge-read', label: 'Allowed', type: 'read', icon: 'Eye' };
    case 'deny':
      return { badge: 'badge-deny', label: 'Denied', type: 'deny', icon: 'Ban' };
    case 'require_approval':
      return { badge: 'badge-warn', label: 'Pending', type: 'rule', icon: 'AlertTriangle' };
    case 'throttle':
      return { badge: 'badge-warn', label: 'Throttled', type: 'rule', icon: 'AlertTriangle' };
  }
}

function actionLabel(operation: string, outcome: MergedDecision['outcome']): string {
  if (outcome === 'deny') return `denied access to`;
  if (outcome === 'throttle') return `throttled on`;
  if (outcome === 'require_approval') return `awaiting approval on`;
  return operation;
}

export async function writeAuditAndMonitor(input: AuditInput) {
  const db = getDb();
  const meta = badgeFor(input.decision.outcome);
  const ts = new Date().toISOString().replace('T', ' ').slice(0, 16);
  const result =
    input.decision.outcome === 'allow'
      ? 'Allowed'
      : input.decision.outcome === 'deny'
        ? 'Denied'
        : input.decision.outcome === 'throttle'
          ? 'Throttled'
          : 'Pending';

  await db.insert(auditLogs).values({
    userId: input.userId,
    ts,
    key: input.agentKey,
    doc: input.documentName,
    vault: input.vaultName,
    action: input.operation,
    result,
    badge: meta.badge,
  });

  await db.insert(monitorEvents).values({
    userId: input.userId,
    vaultId: input.vaultId,
    type: meta.type,
    icon: meta.icon,
    key: input.agentKey,
    action: actionLabel(input.operation, input.decision.outcome),
    file: input.documentName,
    vault: input.vaultName,
    badge: meta.badge,
    label: meta.label,
    time: relativeTime(new Date()),
  });

  if (input.decision.appliedRuleIds.length > 0) {
    await db
      .update(rules)
      .set({ hits: sql`${rules.hits} + 1` })
      .where(inArray(rules.id, input.decision.appliedRuleIds));
  }
}

export async function countRecentAgentReads(agentKey: string, sinceMs: number): Promise<number> {
  const db = getDb();
  const sinceDate = new Date(Date.now() - sinceMs);
  const rows = await db
    .select({ id: auditLogs.id })
    .from(auditLogs)
    .where(and(eq(auditLogs.key, agentKey), gt(auditLogs.createdAt, sinceDate)))
    .all();
  return rows.length;
}

export async function countRecentVaultReads(vaultName: string, sinceMs: number): Promise<number> {
  const db = getDb();
  const sinceDate = new Date(Date.now() - sinceMs);
  const rows = await db
    .select({ id: auditLogs.id })
    .from(auditLogs)
    .where(and(eq(auditLogs.vault, vaultName), gt(auditLogs.createdAt, sinceDate)))
    .all();
  return rows.length;
}
