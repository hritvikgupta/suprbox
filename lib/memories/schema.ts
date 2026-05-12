/**
 * Bootstrap the `memories` table on first use.  Idempotent — runs CREATE
 * TABLE IF NOT EXISTS + indexes.  Cached so we only hit the DB once per
 * process.
 *
 * No vector column.  Vault scoping happens by JOINing `vault_documents`
 * at query time.
 */
import { sql } from 'drizzle-orm';
import { getDb } from '@/lib/db';

let ready: Promise<void> | null = null;

export async function ensureMemoriesSchema(): Promise<void> {
  if (ready) return ready;
  ready = (async () => {
    const db = getDb();
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS memories (
        id           bigserial PRIMARY KEY,
        document_id  integer NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        user_id      integer NOT NULL,
        block_type   text NOT NULL DEFAULT 'paragraph',
        text         text NOT NULL,
        summary      text,
        entities     jsonb NOT NULL DEFAULT '[]'::jsonb,
        page         integer,
        source_meta  jsonb NOT NULL DEFAULT '{}'::jsonb,
        created_at   timestamptz NOT NULL DEFAULT now(),
        fts          tsvector GENERATED ALWAYS AS (
                       setweight(to_tsvector('english', coalesce(summary,'')), 'A') ||
                       setweight(to_tsvector('english', coalesce(text,'')),    'B')
                     ) STORED
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS memories_fts_idx      ON memories USING gin (fts)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS memories_entities_idx ON memories USING gin (entities jsonb_path_ops)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS memories_user_idx     ON memories (user_id)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS memories_doc_idx      ON memories (document_id)`);
  })().catch((err) => {
    ready = null; // let next call retry
    throw err;
  });
  return ready;
}
