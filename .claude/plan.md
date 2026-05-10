# Suprbox — Implementation Plan

> The single source of truth for what we're building and the order to build it in.
> Every change must be traceable to a section here. If a request doesn't fit, update the plan first, then implement.

---

## Product thesis

**Box for AI agents.** Customers upload raw documents into vaults. AI agents access those documents only through a controlled gateway. The platform owner defines policy (the rule library) that decides what each agent can read, copy, edit, or delete — at the granularity of capabilities, not just allow/deny.

We are **not** a vector DB. We store raw documents and enforce policy at request time on real file IDs. This is a deliberate design center because per-request enforcement is deterministic and auditable; chunk-level enforcement on a vector store is not.

---

## Three-layer enforcement model

Every agent request passes through three gates in order. They are intentionally separate.

```
[ scoped API key ]  →  [ server-only tools ]  →  [ rule evaluator ]
   identity + vault       no raw HTTP surface       per-call policy
```

1. **Scoped API key** — identifies the agent and binds it to vault(s) and coarse scopes (`read`, `write`, `delete`).
2. **Server-only tools** — the only API surface is a small set of tool-shaped endpoints (read_metadata, read_content, read_excerpt, write, delete, search, list). No "raw bytes" endpoint exists unless explicitly granted by capability rules. Exposed as REST + MCP server + function-call JSON schema; the SDK is convenience, the server is the gate.
3. **Rule evaluator** — runs on every tool call. Loads vault rules + library rules attached to the vault, evaluates against `RuleContext`, merges decisions (most-restrictive wins), applies effects (deny / hold for approval / redact / truncate / watermark / strip bytes / set lease).

---

## Rule library

Nine categories. Each has its own builder panel UI and its own runtime effect. Stored in the existing `rules` table with type-specific data in `config` JSON.

| Category | Runtime effect when matched |
|---|---|
| Classification | deny / require_approval / allow_audit / allow_alert based on document sensitivity or tags |
| Data detector | redact_then_allow (strip PII from response) / require_approval / deny / block_alert |
| Path scope | block or allow-only on glob |
| Edit & delete | deny / require_approval / block_alert on write/edit/delete/export operations |
| Rate limit | throttle or deny when reads/hour exceeded, per-agent or per-API-key |
| Time window | deny outside approved hours |
| Read scope | metadata / content / excerpt(maxPages) returned to agent |
| Copy & download | noDownload + noRawBytes + watermark flags applied to response |
| Session TTL | agent lease expires after N seconds; further reads must re-acquire |

Conflict resolution: `deny > require_approval > redact_then_allow > enforce_capability > allow`. Capability rules merge by most-restrictive: smaller `maxPages` wins, shorter `ttlSeconds` wins, OR of boolean flags for copy-protection.

Library rules (`vaultId IS NULL`) are attached to vaults via the existing `sourceRuleId` clone path in `POST /api/rules`. UI for attaching is not yet wired (see Phase 3).

---

## Document analysis pipeline

Two stages. Heavy work runs once at upload; reads are fast and deterministic.

### Stage A — at upload
1. Store raw file (sqlite blob for v1, swap to S3 later).
2. Extract text per filetype: PDF (pdf-parse), DOCX (mammoth), XLSX (xlsx), TXT/MD as-is.
3. Run detectors on extracted text:
   - Regex first: SSN, credit card, phone, email, IBAN.
   - NER for names/addresses via Microsoft Presidio (later phase).
   - Secrets via trufflehog patterns (later phase).
   - Optional LLM pass for `inferred_sensitivity` (later phase).
4. Persist a `document_index` row: extracted_text, page_offsets, detected_data with offsets, inferred_sensitivity, inferred_tags.

### Stage B — at read time
1. Load `document_index` (precomputed; no detectors rerun).
2. Build `RuleContext` from it.
3. Evaluate rules → decision.
4. Apply effects: redact by offset replacement, slice by page_offsets, watermark, strip bytes.
5. Return shaped response with `X-Policy-*` headers and `policy_applied` JSON.

