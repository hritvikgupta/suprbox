import { eq } from 'drizzle-orm';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getDb } from '@/lib/db';
import { documents } from '@/lib/db/schema';

let s3Client: S3Client | null = null;
function getS3() {
  if (s3Client) return s3Client;
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error('R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY not set');
  }
  s3Client = new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
  return s3Client;
}

function bucket(): string {
  const b = process.env.R2_BUCKET_NAME;
  if (!b) throw new Error('R2_BUCKET_NAME not set');
  return b;
}

function objectKey(userId: number, documentId: number) {
  return `documents/${userId}/${documentId}`;
}

export type BlobInput = {
  documentId: number;
  userId: number;
  mimeType: string;
  buffer: Buffer;
};

export type Blob = {
  documentId: number;
  mimeType: string;
  sizeBytes: number;
  content: Buffer;
};

/**
 * Upload the document body to R2 and update the documents row with the
 * R2 object key + mime type + size.
 */
export async function storeBlob({ documentId, userId, mimeType, buffer }: BlobInput) {
  const key = objectKey(userId, documentId);
  await getS3().send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: buffer,
      ContentType: mimeType,
      ContentLength: buffer.byteLength,
    }),
  );
  const db = getDb();
  await db
    .update(documents)
    .set({ objectKey: key, mimeType, sizeBytes: buffer.byteLength })
    .where(eq(documents.id, documentId));
}

/**
 * Fetch the document body from R2. Returns null if the document has no
 * stored body or if the documents row cannot be found.
 */
export async function readBlob(documentId: number): Promise<Blob | null> {
  const db = getDb();
  const rows = await db
    .select({
      objectKey: documents.objectKey,
      mimeType: documents.mimeType,
      sizeBytes: documents.sizeBytes,
    })
    .from(documents)
    .where(eq(documents.id, documentId));
  const row = rows[0];
  if (!row || !row.objectKey) return null;
  const out = await getS3().send(
    new GetObjectCommand({ Bucket: bucket(), Key: row.objectKey }),
  );
  const stream = out.Body as unknown as AsyncIterable<Uint8Array>;
  const chunks: Uint8Array[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  const content = Buffer.concat(chunks);
  return {
    documentId,
    mimeType: row.mimeType ?? 'application/octet-stream',
    sizeBytes: row.sizeBytes ?? content.byteLength,
    content,
  };
}

export async function deleteBlob(documentId: number) {
  const db = getDb();
  const rows = await db
    .select({ objectKey: documents.objectKey })
    .from(documents)
    .where(eq(documents.id, documentId));
  const key = rows[0]?.objectKey;
  if (key) {
    try {
      await getS3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
    } catch {
      /* ignore — best effort */
    }
  }
  await db
    .update(documents)
    .set({ objectKey: null, mimeType: null, sizeBytes: 0 })
    .where(eq(documents.id, documentId));
}
