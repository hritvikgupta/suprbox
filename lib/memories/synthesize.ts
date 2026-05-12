/**
 * Grok 4.3 synthesis.  Reads the top reranked chunks, writes an answer with
 * [cite:<memory_id>] markers that we parse back into structured citations.
 */
import { chat } from './llm';
import type { Reranked } from './rerank';

const SYSTEM = `You answer questions strictly from the provided document excerpts.

Rules:
- Use ONLY information present in the excerpts. If absent, say "not found in the provided documents".
- Cite every factual claim with [cite:<memory_id>] right after the claim.
- When the answer spans multiple sources, group findings by document filename.
- Preserve numbers, names, and dates exactly. Never round.
- For table rows, reference rows by their identifying column.`;

const CITE_RE = /\[cite:(\d+)\]/g;

export async function synthesize(
  question: string,
  chunks: Reranked[],
): Promise<{ answer: string; citedIds: number[] }> {
  if (chunks.length === 0) {
    return { answer: 'not found in the provided documents', citedIds: [] };
  }

  const groups = new Map<number, Reranked[]>();
  for (const c of chunks) {
    const arr = groups.get(c.documentId) ?? [];
    arr.push(c);
    groups.set(c.documentId, arr);
  }

  const parts: string[] = [];
  for (const [docId, items] of groups) {
    parts.push(`\n=== Document: ${items[0].filename} (id=${docId}) ===`);
    for (const c of items) {
      const pageStr = c.page ? ` page=${c.page}` : '';
      parts.push(`[memory_id=${c.id}${pageStr}]\n${c.text}`);
    }
  }
  const context = parts.join('\n\n');

  const answer = await chat({
    system: SYSTEM,
    user: `${context}\n\nQuestion: ${question}\n\nAnswer with [cite:<memory_id>] markers.`,
    maxTokens: 1500,
  });

  const citedIds = [...new Set([...answer.matchAll(CITE_RE)].map((m) => Number(m[1])))];
  return { answer, citedIds };
}
