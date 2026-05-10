import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { documents, vaultDocuments, vaults } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, ctx: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const vaultId = Number(id);
  if (!Number.isInteger(vaultId)) return NextResponse.json({ error: 'Invalid vault id' }, { status: 400 });

  const db = getDb();
  const owned = await db
    .select({ id: vaults.id })
    .from(vaults)
    .where(and(eq(vaults.id, vaultId), eq(vaults.userId, user.id)))
    .then((__r) => __r[0]);
  if (!owned) return NextResponse.json({ error: 'Vault not found' }, { status: 404 });

  // Drop memberships only — documents stay in storage and other vaults.
  await db.delete(vaultDocuments).where(eq(vaultDocuments.vaultId, vaultId));
  // Detach any document whose home vault was this one.
  await db
    .update(documents)
    .set({ vaultId: null })
    .where(and(eq(documents.vaultId, vaultId), eq(documents.userId, user.id)));
  await db.delete(vaults).where(and(eq(vaults.id, vaultId), eq(vaults.userId, user.id)));
  return NextResponse.json({ ok: true });
}
