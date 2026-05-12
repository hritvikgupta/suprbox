# Vault-wide AI query — implementation plan

## Goal

Add a new agent tool `query_vault` that answers natural-language questions across all documents in a vault, returning a synthesized answer with citations. Reuses existing infra; no new database, no vector store.

## Existing stack (do not duplicate)

- **DB:** Neon Postgres via `@neondatabase/serverless` + Drizzle (`DATABASE_URL`)
- **Blob storage:** Cloudflare R2 via `@aws-sdk/client-s3` (`R2_*` env vars, object key `documents/{userId}/{documentId}`)
- **Auth:** agent keys (`agent_keys` table) bound to `userIds[]` and `vaultIds[]`, with scopes
- **Rules engine:** `lib/middleware/with-rule-evaluation.ts` — runs on every agent read
- **Audit:** `writeAuditAndMonitor` — logs every agent action
- **Existing extraction (JS, on upload):**
  - `app/api/documents/route.ts` and `app/api/agent/vaults/[vid]/docs/[id]/route.ts`
  - Calls `indexDocument()` → `extractText()` (pdf-parse/mammoth/xlsx)
  - Writes plain text into `document_index.extracted_text` + page_offsets + PII + sensitivity

## What we're adding

### 1. New tool — `sdk/src/tools.ts`

```ts
{
  name: 'query_vault',
  description: 'Ask a natural-language question and get a synthesized answer drawn from ALL documents in the named vault. Use when you do not know which document holds the answer, or when the answer spans multiple docs. Returns citations — use read_content / read_excerpt on those document_ids to drill in.',
  parameters: {
    type: 'object',
    properties: {
      vault_id: { type: 'integer' },
      question: { type: 'string' },
      top_k:    { type: 'integer', minimum: 1, maximum: 20 },
    },
    required: ['vault_id', 'question'],
  },
}
```

### 2. New SDK method — `sdk/src/client.ts`

```ts
async queryVault(vaultId: number, question: string, topK = 8) {
  const r = await this.request(
    `/api/agent/vaults/${vaultId}/query?q=${encodeURIComponent(question)}&top_k=${topK}`
  );
  // status handling parallels readContent: 200/202/401/403
}
```

### 3. New Next.js route — `app/api/agent/vaults/[vid]/query/route.ts`

Mirrors the auth/rules/audit chain of `read_content`:
- `authenticateAgent(request)`
- `requireScope(key, 'read')` + `requireVault(key, vid)`
- `evaluateForRequest({ userId, vaultId, ... })` — same rules engine
- Server-to-server POST to Python: `POST {PARSER_URL}/vault-query` with header `X-Suprbox-Internal-Token: <shared secret>`, body `{ userId, vaultId, question, topK }`
- `writeAuditAndMonitor` with `action=vault_query`, `file=<cited document names>`
- `buildPolicyHeaders` → `X-Policy-*`
- Return `200 { answer, citations: [...] }` (or `202 pending` if rule requires approval)

### 4. New `memories` table (Neon, in same DB)

```sql
CREATE TABLE memories (
  id           bigserial PRIMARY KEY,
  document_id  integer NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id      integer NOT NULL,
  vault_id     integer NOT NULL,
  block_type   text NOT NULL,
  text         text NOT NULL,
  summary      text,
  entities     jsonb NOT NULL DEFAULT '[]'::jsonb,
  page         integer,
  source_meta  jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at   timestamptz NOT NULL DEFAULT now(),
  fts          tsvector GENERATED ALWAYS AS (
                 setweight(to_tsvector('english', coalesce(summary,'')), 'A') ||
                 setweight(to_tsvector('english', coalesce(text,'')), 'B')
               ) STORED
);

CREATE INDEX memories_fts_idx       ON memories USING gin (fts);
CREATE INDEX memories_entities_idx  ON memories USING gin (entities jsonb_path_ops);
CREATE INDEX memories_vault_idx     ON memories (user_id, vault_id);
CREATE INDEX memories_doc_idx       ON memories (document_id);
```

**No vector column. No embeddings. Pure BM25 + entity jsonb.**