Manual user-set sensitivity overrides inferred sensitivity.

---

## API surface for agents

All under `/api/agent/*`. These are the only endpoints agents ever call.

```
POST   /api/agent/sessions                  → open lease, returns session_id + expires_at
GET    /api/agent/vaults/:vid/docs          → list (metadata only)
GET    /api/agent/vaults/:vid/search?q=     → metadata search
GET    /api/agent/docs/:id                  → read_content  (capability-gated)
GET    /api/agent/docs/:id/excerpt          → read_excerpt
GET    /api/agent/docs/:id/download         → raw bytes     (only if no copy-protection)
POST   /api/agent/docs/:id                  → write
DELETE /api/agent/docs/:id                  → delete
```

Auth: `Authorization: Bearer sb_live_<keyId>.<secret>`. Middleware splits, looks up `agent_keys` row, verifies `argon2(secret)` against stored hash.

Response always includes:
- `X-Policy-Capability`, `X-Policy-Watermark`, `X-Policy-No-Raw-Bytes`, `X-Policy-Redacted`, `X-Lease-Expires-At`, `X-Rules-Applied`
- Body has `policy_applied: { capability, redacted, watermark, ... }` so the agent can reason about what it received.

---

## Agent key model

New table (additive to existing `permissions`):

```
agent_keys
  id                pk
  user_id           owner
  agent_name        human label
  key_id            "sb_live_xxx"          public, in headers
  key_secret_hash   argon2 of secret       only hash stored
  vault_ids         JSON [12,18,22]        scoped vaults
  scopes            JSON ["read","write"]  coarse capability bands
  rate_per_hour     int (default 1000)
  expires_at        timestamp (nullable)
  revoked_at        timestamp (nullable)
  last_used_at      timestamp
  created_at        timestamp
```

Issuance: user clicks "New agent key" on a vault → server generates `keyId` + `secret`, stores hash only, returns full `sb_live_xxx.yyy` **once**.

Scope is the first gate, *before* the rule evaluator runs. A `["read"]`-only key cannot reach the write handler at all.

---

## Code organization (must follow on every change)

The codebase uses Next.js App Router (route handlers under `app/api`) but the **business logic, schema, and middleware live outside the route files** so they can be tested and reused. Route handlers are thin: they parse the request, call into `lib/`, and shape the response.

### Folder layout

