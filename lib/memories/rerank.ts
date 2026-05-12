/**
 * Cohere rerank-4-pro via OpenRouter.  One API key, one endpoint.
 */
import type { Candidate } from './retrieve';

const OPENROUTER_BASE = process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1';
const RERANK_MODEL = process.env.RERANK_MODEL || 'cohere/rerank-4-pro';

export type Reranked = Candidate & { rerankScore: number };

type RerankResult = { index: number; relevance_score: number };

export async function rerank(question: string, candidates: Candidate[], topN = 8): Promise<Reranked[]> {
  if (candidates.length === 0) return [];

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error('OPENROUTER_API_KEY not set');

  const docs = candidates.map((c) => c.text);
  const capped = Math.min(topN, docs.length);

  const r = await fetch(`${OPENROUTER_BASE.replace(/\/$/, '')}/rerank`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'https://app.suprbox.com',
      'X-Title': 'Suprbox',
    },
    body: JSON.stringify({ model: RERANK_MODEL, query: question, documents: docs, top_n: capped }),
  });
  if (!r.ok) {
    const text = await r.text().catch(() => '');
    throw new Error(`rerank_failed: ${r.status} ${text.slice(0, 200)}`);
  }
  const data = (await r.json()) as { results: RerankResult[] };
  return data.results.map((res) => ({
    ...candidates[res.index],
    rerankScore: Number(res.relevance_score),
  }));
}
