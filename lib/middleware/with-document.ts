import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { documents, vaultDocuments, vaults } from '@/lib/db/schema';
import { verifyAgentSession } from '@/lib/auth/agent-sessions';
import type { VerifiedKey } from '@/lib/auth/agent-keys';
import { vaultPermitted } from '@/lib/auth/scopes';

export type ResolvedDocument = {
  document: typeof documents.$inferSelect;
  vault: { id: number; name: string };
  session: { sessionId: string; expiresAt: Date } | null;
};

export type ResolveResult = { ok: true; data: ResolvedDocument } | { ok: false; response: NextResponse };

export async function resolveAgentDocument(
  request: Request,
  key: VerifiedKey,
  vaultId: number,
  documentId: number,
): Promise<ResolveResult> {
  if (!Number.isInteger(vaultId)) {
    return { ok: false, response: NextResponse.json({ error: 'invalid_vault' }, { status: 400 }) };
  }
  if (!Number.isInteger(documentId)) {
    return { ok: false, response: NextResponse.json({ error: 'invalid_document' }, { status: 400 }) };
  }

  if (!vaultPermitted(key.vaultIds, vaultId)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'vault_forbidden', message: 'This key is not bound to that vault.' },
        { status: 403 },
      ),
    };
  }

  const db = getDb();

  const vault = await db
    .select({ id: vaults.id, name: vaults.name, userId: vaults.userId })
    .from(vaults)
    .where(eq(vaults.id, vaultId))
    .then((__r) => __r[0]);
  if (!vault || vault.userId !== key.userId) {
    return { ok: false, response: NextResponse.json({ error: 'vault_not_found' }, { status: 404 }) };
  }

  const membership = await db
    .select({ id: vaultDocuments.id })
    .from(vaultDocuments)
    .where(and(eq(vaultDocuments.vaultId, vaultId), eq(vaultDocuments.documentId, documentId)))
    .then((__r) => __r[0]);
  if (!membership) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'document_not_in_vault', message: 'That document is not in this vault.' },
        { status: 404 },
      ),
    };
  }

  const document = await db
    .select()
    .from(documents)
    .where(and(eq(documents.id, documentId), eq(documents.userId, key.userId)))
    .then((__r) => __r[0]);
  if (!document) {
    return { ok: false, response: NextResponse.json({ error: 'document_not_found' }, { status: 404 }) };
  }

  const sessionHeader = request.headers.get('x-session-id');
  let session: { sessionId: string; expiresAt: Date } | null = null;
  if (sessionHeader) {
    const verified = await verifyAgentSession(sessionHeader);
    if (verified.valid && verified.expiresAt && verified.agentKeyId === key.id && verified.vaultId === vaultId) {
      session = { sessionId: sessionHeader, expiresAt: verified.expiresAt };
    }
  }

  return { ok: true, data: { document, vault: { id: vault.id, name: vault.name }, session } };
}
