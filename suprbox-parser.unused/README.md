# suprbox-parser  (parked / unused)

This Python sidecar was the initial design. **It is no longer wired in.**
The same vault-query pipeline now runs **in-process inside Next.js** —
see `lib/memories/` in the parent project.

| Python file | TypeScript replacement |
| --- | --- |
| `app/pipeline/chunker.py`     | `lib/memories/chunker.ts` |
| `app/pipeline/llm.py`         | `lib/memories/llm.ts` |
| `app/pipeline/enrich.py`      | `lib/memories/enrich.ts` |
| `app/pipeline/retrieve.py`    | `lib/memories/retrieve.ts` |
| `app/pipeline/rerank.py`      | `lib/memories/rerank.ts` |
| `app/pipeline/synthesize.py`  | `lib/memories/synthesize.ts` |
| `app/routes/ingest.py`        | `lib/memories/ingest.ts` |
| `app/routes/query.py`         | `lib/memories/query.ts` |

Resurrect this only if you decide to add **heavy parsing libs that have no
JS equivalent** (docling for layout-aware PDFs, paddleocr, table-transformer,
local reranker models, etc).

Workflow to revive:

1. `mv suprbox-parser.unused suprbox-parser`
2. Re-add `PARSER_URL` + `SUPRBOX_INTERNAL_TOKEN` to Next.js `.env.local`.
3. Change `lib/memories/ingest.ts` and `lib/memories/query.ts` to POST to Python instead of running locally.
4. Add a `fly.toml` for the Python app and deploy alongside.
