'use client';

import React, { useEffect, useMemo, useState, useRef } from 'react';
import './docs.css';

// ─── Page registry ───────────────────────────────────────────────
type PageId =
  | 'introduction'
  | 'quickstart'
  | 'auth'
  | 'concepts'
  | 'sdk-client'
  | 'sdk-vaults'
  | 'sdk-documents'
  | 'sdk-read'
  | 'sdk-download'
  | 'sdk-write'
  | 'sdk-sessions'
  | 'sdk-approvals'
  | 'policy-headers'
  | 'errors'
  | 'rules-cookbook'
  | 'faq';

type NavPage = {
  id: PageId;
  label: string;
  group: string;
  status?: 'live' | 'testing' | 'draft';
  summary: string;
  sections: { id: string; label: string }[];
};

const PAGES: NavPage[] = [
  {
    id: 'introduction',
    label: 'Introduction',
    group: 'Getting started',
    status: 'live',
    summary: 'What Suprbox is, when you need it, how the SDK fits in.',
    sections: [
      { id: 'what-is', label: 'What is Suprbox?' },
      { id: 'gateway', label: 'It is a gateway, not a database' },
      { id: 'pieces', label: 'The pieces' },
      { id: 'sdk-fit', label: 'How the SDK fits in' },
    ],
  },
  {
    id: 'quickstart',
    label: 'Quick start',
    group: 'Getting started',
    status: 'live',
    summary: 'From zero to a logged agent read in five minutes.',
    sections: [
      { id: 'install', label: '1. Install the SDK' },
      { id: 'key', label: '2. Issue an agent key' },
      { id: 'instantiate', label: '3. Instantiate the client' },
      { id: 'first-call', label: '4. Make your first call' },
      { id: 'inspect', label: '5. Inspect what happened' },
    ],
  },
  {
    id: 'auth',
    label: 'Authentication',
    group: 'Getting started',
    status: 'live',
    summary: 'API keys, scopes, vault binding.',
    sections: [
      { id: 'key-format', label: 'Key format' },
      { id: 'scopes', label: 'Scopes' },
      { id: 'vault-binding', label: 'Vault binding' },
      { id: 'rotation', label: 'Rotation & revocation' },
    ],
  },
  {
    id: 'concepts',
    label: 'Core concepts',
    group: 'Concepts',
    status: 'live',
    summary: 'Vaults, documents, rules, approvals, audit.',
    sections: [
      { id: 'vaults', label: 'Vaults' },
      { id: 'documents', label: 'Documents' },
      { id: 'rules', label: 'Rules & priority' },
      { id: 'approvals', label: 'Approvals' },
      { id: 'audit', label: 'Audit log' },
      { id: 'sessions', label: 'Sessions & leases' },
    ],
  },
  {
    id: 'sdk-client',
    label: 'SuprboxClient',
    group: 'SDK reference',
    status: 'live',
    summary: 'Constructor, options, and request internals.',
    sections: [
      { id: 'constructor', label: 'Constructor' },
      { id: 'options', label: 'Options' },
      { id: 'fetch-injection', label: 'Custom fetch' },
      { id: 'session-id', label: 'Session id' },
    ],
  },
  {
    id: 'sdk-vaults',
    label: 'Vaults',
    group: 'SDK reference',
    status: 'live',
    summary: 'listVaults() — discover what your key can reach.',
    sections: [
      { id: 'list-vaults', label: 'listVaults()' },
      { id: 'vault-summary', label: 'VaultSummary' },
    ],
  },
  {
    id: 'sdk-documents',
    label: 'Documents',
    group: 'SDK reference',
    status: 'live',
    summary: 'listDocuments() — enumerate documents in a vault.',
    sections: [
      { id: 'list-documents', label: 'listDocuments(vaultId)' },
      { id: 'doc-summary', label: 'DocSummary' },
    ],
  },
  {
    id: 'sdk-read',
    label: 'Reading documents',
    group: 'SDK reference',
    status: 'live',
    summary: 'readMetadata, readContent, readExcerpt.',
    sections: [
      { id: 'read-metadata', label: 'readMetadata()' },
      { id: 'read-content', label: 'readContent()' },
      { id: 'read-excerpt', label: 'readExcerpt()' },
      { id: 'read-statuses', label: 'Possible statuses' },
    ],
  },
  {
    id: 'sdk-download',
    label: 'Downloading',
    group: 'SDK reference',
    status: 'live',
    summary: 'download() — original bytes, subject to copy & download rules.',
    sections: [
      { id: 'download', label: 'download(vaultId, docId)' },
      { id: 'download-blocked', label: 'When download is blocked' },
    ],
  },
  {
    id: 'sdk-write',
    label: 'Writing & deleting',
    group: 'SDK reference',
    status: 'testing',
    summary: 'writeDocument, deleteDocument.',
    sections: [
      { id: 'write', label: 'writeDocument()' },
      { id: 'delete', label: 'deleteDocument()' },
    ],
  },
  {
    id: 'sdk-sessions',
    label: 'Sessions',
    group: 'SDK reference',
    status: 'live',
    summary: 'openSession() — short-lived per-vault leases.',
    sections: [
      { id: 'open-session', label: 'openSession()' },
      { id: 'ttl-cap', label: 'TTL capping' },
    ],
  },
  {
    id: 'sdk-approvals',
    label: 'Approvals',
    group: 'SDK reference',
    status: 'live',
    summary: 'checkApproval() — poll a pending decision.',
    sections: [
      { id: 'check-approval', label: 'checkApproval(approvalId)' },
      { id: 'approval-flow', label: 'Approval flow' },
    ],
  },
  {
    id: 'policy-headers',
    label: 'Policy headers',
    group: 'Reference',
    status: 'live',
    summary: 'Every response carries X-Policy-* headers. Read them.',
    sections: [
      { id: 'headers-list', label: 'Headers' },
      { id: 'policy-applied', label: 'PolicyApplied' },
    ],
  },
  {
    id: 'errors',
    label: 'Errors & retries',
    group: 'Reference',
    status: 'live',
    summary: 'Status codes, exception messages, retry strategy.',
    sections: [
      { id: 'thrown', label: 'Thrown errors' },
      { id: 'http-codes', label: 'HTTP status codes' },
      { id: 'retry', label: 'Retry strategy' },
    ],
  },
  {
    id: 'rules-cookbook',
    label: 'Rules cookbook',
    group: 'Recipes',
    status: 'live',
    summary: 'Common rule recipes you can copy-paste.',
    sections: [
      { id: 'classification', label: 'Classification' },
      { id: 'time-window', label: 'Time window' },
      { id: 'rate-limit', label: 'Rate limit' },
      { id: 'read-scope', label: 'Read scope' },
      { id: 'copy-protection', label: 'Copy & download' },
      { id: 'session-ttl', label: 'Session TTL' },
    ],
  },
  {
    id: 'faq',
    label: 'FAQ',
    group: 'Help',
    status: 'live',
    summary: 'Common questions about hosting, encryption, pricing.',
    sections: [
      { id: 'self-host', label: 'Can I self-host?' },
      { id: 'encryption', label: 'How is data encrypted?' },
      { id: 'pricing', label: 'When does paid pricing start?' },
    ],
  },
];

