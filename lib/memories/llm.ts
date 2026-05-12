/**
 * Thin OpenRouter wrapper.  OpenAI-compatible chat completions endpoint.
 * Used for both enrichment (cheap calls, batched) and synthesis (final answer).
 */

const BASE_URL = process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1';
const MODEL = process.env.LLM_MODEL || 'x-ai/grok-4.3';

type ChatOpts = {
  system: string;
  user: string;
  maxTokens?: number;
  jsonMode?: boolean;
};

export async function chat(opts: ChatOpts): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error('OPENROUTER_API_KEY not set');

  const body: Record<string, unknown> = {
    model: MODEL,
    max_tokens: opts.maxTokens ?? 1024,
    messages: [
      { role: 'system', content: opts.system },
      { role: 'user', content: opts.user },
    ],
  };
  if (opts.jsonMode) body.response_format = { type: 'json_object' };

  const r = await fetch(`${BASE_URL.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'https://app.suprbox.com',
      'X-Title': 'Suprbox',
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const text = await r.text().catch(() => '');
    throw new Error(`openrouter_chat_failed: ${r.status} ${text.slice(0, 200)}`);
  }
  const data = (await r.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return data.choices?.[0]?.message?.content ?? '';
}
