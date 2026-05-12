import { NextResponse } from 'next/server';
import { and, asc, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { chatMessages, chatSessions, vaults } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';

async function loadSession(userId: number, vaultId: number, sid: number) {
  const rows = await getDb()
    .select()
    .from(chatSessions)
    .where(
      and(
        eq(chatSessions.id, sid),
        eq(chatSessions.userId, userId),
        eq(chatSessions.vaultId, vaultId),
      ),
    );
  return rows[0] ?? null;
}

async function checkVault(userId: number, vaultId: number) {
  const rows = await getDb()
    .select({ id: vaults.id })
    .from(vaults)
    .where(and(eq(vaults.id, vaultId), eq(vaults.userId, userId)));
  return rows[0] ?? null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; sid: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id, sid: sidRaw } = await params;
  const vaultId = Number(id);
  const sid = Number(sidRaw);
  if (!Number.isInteger(vaultId) || !Number.isInteger(sid))
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 });

  const vault = await checkVault(user.id, vaultId);
  if (!vault) return NextResponse.json({ error: 'Vault not found' }, { status: 404 });

  const session = await loadSession(user.id, vaultId, sid);
  if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });

  const rows = await getDb()
    .select({ id: chatMessages.id, role: chatMessages.role, parts: chatMessages.parts, createdAt: chatMessages.createdAt })
    .from(chatMessages)
    .where(eq(chatMessages.sessionId, sid))
    .orderBy(asc(chatMessages.id));

  const messages = rows.map((r) => {
    let parts: unknown = [];
    try {
      parts = JSON.parse(r.parts);
    } catch {
      parts = [];
    }
    return { id: String(r.id), role: r.role, parts };
  });

  return NextResponse.json({ session, messages });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; sid: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id, sid: sidRaw } = await params;
  const vaultId = Number(id);
  const sid = Number(sidRaw);
  if (!Number.isInteger(vaultId) || !Number.isInteger(sid))
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 });

  const session = await loadSession(user.id, vaultId, sid);
  if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });

  const body = (await request.json().catch(() => ({}))) as { title?: string };
  if (typeof body.title !== 'string' || !body.title.trim()) {
    return NextResponse.json({ error: 'title required' }, { status: 400 });
  }

  const [updated] = await getDb()
    .update(chatSessions)
    .set({ title: body.title.trim(), updatedAt: new Date() })
    .where(eq(chatSessions.id, sid))
    .returning();

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; sid: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id, sid: sidRaw } = await params;
  const vaultId = Number(id);
  const sid = Number(sidRaw);
  if (!Number.isInteger(vaultId) || !Number.isInteger(sid))
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 });

  const session = await loadSession(user.id, vaultId, sid);
  if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });

  const db = getDb();
  await db.delete(chatMessages).where(eq(chatMessages.sessionId, sid));
  await db.delete(chatSessions).where(eq(chatSessions.id, sid));

  return NextResponse.json({ ok: true });
}