// ─── Tiny syntax highlighter ─────────────────────────────────────
function highlight(code: string, lang: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let key = 0;
  const lc = lang.toLowerCase();

  if (lc === 'shell' || lc === 'bash' || lc === 'env') {
    code.split('\n').forEach((line, i, arr) => {
      const isComment = /^\s*#/.test(line);
      out.push(<span key={key++} className={isComment ? 'tk-c' : undefined}>{line}</span>);
      if (i < arr.length - 1) out.push('\n');
    });
    return out;
  }
  if (lc === 'http') {
    code.split('\n').forEach((line, i, arr) => {
      const m = line.match(/^(\S+)(\s+)(.*)$/);
      if (m) {
        out.push(<span key={key++} className="tk-k">{m[1]}</span>);
        out.push(m[2]);
        out.push(<span key={key++} className="tk-s">{m[3]}</span>);
      } else {
        out.push(line);
      }
      if (i < arr.length - 1) out.push('\n');
    });
    return out;
  }
  if (lc === 'json') {
    const tokenRe = /(\/\/[^\n]*|"[^"]*"|true|false|null|-?\d+(?:\.\d+)?|[{}[\],:]+|\s+)/g;
    let m: RegExpExecArray | null;
    let last = 0;
    while ((m = tokenRe.exec(code)) !== null) {
      if (m.index > last) out.push(code.slice(last, m.index));
      const tok = m[0];
      let cls;
      if (/^\/\//.test(tok)) cls = 'tk-c';
      else if (/^"/.test(tok)) cls = 'tk-s';
      else if (/^(true|false|null)$/.test(tok)) cls = 'tk-k';
      else if (/^-?\d/.test(tok)) cls = 'tk-n';
      out.push(cls ? <span key={key++} className={cls}>{tok}</span> : tok);
      last = tokenRe.lastIndex;
    }
    if (last < code.length) out.push(code.slice(last));
    return out;
  }

  const keywords =
    /^(import|export|default|from|const|let|var|function|return|if|else|interface|extends|type|async|await|true|false|null|undefined|new|class|as|void|typeof|in|of|for|while|try|catch|throw)$/;
  const types = /^(string|number|boolean|Promise|Array|Record|Partial|ReactNode|HTMLElement|unknown|any|Uint8Array)$/;
  const tokenRe =
    /(\/\/[^\n]*|`[^`]*`|"[^"]*"|'[^']*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b|[{}()[\]<>;,.:!?=+\-*/&|]+|\s+)/g;

  let m: RegExpExecArray | null;
  let last = 0;
  while ((m = tokenRe.exec(code)) !== null) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const tok = m[0];
    let cls;
    if (/^\/\//.test(tok)) cls = 'tk-c';
    else if (/^[`"']/.test(tok)) cls = 'tk-s';
    else if (/^\d/.test(tok)) cls = 'tk-n';
    else if (keywords.test(tok)) cls = 'tk-k';
    else if (types.test(tok)) cls = 'tk-t';
    else if (/^[A-Z]/.test(tok)) cls = 'tk-t';
    else if (/^[a-z_$]/.test(tok) && code[tokenRe.lastIndex] === '(') cls = 'tk-fn';
    out.push(cls ? <span key={key++} className={cls}>{tok}</span> : tok);
    last = tokenRe.lastIndex;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}

function CopyIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  );
}

function CodeBlock({ lang, file, code }: { lang: string; file?: string; code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="code-wrap">
      <div className="code-head">
        <span className="lang">{lang}</span>
        {file && <span className="file">{file}</span>}
        <button
          className="copy"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1200);
            } catch {
              /* ignore */
            }
          }}
        >
          <CopyIcon />
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre>
        <code>{highlight(code, lang)}</code>
      </pre>
    </div>
  );
}

function Callout({ tone = 'tip', title, children }: { tone?: 'tip' | 'warn'; title?: string; children: React.ReactNode }) {
  return (
    <div className={`callout ${tone}`}>
      <svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
        {tone === 'warn' ? (
          <>
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </>
        ) : (
          <>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </>
        )}
      </svg>
      <div>
        {title && <p><strong>{title}</strong></p>}
        <p>{children}</p>
      </div>
    </div>
  );
}

function PageHead({ title, sub, version = '1.0', date = '2026.05' }: { title: string; sub: string; version?: string; date?: string }) {
  return (
    <div className="page-head">
      <div>
        <h1 className="page-title">{title}</h1>
        <p className="page-sub">{sub}</p>
      </div>
      <div className="page-meta">
        <div>suprbox-sdk</div>
        <div className="id">v{version} · {date}</div>
      </div>
    </div>
  );
}

function Anchor({ id }: { id: string }) {
  return <span className="anchor">#{id}</span>;
}

// ─── Page contents ──────────────────────────────────────────────

