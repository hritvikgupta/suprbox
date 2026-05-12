/**
 * One-off backfill: for every document that has a `document_index` row but
 * no `memories` rows yet, run the in-process ingest.
 *
 * Usage:  node --env-file=.env.local scripts/backfill-memories.mjs
 */
import { config } from 'dotenv';
config({ path: '.env.local' });

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { sql } from 'drizzle-orm';

// Use tsx-style import; this file is .mjs so it can't import TS directly.
// Spawn a small bootstrap that requires the compiled TS via tsx — or import
// dynamically using a JS shim.  For simplicity we duplicate the SQL+LLM
// calls inline using the same env.
//
// (Easier path: just call POST /reindex from the app side per docId.  But
// /reindex requires a logged-in session.  So we run the ingest in-process
// using a tiny copy of the pipeline.)
//
// Below: directly invoke the lib/memories module via a tsx subprocess.

import { spawnSync } from 'node:child_process';

const dbConn = neon(process.env.DATABASE_URL);
const db = drizzle(dbConn);

const toIngest = await db.execute(sql`
  SELECT d.id::int AS document_id, d.user_id::int AS user_id, d.name
  FROM documents d
  WHERE EXISTS (SELECT 1 FROM document_index di WHERE di.document_id = d.id)
    AND NOT EXISTS (SELECT 1 FROM memories m WHERE m.document_id = d.id)
`);

const targets = toIngest.rows ?? toIngest;
if (targets.length === 0) {
  console.log('Nothing to backfill.');
  process.exit(0);
}

console.log(`Backfilling ${targets.length} document(s):`);
for (const t of targets) {
  console.log(`  - [${t.document_id}] ${t.name} (user=${t.user_id})`);
}

const script = `
import { ingestIntoMemories } from './lib/memories/ingest';
const targets = ${JSON.stringify(targets)};
for (const t of targets) {
  process.stdout.write(\`  ingesting doc=\${t.document_id}... \`);
  await ingestIntoMemories({ documentId: t.document_id, userId: t.user_id });
  process.stdout.write('done\\n');
}
`;
const r = spawnSync('npx', ['tsx', '--env-file=.env.local', '-e', script], {
  stdio: 'inherit',
  env: process.env,
});
process.exit(r.status ?? 0);
