# suprbox-sdk

Typed client and tool schemas for the Suprbox gateway.

## Install

```bash
npm install file:./path/to/this/sdk
```

(once we publish to npm, `npm install suprbox-sdk`.)

## Use as a class

```ts
import { SuprboxClient } from 'suprbox-sdk';

const client = new SuprboxClient({
  baseUrl: 'http://localhost:3000',
  apiKey: process.env.AGENTVAULT_KEY!,
});

const { vaults } = await client.listVaults();
const vaultId = vaults[0].id;

const { documents } = await client.listDocuments(vaultId);
const docId = documents[0].id;

const { text, policy } = await client.readContent(vaultId, docId);
console.log(text);
console.log(policy); // { capability, redacted, appliedRuleIds, ... }
```

Every method targets a vault explicitly. The vault is always in the URL the SDK builds.

## Use as function-call tools (OpenAI / Claude / MCP)

```ts
import { agentVaultTools, SuprboxClient } from 'suprbox-sdk';

// OpenAI:
const tools = agentVaultTools.map((t) => ({ type: 'function', function: t }));

// Claude:
const tools = agentVaultTools.map((t) => ({
  name: t.name,
  description: t.description,
  input_schema: t.parameters,
}));
```

When the model emits a tool call, dispatch via the matching `SuprboxClient` method.

## Policy in every response

Every method returns a `policy` object built from the gateway's `X-Policy-*` headers:

```ts
{
  capability: 'metadata' | 'content' | 'excerpt' | undefined,
  appliedRuleIds: number[],
  redacted: string[],
  watermark: boolean,
  noRawBytes: boolean,
  noDownload: boolean,
}
```

Use it in the agent's reasoning loop — if `redacted` includes `'SSN'`, the model should not reconstruct one in its reply.
