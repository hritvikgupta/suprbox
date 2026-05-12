/**
 * Read the doc's extracted plain text from `document_index`, chunk it,
 * AI-enrich each chunk (summary + entities) with Grok 4.3, and bulk-insert
 * into `memories`.  Idempotent — wipes existing rows for this document_id.
 *
 * Best-effort: failures here never break the upload — they're logged and we
 * move on.  /reindex can re-fire it later.
 */
import { sql } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { ensureMemoriesSchema } from './schema';
import { chunkText, pageForOffset } from './chunker';
import { enrich } from './enrich';

type IndexRow = {
  extracted_text?: string;
  extractedText?: string;
  page_offsets?: string;
  pageOffsets?: string;
};

export async function ingestIntoMemories(input: {
  documentId: number;
  userId: number;
}): Promise<void> {
  try {
    await ensureMemoriesSchema();
    const db = getDb();

    const result = (await db.execute(sql`
      SELECT extracted_text, page_offsets
      FROM document_index
      WHERE document_id = ${input.documentId}
      LIMIT 1
    `)) as unknown as { rows: IndexRow[] };

    const row = (result.rows ?? [])[0];
    if (!row) {
      console.warn(`[memories] no document_index for ${input.documentId}`);
      return;
    }

    const extractedText = row.extracted_text ?? row.extractedText ?? '';
    const pageOffsetsRaw = row.page_offsets ?? row.pageOffsets ?? '[]';
    let pageOffsets: Array<[number, number]> = [];
    try {
      const parsed = JSON.parse(pageOffsetsRaw);
      if (Array.isArray(parsed)) {
        pageOffsets = parsed.map((p: unknown) => {
          const arr = p as [unknown, unknown];
          return [Number(arr[0]), Number(arr[1])];
        });
      }
    } catch {
      /* leave empty */
    }

    // Always wipe stale rows first
    await db.execute(sql`DELETE FROM memories WHERE document_id = ${input.documentId}`);

    if (!extractedText.trim()) return;

    const chunks = chunkText(extractedText);
    if (chunks.length === 0) return;

    const enrichments = await enrich(chunks);

    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      const e = enrichments[i];
      const page = pageOffsets.length > 0 ? pageForOffset(c.start, pageOffsets) : null;
      const entitiesJson = JSON.stringify(e.entities);
      const sourceJson = JSON.stringify({ start: c.start, end: c.end });
      await db.execute(sql`
        INSERT INTO memories
          (document_id, user_id, block_type, text, summary, entities, page, source_meta)
        VALUES
          (${input.documentId}, ${input.userId}, 'paragraph',
           ${c.text}, ${e.summary},
           ${entitiesJson}::jsonb, ${page}, ${sourceJson}::jsonb)
      `);
    }
  } catch (err) {
    console.warn(
      `[memories] ingest failed for doc=${input.documentId}:`,
      err instanceof Error ? err.message : String(err),
    );
  }
}
