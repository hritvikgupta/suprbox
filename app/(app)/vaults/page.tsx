import { eq, sql } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { vaultDocuments, vaults } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import VaultsClient from './client';

export default async function VaultsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const db = getDb();
  const userVaults = await db.select().from(vaults).where(eq(vaults.userId, user.id)).all();
  const counts = await db
    .select({ vaultId: vaultDocuments.vaultId, count: sql<number>`count(*)` })
    .from(vaultDocuments)
    .groupBy(vaultDocuments.vaultId)
    .all();
  const countByVault = new Map(counts.map((row) => [row.vaultId, Number(row.count)] as const));
  const enriched = userVaults.map((v) => ({ ...v, docs: countByVault.get(v.id) ?? 0 }));
  return <VaultsClient initialVaults={enriched} />;
}
