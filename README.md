<div align="center">

<img src="docs/assets/icon.png" alt="Suprbox" width="88" />

# Suprbox

**Secure document storage for AI agents — vaults an agent can read from, with rules, approvals and an audit trail on every access.**

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue.svg?style=flat-square)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A522-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![Postgres](https://img.shields.io/badge/Postgres-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![S3](https://img.shields.io/badge/S3-569A31?style=flat-square&logo=amazons3&logoColor=white)](https://aws.amazon.com/s3/)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](CONTRIBUTING.md)

[Why Suprbox](#why-suprbox) · [How access works](#how-access-works) · [Quick start](#quick-start) · [Configuration](#configuration) · [Contributing](#contributing)

</div>

---

## Why Suprbox

The moment you give an agent your documents, you inherit a problem that ordinary file storage was never designed for.

A human opening a contract is one person, one intent, one moment you could ask about later. An agent reading the same file is a loop that may fan out to a dozen documents, mix them into a prompt, and send the result somewhere you didn't anticipate. Dropbox and S3 will happily serve every one of those reads. Neither can tell you afterwards **which agent read what, why, or on whose behalf** — and neither gives you a place to say *"that one needs a human to approve it first."*

Suprbox is storage with those questions built in. Documents live in **vaults**. Agents authenticate with their own keys, never a human's session. **Rules** decide what a given agent may reach. Anything sensitive routes through **approvals** before the bytes are released. Every access lands in an **audit** log — including the ones that were denied.

---

## How access works

```mermaid
flowchart LR
    AGENT["Agent<br/>own key, not a user session"] --> AUTH{"Authenticate<br/>agent key"}
    AUTH -->|"unknown"| DENY["Deny"]
    AUTH -->|"known"| RULES{"Rules<br/>may this agent reach this vault?"}
    RULES -->|"no"| DENY
    RULES -->|"needs review"| APPR["Approval<br/>human in the loop"]
    RULES -->|"allowed"| FETCH["Fetch<br/>vault → S3"]
    APPR -->|"granted"| FETCH
    APPR -->|"refused"| DENY
    FETCH --> DOC(["Document content"])
    DENY --> AUDIT[("Audit log<br/>every attempt, allowed or not")]
    FETCH --> AUDIT

    classDef n fill:#F6F8FA,stroke:#C6CDD5,color:#16191D
    classDef h fill:#FDF0EC,stroke:#E14D2A,color:#16191D
    class AGENT,FETCH,DOC,APPR n
    class AUTH,RULES,DENY,AUDIT h
```

Three properties fall out of that shape:

- **Agents are first-class principals.** An agent key is issued, scoped and revoked on its own. Revoking one agent doesn't disturb a teammate, and a leaked agent key isn't a leaked user account.
- **Denials are recorded, not just refusals.** An agent probing for documents it shouldn't have is exactly the signal you want, and it only exists if you log the misses as well as the hits.
- **Approval is a state, not a side channel.** A request that needs review waits in the system with its context attached, instead of turning into a Slack message someone has to reconstruct later.

---

## What's in the app

| | |
|---|---|
| **Vaults** | Containers with their own access policy; documents live in exactly one |
| **Documents** | Upload, parse and store — `.docx` is extracted via mammoth, markdown via gray-matter |
| **Agent keys** | Per-agent credentials, scoped and revocable |
| **Rules** | Which agent may reach which vault, and under what conditions |
| **Approvals** | Human-in-the-loop gate for anything sensitive |
| **Audit** | Every access attempt with actor, target and outcome |
| **Monitor** | Live view of agent activity |
| **SDK** | Client library so an agent integrates in a few lines |

---

## Quick start

**Requirements:** Node ≥ 22, Postgres ([Neon](https://neon.tech) has a free tier) and an S3-compatible bucket.

```bash
git clone https://github.com/hritvikgupta/suprbox.git
cd suprbox
npm install

cp .env.example .env      # DATABASE_URL, S3 credentials
npm run db:push
npm run dev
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
| `OPENROUTER_API_KEY` | | Model access for document understanding |

> [!WARNING]
> Suprbox is the thing standing between your agents and your documents. Its own credentials are the highest-value secret in the system — keep them server-side, rotate agent keys on a schedule, and read the audit log rather than assuming the rules are doing what you think.

---

## Project layout

```
app/
  (app)/          authenticated dashboard
  api/            vaults, documents, agent, agent-keys, rules,
                  approvals, audit, monitor, settings, auth
  _landing/       marketing surface
lib/              storage, parsing, db access
components/       UI
sdk/              client SDK for agents
content/          docs and blog content
```

---

## Roadmap

- [ ] Per-document rules, not just per-vault
- [ ] Time-boxed grants that expire without revocation
- [ ] Redaction on read, so an agent gets the paragraph and not the file
- [ ] Anomaly alerts from audit patterns
- [ ] Bring-your-own-bucket for regulated deployments

---

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

Changes touching **rules, approvals or audit** need a test. Those three are the security boundary; a regression there is silent and only discovered when it matters.

---

## License

[GNU AGPL-3.0](LICENSE) © 2026 Hritvik Gupta.

You may use, modify and self-host Suprbox freely. If you run a modified version **as a network service**, the AGPL requires you to publish your changes under the same license.