function IntroductionPage() {
  return (
    <>
      <PageHead title="Introduction" sub="Suprbox is the door between your documents and any AI agent that wants to read them. The SDK is the client-side runtime your agent calls to make every request go through that door." />
      <div className="status-row">
        <span className="pill live"><span className="dot" />Stable</span>
        <span className="pill"><span className="dot" />SDK <span className="mono">v1.0</span></span>
        <span className="pill"><span className="dot" />Self-hostable</span>
      </div>

      <h2 id="what-is">What is Suprbox?<Anchor id="what-is" /></h2>
      <p>Suprbox is a Next.js application that sits between your documents and any AI agent that needs to read them. You upload documents into <strong>vaults</strong>, attach <strong>rules</strong> to those vaults, and hand each agent a scoped <strong>API key</strong>. The agent calls Suprbox — never your file system or object store directly — and Suprbox decides what comes back.</p>
      <p>Every request is identified, evaluated against your rules, and recorded in an audit log before a single byte leaves the vault.</p>

      <h2 id="gateway">It is a gateway, not a database<Anchor id="gateway" /></h2>
      <p>Suprbox is not a vector store, not a memory fabric, and not a model runtime. It does one thing well: it <em>governs</em> read access to documents. Your existing storage stays where it is; the SDK gives you a single REST surface in front of it that:</p>
      <ul className="bullets">
        <li>Authenticates the agent via API key.</li>
        <li>Optionally attaches a per-vault session lease.</li>
        <li>Loads policy for the vault + document + operation.</li>
        <li>Returns the requested payload (metadata, excerpt, full content, or original bytes), redacted or capped per policy.</li>
        <li>Writes an audit row regardless of outcome.</li>
      </ul>

      <h2 id="pieces">The pieces<Anchor id="pieces" /></h2>
      <div className="card-grid">
        <a className="card">
          <div className="card-icon">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" /></svg>
          </div>
          <div className="card-title">Vaults</div>
          <div className="card-desc">Encrypted folders of documents with their own keys and rules.</div>
        </a>
        <a className="card">
          <div className="card-icon">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="16" r="1" /><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
          </div>
          <div className="card-title">Agent keys</div>
          <div className="card-desc">Long-lived bearer credentials with scopes and vault bindings.</div>
        </a>
        <a className="card">
          <div className="card-icon">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M3 12h12M3 18h18" /></svg>
          </div>
          <div className="card-title">Rules</div>
          <div className="card-desc">Composable policies: classification, time, rate, scope, content, copy, TTL.</div>
        </a>
        <a className="card">
          <div className="card-icon">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
          </div>
          <div className="card-title">Approvals</div>
          <div className="card-desc">Human-in-the-loop queue for any rule that says <code>require_approval</code>.</div>
        </a>
      </div>

      <h2 id="sdk-fit">How the SDK fits in<Anchor id="sdk-fit" /></h2>
      <p>The <code>suprbox-sdk</code> package is a thin TypeScript client. It serializes your call into the right HTTP shape, attaches the bearer token and any session id, parses the response, and surfaces the <code>X-Policy-*</code> headers as a typed <code>policy</code> object on every response.</p>
      <p>It runs anywhere <code>fetch</code> exists — Node 18+, modern browsers, edge runtimes — and ships as a single ES module with no runtime dependencies.</p>
    </>
  );
}

function QuickStartPage() {
  return (
    <>
      <PageHead title="Quick start" sub="Five steps from zero to a logged agent read against a real vault." />

      <h2 id="install">1. Install the SDK<Anchor id="install" /></h2>
      <CodeBlock lang="shell" code={`npm install suprbox-sdk`} />

      <h2 id="key">2. Issue an agent key<Anchor id="key" /></h2>
      <p>Sign in, open <code>/agent-keys</code>, and click <strong>New key</strong>. Set:</p>
      <ul className="bullets">
        <li><strong>Agent name</strong> — any string, used in audit rows.</li>
        <li><strong>Vaults</strong> — pick one or more vaults this key can reach.</li>
        <li><strong>Scopes</strong> — usually <code>read</code> and <code>list</code>.</li>
        <li><strong>Rate per hour</strong> — optional cap on this key.</li>
      </ul>
      <p>Copy the secret <strong>once</strong>. It begins with <code>sb_live_</code> and is shown only at creation.</p>

      <h2 id="instantiate">3. Instantiate the client<Anchor id="instantiate" /></h2>
      <CodeBlock
        lang="ts"
        file="agent.ts"
        code={`import { SuprboxClient } from 'suprbox-sdk';

const client = new SuprboxClient({
  baseUrl: process.env.SUPRBOX_URL ?? 'http://localhost:3000',
  apiKey:  process.env.SUPRBOX_KEY!,   // sb_live_...
});`}
      />

      <h2 id="first-call">4. Make your first call<Anchor id="first-call" /></h2>
      <CodeBlock
        lang="ts"
        file="agent.ts"
        code={`const { vaults } = await client.listVaults();
const vaultId = vaults[0].id;

const { documents } = await client.listDocuments(vaultId);
const docId = documents[0].id;

const result = await client.readContent(vaultId, docId);

if (result.status === 'ok') {
  console.log(result.text.slice(0, 200));
} else if (result.status === 'pending') {
  console.log('approval needed:', result.body.approvalId);
}`}
      />

      <h2 id="inspect">5. Inspect what happened<Anchor id="inspect" /></h2>
      <p>Every response from a read carries a <code>policy</code> object derived from the <code>X-Policy-*</code> headers. Use it to know whether the response was capped, watermarked, redacted, or which rules fired.</p>
      <CodeBlock
        lang="ts"
        code={`console.log(result.policy);
// → {
//     capability:    'excerpt',
//     appliedRuleIds:[12, 17],
//     redacted:      ['SSN'],
//     watermark:     true,
//     noDownload:    true,
//   }`}
      />

      <Callout tone="tip" title="Where to next">
        Read <code>SDK reference / SuprboxClient</code> for the full constructor and option list, then dive into the per-method pages.
      </Callout>
    </>
  );
}

function AuthPage() {
  return (
    <>
      <PageHead title="Authentication" sub="Every request carries a long-lived bearer token. Suprbox validates it, looks up the bound vaults and scopes, and rejects anything else." />

      <h2 id="key-format">Key format<Anchor id="key-format" /></h2>
      <p>Keys look like:</p>
      <CodeBlock lang="text" code={`sb_live_4da1e665f67b9ea6c2731af3...`} />
      <p>The prefix <code>sb_live_</code> identifies a production key. The full secret is shown only once at creation; Suprbox stores a salted hash and the visible <code>keyId</code> portion in <code>agent_keys</code>.</p>

      <h2 id="scopes">Scopes<Anchor id="scopes" /></h2>
      <p>Scopes are coarse-grained permissions:</p>
      <table className="props-table">
        <thead>
          <tr><th>Scope</th><th>Allows</th></tr>
        </thead>
        <tbody>
          <tr><td className="name">list</td><td className="desc">listVaults, listDocuments</td></tr>
          <tr><td className="name">read</td><td className="desc">readMetadata, readContent, readExcerpt, download</td></tr>
          <tr><td className="name">write</td><td className="desc">writeDocument (gated by Edit & delete rule)</td></tr>
          <tr><td className="name">delete</td><td className="desc">deleteDocument (gated by Edit & delete rule)</td></tr>
        </tbody>
      </table>

      <h2 id="vault-binding">Vault binding<Anchor id="vault-binding" /></h2>
      <p>Each key carries a <code>vaultIds</code> list. Calls that target a vault outside this list return <code>403 vault_forbidden</code>. The list is enforced server-side in <code>vaultPermitted()</code>; the SDK never decides.</p>

      <h2 id="rotation">Rotation & revocation<Anchor id="rotation" /></h2>
      <p>Revoke a key from <code>/agent-keys</code> → <strong>Revoke</strong>. The next request returns <code>401 invalid_key</code>. Active sessions for the revoked key are not invalidated automatically — open a fresh key, swap it in, then revoke.</p>

      <Callout tone="warn" title="Never embed keys in client code">
        Treat <code>sb_live_</code> keys like database passwords. Use a server-side proxy or environment variables.
      </Callout>
    </>
  );
}

