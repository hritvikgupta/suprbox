/**
 * Server-side tools the vault agent can call inside a ReAct loop.
 * Each tool runs in-process against Neon — no external service.
 *
 * Vault scoping is structural: every tool requires (userId, vaultId) and
 * every SQL query joins through vault_documents so the agent can never
 * leak content from a vault the user doesn't own.
 */
import { tool } from 'ai';
import { z } from 'zod';
import { sql } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { retrieveAndRerank } from '@/lib/memories/query';
import { ensureMemoriesSchema } from '@/lib/memories/schema';

export type ScopedToolCtx = { userId: number; vaultId: number };

export function buildVaultTools(ctx: ScopedToolCtx) {
  return {
    search_vault: tool({
      description:
        'Search ALL documents in this vault using hybrid retrieval (BM25 + entity match + cross-encoder rerank). ' +
        'Returns up to 8 ranked text chunks with their document id, page, and memoryId. ' +
        'Use this for any factual question. Re-run with a different phrasing if the first search misses.',
      inputSchema: z.object({
        query: z
          .string()
          .describe(
            'Keyword-rich search phrase. Use the user\'s domain vocabulary. ' +
              'Examples: "lead investor amount", "Series A valuation", "termination clause".',
          ),
        topK: z.number().int().min(1).max(12).default(6).describe('How many chunks to return.'),
      }),
      execute: async ({ query, topK }) => {
        await ensureMemoriesSchema();
        const result = await retrieveAndRerank({
          userId: ctx.userId,
          vaultId: ctx.vaultId,
          question: query,
          topK,
        });
        return {
          ok: true,
          totalCandidates: result.candidates.length,
          chunks: result.reranked.map((c) => ({
            memoryId: c.id,
            documentId: c.documentId,
            filename: c.filename,
            page: c.page,
            score: Number(c.rerankScore.toFixed(3)),
            text: c.text.slice(0, 1200),
          })),
        };
      },
    }),

    list_documents: tool({
      description:
        'List all documents in this vault (id, filename, mime type, size). ' +
        'Useful when the user asks "what is in this vault?" or "what files do we have?".',
      inputSchema: z.object({}),
      execute: async () => {
        const db = getDb();
        const r = await db.execute(sql`
          SELECT d.id::int   AS document_id,
                 d.name      AS filename,
                 d.mime_type AS mime_type,
                 d.size      AS size,
                 d.modified  AS modified
          FROM documents d
          JOIN vault_documents vd ON vd.document_id = d.id
          WHERE vd.vault_id = ${ctx.vaultId}
            AND d.user_id = ${ctx.userId}
          ORDER BY d.created_at DESC
        `);
        const rows = (r as unknown as { rows: Array<Record<string, unknown>> }).rows ?? [];
        return { ok: true, count: rows.length, documents: rows };
      },
    }),

    read_document_excerpt: tool({
      description:
        'Read a longer excerpt from a specific document. Use when search returned a useful but truncated chunk and you need more context around it. Returns up to 6000 chars from the document_index extracted text.',
      inputSchema: z.object({
        document_id: z.number().int().describe('The numeric document id from search_vault results.'),
        offset: z.number().int().min(0).default(0).describe('Start char offset.'),
      }),
      execute: async ({ document_id, offset }) => {
        const db = getDb();
        // Confirm this document is in this user's vault first
        const own = await db.execute(sql`
          SELECT 1 AS hit
          FROM documents d
          JOIN vault_documents vd ON vd.document_id = d.id
          WHERE d.id = ${document_id}
            AND d.user_id = ${ctx.userId}
            AND vd.vault_id = ${ctx.vaultId}
          LIMIT 1
        `);
        const ownRows = (own as unknown as { rows: unknown[] }).rows ?? [];
        if (ownRows.length === 0) {
          return { ok: false, error: 'document_not_in_vault' };
        }
        const r = await db.execute(sql`
          SELECT extracted_text
          FROM document_index
          WHERE document_id = ${document_id}
          LIMIT 1
        `);
        const rows =
          (r as unknown as { rows: Array<{ extracted_text?: string }> }).rows ?? [];
        const text = (rows[0]?.extracted_text ?? '').slice(offset, offset + 6000);
        return { ok: true, document_id, text };
      },
    }),
  };
}
