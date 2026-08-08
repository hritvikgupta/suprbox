<div align="center">

<img src="docs/assets/hero.jpg" alt="Suprbox — secure your data from autonomous AI agents" width="100%" />

# Suprbox

**Suprbox sits between your documents and any AI agent that wants to read them. Every request is identified, evaluated against your rules, and logged — before a single byte leaves the vault.**

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue.svg?style=flat-square)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A518.18-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![Postgres](https://img.shields.io/badge/Postgres-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![S3](https://img.shields.io/badge/S3-569A31?style=flat-square&logo=amazons3&logoColor=white)](https://aws.amazon.com/s3/)
[![MCP](https://img.shields.io/badge/MCP-000000?style=flat-square&logo=modelcontextprotocol&logoColor=white)](https://modelcontextprotocol.io)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](CONTRIBUTING.md)

[Why Suprbox](#why-suprbox) · [The algorithm](#the-algorithm) · [Using it from an agent](#using-it-from-an-agent) · [Quick start](#quick-start) · [Configuration](#configuration) · [Contributing](#contributing)

</div>

---

## Why Suprbox

The moment you hand an agent your documents, you inherit a problem ordinary storage was never designed for.

A human opening a contract is one person, one intent, one moment you can ask about later. An agent reading the same file is a loop — it may fan out across a dozen documents, blend them into a prompt, and send the result somewhere nobody anticipated. S3 and Dropbox will serve every one of those reads without complaint. Neither can tell you afterwards **which agent read what, on whose behalf, or why**, and neither gives you a place to say *"that one needs a human to sign off first."*

It's worse than a permissions gap, because **agents fail differently to software**. They're non-deterministic: the same input can pass one run and fail the next. Vulnerabilities live in that variance, and fixing the case you saw doesn't protect you from the one you didn't.

So the control can't live in the agent. It has to live in front of the data.

> **Suprbox is a gateway, not a database.** It isn't a vector store, a memory fabric, or a model runtime. Your existing storage stays exactly where it is — Suprbox becomes the single REST surface in front of it.

---

## The algorithm

Every agent read follows the same path.

```mermaid
flowchart LR
    AGENT["Agent<br/>sb_live_xxx.yyy"] --> AUTH{"1 Authenticate<br/>API key → agent identity"}
    AUTH -->|"unknown"| DENY["Deny"]
    AUTH -->|"known"| LEASE["2 Session lease<br/>optional, per vault"]
    LEASE --> POLICY{"3 Load policy<br/>vault + document + operation"}
    POLICY -->|"deny"| DENY
    POLICY -->|"require_approval"| APPR["Approval<br/>human in the loop"]
    POLICY -->|"allow / redact"| SHAPE["4 Shape response<br/>redact · truncate · watermark"]
    APPR -->|"granted"| SHAPE
    APPR -->|"refused"| DENY
    SHAPE --> OUT(["Payload + policy object"])
    DENY --> AUDIT[("5 Audit<br/>every attempt, allowed or not")]
    OUT --> AUDIT

    classDef n fill:#F6F8FA,stroke:#C6CDD5,color:#16191D
    classDef h fill:#FDF0EC,stroke:#E14D2A,color:#16191D
    class AGENT,LEASE,SHAPE,OUT,APPR n
    class AUTH,POLICY,DENY,AUDIT h
```

### 1 — Agents are first-class principals

An agent authenticates with **its own key**, never a borrowed human session. Keys are issued, scoped and revoked per agent — so revoking one doesn't disturb a teammate, and a leaked agent key is not a leaked user account.

### 2 — The capability ladder

This is the part generic storage can't express. "Can this agent access the file?" is the wrong question, because these are not the same request:

| Capability | What the agent gets | Typical policy |
|---|---|---|
| `metadata` | Title, type, size, labels — no content | Usually open |
| `excerpt` | A bounded slice, capped by page range | Open with limits |
| `content` | Full extracted text | Redacted or gated |
| `download` | The original bytes | Rarely, and usually with approval |

An agent that needs to *know a contract exists* should not have to be trusted with *the contract*. Policy is evaluated per rung, so it can allow metadata freely, cap excerpts, redact content, and require a human for the raw file.

### 3 — Rules produce four effects

Rules attach to vaults and are evaluated per request, merging into one decision:

- **`allow`** — release as asked
- **`deny`** — refuse, and record the refusal
- **`redact`** — release with sensitive spans removed
- **`require_approval`** — hold until a human decides

### 4 — Response shaping, not just a yes/no

A `redact` decision doesn't reject the request; it changes the payload. `lib/rules/effects.ts` applies the decision to the document bundle:

- **PII redaction by offset** — findings are located in the extracted text and removed in place, so the surrounding context survives.
- **Page truncation** — content capped to a page range, and the response says so rather than silently shortening.
- **Watermarking** — released text is stamped `Released to {agentId} at {timestamp}`. If content later turns up somewhere it shouldn't, the copy names the agent that received it.

### 5 — The policy object

Every response carries a description of what the gateway did:

```ts
{
  capability:     'content',        // the rung actually served
  appliedRuleIds: [12, 47],         // which rules fired
  redacted:       ['email', 'ssn'], // the categories removed, not a boolean
  watermark:      true,             // released text was stamped
  noRawBytes:     true,             // original file withheld
  noDownload:     false,
}
```

It travels as `x-policy-*` response headers, so the decision rides along with the
payload on every call — including the ones that were downgraded. A request held
for approval comes back as **HTTP 202** with `status: 'pending'`, so an agent can
wait or move on instead of treating it as a failure.

That matters more than it looks. An agent that receives a redacted document but is *told* it was redacted can reason about the gap — flag it, request approval, say "I can't answer that from what I was given." An agent handed silently-truncated text will confidently answer from a hole in the evidence.

### 6 — Audit records misses, not just hits

Every attempt lands in the audit log, **including the ones that were denied**. An agent probing for documents it shouldn't have is precisely the signal you want, and it exists only if you record failures too.

---

## Using it from an agent

The SDK is a typed client, and the same operations ship as **function-call tool schemas** for OpenAI, Claude and MCP — so wiring a vault into an existing agent is a tools array, not an integration.

```ts
import { SuprboxClient } from 'suprbox-sdk';

const client = new SuprboxClient({
  baseUrl: 'https://your-suprbox.example.com',
  apiKey: process.env.AGENTVAULT_KEY!,   // sb_live_xxx.yyy
});

const { vaults }    = await client.listVaults();
const { documents } = await client.listDocuments(vaults[0].id);

const { text, policy } = await client.readContent(vaults[0].id, documents[0].id);

console.log(text);
console.log(policy);   // { capability, redacted, appliedRuleIds, … }
```

Every method targets a vault explicitly — the vault is always in the URL the SDK builds, never inferred.

```ts
import { agentVaultTools } from 'suprbox-sdk';

// OpenAI
const tools = agentVaultTools.map((t) => ({ type: 'function', function: t }));

// Claude
const tools = agentVaultTools.map((t) => ({
  name: t.name,
  description: t.description,
  input_schema: t.parameters,
}));
```

Full client surface: `listVaults`, `openSession`, `listDocuments`, `readMetadata`, `readExcerpt`, `readContent`, `download`, `queryVault`, `createDocument`, `writeDocument`, `deleteDocument`, `checkApproval`.

A runnable example lives in [`agent-demo/`](agent-demo) — it walks the ladder and prints the `policy` object after each call, so you can watch exactly which rules fired.


---

## What's in the app

| | |
|---|---|
| **Vaults** | Containers with their own policy; every document lives in exactly one |
| **Documents** | Upload, extract and store — `.docx` via mammoth, markdown via gray-matter |
| **Agent keys** | Per-agent credentials, scoped and revocable |
| **Rules** | Catalog, evaluation, merge and effects — the policy engine |
| **Approvals** | Human-in-the-loop gate, persisted with its context |
| **Audit** | Every attempt with actor, target, decision and outcome |
| **Monitor** | Live view of agent activity |
| **Sessions** | Optional per-vault leases |
| **SDK** | Typed client plus tool schemas for OpenAI / Claude / MCP |

---

## Quick start

**Requirements:** Node ≥ 18.18 (Next.js 15), Postgres ([Neon](https://neon.tech) has a free tier) and an S3-compatible bucket.

```bash
git clone https://github.com/hritvikgupta/suprbox.git
cd suprbox
npm install

cp .env.example .env      # DATABASE_URL + S3 credentials
npm run db:push
npm run dev               # http://localhost:3000
```

Then try it as an agent would:

```bash
cd sdk && npm install && npm run build
cd ../agent-demo && npm install
AGENTVAULT_URL=http://localhost:3000 AGENTVAULT_KEY=sb_live_xxx.yyy npm start
```

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run build` / `start` | Production build and serve |
| `npm run db:generate` / `db:migrate` / `db:push` | Drizzle migrations |
| `npm run db:studio` | Drizzle Studio |
| `npm run lint` | ESLint |

---

## Configuration

| Variable | Required | Purpose |
|---|:--:|---|
| `DATABASE_URL` | ✅ | Postgres connection string |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | ✅ | S3 credentials for document storage |
| `S3_BUCKET` / `AWS_REGION` | ✅ | Bucket and region |
| `OPENROUTER_API_KEY` | | Model access for vault query and document understanding |

> [!WARNING]
> Suprbox is the thing standing between your agents and your documents, which makes its own credentials the highest-value secret you hold. Keep them server-side, rotate agent keys on a schedule, and **read the audit log** rather than assuming the rules do what you think they do.

---

## Project layout

```
app/
  (app)/            authenticated dashboard
  api/              vaults · documents · agent · agent-keys · rules ·
                    approvals · audit · monitor · metadata · settings · auth
  _landing/         marketing surface
lib/
  rules/            catalog · evaluate · merge · effects · describe · labels
  approvals/        approval records
  documents/        extraction and page offsets
  vault-agent/      prompt + tools for the in-app vault agent
  auth/  db/  api/  middleware/  utils/  validation/
sdk/                suprbox-sdk — typed client + tool schemas
agent-demo/         runnable end-to-end example
content/            docs and blog
```

The policy engine is the part worth reading first: [`lib/rules/evaluate.ts`](lib/rules/evaluate.ts) decides, [`lib/rules/merge.ts`](lib/rules/merge.ts) resolves conflicts between rules, and [`lib/rules/effects.ts`](lib/rules/effects.ts) turns the decision into an actual payload.

---

## Roadmap

- [ ] Per-document rules, not just per-vault
- [ ] Time-boxed grants that expire without an explicit revoke
- [ ] Semantic redaction — release the paragraph, withhold the file
- [ ] Anomaly alerts derived from audit patterns
- [ ] Bring-your-own-bucket for regulated deployments
- [ ] Publish `suprbox-sdk` to npm

---

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

**Rules, approvals and audit are the security boundary.** Any change there needs a test: a regression in that code is silent, and you only find out when it matters.

---

## License

[GNU AGPL-3.0](LICENSE) © 2026 Hritvik Gupta.

You may use, modify and self-host Suprbox freely. If you run a modified version **as a network service**, the AGPL requires you to publish your changes under the same license.