function ConceptsPage() {
  return (
    <>
      <PageHead title="Core concepts" sub="Five primitives. Everything else is a combination of them." />

      <h2 id="vaults">Vaults<Anchor id="vaults" /></h2>
      <p>A vault is a logical, encrypted folder. Documents inside share an encryption key, the rules attached to that vault, and the keys that can reach them. Move a document between vaults and its policy moves with it.</p>

      <h2 id="documents">Documents<Anchor id="documents" /></h2>
      <p>A document carries:</p>
      <ul className="bullets">
        <li><strong>name</strong>, <strong>size</strong>, <strong>modified</strong> — basic metadata.</li>
        <li><strong>sensitivity</strong> — a string from your tier list (e.g. <code>Confidential</code>, <code>Restricted</code>).</li>
        <li><strong>tags</strong> — free-form tag chips you can match in rules.</li>
        <li>Extracted text + page offsets, used by content-keyword and excerpt rules.</li>
        <li>Detected data (PII, secrets) for the data-detector rule.</li>
      </ul>

      <h2 id="rules">Rules & priority<Anchor id="rules" /></h2>
      <p>Each rule is a condition + an action. The evaluator merges all matching rules into a single <code>MergedDecision</code> with a final outcome by priority:</p>
      <CodeBlock lang="text" code={`deny  >  require_approval  >  throttle  >  enforce_capability  >  allow`} />
      <p>Rule types available today:</p>
      <table className="props-table">
        <thead><tr><th>Type</th><th>Field</th><th>Common action</th></tr></thead>
        <tbody>
          <tr><td className="name">classification</td><td className="type">document.sensitivity</td><td className="desc">require_approval / deny</td></tr>
          <tr><td className="name">data-detector</td><td className="type">document.detectedData</td><td className="desc">redact_then_allow</td></tr>
          <tr><td className="name">path-pattern</td><td className="type">document.content</td><td className="desc">deny / require_approval</td></tr>
          <tr><td className="name">operation</td><td className="type">request.operation</td><td className="desc">block_alert</td></tr>
          <tr><td className="name">rate-limit</td><td className="type">request.count</td><td className="desc">throttle</td></tr>
          <tr><td className="name">time-window</td><td className="type">request.time</td><td className="desc">deny</td></tr>
          <tr><td className="name">read-scope</td><td className="type">request.scope</td><td className="desc">enforce_capability</td></tr>
          <tr><td className="name">copy-protection</td><td className="type">request.scope</td><td className="desc">enforce_capability</td></tr>
          <tr><td className="name">session-ttl</td><td className="type">session lease</td><td className="desc">enforce_lease</td></tr>
        </tbody>
      </table>

      <h2 id="approvals">Approvals<Anchor id="approvals" /></h2>
      <p>When a rule fires <code>require_approval</code>, the call returns <code>202</code> with a <code>pending</code> envelope and an <code>approvalId</code>. A human visits <code>/approvals</code>, decides, and the next agent call within the configured bypass window succeeds.</p>

      <h2 id="audit">Audit log<Anchor id="audit" /></h2>
      <p>Every request — allowed, denied, throttled, or pending — writes a row in <code>audit_logs</code> and a stream event in <code>monitor_events</code>. Each row records the agent name, the document, the operation (<code>read.metadata</code>, <code>read.content</code>, <code>read.excerpt</code>, <code>download</code>, etc.), the outcome, and the rules that fired.</p>

      <h2 id="sessions">Sessions & leases<Anchor id="sessions" /></h2>
      <p>A session is a short-lived per-vault lease. If a Session-TTL rule is attached to the vault, the granted TTL is the minimum of what you asked for and the rule&apos;s cap. Once a session lease expires, calls return <code>401 lease_expired</code> until you open a new session.</p>
    </>
  );
}

function SdkClientPage() {
  return (
    <>
      <PageHead title="SuprboxClient" sub="The constructor. Every other method hangs off the client instance." />

      <h2 id="constructor">Constructor<Anchor id="constructor" /></h2>
      <CodeBlock
        lang="ts"
        code={`import { SuprboxClient } from 'suprbox-sdk';

const client = new SuprboxClient({
  baseUrl: 'https://your.suprbox.app',
  apiKey:  'sb_live_...',
  sessionId: undefined,        // optional, opens via openSession()
  fetchImpl: undefined,        // optional, defaults to global fetch
});`}
      />

      <h2 id="options">Options<Anchor id="options" /></h2>
      <table className="props-table">
        <thead>
          <tr><th>Property</th><th>Type</th><th>Description</th></tr>
        </thead>
        <tbody>
          <tr>
            <td className="name">baseUrl<span className="req">required</span></td>
            <td className="type">string</td>
            <td className="desc">Origin of the Suprbox deployment, e.g. <code>https://av.example.com</code>. Trailing slash is stripped.</td>
          </tr>
          <tr>
            <td className="name">apiKey<span className="req">required</span></td>
            <td className="type">string</td>
            <td className="desc">The full <code>sb_live_...</code> bearer token. Sent as <code>Authorization: Bearer ...</code>.</td>
          </tr>
          <tr>
            <td className="name">sessionId</td>
            <td className="type">string</td>
            <td className="desc">Optional pre-existing session id. Usually you call <code>openSession()</code> instead.</td>
          </tr>
          <tr>
            <td className="name">fetchImpl</td>
            <td className="type">typeof fetch</td>
            <td className="desc">Inject a custom fetch (e.g. with retries, mocking). <span className="default">default: global fetch</span></td>
          </tr>
        </tbody>
      </table>

      <h2 id="fetch-injection">Custom fetch<Anchor id="fetch-injection" /></h2>
      <p>Need to add timeouts, retries, or mock the network in tests? Pass <code>fetchImpl</code>:</p>
      <CodeBlock
        lang="ts"
        code={`const client = new SuprboxClient({
  baseUrl, apiKey,
  fetchImpl: async (input, init) => {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 10_000);
    try {
      return await fetch(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(t);
    }
  },
});`}
      />

      <h2 id="session-id">Session id<Anchor id="session-id" /></h2>
      <p>When you call <code>openSession()</code>, the returned <code>sessionId</code> is stored on the client and sent as <code>X-Session-Id</code> on every subsequent request. Construct the client with a pre-existing id only if you are restoring state across processes.</p>
    </>
  );
}

