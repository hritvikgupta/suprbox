import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { documents, vaults } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { storeBlob } from '@/lib/documents/storage';
import { indexDocument } from '@/lib/documents/index-doc';
import { ingestIntoMemories } from '@/lib/documents/memories';
import { addDocumentToVault } from '@/lib/documents/membership';
import { humanFileSize, relativeTime } from '@/lib/utils/format';

const TAG_TO_CLASS: Record<string, string> = {
  Internal: 'tag-internal',
  Confidential: 'tag-confidential',
  Restricted: 'tag-restricted',
};

function iconFor(mimeType: string): string {
  if (mimeType.startsWith('image/')) return 'Image';
  if (mimeType.includes('spreadsheet') || mimeType === 'text/csv') return 'FileSpreadsheet';
  if (mimeType === 'application/pdf') return 'FileText';
  if (mimeType.startsWith('text/')) return 'FileText';
  return 'File';
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const docs = await getDb().select().from(documents).where(eq(documents.userId, user.id));
  return NextResponse.json(docs);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const formData = await request.formData().catch(() => null);
  if (!formData) return NextResponse.json({ error: 'Expected multipart/form-data' }, { status: 400 });

  const file = formData.get('file');
  const vaultIdRaw = formData.get('vaultId');
  const sensitivityRaw = formData.get('sensitivity');
  const tagsRaw = formData.get('tags');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Missing file' }, { status: 400 });

  const sensitivity = typeof sensitivityRaw === 'string' && sensitivityRaw.trim() ? sensitivityRaw.trim() : null;
  let tags: string[] = [];
  if (typeof tagsRaw === 'string' && tagsRaw.trim()) {
    try {
      const parsed = JSON.parse(tagsRaw);
      if (Array.isArray(parsed)) tags = parsed.map((v) => String(v).trim()).filter(Boolean);
    } catch {
      tags = tagsRaw.split(',').map((v) => v.trim()).filter(Boolean);
    }
  }

  let vaultId: number | null = null;
  if (vaultIdRaw !== null && vaultIdRaw !== '') {
    const parsed = Number(vaultIdRaw);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return NextResponse.json({ error: 'Invalid vault id' }, { status: 400 });
    }
    vaultId = parsed;
  }

  const db = getDb();
  if (vaultId !== null) {
    const vault = await db
      .select({ id: vaults.id })
      .from(vaults)
      .where(and(eq(vaults.id, vaultId), eq(vaults.userId, user.id)))
      .then((__r) => __r[0]);
    if (!vault) return NextResponse.json({ error: 'Vault not found' }, { status: 404 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const mimeType = file.type || 'application/octet-stream';

  const [created] = await db
    .insert(documents)
    .values({
      userId: user.id,
      vaultId,
      name: file.name,
      icon: iconFor(mimeType),
      modified: relativeTime(new Date()),
      size: humanFileSize(buffer.byteLength),
      tag: sensitivity || 'Internal',
      tagClass: TAG_TO_CLASS[sensitivity || ''] || 'tag-internal',
      sensitivity,
      tags: JSON.stringify(tags),
    })
    .returning();

  await storeBlob({ documentId: created.id, userId: user.id, mimeType, buffer });
  const indexed = await indexDocument({ documentId: created.id, buffer, mimeType, filename: file.name });
  await ingestIntoMemories({ documentId: created.id, userId: user.id });

  if (!sensitivity && indexed.inferredSensitivity && indexed.inferredSensitivity !== created.tag) {
    await db
      .update(documents)
      .set({ tag: indexed.inferredSensitivity, tagClass: TAG_TO_CLASS[indexed.inferredSensitivity] || 'tag-internal' })
      .where(eq(documents.id, created.id));
  }

  if (vaultId !== null) {
    await addDocumentToVault(user.id, vaultId, created.id);
  }

  return NextResponse.json(
    {
      id: created.id,
      name: created.name,
      mimeType,
      sizeBytes: buffer.byteLength,
      vaultId,
      extracted: indexed.extracted,
      detectedTypes: indexed.detectedTypes,
      inferredSensitivity: indexed.inferredSensitivity,
      pageCount: indexed.pageOffsets.length,
    },
    { status: 201 },
  );
}