```
suprbox-app/
├── app/
│   ├── (app)/                      ← authenticated UI pages
│   │   ├── rules/                    page.tsx + client.tsx + new/{page,client}.tsx
│   │   ├── vaults/                   …
│   │   └── …
│   └── api/
│       ├── agent/                  ← agent-facing gateway (Phase 4+)
│       │   ├── docs/[id]/route.ts
│       │   ├── docs/[id]/excerpt/route.ts
│       │   ├── docs/[id]/download/route.ts
│       │   ├── sessions/route.ts
│       │   └── vaults/[vid]/docs/route.ts
│       ├── rules/route.ts          ← admin/UI APIs (already exists)
│       ├── vaults/                 …
│       └── …
│
├── lib/                            ← all business logic; never import from app/
│   ├── db/
│   │   ├── schema.ts                 single source of truth for ALL drizzle tables
│   │   ├── index.ts                  getDb() singleton
│   │   └── seed.ts                   (move seed logic here, not in app/api/seed)
│   │
│   ├── auth/
│   │   ├── session.ts                user-session helpers (existing)
│   │   ├── agent-keys.ts             issue / verify / revoke agent_keys
│   │   └── scopes.ts                 scope-set helpers (`hasScope`, `requireScope`)
│   │
│   ├── middleware/                 ← composable handlers, NOT Next middleware.ts
│   │   ├── with-user.ts              wraps a route with authenticated user
│   │   ├── with-agent-key.ts         wraps a route with verified agent key
│   │   ├── with-rule-evaluation.ts   loads rules, runs evaluator, attaches Decision to ctx
│   │   ├── with-rate-limit.ts        rate-limit gate (per agent / per key)
│   │   └── with-audit.ts             writes audit_logs + monitor_events on response
│   │
│   ├── rules/
│   │   ├── evaluate.ts               core evaluator (existing, will extend)
│   │   ├── merge.ts                  most-restrictive merger across multiple matches
│   │   ├── effects.ts                applies decision to a payload (redact/slice/watermark)
│   │   ├── types.ts                  RuleType, Operator, Action, Severity, Decision, RuleContext
│   │   └── catalog.ts                template definitions shared by /rules/new UI + API
│   │
│   ├── documents/
│   │   ├── extract.ts                pdf/docx/xlsx/txt → text + page_offsets
│   │   ├── detectors/
│   │   │   ├── regex.ts                SSN, CC, phone, email, IBAN
│   │   │   ├── presidio.ts             NER (Phase 8)
│   │   │   └── secrets.ts              trufflehog patterns (Phase 8)
│   │   ├── index-doc.ts              orchestrates extract + detectors → document_index row
│   │   └── storage.ts                read/write the raw blob (sqlite blob now, S3 later)
│   │
│   ├── api/                        ← REST shape helpers (response builders)
│   │   ├── responses.ts              ok / denied / pending / throttled / lease-expired
│   │   ├── headers.ts                X-Policy-* header serializer
│   │   └── errors.ts                 typed error → status mapping
│   │
│   ├── validation/                 ← input parsers, one file per resource
│   │   ├── rules.ts                  zod schemas for POST /api/rules
│   │   ├── agent-keys.ts             …
│   │   └── documents.ts              …
│   │
│   └── utils/
│       ├── glob.ts                   globToRegex (move from evaluate.ts)
│       ├── time.ts                   isOutsideWindow, lease helpers
│       ├── pii.ts                    redaction by offset
│       └── ids.ts                    key id / session id generators
│
├── components/                     ← shared React components (UI atoms, layout)
│   ├── Layout.tsx
│   └── …
│
├── types/                          ← cross-cutting TS types and component-prop types
│   ├── rules.ts                      RuleType / Operator / Action mirrored from lib/rules/types
│   ├── api.ts                        AgentApiResponse, PolicyApplied, etc.
│   └── ui.ts                         shared component prop types (e.g. ChipProps, FieldShellProps)
│
├── scripts/                        ← one-shot tasks (seed, migrate, backfill)
└── drizzle.config.ts
```

### Where each kind of code lives

- **All drizzle tables** → `lib/db/schema.ts`. Every new table is added here. Never define a table inline in a route file.
- **All route handlers** → `app/api/**/route.ts`. They MUST be thin: parse, call `lib/`, return. No SQL, no rule evaluation logic, no detector code in route files.
- **Middleware-shaped helpers** → `lib/middleware/with-*.ts`. They are higher-order functions, not Next.js `middleware.ts`. Compose them at the top of a route handler:
  ```ts
  export const GET = withAgentKey(
    withRuleEvaluation('read.content',
      withAudit(async (req, ctx) => { … })
    )
  );
  ```
- **Rule logic** → `lib/rules/`. Evaluator, merger, effects, types. Both the API and the `/rules/new` UI import the catalog from here so they can never drift.
- **Document processing** → `lib/documents/`. Extraction, detectors, indexing, storage. Routes call `indexDocument(file)` and never touch parsers directly.
- **Validation (zod)** → `lib/validation/`. One file per resource. Routes call `parseCreateRule(body)` instead of doing field-by-field `readEnum` calls.
- **Cross-cutting types and prop types** → `types/`. Component prop types that are reused (e.g. `ChipGroupProps`, `FieldShellProps`, `RuleBuilderPanelProps`) live here so the same shape is imported everywhere. Don't re-declare prop types in each `client.tsx`.
- **Utils** → `lib/utils/`. Pure functions only. Anything that touches db / fs / network goes in its domain folder, not here.

