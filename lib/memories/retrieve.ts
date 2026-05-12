/**
 * Vault-scoped hybrid recall: BM25 (Postgres FTS) + entity overlap (jsonb GIN),
 * fused with Reciprocal Rank Fusion.  No vectors.
 *
 * Drizzle's `sql` tag spreads JS arrays as row-constructor tuples — to pass
 * a Postgres array we send arrays as a single jsonb parameter and unwrap
 * inside SQL.
 */
import { sql } from 'drizzle-orm';
import { getDb } from '@/lib/db';

export type Candidate = {
  id: number;
  documentId: number;
  text: string;
  summary: string | null;
  entities: string[];
  page: number | null;
  sourceMeta: Record<string, unknown>;
  filename: string;
  rrfScore: number;
};

const CANDIDATE_LIMIT = 40;

function rrf(...rankedLists: number[][]): Array<[number, number]> {
  const k = 60;
  const scores = new Map<number, number>();
  for (const list of rankedLists) {
    list.forEach((id, rank) => {
      scores.set(id, (scores.get(id) ?? 0) + 1 / (k + rank + 1));
    });
  }
  return [...scores.entries()].sort((a, b) => b[1] - a[1]);
}

type Row = {
  id: number | string;
  document_id?: number;
  documentId?: number;
  text?: string;
  summary?: string | null;
  entities?: unknown;
  page?: number | null;
  source_meta?: unknown;
  sourceMeta?: unknown;
  filename?: string;
};

function buildOrTsquery(question: string, entities: string[]): string {
  const words = new Set<string>();
  const push = (s: string) => {
    for (const w of s.toLowerCase().split(/[^a-z0-9]+/)) {
      if (w.length >= 3) words.add(w);
    }
  };
  push(question);
  for (const e of entities) push(e);
  // ts_query syntax: each term escaped to letters/digits only, joined with |
  return [...words].slice(0, 40).join(' | ');
}

export async function vaultRecall(input: {
  userId: number;
  vaultId: number;
  question: string;
  entities: string[];
}): Promise<Candidate[]> {
  const db = getDb();
  const entsJson = JSON.stringify(input.entities.map((e) => e.toLowerCase()));
  const tsquery = buildOrTsquery(input.question, input.entities);

  const bm25Result = tsquery
    ? ((await db.execute(sql`
        SELECT m.id::int AS id, ts_rank_cd(m.fts, q) AS score
        FROM memories m
        JOIN vault_documents vd ON vd.document_id = m.document_id
                                 AND vd.vault_id = ${input.vaultId},
             to_tsquery('english', ${tsquery}) q
        WHERE m.user_id = ${input.userId}
          AND m.fts @@ q
        ORDER BY score DESC
        LIMIT ${CANDIDATE_LIMIT}
      `)) as unknown as { rows: Row[] })
    : { rows: [] as Row[] };
  const bm25Rows = bm25Result.rows ?? [];

  // Entity overlap: count how many of m.entities also appear in the query
  // entity list.  Both sides come out of jsonb_array_elements_text().
  let entRows: Row[] = [];
  if (input.entities.length > 0) {
    const entResult = (await db.execute(sql`
      SELECT m.id::int AS id,
             (
               SELECT count(*)
               FROM jsonb_array_elements_text(m.entities) e
               WHERE EXISTS (
                 SELECT 1
                 FROM jsonb_array_elements_text(${entsJson}::jsonb) qe
                 WHERE lower(e) = qe
               )
             ) AS score
      FROM memories m
      JOIN vault_documents vd ON vd.document_id = m.document_id
                               AND vd.vault_id = ${input.vaultId}
      WHERE m.user_id = ${input.userId}
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements_text(m.entities) e
          JOIN jsonb_array_elements_text(${entsJson}::jsonb) qe
            ON lower(e) = qe
        )
      ORDER BY score DESC NULLS LAST
      LIMIT ${CANDIDATE_LIMIT}
    `)) as unknown as { rows: Row[] };
    entRows = entResult.rows ?? [];
  }

  const fused = rrf(
    bm25Rows.map((r) => Number(r.id)),
    entRows.map((r) => Number(r.id)),
  );
  const fusedIds = fused.map(([id]) => id);
  if (fusedIds.length === 0) return [];

  const idsJson = JSON.stringify(fusedIds);
  const detailResult = (await db.execute(sql`
    SELECT m.id::int                 AS id,
           m.document_id::int        AS document_id,
           m.text,
           m.summary,
           m.entities                AS entities,
           m.page,
           m.source_meta             AS source_meta,
           d.name                    AS filename
    FROM memories m
    JOIN documents d ON d.id = m.document_id
    JOIN vault_documents vd ON vd.document_id = m.document_id
                             AND vd.vault_id = ${input.vaultId}
    WHERE m.user_id = ${input.userId}
      AND m.id IN (
        SELECT (value)::int FROM jsonb_array_elements_text(${idsJson}::jsonb)
      )
  `)) as unknown as { rows: Row[] };
  const detailRows = detailResult.rows ?? [];

  const byId = new Map<number, Row>();
  for (const r of detailRows) byId.set(Number(r.id), r);

  const out: Candidate[] = [];
  for (const [id, score] of fused) {
    const r = byId.get(id);
    if (!r) continue;
    out.push({
      id,
      documentId: Number(r.document_id ?? r.documentId),
      text: String(r.text ?? ''),
      summary: (r.summary as string | null) ?? null,
      entities: Array.isArray(r.entities) ? (r.entities as string[]) : [],
      page: r.page ?? null,
      sourceMeta:
        (r.source_meta as Record<string, unknown>) ??
        (r.sourceMeta as Record<string, unknown>) ??
        {},
      filename: String(r.filename ?? ''),
      rrfScore: score,
    });
  }
  return out;
}
