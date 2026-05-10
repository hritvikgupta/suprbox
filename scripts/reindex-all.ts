import { eq, isNotNull } from 'drizzle-orm';
import { getDb } from '../lib/db';
import { documents } from '../lib/db/schema';
import { readBlob } from '../lib/documents/storage';
import { indexDocument } from '../lib/documents/index-doc';

const TAG_TO_CLASS: Record<string, string> = {
  Internal: 'tag-internal',
  Confidential: 'tag-confidential',
  Restricted: 'tag-restricted',
};

async function main() {
  const db = getDb();
  const docs = await db
    .select({ id: documents.id, name: documents.name, tag: documents.tag })
    .from(documents)
    .where(isNotNull(documents.objectKey));
  console.log(`Re-indexing ${docs.length} documents...`);

  for (const document of docs) {
    const blob = await readBlob(document.id);
    if (!blob) continue;

    const result = await indexDocument({
      documentId: document.id,
      buffer: Buffer.from(blob.content),
      mimeType: blob.mimeType,
      filename: document.name,
    });

    if (result.inferredSensitivity && result.inferredSensitivity !== document.tag) {
      await db
        .update(documents)
        .set({
          tag: result.inferredSensitivity,
          tagClass: TAG_TO_CLASS[result.inferredSensitivity] || 'tag-internal',
        })
        .where(eq(documents.id, document.id));
    }

    console.log(`  ${document.name} → ${result.inferredSensitivity} [${result.detectedTypes.join(', ') || 'no PII'}]`);
  }

  console.log('Done.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
