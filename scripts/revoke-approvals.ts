import { config } from 'dotenv';
config({ path: '.env.local' });

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { sql } from 'drizzle-orm';

async function main() {
  const db = drizzle(neon(process.env.DATABASE_URL!));

  const before = await db.execute(sql`
    SELECT id, document_id, operation, status, decided_at
    FROM approvals
    WHERE status = 'approved'
    ORDER BY id
  `);
  console.log(`approved rows BEFORE: ${before.rows.length}`);
  for (const r of before.rows) console.log(' ', r);

  const upd = await db.execute(sql`
    UPDATE approvals
    SET status = 'revoked'
    WHERE status = 'approved'
    RETURNING id, document_id, operation
  `);
  console.log(`\nrevoked ${upd.rows.length} row(s):`);
  for (const r of upd.rows) console.log(' ', r);
}

main().then(() => process.exit(0)).catch((e) => {
  console.error(e);
  process.exit(1);
});
