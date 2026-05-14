/**
 * Proves the rule engine fires on create_document when the upload
 * matches a vault rule. Expects vault 1 to have a rule:
 *   document.sensitivity in [Confidential] → require_approval
 *
 * Run:
 *   SUPRBOX_KEY=sb_live_xxx.xxx npx tsx test-confidential.ts
 */
import { SuprboxClient } from 'suprbox-sdk';

const baseUrl = process.env.SUPRBOX_URL || 'http://localhost:3000';
const apiKey = process.env.SUPRBOX_KEY;
if (!apiKey) {
  console.error('Set SUPRBOX_KEY');
  process.exit(1);
}
const client = new SuprboxClient({ baseUrl, apiKey });

function hr(label: string) {
  console.log('\n' + '─'.repeat(60));
  console.log(label);
  console.log('─'.repeat(60));
}

async function main() {
  hr('Confidential upload — expect 202 pending');

  const { vaults } = await client.listVaults();
  const vaultId = Number(process.env.SUPRBOX_VAULT_ID ?? vaults[0]?.id);
  console.log(`vault: ${vaultId}`);

  // Stable name so the second run can match an approval granted for the first.
  const name = `confidential-demo-stable.md`;
  const body = `# Confidential file from the agent\n\nThis upload pins sensitivity=Confidential, so rule 2 should fire and the response should be 202 pending.`;
  console.log(`filename: ${name}  (stable — approve once, retry should bypass)`);

  try {
    const result = await client.createDocument(vaultId, {
      name,
      content: body,
      mimeType: 'text/markdown',
      sensitivity: 'Confidential', // ← this is the only difference vs the main demo
    });
    console.log('\nUNEXPECTED: server returned 201 created.');
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    // Our SDK throws on non-2xx including 202 — re-fetch the raw response
    // so we can see what came back. Easier: just hit the endpoint directly.
    console.log(`\nSDK threw: ${err instanceof Error ? err.message : String(err)}`);
  }

  // Raw HTTP call so we can inspect the 202 body without the SDK swallowing it
  hr('Raw HTTP — same upload, inspecting the response');
  const bytes = new TextEncoder().encode(body);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  const contentBase64 =
    typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');

  const raw = await fetch(`${baseUrl}/api/agent/vaults/${vaultId}/docs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      name,
      mime_type: 'text/markdown',
      content_base64: contentBase64,
      sensitivity: 'Confidential',
    }),
  });
  console.log(`status: ${raw.status} ${raw.statusText}`);
  const policyHeaders: Record<string, string> = {};
  raw.headers.forEach((v, k) => {
    if (k.startsWith('x-policy') || k.startsWith('x-rules')) policyHeaders[k] = v;
  });
  console.log(`policy headers: ${JSON.stringify(policyHeaders, null, 2)}`);
  const bodyJson = await raw.json().catch(() => null);
  console.log(`body: ${JSON.stringify(bodyJson, null, 2)}`);
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