### Conventions

- **No business logic in route files.** A `route.ts` is allowed to: parse JSON, call zod, call one or two `lib/` functions, build a response. That's it.
- **No table definitions outside `lib/db/schema.ts`.**
- **No prop type duplication across `.tsx` files.** If two components share a prop shape, hoist it to `types/ui.ts`.
- **Rule catalog is shared.** The 9 templates the builder UI shows must come from `lib/rules/catalog.ts`, imported by both `app/(app)/rules/new/client.tsx` and `app/api/rules/route.ts`. The labels, default values, and allowed actions per type are defined once.
- **Imports use `@/` alias** for everything outside `app/`. No `../../../lib/...`.
- **One responsibility per file.** A file named `evaluate.ts` only evaluates. Effect application goes in `effects.ts`. Don't co-locate.
- **Drizzle migrations live in `scripts/` or via drizzle-kit, never edited by route code.**

### Refactor backlog (one-time cleanup before Phase 2)

Before any new feature ships, do these:
- [x] Move `globToRegex`, `isOutsideWindow` out of `lib/rules/evaluate.ts` into `lib/utils/glob.ts` and `lib/utils/time.ts`.
- [x] Extract the 9 rule templates from `app/(app)/rules/new/client.tsx` into `lib/rules/catalog.ts`. Builder UI and API enum sets both import from there now.
- [x] Move the `readEnum`, `readText`, `actionLabel`, `fieldLabel`, `operatorLabel` helpers out of `app/api/rules/route.ts` into `lib/rules/labels.ts` + `lib/validation/rules.ts` (`parseCreateRulePayload`).
- [x] Move the seed logic from `app/api/seed/route.ts` into `lib/db/seed.ts`; the route just calls it.
- [x] Hoist shared prop types (`ChipGroupProps`, `RadioRowProps`, `FieldShellProps`, `ScopePickerProps`, `CapabilityPanelProps`, etc.) into `types/ui.ts`.
- [x] Hoist live description + policy-expression formatting into `lib/rules/describe.ts` so UI live-preview and API fallback share the same source.

This refactor is not optional — it's the foundation Phase 2+ depends on. Phase 2 introduces `lib/documents/` and Phase 4 introduces `lib/middleware/`, both of which assume the structure above.

---

## Build order (phased)

Each phase is shippable on its own. Don't start a phase until the previous one is wired and tested in the running app.

### Phase 1 — Rule library polish (DONE)
- [x] 9 capability-shaped categories on `/rules/new` with distinct right-panel UIs.
- [x] API enums extended (`ruleTypes`, `operators`, `actions`, `conditionFields`).
- [x] List page renders new icons + friendly labels.
- [x] Independent left/right scroll on the builder.
- [x] Edit / pause / delete actions on `/rules` list (PATCH/DELETE `/api/rules/[id]`).
- [x] Library → vault attach UI (`AttachPanel` calls `POST /api/rules` with `sourceRuleId` per chosen vault).
- [x] Builder reused for edit at `/rules/[id]/edit`; init state derived from existing rule + parsed config.

### Phase 2 — Document upload + analysis (DONE)
- [x] Added `document_blobs` and `document_index` tables (auto-created on first db init, no manual migration).
- [x] Upload endpoint at `POST /api/documents`: stores file in `document_blobs`, runs extractor + regex detectors, writes `document_index`, infers sensitivity, updates `documents.tag` automatically.
- [x] Extractor handles text/markdown/json/csv/yaml/xml/html natively. PDFs/Office files are stored as bytes; their index has empty `extractedText` until Phase 8 plugs in real parsers.
- [x] Regex detectors: SSN, credit card (with Luhn), email, phone, IBAN, generic API key, AWS access key. All findings stored with offset+page for deterministic redaction at read time.
- [x] Re-indexing happens automatically on agent `POST /api/agent/docs/:id` (write).
- [x] `inferSensitivity` maps detector hits → Internal / Confidential / Restricted, which classification rules can match.

