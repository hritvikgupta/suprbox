import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { agentKeys, vaults } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { parseScopes, parseVaultIds } from '@/lib/auth/scopes';
import AgentKeysClient from './client';

export default async function AgentKeysPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const rows = await getDb().select().from(agentKeys).where(eq(agentKeys.userId, user.id)).all();
  const userVaults = await getDb().select().from(vaults).where(eq(vaults.userId, user.id)).all();

  const initial = rows.map((row) => ({
    id: row.id,
    agentName: row.agentName,
    keyId: row.keyId,
    scopes: parseScopes(row.scopes),
    vaultIds: parseVaultIds(row.vaultIds),
    ratePerHour: row.ratePerHour,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
    lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
    createdAt: row.createdAt ? row.createdAt.toISOString() : null,
  }));

  return <AgentKeysClient initialKeys={initial} userVaults={userVaults} />;
}
