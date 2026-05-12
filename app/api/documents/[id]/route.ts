import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { documents } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';

const TAG_TO_CLASS: Record<string, string> = {
  Internal: 'tag-internal',
  Confidential: 'tag-confidential',
  Restricted: 'tag-restricted',
};

async function loadOwned(userId: number, id: number) {
  const rows = await getDb()
    .select()
    .from(documents)
    .where(and(eq(documents.id, id), eq(documents.userId, userId)));
  return rows[0] ?? null;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  const doc = await loadOwned(user.id, id);
  if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(doc);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  const doc = await loadOwned(user.id, id);
  if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const body = (await request.json().catch(() => null)) as
    | { name?: string; sensitivity?: string | null; tags?: string[] }
    | null;
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const updates: Partial<typeof documents.$inferInsert> = {};
  if (typeof body.name === 'string' && body.name.trim()) updates.name = body.name.trim();
  if ('sensitivity' in body) {
    const s = body.sensitivity ? String(body.sensitivity).trim() : null;
    updates.sensitivity = s;
    if (s) {
      updates.tag = s;
      updates.tagClass = TAG_TO_CLASS[s] || 'tag-internal';
    }
  }
  if (Array.isArray(body.tags)) {
    updates.tags = JSON.stringify(body.tags.map((t) => String(t).trim()).filter(Boolean));
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ ok: true });
  }

  await getDb().update(documents).set(updates).where(eq(documents.id, id));
  const refreshed = await loadOwned(user.id, id);
  return NextResponse.json(refreshed);
}