### Phase 3 — Agent key issuance (DONE)
- [x] `agent_keys` table.
- [x] `lib/auth/agent-keys.ts`: `issueAgentKey`, `verifyAgentKey` (HMAC-SHA256 over secret keyed by keyId, timing-safe compare), `revokeAgentKey`. Stores only the hash; full key shown once at issuance.
- [x] `lib/auth/scopes.ts`: scope helpers (`read`, `write`, `delete`, `admin`).
- [x] `POST /api/agent-keys` issues, `GET` lists, `DELETE /api/agent-keys/[id]` revokes.
- [x] UI at `/agent-keys`: list + create form + reveal-once banner with copy button + revoke action; sidebar link added.

### Phase 4 — Agent gateway endpoints + evaluator (DONE)
- [x] `lib/rules/merge.ts`: `mergeDecisions(rules, ctx)` produces a single `MergedDecision { outcome, capabilities, reasons, appliedRuleIds }`. Most-restrictive merge: `metadata < excerpt < content`, min `maxPages`, min `ttlSeconds`, OR of copy-protection booleans.
- [x] `lib/rules/effects.ts`: `applyDecisionToContent` slices by pages, redacts by offset, applies watermark.
- [x] `lib/middleware/`: `with-agent-key` (auth + scope + vault gates), `with-rule-evaluation` (loads rules + index, builds `RuleContext`, calls merger), `with-document` (resolves document + vault + session header), `with-audit` (writes `audit_logs` + `monitor_events`, bumps `rules.hits`).
- [x] `lib/api/responses.ts` + `headers.ts`: `denied`, `pending`, `throttled`, `leaseExpired`, `ok`, `okText`, `okBinary`. `X-Policy-Capability`, `X-Policy-Watermark`, `X-Policy-Redacted`, `X-Lease-Expires-At`, `X-Rules-Applied` headers.
- [x] Routes: `GET /api/agent/vaults/[vid]/docs`, `GET /api/agent/docs/[id]`, `GET /api/agent/docs/[id]/excerpt`, `GET /api/agent/docs/[id]/download`, `POST /api/agent/docs/[id]` (write+reindex), `DELETE /api/agent/docs/[id]`.
- [x] Evaluator already merges vault rules + library rules attached to that vault (the AttachPanel clones into the same table, so they appear naturally).

### Phase 5 — Sessions + leases (DONE)
- [x] `agent_sessions` table.
- [x] `POST /api/agent/sessions` issues a lease keyed by agentKey + vault, returns `sessionId` + `expiresAt`.
- [x] Resolver in `with-document` reads `X-Session-Id` and verifies expiry.
- [x] If `merged.capabilities.leaseSeconds` is set and no valid session is presented, response is `401 lease_expired`.
- [x] All non-error responses include `X-Lease-Expires-At` when a session is active.

### Phase 6 — SDK + MCP server (DONE)
- [x] TS SDK at `lib/sdk/client.ts` (`SuprboxClient`): `openSession`, `listDocuments`, `readMetadata`, `readContent`, `readExcerpt`, `download`, `writeDocument`, `deleteDocument`, `checkApproval`. Each method returns `{ ..., policy }` parsed from response headers.
- [x] Function-call JSON schemas at `lib/sdk/tools.ts` (`agentVaultTools`) for OpenAI-style tool registration.
- [x] MCP server at `scripts/mcp-server.ts`: pure-Node JSON-RPC over stdio (no external MCP SDK dep). Speaks the 2024-11-05 protocol, advertises the tools from `lib/sdk/tools.ts`, proxies each call through `SuprboxClient`. Configurable via `AGENTVAULT_URL` + `AGENTVAULT_KEY` envs. Spawn with `npx tsx scripts/mcp-server.ts`.

