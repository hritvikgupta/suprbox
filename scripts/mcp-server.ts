/**
 * Minimal Suprbox MCP server. Speaks JSON-RPC 2.0 over stdio.
 *
 * Usage:
 *   AGENTVAULT_URL=http://localhost:3000 \
 *   AGENTVAULT_KEY=sb_live_xxx.yyy \
 *   npx tsx scripts/mcp-server.ts
 *
 * Then configure your MCP-compatible client (Claude Desktop, Cursor, Cline, etc.) to spawn this command.
 *
 * The server advertises the tools defined in lib/sdk/tools.ts and proxies each call through
 * lib/sdk/client.ts. The REST gateway is the actual policy gate; this process just translates.
 */

import readline from 'readline';
import { agentVaultTools } from '../lib/sdk/tools';
import { SuprboxClient } from '../lib/sdk/client';

const PROTOCOL_VERSION = '2024-11-05';

const baseUrl = process.env.AGENTVAULT_URL || 'http://localhost:3000';
const apiKey = process.env.AGENTVAULT_KEY;
if (!apiKey) {
  process.stderr.write('AGENTVAULT_KEY is required.\n');
  process.exit(1);
}

const client = new SuprboxClient({ baseUrl, apiKey });

type RpcRequest = { jsonrpc: '2.0'; id: number | string | null; method: string; params?: Record<string, unknown> };
type RpcResponse = { jsonrpc: '2.0'; id: number | string | null; result?: unknown; error?: { code: number; message: string; data?: unknown } };

function send(message: RpcResponse) {
  process.stdout.write(JSON.stringify(message) + '\n');
}

function reply(id: RpcRequest['id'], result: unknown) {
  send({ jsonrpc: '2.0', id, result });
}

function error(id: RpcRequest['id'], code: number, message: string, data?: unknown) {
  send({ jsonrpc: '2.0', id, error: { code, message, data } });
}

const toolsListPayload = {
  tools: agentVaultTools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.parameters,
  })),
};

async function callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
  switch (name) {
    case 'list_documents':
      return client.listDocuments(Number(args.vault_id));
    case 'read_metadata':
      return client.readMetadata(Number(args.document_id));
    case 'read_content':
      return client.readContent(Number(args.document_id));
    case 'read_excerpt':
      return client.readExcerpt(Number(args.document_id), Number(args.max_pages) || 1);
    case 'download_document': {
      const result = await client.download(Number(args.document_id));
      return { mimeType: result.mimeType, base64: Buffer.from(result.bytes).toString('base64'), policy: result.policy };
    }
    case 'write_document':
      return client.writeDocument(Number(args.document_id), String(args.content), typeof args.mime_type === 'string' ? args.mime_type : 'text/plain');
    case 'delete_document':
      return client.deleteDocument(Number(args.document_id));
    case 'open_session':
      return client.openSession({ vaultId: Number(args.vault_id), ttlSeconds: typeof args.ttl_seconds === 'number' ? args.ttl_seconds : undefined });
    default:
      throw new Error(`unknown_tool: ${name}`);
  }
}

async function handle(request: RpcRequest) {
  if (request.method === 'initialize') {
    reply(request.id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: { name: 'suprbox', version: '0.1.0' },
    });
    return;
  }
  if (request.method === 'tools/list') {
    reply(request.id, toolsListPayload);
    return;
  }
  if (request.method === 'tools/call') {
    const name = String(request.params?.name);
    const args = (request.params?.arguments as Record<string, unknown>) || {};
    try {
      const result = await callTool(name, args);
      reply(request.id, {
        content: [{ type: 'text', text: JSON.stringify(result) }],
        isError: false,
      });
    } catch (err) {
      reply(request.id, {
        content: [{ type: 'text', text: String(err instanceof Error ? err.message : err) }],
        isError: true,
      });
    }
    return;
  }
  if (request.method === 'notifications/initialized' || request.method === 'ping') {
    if (request.id !== undefined && request.id !== null) reply(request.id, {});
    return;
  }
  error(request.id, -32601, `Method not found: ${request.method}`);
}

const reader = readline.createInterface({ input: process.stdin });
reader.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed: RpcRequest;
  try {
    parsed = JSON.parse(trimmed) as RpcRequest;
  } catch {
    error(null, -32700, 'Parse error');
    return;
  }
  handle(parsed).catch((err) => error(parsed.id, -32603, String(err instanceof Error ? err.message : err)));
});

process.stderr.write(`Suprbox MCP server ready. Base URL: ${baseUrl}\n`);
