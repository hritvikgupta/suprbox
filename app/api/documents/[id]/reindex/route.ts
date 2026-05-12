import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { documents } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { readBlob } from '@/lib/documents/storage';
import { indexDocument } from '@/lib/documents/index-doc';
import { ingestIntoMemories } from '@/lib/documents/memories';

type RouteContext = { params: Promise<{ id: string }> };

const TAG_TO_CLASS: Record<string, string> = {
  Internal: 'tag-internal',
  Confidential: 'tag-confidential',
  Restricted: 'tag-restricted',
};

export async function POST(_req: Request, ctx: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await ctx.params;
  const documentId = Number(id);
  if (!Number.isInteger(documentId)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });

  const db = getDb();
  const document = await db
    .select()
    .from(documents)
    .where(and(eq(documents.id, documentId), eq(documents.userId, user.id)))
    .then((__r) => __r[0]);
  if (!document) return NextResponse.json({ error: 'Document not found' }, { status: 404 });

  const blob = await readBlob(documentId);
  if (!blob) return NextResponse.json({ error: 'No content to reindex' }, { status: 400 });

  const result = await indexDocument({
    documentId,
    buffer: Buffer.from(blob.content),
    mimeType: blob.mimeType,
    filename: document.name,
  });
  await ingestIntoMemories({ documentId, userId: user.id });

  if (result.inferredSensitivity && result.inferredSensitivity !== document.tag) {
    await db
      .update(documents)
      .set({ tag: result.inferredSensitivity, tagClass: TAG_TO_CLASS[result.inferredSensitivity] || 'tag-internal' })
      .where(eq(documents.id, documentId));
  }

  return NextResponse.json({
    documentId,
    detectedTypes: result.detectedTypes,
    inferredSensitivity: result.inferredSensitivity,
    inferredTags: result.inferredTags,
  });
}
