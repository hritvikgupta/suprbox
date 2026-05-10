import { notFound } from 'next/navigation';
import VaultDetailClient from './client';
import { getDb } from '@/lib/db';
import { auditLogs, documents, vaults, rules, permissions, monitorEvents, agentKeys } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { eq, and, gt, isNull } from 'drizzle-orm';
import { documentsInVault } from '@/lib/documents/membership';
import { parseVaultIds } from '@/lib/auth/scopes';

export default async function VaultDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return null;

  const vault = await getDb()
    .select()
    .from(vaults)
    .where(and(eq(vaults.id, Number(id)), eq(vaults.userId, user.id)))
    .get();

  if (!vault) return notFound();

  const vaultDocs = await documentsInVault(user.id, vault.id);
  const inVaultIds = new Set(vaultDocs.map((d) => d.id));
  const allUserDocs = await getDb().select().from(documents).where(eq(documents.userId, user.id)).all();
  const availableDocs = allUserDocs.filter((d) => !inVaultIds.has(d.id));

  const vaultRules = await getDb()
    .select()
    .from(rules)
    .where(and(eq(rules.vaultId, vault.id), eq(rules.userId, user.id)))
    .all();

  const libraryRules = await getDb()
    .select()
    .from(rules)
    .where(and(isNull(rules.vaultId), eq(rules.userId, user.id)))
    .all();

  const vaultPerms = await getDb()
    .select()
    .from(permissions)
    .where(and(eq(permissions.vaultId, vault.id), eq(permissions.userId, user.id)))
    .all();

  const vaultActivity = await getDb()
    .select()
    .from(monitorEvents)
    .where(and(eq(monitorEvents.vaultId, vault.id), eq(monitorEvents.userId, user.id)))
    .all();

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const blockedRows = await getDb()
    .select({ id: auditLogs.id })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.userId, user.id),
        eq(auditLogs.vault, vault.name),
        eq(auditLogs.result, 'Denied'),
        gt(auditLogs.createdAt, since),
      ),
    )
    .all();
  const blockedToday = blockedRows.length;

  const userKeys = await getDb()
    .select({ id: agentKeys.id, vaultIds: agentKeys.vaultIds, revokedAt: agentKeys.revokedAt })
    .from(agentKeys)
    .where(eq(agentKeys.userId, user.id))
    .all();
  const keysWithAccess = userKeys.filter(
    (k) => !k.revokedAt && parseVaultIds(k.vaultIds).includes(vault.id),
  ).length;

  return (
    <VaultDetailClient
      vault={{ ...vault, docs: vaultDocs.length }}
      docs={vaultDocs}
      availableDocs={availableDocs}
      rules={vaultRules}
      libraryRules={libraryRules}
      perms={vaultPerms}
      activity={vaultActivity}
      blockedToday={blockedToday}
      keysWithAccess={keysWithAccess}
    />
  );
}
