import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { documentBlobs } from '@/lib/db/schema';

export type BlobInput = {
  documentId: number;
  mimeType: string;
  buffer: Buffer;
};

export async function storeBlob({ documentId, mimeType, buffer }: BlobInput) {
  const db = getDb();
  const existing = await db.select().from(documentBlobs).where(eq(documentBlobs.documentId, documentId)).get();
  const row = {
    documentId,
    mimeType,
    sizeBytes: buffer.byteLength,
    content: buffer,
  };
  if (existing) {
    await db.update(documentBlobs).set(row).where(eq(documentBlobs.documentId, documentId));
  } else {
    await db.insert(documentBlobs).values(row);
  }
}

export async function readBlob(documentId: number) {
  const db = getDb();
  const row = await db.select().from(documentBlobs).where(eq(documentBlobs.documentId, documentId)).get();
  return row;
}

export async function deleteBlob(documentId: number) {
  const db = getDb();
  await db.delete(documentBlobs).where(eq(documentBlobs.documentId, documentId));
}