function SdkVaultsPage() {
  return (
    <>
      <PageHead title="Vaults" sub="Discover what vaults this key can reach." />

      <h2 id="list-vaults">listVaults()<Anchor id="list-vaults" /></h2>
      <p>Returns the agent identity and a list of vaults bound to the current key.</p>
      <CodeBlock
        lang="ts"
        code={`const { agent, vaults } = await client.listVaults();
console.log(agent.name, agent.scopes);
for (const v of vaults) console.log(v.id, v.name);`}
      />
      <p><strong>Throws</strong> <code>Error('list_vaults_failed: STATUS')</code> on any non-2xx response.</p>

      <h2 id="vault-summary">VaultSummary<Anchor id="vault-summary" /></h2>
      <CodeBlock
        lang="ts"
        code={`type VaultSummary = {
  id:          number;
  name:        string;
  description: string;
};`}
      />
    </>
  );
}

function SdkDocumentsPage() {
  return (
    <>
      <PageHead title="Documents" sub="Enumerate documents in a vault." />

      <h2 id="list-documents">listDocuments(vaultId)<Anchor id="list-documents" /></h2>
      <CodeBlock
        lang="ts"
        code={`const { vault, documents } = await client.listDocuments(12);

for (const d of documents) {
  console.log(d.id, d.name, d.sensitivity, d.tags);
}`}
      />
      <p><strong>Throws</strong> <code>Error('list_documents_failed: STATUS')</code> on any non-2xx. Returns 403 if the key is not bound to <code>vaultId</code>.</p>

      <h2 id="doc-summary">DocSummary<Anchor id="doc-summary" /></h2>
      <CodeBlock
        lang="ts"
        code={`type DocSummary = {
  id:          number;
  name:        string;
  tag:         string;       // legacy short tag
  sensitivity?:string;       // user-set tier (Internal | Confidential | Restricted | …)
  tags?:       string[];     // free-form chips
  size:        string;       // human-readable
  modified:    string;       // ISO date
};`}
      />
    </>
  );
}

function SdkReadPage() {
  return (
    <>
      <PageHead title="Reading documents" sub="Three tiers of read: metadata, excerpt, full content. Each is a separate operation, separately auditable, separately gated by rules." />

      <h2 id="read-metadata">readMetadata()<Anchor id="read-metadata" /></h2>
      <p>Returns the document&apos;s metadata only — no body, no extracted text. Always cheap. Always logged. Sends <code>X-Suprbox-Op: read.metadata</code>.</p>
      <CodeBlock
        lang="ts"
        code={`const r = await client.readMetadata(vaultId, docId);

if (r.status === 'ok') {
  // r.body: { id, name, sensitivity, tags, size, modified, ... }
  console.log(r.body);
} else if (r.status === 'pending') {
  console.log('approval', r.body.approvalId);
}`}
      />

      <h2 id="read-content">readContent()<Anchor id="read-content" /></h2>
      <p>Returns the extracted text content of the document. Sends <code>X-Suprbox-Op: read.content</code>. Subject to:</p>
      <ul className="bullets">
        <li>Classification rules (deny / require approval).</li>
        <li>Read-scope rules (downgraded to metadata or excerpt automatically).</li>
        <li>Data-detector rules (redacted before return).</li>
        <li>Rate-limit rules (throttled).</li>
      </ul>
      <CodeBlock
        lang="ts"
        code={`const r = await client.readContent(vaultId, docId);

switch (r.status) {
  case 'ok':
    console.log(r.text);
    break;
  case 'pending':
    console.log('approval id:', r.body.approvalId);
    break;
}`}
      />

      <h2 id="read-excerpt">readExcerpt()<Anchor id="read-excerpt" /></h2>
      <p>Returns at most <code>maxPages</code> pages of extracted text. If a Read-scope rule sets a stricter cap, the smaller of the two wins.</p>
      <CodeBlock
        lang="ts"
        code={`const r = await client.readExcerpt(vaultId, docId, /* maxPages */ 2);

if (r.status === 'ok') {
  console.log('pages returned:', r.policy.capability);
  console.log(r.text);
}`}
      />

      <h2 id="read-statuses">Possible statuses<Anchor id="read-statuses" /></h2>
      <table className="props-table">
        <thead>
          <tr><th>Status</th><th>HTTP</th><th>Meaning</th></tr>
        </thead>
        <tbody>
          <tr><td className="name">ok</td><td className="type">200</td><td className="desc">Allowed. Body or text included.</td></tr>
          <tr><td className="name">pending</td><td className="type">202</td><td className="desc">Approval required. <code>body.approvalId</code> present.</td></tr>
          <tr>
            <td className="name">throws Error('denied')</td>
            <td className="type">403</td>
            <td className="desc">Denied by rule. Inspect <code>X-Policy-Reasons</code> header.</td>
          </tr>
          <tr>
            <td className="name">throws Error('lease_expired')</td>
            <td className="type">401</td>
            <td className="desc">Session-TTL rule expired the session. Open a new one.</td>
          </tr>
        </tbody>
      </table>

      <Callout tone="tip" title="read.metadata vs read.content">
        These are distinct operations on the same document. A rule can allow metadata and deny content — for example, the agent learns the document exists, its sensitivity, and its tags, but cannot retrieve the body.
      </Callout>
    </>
  );
}

