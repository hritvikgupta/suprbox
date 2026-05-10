import { eq } from 'drizzle-orm';
import { getDb } from '../lib/db';
import { documentBlobs, documents } from '../lib/db/schema';
import { indexDocument } from '../lib/documents/index-doc';

const TAG_TO_CLASS: Record<string, string> = {
  Internal: 'tag-internal',
  Confidential: 'tag-confidential',
  Restricted: 'tag-restricted',
};

async function main() {
  const db = getDb();
  const blobs = await db.select().from(documentBlobs).all();
  console.log(`Re-indexing ${blobs.length} documents...`);

  for (const blob of blobs) {
    const document = await db.select().from(documents).where(eq(documents.id, blob.documentId)).get();
    if (!document) continue;

    const result = await indexDocument({
      documentId: blob.documentId,
      buffer: Buffer.from(blob.content),
      mimeType: blob.mimeType,
      filename: document.name,
    });

    if (result.inferredSensitivity && result.inferredSensitivity !== document.tag) {
      await db
        .update(documents)
        .set({ tag: result.inferredSensitivity, tagClass: TAG_TO_CLASS[result.inferredSensitivity] || 'tag-internal' })
        .where(eq(documents.id, blob.documentId));
    }

    console.log(`  ${document.name} → ${result.inferredSensitivity} [${result.detectedTypes.join(', ') || 'no PII'}]`);
  }

  console.log('Done.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
