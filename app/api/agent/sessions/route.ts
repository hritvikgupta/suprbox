import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { authenticateAgent } from '@/lib/middleware/with-agent-key';
import { createAgentSession } from '@/lib/auth/agent-sessions';
import { vaultPermitted } from '@/lib/auth/scopes';
import { getDb } from '@/lib/db';
import { rules as rulesTable } from '@/lib/db/schema';

function parseConfig(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function vaultSessionTtlCap(userId: number, vaultId: number): Promise<number | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(rulesTable)
    .where(and(eq(rulesTable.userId, userId), eq(rulesTable.vaultId, vaultId), eq(rulesTable.ruleType, 'session-ttl')))
    .all();
  let cap: number | null = null;
  for (const rule of rows) {
    if (!rule.active) continue;
    const cfg = parseConfig(rule.config);
    const ttl = Number(cfg.ttlSeconds);
    if (Number.isFinite(ttl) && ttl > 0) {
      cap = cap === null ? ttl : Math.min(cap, ttl);
    }
  }
  return cap;
}

export async function POST(request: Request) {
  const auth = await authenticateAgent(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => ({}));
  const vaultId = Number.isInteger(body?.vaultId) ? body.vaultId : null;
  const requested = Number.isFinite(body?.ttlSeconds) ? Number(body.ttlSeconds) : 900;

  if (vaultId !== null && !vaultPermitted(auth.key.vaultIds, vaultId)) {
    return NextResponse.json({ error: 'vault_forbidden' }, { status: 403 });
  }

  // Cap the session TTL at the most-restrictive Session-TTL rule attached to this vault.
  let ttlSeconds = requested;
  let cappedBy: number | null = null;
  if (vaultId !== null) {
    const cap = await vaultSessionTtlCap(auth.key.userId, vaultId);
    if (cap !== null && cap < ttlSeconds) {
      ttlSeconds = cap;
      cappedBy = cap;
    }
  }

  const session = await createAgentSession({ agentKeyId: auth.key.id, vaultId, ttlSeconds });
  return NextResponse.json({
    sessionId: session.sessionId,
    expiresAt: session.expiresAt.toISOString(),
    requestedTtlSeconds: requested,
    grantedTtlSeconds: ttlSeconds,
    cappedByRuleSeconds: cappedBy,
    agent: { name: auth.key.agentName, scopes: auth.key.scopes, vaultIds: auth.key.vaultIds },
  });
}