function SdkDownloadPage() {
  return (
    <>
      <PageHead title="Downloading" sub="Return the original bytes plus mime type. Subject to copy & download rules." />

      <h2 id="download">download(vaultId, docId)<Anchor id="download" /></h2>
      <CodeBlock
        lang="ts"
        code={`const r = await client.download(vaultId, docId);

if (r.status === 'ok') {
  console.log(r.mimeType, r.bytes.length);
  await fs.writeFile('./out.bin', r.bytes);
} else if (r.status === 'pending') {
  console.log('approval id:', r.body.approvalId);
}`}
      />

      <h2 id="download-blocked">When download is blocked<Anchor id="download-blocked" /></h2>
      <p>If the vault has a <strong>Copy & download</strong> rule with <code>noDownload: true</code>, every <code>download()</code> call returns 403 with the message:</p>
      <CodeBlock lang="json" code={`{
  "error":   "denied",
  "message": "Download blocked by Copy & download policy."
}`} />
      <p>Read-scope rules also short-circuit downloads — if the merged decision sets <code>capabilities.read</code> to <code>metadata</code> or <code>excerpt</code>, the download endpoint denies with an explanatory message and the SDK throws <code>Error('denied')</code>.</p>
    </>
  );
}

function SdkWritePage() {
  return (
    <>
      <PageHead title="Writing & deleting" sub="Mutating operations are gated by the Edit & delete rule. Most agents never use these." />

      <h2 id="write">writeDocument()<Anchor id="write" /></h2>
      <CodeBlock
        lang="ts"
        code={`await client.writeDocument(vaultId, docId, 'new body text', 'text/plain');`}
      />
      <p>Subject to the <strong>Edit & delete</strong> rule. The default policy is <code>require_approval</code> on any write.</p>

      <h2 id="delete">deleteDocument()<Anchor id="delete" /></h2>
      <CodeBlock lang="ts" code={`await client.deleteDocument(vaultId, docId);`} />

      <Callout tone="warn" title="Use sparingly">
        Most agent integrations are read-only. Wire up write/delete only when you genuinely need an agent to mutate the vault, and pair it with a strong Edit & delete rule.
      </Callout>
    </>
  );
}

function SdkSessionsPage() {
  return (
    <>
      <PageHead title="Sessions" sub="Open a per-vault session before reads. Required when a Session-TTL rule is in play." />

      <h2 id="open-session">openSession()<Anchor id="open-session" /></h2>
      <CodeBlock
        lang="ts"
        code={`const s = await client.openSession({
  vaultId,
  ttlSeconds: 900,
});

console.log(s.sessionId);            // stored on the client; sent as X-Session-Id
console.log(s.expiresAt);            // ISO date
console.log(s.requestedTtlSeconds);  // 900
console.log(s.grantedTtlSeconds);    // could be smaller if a TTL rule capped it
console.log(s.cappedByRuleSeconds);  // null if not capped`}
      />

      <h2 id="ttl-cap">TTL capping<Anchor id="ttl-cap" /></h2>
      <p>If the vault has one or more Session-TTL rules attached, the granted TTL is the minimum of:</p>
      <ul className="bullets">
        <li>What you requested in <code>ttlSeconds</code>.</li>
        <li>The smallest <code>ttlSeconds</code> across all active Session-TTL rules on that vault.</li>
      </ul>
      <p>Once the session expires, every read returns 401 <code>lease_expired</code>. Open a fresh session and retry.</p>
    </>
  );
}

function SdkApprovalsPage() {
  return (
    <>
      <PageHead title="Approvals" sub="Poll the status of a pending approval." />

      <h2 id="check-approval">checkApproval(approvalId)<Anchor id="check-approval" /></h2>
      <CodeBlock
        lang="ts"
        code={`const status = await client.checkApproval(318);
// → { id: 318, status: 'pending' | 'approved' | 'denied', decidedAt, reason }`}
      />

      <h2 id="approval-flow">Approval flow<Anchor id="approval-flow" /></h2>
      <ol className="bullets">
        <li>Agent calls <code>readContent</code> → returns <code>{`{ status: 'pending', body: { approvalId: 318 } }`}</code>.</li>
        <li>A human visits <code>/approvals</code>, approves or denies #318.</li>
        <li>Agent retries the same <code>readContent</code> call.</li>
        <li>If approved <em>and</em> still inside the bypass window, the call returns <code>ok</code>. Otherwise it pends again or denies.</li>
      </ol>

      <Callout tone="tip" title="Don&apos;t poll forever">
        If a human never decides, the approval row stays pending. Build a sensible timeout into your agent loop — back off after a few minutes and surface the situation to the user.
      </Callout>
    </>
  );
}

function PolicyHeadersPage() {
  return (
    <>
      <PageHead title="Policy headers" sub="Every successful response carries X-Policy-* headers describing what the rule engine did. The SDK parses these into a typed PolicyApplied object." />

      <h2 id="headers-list">Headers<Anchor id="headers-list" /></h2>
      <table className="props-table">
        <thead><tr><th>Header</th><th>Maps to</th><th>Description</th></tr></thead>
        <tbody>
          <tr><td className="name">X-Policy-Capability</td><td className="type">policy.capability</td><td className="desc"><code>metadata</code>, <code>excerpt</code>, or <code>content</code> — what the agent ultimately got.</td></tr>
          <tr><td className="name">X-Rules-Applied</td><td className="type">policy.appliedRuleIds</td><td className="desc">Comma-separated list of rule ids that drove the outcome.</td></tr>
          <tr><td className="name">X-Policy-Redacted</td><td className="type">policy.redacted</td><td className="desc">Comma-separated detector classes that were redacted (SSN, Email, …).</td></tr>
          <tr><td className="name">X-Policy-Watermark</td><td className="type">policy.watermark</td><td className="desc"><code>true</code> if a watermark was applied.</td></tr>
          <tr><td className="name">X-Policy-No-Raw-Bytes</td><td className="type">policy.noRawBytes</td><td className="desc"><code>true</code> if the agent must not get original bytes.</td></tr>
          <tr><td className="name">X-Policy-No-Download</td><td className="type">policy.noDownload</td><td className="desc"><code>true</code> if downloads are blocked for this vault.</td></tr>
        </tbody>
      </table>

      <h2 id="policy-applied">PolicyApplied<Anchor id="policy-applied" /></h2>
      <CodeBlock
        lang="ts"
        code={`type PolicyApplied = {
  capability?:    string;
  appliedRuleIds?:number[];
  redacted?:      string[];
  watermark?:     boolean;
  noRawBytes?:    boolean;
  noDownload?:    boolean;
};`}
      />
    </>
  );
}

