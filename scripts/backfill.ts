import { config } from 'dotenv';
config({ path: '.env.local' });

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { sql } from 'drizzle-orm';
import { ingestIntoMemories } from '../lib/memories/ingest';

async function main() {
  const db = drizzle(neon(process.env.DATABASE_URL!));
  const r = await db.execute(sql`
    SELECT d.id::int AS document_id, d.user_id::int AS user_id, d.name
    FROM documents d
    WHERE EXISTS (SELECT 1 FROM document_index di WHERE di.document_id = d.id)
      AND NOT EXISTS (SELECT 1 FROM memories m WHERE m.document_id = d.id)
  `);
  const rows = (r as unknown as { rows: Array<{ document_id: number; user_id: number; name: string }> }).rows;
  if (!rows || rows.length === 0) {
    console.log('Nothing to backfill.');
    return;
  }
  for (const t of rows) {
    process.stdout.write(`  ingesting [${t.document_id}] ${t.name} ... `);
    await ingestIntoMemories({ documentId: t.document_id, userId: t.user_id });
    process.stdout.write('done\n');
  }
}

main().then(() => process.exit(0)).catch((e) => {
  console.error(e);
  process.exit(1);
});