### Phase 7 — Approval workflows (DONE — notifications out-of-product)
- [x] `approvals` table (snapshot, status, reviewer, decision, reason).
- [x] When rule action = `require_approval`, route creates an `approvals` row and returns `202 + approvalId`.
- [x] Agent polls `GET /api/agent/approvals/[id]`.
- [x] Reviewer endpoints: `GET /api/approvals` lists, `PATCH /api/approvals/[id]` decides.
- [x] UI at `/approvals` for reviewers; sidebar link added.
- [x] Auto-resume: when an approval has been approved within the last 10 minutes for the same `(agentKeyId, documentId, operation)` triple, the evaluator downgrades the next request from `require_approval` to `allow` and tags the bypass in the decision reasons.
- [ ] Email/Slack notification on new pending approval. Out of product scope — a downstream consumer of `audit_logs` / `monitor_events` can wire this.

### Phase 8 — Detector upgrades (DONE except parser deps)
- [x] Detector registry at `lib/documents/detectors/index.ts`: `runAllDetectors(text, pageOffsets)` runs every registered detector in parallel, dedupes findings by `(type, offset, len)`. Adding a new detector is one file + one entry.
- [x] Expanded secret detection at `lib/documents/detectors/secrets.ts`: AWS access + secret keys, GitHub PAT (classic + fine-grained), Slack tokens, Stripe keys, OpenAI/Anthropic keys, GCP service accounts, JWTs, PEM private keys.
- [x] Microsoft Presidio adapter at `lib/documents/detectors/presidio.ts`: HTTP-only, env-gated by `PRESIDIO_URL`. No-ops if unset.
- [x] LLM sensitivity classifier at `lib/documents/detectors/llm-classifier.ts`: env-gated by `ANTHROPIC_API_KEY`, calls Claude Haiku, parses JSON response, only escalates sensitivity (never lowers regex-detected level).
- [x] Re-index endpoint at `POST /api/documents/[id]/reindex` and bulk script at `scripts/reindex-all.ts` for when detectors are upgraded.
- [x] PDF / DOCX / XLSX native text extraction wired into `lib/documents/extract.ts` via `pdf-parse`, `mammoth`, `xlsx`. Each parser is wrapped in try/catch — malformed files fall back to the `supported: false` path so indexing still completes. PDFs use form-feed page splits where present; DOCX/XLSX synthesize 3000-char chunks. pdf-parse is required from `pdf-parse/lib/pdf-parse.js` to skip its on-import self-test fixture read. Smoke-tested on an in-memory XLSX (SSN/Email findings at correct offsets) before removal of the smoke script.

---

## Things explicitly out of scope (don't build these)

- Vector DB / embeddings / RAG. We are not that product.
- "Open the file directly" public endpoints. There is no raw-bytes route except `/download`, and that is gated by copy-protection rules.
- Bypassing the SDK as a security measure. The SDK is convenience; the server is the gate. Don't add SDK-side enforcement that the server doesn't also enforce.
- Per-chunk policy. Policy is per-document. If the customer needs sub-document control, do it via excerpt/page-cap, not by chunking.

---

## Invariants to preserve

1. **Capability rules merge by most-restrictive.** Never OR them into a more permissive output.
2. **Server enforces, SDK convenes.** Any capability decision must be made server-side based on rules + scopes, never trusted from the client.
3. **Scope gate runs before rule evaluator.** A revoked or out-of-scope key never reaches the evaluator.
4. **Every decision writes audit + monitor events.** No silent allows or denies.
5. **Detectors run at upload, not at read.** Read paths consult the precomputed index only.
6. **Library rules are templates by default.** Attaching to a vault clones via `sourceRuleId`. Edits to the template do not propagate (we picked model A from the earlier design discussion). Revisit only if customers explicitly ask for shared/linked rules.

---

## Open questions to resolve before Phase 4

- Library rule attachment model: confirm A (clone) is acceptable long-term, or migrate to B (link via `vault_rules` join table) before we accumulate cloned data.
- Storage backend for raw files: sqlite blob is fine for dev; pick S3 vs disk before any real customer.
- Approval routing: who is the reviewer? Vault owner only, or a configurable list?
