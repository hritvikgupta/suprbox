import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { documents, vaults } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { vaultsForDocumentsBulk } from '@/lib/documents/membership';
import DocumentsClient from './client';

export default async function DocumentsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const db = getDb();
  const docs = await db.select().from(documents).where(eq(documents.userId, user.id)).all();
  const userVaults = await db.select().from(vaults).where(eq(vaults.userId, user.id)).all();
  const vaultNameById = Object.fromEntries(userVaults.map((v) => [v.id, v.name] as const));
  const memberships = await vaultsForDocumentsBulk(docs.map((d) => d.id));

  const enriched = docs.map((d) => ({
    ...d,
    vaultIds: memberships.get(d.id) ?? [],
    vaultNames: (memberships.get(d.id) ?? []).map((id) => vaultNameById[id] ?? `vault#${id}`),
  }));

  return <DocumentsClient initialDocs={enriched} userVaults={userVaults} />;
}
