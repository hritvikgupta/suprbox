/**
 * Vault-wide question-answering pipeline split into two phases so callers
 * can enforce per-document rules between retrieve and synth.
 *
 *   retrieveAndRerank()     →  candidate chunks ordered by Cohere rerank
 *   synthesizeFromChunks()  →  answer + cited memory ids
 *
 * `runVaultQuery` is the convenience wrapper used by tests / one-off scripts;
 * the agent endpoint calls the two phases directly so it can drop chunks
 * from denied documents before synthesis.
 */
import { ensureMemoriesSchema } from './schema';
import { extractQueryEntities } from './enrich';
import { vaultRecall, type Candidate } from './retrieve';
import { rerank, type Reranked } from './rerank';
import { synthesize } from './synthesize';

export type Citation = {
  memoryId: number;
  documentId: number;
  page: number | null;
  snippet: string;
  score: number;
};

export type VaultQueryResult = {
  answer: string;
  citations: Citation[];
  trace: Record<string, unknown>;
};

export async function retrieveAndRerank(input: {
  userId: number;
  vaultId: number;
  question: string;
  topK?: number;
}): Promise<{ candidates: Candidate[]; reranked: Reranked[]; entities: string[] }> {
  await ensureMemoriesSchema();
  const topK = Math.max(1, Math.min(20, input.topK ?? 8));

  const parsed = await extractQueryEntities(input.question);
  const entities = [...parsed.entities, ...parsed.keywords];

  const candidates = await vaultRecall({
    userId: input.userId,
    vaultId: input.vaultId,
    question: input.question,
    entities,
  });

  const reranked = await rerank(input.question, candidates, topK);
  return { candidates, reranked, entities };
}

export async function synthesizeFromChunks(
  question: string,
  reranked: Reranked[],
): Promise<{ answer: string; citations: Citation[]; trace: Record<string, unknown> }> {
  const { answer, citedIds } = await synthesize(question, reranked);
  const byId = new Map(reranked.map((c) => [c.id, c]));
  const citations: Citation[] = [];
  for (const mid of citedIds) {
    const c = byId.get(mid);
    if (!c) continue;
    citations.push({
      memoryId: c.id,
      documentId: c.documentId,
      page: c.page,
      snippet: (c.text ?? '').slice(0, 300),
      score: c.rerankScore ?? c.rrfScore,
    });
  }
  return {
    answer,
    citations,
    trace: { reranked: reranked.length, cited: citations.length },
  };
}

export async function runVaultQuery(input: {
  userId: number;
  vaultId: number;
  question: string;
  topK?: number;
}): Promise<VaultQueryResult> {
  const { candidates, reranked, entities } = await retrieveAndRerank(input);
  const result = await synthesizeFromChunks(input.question, reranked);
  return {
    ...result,
    trace: {
      queryEntities: entities,
      candidates: candidates.length,
      reranked: reranked.length,
      cited: result.citations.length,
    },
  };
}
