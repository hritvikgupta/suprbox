import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { agentKeys } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { issueAgentKey } from '@/lib/auth/agent-keys';
import { parseScopes, parseVaultIds, validScopes } from '@/lib/auth/scopes';
import type { AgentScope } from '@/lib/auth/scopes';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rows = await getDb().select().from(agentKeys).where(eq(agentKeys.userId, user.id)).all();
  const sanitized = rows.map((row) => ({
    id: row.id,
    agentName: row.agentName,
    keyId: row.keyId,
    scopes: parseScopes(row.scopes),
    vaultIds: parseVaultIds(row.vaultIds),
    ratePerHour: row.ratePerHour,
    expiresAt: row.expiresAt,
    revokedAt: row.revokedAt,
    lastUsedAt: row.lastUsedAt,
    createdAt: row.createdAt,
  }));
  return NextResponse.json(sanitized);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const agentName = typeof body.agentName === 'string' ? body.agentName.trim() : '';
  if (!agentName) return NextResponse.json({ error: 'agentName is required' }, { status: 400 });

  const vaultIds = Array.isArray(body.vaultIds)
    ? body.vaultIds.filter((value: unknown): value is number => Number.isInteger(value))
    : [];

  const scopes: AgentScope[] = Array.isArray(body.scopes)
    ? body.scopes.filter((value: unknown): value is AgentScope => validScopes.includes(value as AgentScope))
    : ['read'];

  if (scopes.length === 0) {
    return NextResponse.json({ error: 'At least one scope is required' }, { status: 400 });
  }

  const ratePerHour = Number.isFinite(body.ratePerHour) ? Number(body.ratePerHour) : 1000;
  const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;

  const result = await issueAgentKey({
    userId: user.id,
    agentName,
    vaultIds,
    scopes,
    ratePerHour,
    expiresAt,
  });

  return NextResponse.json(result, { status: 201 });
}
