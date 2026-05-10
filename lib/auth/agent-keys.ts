import { and, eq, isNull } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { agentKeys } from '@/lib/db/schema';
import { generateAgentKey, hashAgentSecret, timingSafeEquals } from '@/lib/utils/ids';
import type { AgentScope } from './scopes';
import { parseScopes, parseVaultIds } from './scopes';

export type IssueKeyInput = {
  userId: number;
  agentName: string;
  vaultIds: number[];
  scopes: AgentScope[];
  ratePerHour?: number;
  expiresAt?: Date | null;
};

export type IssueKeyResult = {
  id: number;
  keyId: string;
  fullKey: string;
  agentName: string;
  scopes: AgentScope[];
  vaultIds: number[];
};

export async function issueAgentKey(input: IssueKeyInput): Promise<IssueKeyResult> {
  const { keyId, secret, full } = generateAgentKey();
  const keySecretHash = hashAgentSecret(secret, keyId);
  const db = getDb();
  const [created] = await db
    .insert(agentKeys)
    .values({
      userId: input.userId,
      agentName: input.agentName,
      keyId,
      keySecretHash,
      vaultIds: JSON.stringify(input.vaultIds),
      scopes: JSON.stringify(input.scopes),
      ratePerHour: input.ratePerHour ?? 1000,
      expiresAt: input.expiresAt ?? null,
    })
    .returning();
  return {
    id: created.id,
    keyId,
    fullKey: full,
    agentName: created.agentName,
    scopes: input.scopes,
    vaultIds: input.vaultIds,
  };
}

export type VerifiedKey = {
  id: number;
  userId: number;
  keyId: string;
  agentName: string;
  scopes: AgentScope[];
  vaultIds: number[];
  ratePerHour: number;
};

export async function verifyAgentKey(authorization: string | null): Promise<VerifiedKey | null> {
  if (!authorization) return null;
  const match = authorization.match(/^Bearer\s+(sb_live_[A-Za-z0-9]+)\.([A-Za-z0-9]+)$/);
  if (!match) return null;
  const [, keyId, secret] = match;
  const expectedHash = hashAgentSecret(secret, keyId);

  const db = getDb();
  const row = await db
    .select()
    .from(agentKeys)
    .where(and(eq(agentKeys.keyId, keyId), isNull(agentKeys.revokedAt)))
    .then((__r) => __r[0]);
  if (!row) return null;
  if (!timingSafeEquals(row.keySecretHash, expectedHash)) return null;
  if (row.expiresAt && row.expiresAt.getTime() < Date.now()) return null;

  await db.update(agentKeys).set({ lastUsedAt: new Date() }).where(eq(agentKeys.id, row.id));

  return {
    id: row.id,
    userId: row.userId,
    keyId: row.keyId,
    agentName: row.agentName,
    scopes: parseScopes(row.scopes),
    vaultIds: parseVaultIds(row.vaultIds),
    ratePerHour: row.ratePerHour,
  };
}

export async function revokeAgentKey(userId: number, id: number) {
  const db = getDb();
  return db
    .update(agentKeys)
    .set({ revokedAt: new Date() })
    .where(and(eq(agentKeys.id, id), eq(agentKeys.userId, userId)));
}
