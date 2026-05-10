import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { addDocumentToVault, documentsInVault, removeDocumentFromVault } from '@/lib/documents/membership';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const vaultId = Number(id);
  if (!Number.isInteger(vaultId)) return NextResponse.json({ error: 'Invalid vault id' }, { status: 400 });
  const docs = await documentsInVault(user.id, vaultId);
  return NextResponse.json(docs);
}

export async function POST(request: Request, ctx: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const vaultId = Number(id);
  if (!Number.isInteger(vaultId)) return NextResponse.json({ error: 'Invalid vault id' }, { status: 400 });

  const body = await request.json().catch(() => null);
  const ids: unknown = body?.documentIds;
  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: 'documentIds is required' }, { status: 400 });
  }
  const docIds = ids.filter((value): value is number => Number.isInteger(value));
  for (const docId of docIds) {
    try {
      await addDocumentToVault(user.id, vaultId, docId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'failed';
      if (message === 'vault_not_found') return NextResponse.json({ error: 'Vault not found' }, { status: 404 });
      if (message === 'document_not_found') return NextResponse.json({ error: `Document ${docId} not found` }, { status: 404 });
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }
  return NextResponse.json({ ok: true, added: docIds.length });
}

export async function DELETE(request: Request, ctx: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const vaultId = Number(id);
  if (!Number.isInteger(vaultId)) return NextResponse.json({ error: 'Invalid vault id' }, { status: 400 });

  const url = new URL(request.url);
  const docIdRaw = url.searchParams.get('documentId');
  const documentId = Number(docIdRaw);
  if (!Number.isInteger(documentId)) return NextResponse.json({ error: 'documentId required' }, { status: 400 });
  try {
    await removeDocumentFromVault(user.id, vaultId, documentId);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
