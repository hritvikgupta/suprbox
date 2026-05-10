import { and, eq, gt } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { agentSessions } from '@/lib/db/schema';
import { generateSessionId } from '@/lib/utils/ids';

export type CreateSessionInput = {
  agentKeyId: number;
  vaultId: number | null;
  ttlSeconds: number;
};

export async function createAgentSession({ agentKeyId, vaultId, ttlSeconds }: CreateSessionInput) {
  const db = getDb();
  const sessionId = generateSessionId();
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
  const [created] = await db
    .insert(agentSessions)
    .values({ sessionId, agentKeyId, vaultId, expiresAt })
    .returning();
  return { sessionId: created.sessionId, expiresAt: created.expiresAt };
}

export async function verifyAgentSession(sessionId: string | null): Promise<{ valid: boolean; expiresAt?: Date; vaultId?: number | null; agentKeyId?: number }> {
  if (!sessionId) return { valid: false };
  const db = getDb();
  const row = await db
    .select()
    .from(agentSessions)
    .where(and(eq(agentSessions.sessionId, sessionId), gt(agentSessions.expiresAt, new Date())))
    .then((__r) => __r[0]);
  if (!row) return { valid: false };
  return { valid: true, expiresAt: row.expiresAt, vaultId: row.vaultId, agentKeyId: row.agentKeyId };
}
