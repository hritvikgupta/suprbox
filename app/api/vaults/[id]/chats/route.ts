import { NextResponse } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { chatSessions, vaults } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';

async function getVault(userId: number, vaultId: number) {
  const rows = await getDb()
    .select({ id: vaults.id })
    .from(vaults)
    .where(and(eq(vaults.id, vaultId), eq(vaults.userId, userId)));
  return rows[0] ?? null;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const vaultId = Number(id);
  if (!Number.isInteger(vaultId)) return NextResponse.json({ error: 'Invalid vault id' }, { status: 400 });

  const vault = await getVault(user.id, vaultId);
  if (!vault) return NextResponse.json({ error: 'Vault not found' }, { status: 404 });

  const sessions = await getDb()
    .select({
      id: chatSessions.id,
      title: chatSessions.title,
      createdAt: chatSessions.createdAt,
      updatedAt: chatSessions.updatedAt,
    })
    .from(chatSessions)
    .where(and(eq(chatSessions.userId, user.id), eq(chatSessions.vaultId, vaultId)))
    .orderBy(desc(chatSessions.updatedAt));

  return NextResponse.json({ sessions });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const vaultId = Number(id);
  if (!Number.isInteger(vaultId)) return NextResponse.json({ error: 'Invalid vault id' }, { status: 400 });

  const vault = await getVault(user.id, vaultId);
  if (!vault) return NextResponse.json({ error: 'Vault not found' }, { status: 404 });

  const body = (await request.json().catch(() => ({}))) as { title?: string };
  const title = body.title?.trim() || 'New chat';

  const [created] = await getDb()
    .insert(chatSessions)
    .values({ userId: user.id, vaultId, title })
    .returning();

  return NextResponse.json(created, { status: 201 });
}
