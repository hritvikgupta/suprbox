/**
 * Batched Grok 4.3 enrichment for chunks: summary + entities per chunk.
 * Sends 25 chunks per LLM call as one JSON payload.
 */
import { chat } from './llm';
import type { TextChunk } from './chunker';

export type Enrichment = {
  summary: string;
  entities: string[];
};

const SYSTEM = `You enrich document chunks for search indexing.
For each chunk return:
  - "summary": one short sentence (<= 20 words).
  - "entities": list of named entities (people, companies, products, $ amounts, dates, project names).

Return strict JSON only:
{"chunks":[{"i":0,"summary":"...","entities":["..."]}, ...]}
No prose, no markdown.`;

function* batches<T>(items: T[], size: number): Generator<T[]> {
  for (let i = 0; i < items.length; i += size) yield items.slice(i, i + size);
}

export async function enrich(chunks: TextChunk[]): Promise<Enrichment[]> {
  const out: Enrichment[] = [];
  for (const batch of batches(chunks, 25)) {
    const payload = batch.map((c, i) => ({ i, text: c.text.slice(0, 1500) }));
    let raw = '';
    try {
      raw = await chat({
        system: SYSTEM,
        user: JSON.stringify(payload),
        maxTokens: 4096,
        jsonMode: true,
      });
    } catch (err) {
      console.warn('[memories] enrich batch failed:', err);
    }

    const byI = new Map<number, { summary?: string; entities?: unknown }>();
    try {
      const parsed = JSON.parse(raw) as { chunks?: Array<{ i: number; summary?: string; entities?: unknown }> };
      for (const x of parsed.chunks ?? []) byI.set(Number(x.i), x);
    } catch {
      // leave map empty — fallback below
    }

    for (let i = 0; i < batch.length; i++) {
      const x = byI.get(i) ?? {};
      const entitiesRaw = Array.isArray(x.entities) ? x.entities : [];
      out.push({
        summary: typeof x.summary === 'string' ? x.summary.slice(0, 300) : '',
        entities: entitiesRaw.map((e) => String(e)).slice(0, 20),
      });
    }
  }
  return out;
}

export async function extractQueryEntities(question: string): Promise<{ entities: string[]; keywords: string[] }> {
  try {
    const raw = await chat({
      system:
        'Extract entities + keywords from the user question. ' +
        'Return strict JSON only: {"entities":["..."], "keywords":["..."]}',
      user: question,
      maxTokens: 300,
      jsonMode: true,
    });
    const data = JSON.parse(raw) as { entities?: unknown; keywords?: unknown };
    return {
      entities: Array.isArray(data.entities) ? data.entities.map(String) : [],
      keywords: Array.isArray(data.keywords) ? data.keywords.map(String) : [],
    };
  } catch (err) {
    console.warn('[memories] extractQueryEntities failed:', err);
    return { entities: [], keywords: [] };
  }
}
