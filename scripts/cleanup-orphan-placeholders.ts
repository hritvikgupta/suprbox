/**
 * Deletes orphan document rows left behind when create_document hit a
 * deny / throttle / unfinished-approval path. An orphan is a row with:
 *   - no R2 blob (object_key IS NULL)
 *   - no vault_documents link (never made it into a vault)
 *
 * Safe to run repeatedly. Approvals referencing deleted rows are kept;
 * they're already in a terminal state and the FK is soft.
 */
import { config } from 'dotenv';
config({ path: '.env.local' });
import { neon } from '@neondatabase/serverless';

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL not set');
  const sql = neon(url);

  const orphans = (await sql`
    SELECT d.id, d.user_id, d.name, d.created_at
    FROM documents d
    LEFT JOIN vault_documents vd ON vd.document_id = d.id
    WHERE d.object_key IS NULL
      AND vd.id IS NULL
    ORDER BY d.id
  `) as Array<{ id: number; user_id: number; name: string; created_at: string }>;

  if (orphans.length === 0) {
    console.log('No orphan placeholders found.');
    return;
  }

  console.log(`Found ${orphans.length} orphan placeholder(s):`);
  console.table(orphans);

  const ids = orphans.map((r) => r.id);
  await sql`DELETE FROM documents WHERE id = ANY(${ids}::int[])`;
  console.log(`Deleted ${ids.length} row(s).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
