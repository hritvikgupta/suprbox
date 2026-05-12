/**
 * Vault chat — ReAct streaming agent.
 *
 *   user → POST /api/vaults/:id/ask     (messages: UIMessage[])
 *   server: streamText({ tools, stopWhen: stepCountIs(8) })
 *     ↳ agent loops: think → call tool (search_vault | list_documents
 *                                       | read_document_excerpt) → think → answer
 *
 * Vault rules are NOT applied here — this is the owner asking questions of
 * their own data. Structural scoping (user_id + vault_documents JOIN) still
 * prevents any cross-vault leakage inside the tool execute() functions.
 */
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { streamText, convertToModelMessages, stepCountIs, type UIMessage } from 'ai';
import { and, eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth/session';
import { getDb } from '@/lib/db';
import { vaults, vaultDocuments } from '@/lib/db/schema';
import { count, eq as sqEq } from 'drizzle-orm';
import { getVaultSystemPrompt } from '@/lib/vault-agent/prompt';
import { buildVaultTools } from '@/lib/vault-agent/tools';

export const runtime = 'nodejs';
export const maxDuration = 120;

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: RouteContext) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return new Response('Missing OPENROUTER_API_KEY', { status: 500 });

  const user = await getCurrentUser();
  if (!user) return new Response('Unauthorized', { status: 401 });

  const { id } = await ctx.params;
  const vaultId = Number(id);
  if (!Number.isInteger(vaultId)) return new Response('Bad vault id', { status: 400 });

  const db = getDb();
  const vault = await db
    .select({ id: vaults.id, name: vaults.name, description: vaults.description })
    .from(vaults)
    .where(and(eq(vaults.id, vaultId), eq(vaults.userId, user.id)))
    .then((r) => r[0]);
  if (!vault) return new Response('Vault not found', { status: 404 });

  const docCountRow = await db
    .select({ n: count() })
    .from(vaultDocuments)
    .where(sqEq(vaultDocuments.vaultId, vault.id));
  const docCount = docCountRow[0]?.n ?? 0;

  const { messages, model }: { messages: UIMessage[]; model?: string } = await request.json();

  const openrouter = createOpenRouter({ apiKey });
  const tools = buildVaultTools({ userId: user.id, vaultId: vault.id });
  const system = getVaultSystemPrompt({
    vaultName: vault.name,
    vaultDescription: vault.description ?? '',
    docCount: Number(docCount),
  });

  const result = streamText({
    model: openrouter.chat(model || process.env.LLM_MODEL || 'x-ai/grok-4.3'),
    system,
    messages: await convertToModelMessages(messages),
    tools,
    stopWhen: stepCountIs(8),
    temperature: 0.2,
    maxRetries: 2,
    onError: ({ error }) => {
      console.error('[vault-agent] stream error', error);
    },
  });

  return result.toUIMessageStreamResponse({
    onError: (err) => `Provider error: ${err instanceof Error ? err.message : String(err)}`,
  });
}