function ErrorsPage() {
  return (
    <>
      <PageHead title="Errors & retries" sub="What the SDK throws, what the server returns, and how to handle each." />

      <h2 id="thrown">Thrown errors<Anchor id="thrown" /></h2>
      <p>The SDK throws plain <code>Error</code> instances with a short string message:</p>
      <table className="props-table">
        <thead><tr><th>Message</th><th>When</th></tr></thead>
        <tbody>
          <tr><td className="name">denied</td><td className="desc">Server returned 403. The merged decision says deny.</td></tr>
          <tr><td className="name">lease_expired</td><td className="desc">Server returned 401 from a session-gated route.</td></tr>
          <tr><td className="name">list_vaults_failed: 5xx</td><td className="desc">Any non-2xx on <code>listVaults</code>.</td></tr>
          <tr><td className="name">read_content_failed: 5xx</td><td className="desc">Any unexpected non-2xx on <code>readContent</code>.</td></tr>
          <tr><td className="name">download_failed: 5xx</td><td className="desc">Any unexpected non-2xx on <code>download</code>.</td></tr>
        </tbody>
      </table>

      <h2 id="http-codes">HTTP status codes<Anchor id="http-codes" /></h2>
      <table className="props-table">
        <thead><tr><th>Code</th><th>Meaning</th></tr></thead>
        <tbody>
          <tr><td className="name">200</td><td className="desc">Allowed. Body present.</td></tr>
          <tr><td className="name">202</td><td className="desc">Pending approval. <code>{`{ approvalId }`}</code> in body.</td></tr>
          <tr><td className="name">401</td><td className="desc">Auth or session lease invalid.</td></tr>
          <tr><td className="name">403</td><td className="desc">Denied by policy or scope.</td></tr>
          <tr><td className="name">404</td><td className="desc">Document not found in this vault.</td></tr>
          <tr><td className="name">429</td><td className="desc">Throttled. Inspect <code>Retry-After</code>.</td></tr>
        </tbody>
      </table>

      <h2 id="retry">Retry strategy<Anchor id="retry" /></h2>
      <p>For 429 responses, honor <code>Retry-After</code> (seconds). For 5xx, use exponential back-off with jitter, capped at five attempts. Never retry 401, 403, or 404 automatically.</p>
    </>
  );
}

function RulesCookbookPage() {
  return (
    <>
      <PageHead title="Rules cookbook" sub="Copy-paste rule configurations for the most common policies." />

      <h2 id="classification">Classification — block Confidential<Anchor id="classification" /></h2>
      <CodeBlock
        lang="json"
        code={`{
  "ruleType": "classification",
  "field":    "document.sensitivity",
  "operator": "in",
  "value":    "Confidential, Restricted",
  "action":   "require_approval",
  "severity": "high"
}`}
      />

      <h2 id="time-window">Time window — business hours only<Anchor id="time-window" /></h2>
      <CodeBlock
        lang="json"
        code={`{
  "ruleType": "time-window",
  "field":    "request.time",
  "operator": "outside_window",
  "value":    "Mon-Fri 09:00-18:00",
  "action":   "deny"
}`}
      />

      <h2 id="rate-limit">Rate limit — 50 reads per vault per hour<Anchor id="rate-limit" /></h2>
      <CodeBlock
        lang="json"
        code={`{
  "ruleType": "rate-limit",
  "value":    "50",
  "action":   "throttle",
  "config":   { "windowHours": 1 }
}`}
      />

      <h2 id="read-scope">Read scope — excerpt only, max 2 pages<Anchor id="read-scope" /></h2>
      <CodeBlock
        lang="json"
        code={`{
  "ruleType": "read-scope",
  "action":   "enforce_capability",
  "config":   { "capability": "excerpt", "maxPages": 2 }
}`}
      />

      <h2 id="copy-protection">Copy & download — block downloads, watermark<Anchor id="copy-protection" /></h2>
      <CodeBlock
        lang="json"
        code={`{
  "ruleType": "copy-protection",
  "action":   "enforce_capability",
  "config":   { "noDownload": true, "watermark": true }
}`}
      />

      <h2 id="session-ttl">Session TTL — 15 minute lease<Anchor id="session-ttl" /></h2>
      <CodeBlock
        lang="json"
        code={`{
  "ruleType": "session-ttl",
  "action":   "enforce_lease",
  "config":   { "ttlSeconds": 900 }
}`}
      />
    </>
  );
}

function FaqPage() {
  return (
    <>
      <PageHead title="FAQ" sub="Common questions about hosting, encryption, and pricing." />

      <h2 id="self-host">Can I self-host?<Anchor id="self-host" /></h2>
      <p>Yes. Suprbox is a Next.js app with SQLite (via Drizzle) by default. Clone the repo, set <code>DATABASE_PATH</code>, and run <code>npm run dev</code> or build for production.</p>

      <h2 id="encryption">How is data encrypted?<Anchor id="encryption" /></h2>
      <p>Documents are stored encrypted at rest with AES-256, with per-vault keys. The vault key never leaves the server, and operators cannot decrypt your documents without it.</p>

      <h2 id="pricing">When does paid pricing start?<Anchor id="pricing" /></h2>
      <p>The <strong>Starter</strong> plan is free forever. <strong>Team</strong> and <strong>Enterprise</strong> tiers are <em>coming soon</em>; the open-source self-hosted path is available today.</p>
    </>
  );
}

const PAGE_VIEWS: Record<PageId, () => React.JSX.Element> = {
  introduction: IntroductionPage,
  quickstart: QuickStartPage,
  auth: AuthPage,
  concepts: ConceptsPage,
  'sdk-client': SdkClientPage,
  'sdk-vaults': SdkVaultsPage,
  'sdk-documents': SdkDocumentsPage,
  'sdk-read': SdkReadPage,
  'sdk-download': SdkDownloadPage,
  'sdk-write': SdkWritePage,
  'sdk-sessions': SdkSessionsPage,
  'sdk-approvals': SdkApprovalsPage,
  'policy-headers': PolicyHeadersPage,
  errors: ErrorsPage,
  'rules-cookbook': RulesCookbookPage,
  faq: FaqPage,
};

// ─── Layout ─────────────────────────────────────────────────────
type SearchHit = {
  pageId: PageId;
  pageLabel: string;
  group: string;
  sectionId?: string;
  sectionLabel?: string;
};

