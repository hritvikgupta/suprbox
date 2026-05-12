import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { documents } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { readBlob, storeBlob } from '@/lib/documents/storage';
import { indexDocument } from '@/lib/documents/index-doc';
import { ingestIntoMemories } from '@/lib/documents/memories';
import { humanFileSize, relativeTime } from '@/lib/utils/format';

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

  const blob = await readBlob(id);
  if (!blob) return NextResponse.json({ error: 'No content' }, { status: 404 });

  return new NextResponse(new Uint8Array(blob.content), {
    status: 200,
    headers: {
      'Content-Type': blob.mimeType,
      'Content-Length': String(blob.sizeBytes),
      'Content-Disposition': `inline; filename="${encodeURIComponent(doc.name)}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });

  const doc = await loadOwned(user.id, id);
  if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const ct = request.headers.get('content-type') || '';
  let buffer: Buffer;
  let mimeType = doc.mimeType ?? 'application/octet-stream';

  if (ct.includes('application/json')) {
    const body = (await request.json().catch(() => null)) as { content?: string; mimeType?: string } | null;
    if (!body || typeof body.content !== 'string') {
      return NextResponse.json({ error: 'Missing content' }, { status: 400 });
    }
    if (body.mimeType) mimeType = body.mimeType;
    buffer = Buffer.from(body.content, 'utf-8');
  } else {
    const ab = await request.arrayBuffer();
    buffer = Buffer.from(ab);
    if (ct) mimeType = ct.split(';')[0].trim() || mimeType;
  }

  await storeBlob({ documentId: id, userId: user.id, mimeType, buffer });

  const db = getDb();
  await db
    .update(documents)
    .set({ modified: relativeTime(new Date()), size: humanFileSize(buffer.byteLength) })
    .where(eq(documents.id, id));

  // Re-index in the background so save returns immediately to the user.
  // The user has already seen the new bytes; PII/memory refresh can happen async.
  void (async () => {
    try {
      const indexed = await indexDocument({ documentId: id, buffer, mimeType, filename: doc.name });
      await ingestIntoMemories({ documentId: id, userId: user.id });
      if (!doc.sensitivity && indexed.inferredSensitivity && indexed.inferredSensitivity !== doc.tag) {
        await db
          .update(documents)
          .set({ tag: indexed.inferredSensitivity, tagClass: TAG_TO_CLASS[indexed.inferredSensitivity] || 'tag-internal' })
          .where(eq(documents.id, id));
      }
    } catch (err) {
      console.error('Background re-index failed for document', id, err);
    }
  })();

  return NextResponse.json({
    id,
    sizeBytes: buffer.byteLength,
    mimeType,
  });
}
