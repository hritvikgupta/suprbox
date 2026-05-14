import { SuprboxClient } from 'suprbox-sdk';

const baseUrl = process.env.SUPRBOX_URL || 'http://localhost:3000';
const apiKey = process.env.SUPRBOX_KEY;

if (!apiKey) {
  console.error('Set SUPRBOX_KEY to your sb_live_... key.');
  process.exit(1);
}

const client = new SuprboxClient({ baseUrl, apiKey });

function header(label: string) {
  console.log('\n' + '─'.repeat(60));
  console.log(label);
  console.log('─'.repeat(60));
}

async function safe<T>(label: string, fn: () => Promise<T>): Promise<T | null> {
  console.log(`\n→ ${label}`);
  try {
    const result = await fn();
    return result;
  } catch (err) {
    console.log(`  error: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

async function main() {
  header(`Suprbox demo · ${baseUrl} · key ${apiKey!.slice(0, 16)}…`);

  // Step 1 — list vaults this key can reach
  const vaultsResp = await safe('list_vaults', () => client.listVaults());
  if (!vaultsResp || vaultsResp.vaults.length === 0) {
    console.log('\nNo vaults reachable. Make sure your key has at least one vault bound.');
    return;
  }
  console.log('  reachable vaults:');
  for (const v of vaultsResp.vaults) console.log(`    [${v.id}] ${v.name} — ${v.description}`);
  const vaultId = vaultsResp.vaults[0].id;
  console.log(`  using vault: ${vaultId}`);

  // Step 2 — open a session (no-op if no Session TTL rule, but harmless)
  const session = await safe('open_session', () => client.openSession({ vaultId, ttlSeconds: 900 }));
  if (session) console.log(`  session: ${session.sessionId} expires ${session.expiresAt}`);

  // Step 3 — list documents in this vault
  let docsResp = await safe('list_documents', () => client.listDocuments(vaultId));
  if (!docsResp) {
    console.log('\nlist_documents failed; check key scopes.');
    return;
  }
  console.log(`  documents (${docsResp.documents.length}):`);
  for (const d of docsResp.documents) {
    const sens = d.sensitivity ?? d.tag;
    const tagsPart = d.tags && d.tags.length ? ` [${d.tags.join(', ')}]` : '';
    console.log(`    [${d.id}] ${d.name} — ${sens}${tagsPart} (${d.size}, ${d.modified})`);
  }

  // Step 3.5 — create a brand-new document via the agent API.
  // Exercises: write scope, rule engine (operation='create'), audit log, R2 store,
  // text extraction, PII detection, memories ingest, vault link.
  header('create_document · the agent uploads its own file');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const docName = `agent-demo-${stamp}.md`;
  const docBody = [
    `# Agent-generated demo file`,
    ``,
    `Created at ${new Date().toISOString()} by the agent demo.`,
    ``,
    `This file proves that an autonomous agent can write into the vault using its API key.`,
    `It contains a marker string the demo will look for on read-back: SUPRBOX_DEMO_MARKER_${stamp}.`,
  ].join('\n');
  const created = await safe('create_document', () =>
    client.createDocument(vaultId, {
      name: docName,
      content: docBody,
      mimeType: 'text/markdown',
      tags: ['agent-demo'],
    }),
  );
  if (created) {
    console.log(`  → id=${created.id} name=${created.name} sensitivity=${created.sensitivity} bytes=${created.sizeBytes}`);

    // Read it back via the policy gate to confirm the round-trip works.
    const meta = await safe('read_metadata (just-created doc)', () =>
      client.readMetadata(vaultId, created.id),
    );
    if (meta?.status === 'ok') {
      console.log(`  metadata ok | policy: ${JSON.stringify(meta.policy)}`);
    } else if (meta?.status === 'pending') {
      console.log(`  metadata pending | approvalId=${(meta.body as { approvalId?: number }).approvalId} | policy: ${JSON.stringify(meta.policy)}`);
    }

    const content = await safe('read_content (just-created doc)', () =>
      client.readContent(vaultId, created.id),
    );
    if (content?.status === 'ok') {
      const seen = content.text.includes(`SUPRBOX_DEMO_MARKER_${stamp}`);
      console.log(`  content ok | marker round-tripped: ${seen ? '✓' : '✗ (server may have redacted or capped)'}`);
      console.log(`  policy: ${JSON.stringify(content.policy)}`);
    } else if (content?.status === 'pending') {
      console.log(`  content pending | policy: ${JSON.stringify(content.policy)}`);
    }
  }

  // Refresh the listing so later steps see the freshly-created doc.
  docsResp = (await safe('list_documents (refresh)', () => client.listDocuments(vaultId))) ?? docsResp;
  if (docsResp.documents.length === 0) {
    console.log('\nNo documents in this vault. Create-document may have failed.');
    return;
  }

  // Step 4 — exercise the policy gate against EVERY document so each goes through rule eval
  for (const doc of docsResp.documents) {
    const sens = doc.sensitivity ?? doc.tag;
    header(`policy gate · [${doc.id}] ${doc.name} (${sens})`);

    const meta = await safe('read_metadata', () => client.readMetadata(vaultId, doc.id));
    if (meta?.status === 'ok') {
      console.log(`  ok | policy: ${JSON.stringify(meta.policy)}`);
    } else if (meta?.status === 'pending') {
      console.log(`  pending | approvalId=${(meta.body as { approvalId?: number }).approvalId} | policy: ${JSON.stringify(meta.policy)}`);
    }

    const content = await safe('read_content', () => client.readContent(vaultId, doc.id));
    if (content?.status === 'ok') {
      console.log(`  ok | policy: ${JSON.stringify(content.policy)}`);
      console.log(`  body[..200]: ${content.text.slice(0, 200).replace(/\n/g, ' ')}`);
    } else if (content?.status === 'pending') {
      const id = (content.body as { approvalId?: number }).approvalId;
      console.log(`  pending | approvalId=${id} | policy: ${JSON.stringify(content.policy)}`);
    }

    const excerpt = await safe('read_excerpt(maxPages=2)', () => client.readExcerpt(vaultId, doc.id, 2));
    if (excerpt?.status === 'ok') {
      console.log(`  ok | policy: ${JSON.stringify(excerpt.policy)}`);
      console.log(`  body[..200]: ${excerpt.text.slice(0, 200).replace(/\n/g, ' ')}`);
    } else if (excerpt?.status === 'pending') {
      console.log(`  pending | policy: ${JSON.stringify(excerpt.policy)}`);
    }

    const dl = await safe('download_document', () => client.download(vaultId, doc.id));
    if (dl?.status === 'ok') {
      console.log(`  ok | mime: ${dl.mimeType} | bytes: ${dl.bytes.length} | policy: ${JSON.stringify(dl.policy)}`);
    } else if (dl?.status === 'pending') {
      console.log(`  pending | policy: ${JSON.stringify(dl.policy)}`);
    }
  }

  // Step 4.5 — vault-wide AI query (the new query_vault tool)
  header('vault-wide AI query · query_vault');
  const questions = [
    'where are the investor details?',
    'who is the lead investor and how much did they put in?',
    'list every investor across all rounds with their amounts and equity percentages',
  ];
  for (const q of questions) {
    console.log(`\n? ${q}`);
    const result = await safe('query_vault', () => client.queryVault(vaultId, q));
    if (!result) continue;
    if (result.status === 'pending') {
      console.log(`  pending | policy: ${JSON.stringify(result.policy)}`);
      continue;
    }
    console.log(`  policy: ${JSON.stringify(result.policy)}`);
    console.log(`  answer: ${result.answer}`);
    if (result.citations.length) {
      console.log(`  citations (${result.citations.length}):`);
      for (const c of result.citations) {
        const loc = c.page ? ` p.${c.page}` : '';
        console.log(`    [doc=${c.documentId}${loc} score=${c.score.toFixed(2)}]  ${c.snippet.slice(0, 100).replace(/\n/g, ' ')}…`);
      }
    } else {
      console.log('  (no citations returned)');
    }
  }

  // Step 5 — optional lease-expiry test
  // Set DEMO_WAIT_SECONDS to a value greater than your Session-TTL rule's ttl
  // (e.g., DEMO_WAIT_SECONDS=12 with a 10s rule). After the wait, re-read the
  // first doc using the now-expired session — expect lease_expired.
  const waitSeconds = Number(process.env.DEMO_WAIT_SECONDS || '0');
  if (waitSeconds > 0) {
    header(`lease expiry test — waiting ${waitSeconds}s to let the session lease expire`);
    await new Promise((resolve) => setTimeout(resolve, waitSeconds * 1000));
    const firstDoc = docsResp.documents[0];
    const after = await safe('read_metadata (after expiry)', () => client.readMetadata(vaultId, firstDoc.id));
    if (after?.status === 'ok') {
      console.log('  lease did NOT expire — your Session-TTL rule may not be capping this session.');
    }
  }

  header('done — every X-Policy-* header above shows what the rules did to that response');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