### 5. Python service — `suprbox-parser/` (already scaffolded, needs rewrites)

Two endpoints (internal-only, behind shared token):

#### `POST /ingest`
```
body: { document_id, user_id, vault_id }
1. SELECT extracted_text, page_offsets FROM document_index WHERE document_id = :id
2. Chunk into ~512-token windows
3. Batch enrich via Grok 4.3 (OpenRouter): summary + entities per chunk
4. INSERT INTO memories rows
```
Called from JS `indexDocument()` *after* extraction completes (and from `/reindex`). Membership into vaults happens through existing `vault_documents` table; we duplicate `vault_id` onto each memory for fast filtering. When a doc is added/removed from a vault, we update `vault_id` (or insert/delete memory rows).

#### `POST /vault-query`
```
body: { user_id, vault_id, question, top_k }
1. Extract entities from question (Grok 4.3)
2. Hybrid recall — single SQL:
   BM25 (ts_rank_cd over fts) + entity overlap (jsonb ?| )
   WHERE user_id = :uid AND vault_id = :vid          ← double scoping
   ORDER BY combined score → top 40 candidates
3. Reciprocal Rank Fusion of BM25 rank + entity rank
4. Cohere rerank-4-pro via OpenRouter → top_k
5. Grok 4.3 synthesis with [cite:<memory_id>] markers
6. Parse citations back to {document_id, page, snippet, score}
returns: { answer, citations, trace }
```

### 6. Tear out from the current Python scaffold

- ❌ docker-compose Postgres → use Neon `DATABASE_URL`
- ❌ docker-compose MinIO → use R2 (or skip entirely; we read text from `document_index`)
- ❌ My own `documents` table → use the existing one as FK target
- ❌ `workspace_id uuid` → `user_id int` + `vault_id int`
- ❌ Re-implementing PDF/DOCX/XLSX parsing → not in v1 (use JS extracted text)
- ✅ Keep: chunking, enrichment, hybrid recall, Cohere rerank, synthesis

## Vault scoping — defense in depth

1. **JS gateway** — `requireVault(key, vid)` rejects 403 before Python is called.
2. **Python SQL** — every retrieval includes `WHERE m.user_id = :uid AND m.vault_id = :vid`.

Even if a wrong vault_id leaks through the API call, the index filter physically blocks cross-vault matches.

## Internal call security

- Python service is not exposed publicly. On Fly, only reachable via private network or `flycast`.
- Shared secret `SUPRBOX_INTERNAL_TOKEN` required in `X-Suprbox-Internal-Token` header.
- Both Next.js and Python load it from env.

## Environment additions

- Next.js `.env.local`:
  ```
  PARSER_URL=http://suprbox-parser.internal:8000
  SUPRBOX_INTERNAL_TOKEN=<random>
  ```
- Python `suprbox-parser/.env`:
  ```
  DATABASE_URL=<same Neon URL as Next.js>
  OPENROUTER_API_KEY=...
  LLM_MODEL=x-ai/grok-4.3
  RERANK_MODEL=cohere/rerank-4-pro
  INTERNAL_TOKEN=<same as above>
  ```

## Backfill

After deploy, run a one-off script to ingest every existing document that has a non-empty `document_index.extracted_text`. Just call `POST /ingest` per `document_id`. Idempotent (truncate memories for that doc first).

## Implementation order

1. Rewrite Python scaffold to Neon + integer IDs + no MinIO + ingest from `document_index`.
2. Add SQL migration for `memories` table.
3. Add `query_vault` tool + `queryVault` SDK method.
4. Add Next.js route `/api/agent/vaults/[vid]/query`.
5. Wire `indexDocument()` to call Python `/ingest` after extraction.
6. Backfill script.

## Out of scope for v1 (add later only if needed)

- Async/Celery (v1 is sync; long uploads block — fine for now)
- Docling/Grok-vision parsing upgrade
- PageIndex tree-walk for huge structured PDFs
- Entity-relation edges (typed graph)
- Streaming answer
- Approval workflow specifically for vault queries (use existing rules engine as-is)