export default function DocsPage() {
  const [pageId, setPageId] = useState<PageId>('introduction');
  const [query, setQuery] = useState('');
  const View = PAGE_VIEWS[pageId];
  const page = PAGES.find((p) => p.id === pageId)!;

  const searchHits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits: SearchHit[] = [];
    for (const p of PAGES) {
      if (p.label.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q)) {
        hits.push({ pageId: p.id, pageLabel: p.label, group: p.group });
      }
      for (const s of p.sections) {
        if (s.label.toLowerCase().includes(q)) {
          hits.push({
            pageId: p.id,
            pageLabel: p.label,
            group: p.group,
            sectionId: s.id,
            sectionLabel: s.label,
          });
        }
      }
    }
    return hits.slice(0, 30);
  }, [query]);

  // group nav by group
  const groups = useMemo(() => {
    const m = new Map<string, NavPage[]>();
    for (const p of PAGES) {
      const arr = m.get(p.group) ?? [];
      arr.push(p);
      m.set(p.group, arr);
    }
    return Array.from(m.entries());
  }, []);

  // active TOC link via scroll spy
  const mainRef = useRef<HTMLElement | null>(null);
  const [activeAnchor, setActiveAnchor] = useState<string>('');
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    setActiveAnchor(page.sections[0]?.id ?? '');
    const onScroll = () => {
      let bestId = page.sections[0]?.id ?? '';
      let bestTop = -Infinity;
      for (const s of page.sections) {
        const el = main.querySelector<HTMLElement>(`#${CSS.escape(s.id)}`);
        if (!el) continue;
        const top = el.getBoundingClientRect().top - main.getBoundingClientRect().top;
        if (top <= 80 && top > bestTop) {
          bestTop = top;
          bestId = s.id;
        }
      }
      setActiveAnchor(bestId);
    };
    onScroll();
    main.addEventListener('scroll', onScroll, { passive: true });
    return () => main.removeEventListener('scroll', onScroll);
  }, [page]);

  const jumpTo = (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const main = mainRef.current;
    const el = main?.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (el && main) {
      main.scrollTo({ top: el.offsetTop - main.offsetTop - 12, behavior: 'smooth' });
    }
  };

  const handleHit = (hit: SearchHit) => {
    setPageId(hit.pageId);
    setQuery('');
    setTimeout(() => {
      const main = mainRef.current;
      if (!main) return;
      if (hit.sectionId) {
        const el = main.querySelector<HTMLElement>(`#${CSS.escape(hit.sectionId)}`);
        if (el) {
          main.scrollTo({ top: el.offsetTop - main.offsetTop - 12, behavior: 'smooth' });
          return;
        }
      }
      main.scrollTo({ top: 0 });
    }, 30);
  };

  return (
    <div className="docs-body">
      <div className="docs-app">
        <aside className="sidenav">
          <div className="brand" style={{ alignItems: 'baseline', paddingBottom: 22 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: '24px',
                fontWeight: 400,
                letterSpacing: '-0.04em',
                lineHeight: 1,
                color: 'var(--ink)',
              }}
            >
              <img src="/suprbox-icon-black.png" alt="" width={22} height={22} style={{ display: 'block' }} />
              <span>suprbox</span>
            </div>
            <span
              style={{
                color: 'var(--ink-4)',
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 11,
                marginLeft: 8,
              }}
            >
              docs
            </span>
          </div>

          <div className="doc-search">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              placeholder="Search docs…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setQuery('');
                  (e.target as HTMLInputElement).blur();
                } else if (e.key === 'Enter' && searchHits.length > 0) {
                  handleHit(searchHits[0]);
                }
              }}
            />
            {query ? (
              <button
                onClick={() => setQuery('')}
                aria-label="Clear search"
                style={{
                  background: 'transparent',
                  border: 0,
                  color: 'var(--ink-3)',
                  fontSize: 14,
                  cursor: 'pointer',
                  padding: 0,
                  lineHeight: 1,
                }}
              >
                ×
              </button>
            ) : (
              <span className="kbd">⌘K</span>
            )}
          </div>

          {query.trim() ? (
            <div>
              <div className="nav-label">
                {searchHits.length} result{searchHits.length === 1 ? '' : 's'}
              </div>
              {searchHits.length === 0 ? (
                <div style={{ color: 'var(--ink-4)', fontSize: 13, padding: '6px 8px' }}>
                  Nothing matches “{query}”.
                </div>
              ) : (
                <ul className="nav-list">
                  {searchHits.map((hit, i) => (
                    <li key={`${hit.pageId}-${hit.sectionId ?? 'page'}-${i}`}>
                      <a
                        className="nav-item"
                        onClick={(e) => {
                          e.preventDefault();
                          handleHit(hit);
                        }}
                      >
                        <span className="dot" />
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ lineHeight: 1.3 }}>
                            {hit.sectionLabel ?? hit.pageLabel}
                          </div>
                          {hit.sectionLabel && (
                            <div
                              style={{
                                fontFamily: '"JetBrains Mono", monospace',
                                fontSize: 10.5,
                                color: 'var(--ink-4)',
                                marginTop: 2,
                              }}
                            >
                              {hit.group} · {hit.pageLabel}
                            </div>
                          )}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            groups.map(([group, pages]) => (
            <div key={group}>
              <div className="nav-label">{group}</div>
              <ul className="nav-list">
                {pages.map((p) => (
                  <li key={p.id}>
                    <a
                      className={`nav-item ${p.status ?? ''} ${pageId === p.id ? 'active' : ''}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setPageId(p.id);
                        mainRef.current?.scrollTo({ top: 0 });
                      }}
                    >
                      <span className="dot" />
                      {p.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            ))
          )}
        </aside>

        <main className="main" ref={mainRef}>
          <div className="crumbs">
            <a>Docs</a>
            <span className="sep">/</span>
            <a>{page.group}</a>
            <span className="sep">/</span>
            <span>{page.label}</span>
          </div>
          <View />
          <div className="footer-nav">
            {(() => {
              const flat = PAGES;
              const idx = flat.findIndex((p) => p.id === pageId);
              const prev = idx > 0 ? flat[idx - 1] : null;
              const next = idx < flat.length - 1 ? flat[idx + 1] : null;
              return (
                <>
                  {prev ? (
                    <a className="fnav" onClick={() => setPageId(prev.id)}>
                      <div className="lbl">Previous</div>
                      <div className="ttl">← {prev.label}</div>
                    </a>
                  ) : <span />}
                  {next ? (
                    <a className="fnav next" onClick={() => setPageId(next.id)}>
                      <div className="lbl">Next</div>
                      <div className="ttl">{next.label} →</div>
                    </a>
                  ) : <span />}
                </>
              );
            })()}
          </div>
        </main>

        <aside className="toc">
          <h4>On this page</h4>
          <ul>
            {page.sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className={activeAnchor === s.id ? 'active' : ''}
                  onClick={jumpTo(s.id)}
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="toc-meta">
            <a>Edit on GitHub</a>
            <br />
            <a>Report an issue</a>
          </div>
        </aside>
      </div>
    </div>
  );
}
