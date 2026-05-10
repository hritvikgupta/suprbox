import { and, eq, inArray } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { documents, vaultDocuments, vaults } from '@/lib/db/schema';

export async function vaultsForDocument(documentId: number): Promise<number[]> {
  const rows = await getDb()
    .select({ vaultId: vaultDocuments.vaultId })
    .from(vaultDocuments)
    .where(eq(vaultDocuments.documentId, documentId))
    ;
  return rows.map((row) => row.vaultId);
}

export async function documentsInVault(userId: number, vaultId: number) {
  const db = getDb();
  return db
    .select({
      id: documents.id,
      userId: documents.userId,
      vaultId: documents.vaultId,
      name: documents.name,
      icon: documents.icon,
      modified: documents.modified,
      size: documents.size,
      tag: documents.tag,
      tagClass: documents.tagClass,
      sensitivity: documents.sensitivity,
      tags: documents.tags,
      createdAt: documents.createdAt,
    })
    .from(vaultDocuments)
    .innerJoin(documents, eq(vaultDocuments.documentId, documents.id))
    .where(and(eq(vaultDocuments.vaultId, vaultId), eq(documents.userId, userId)))
    ;
}

export async function addDocumentToVault(userId: number, vaultId: number, documentId: number) {
  const db = getDb();
  const ownsVault = await db
    .select({ id: vaults.id })
    .from(vaults)
    .where(and(eq(vaults.id, vaultId), eq(vaults.userId, userId)))
    .then((__r) => __r[0]);
  if (!ownsVault) throw new Error('vault_not_found');
  const ownsDoc = await db
    .select({ id: documents.id })
    .from(documents)
    .where(and(eq(documents.id, documentId), eq(documents.userId, userId)))
    .then((__r) => __r[0]);
  if (!ownsDoc) throw new Error('document_not_found');
  try {
    await db.insert(vaultDocuments).values({ vaultId, documentId });
  } catch {
    // unique violation = already present, treat as idempotent
  }
}

export async function removeDocumentFromVault(userId: number, vaultId: number, documentId: number) {
  const db = getDb();
  const ownsVault = await db
    .select({ id: vaults.id })
    .from(vaults)
    .where(and(eq(vaults.id, vaultId), eq(vaults.userId, userId)))
    .then((__r) => __r[0]);
  if (!ownsVault) throw new Error('vault_not_found');
  await db
    .delete(vaultDocuments)
    .where(and(eq(vaultDocuments.vaultId, vaultId), eq(vaultDocuments.documentId, documentId)));
}

export async function vaultsForDocumentsBulk(documentIds: number[]): Promise<Map<number, number[]>> {
  if (documentIds.length === 0) return new Map();
  const rows = await getDb()
    .select({ documentId: vaultDocuments.documentId, vaultId: vaultDocuments.vaultId })
    .from(vaultDocuments)
    .where(inArray(vaultDocuments.documentId, documentIds))
    ;
  const out = new Map<number, number[]>();
  for (const row of rows) {
    if (!out.has(row.documentId)) out.set(row.documentId, []);
    out.get(row.documentId)!.push(row.vaultId);
  }
  return out;
}
