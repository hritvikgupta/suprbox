import { and, eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { getDb } from '@/lib/db';
import { documents } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { readBlob } from '@/lib/documents/storage';
import MarkdownEditor from '../new/md/editor';
import TableEditor from '../new/table/editor';
import GenericViewer from './viewer';
import SheetViewer from './sheet-viewer';
import DocxViewer from './docx-viewer';
import { parseCSV } from './csv';

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return notFound();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) return notFound();

  const db = getDb();
  const rows = await db
    .select()
    .from(documents)
    .where(and(eq(documents.id, id), eq(documents.userId, user.id)));
  const doc = rows[0];
  if (!doc) return notFound();

  const tags: string[] = (() => {
    try {
      const v = JSON.parse(doc.tags);
      return Array.isArray(v) ? v.map(String) : [];
    } catch {
      return [];
    }
  })();
  const sensitivity = doc.sensitivity ?? doc.tag ?? '';

  const mime = doc.mimeType ?? '';
  const lowerName = doc.name.toLowerCase();
  const isMarkdown = mime === 'text/markdown' || lowerName.endsWith('.md') || lowerName.endsWith('.markdown');
  const isCsv = mime === 'text/csv' || lowerName.endsWith('.csv');
  const isXlsx =
    mime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    mime === 'application/vnd.ms-excel' ||
    lowerName.endsWith('.xlsx') ||
    lowerName.endsWith('.xls');
  const isDocx =
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    lowerName.endsWith('.docx');

  if (isMarkdown) {
    const blob = await readBlob(id);
    const content = blob ? blob.content.toString('utf-8') : '';
    return (
      <MarkdownEditor
        documentId={id}
        initialName={doc.name}
        initialContent={content}
        initialSensitivity={sensitivity}
        initialTags={tags}
      />
    );
  }

  if (isCsv) {
    const blob = await readBlob(id);
    const csv = blob ? blob.content.toString('utf-8') : '';
    const { columns, rows: parsedRows } = parseCSV(csv);
    return (
      <TableEditor
        documentId={id}
        initialName={doc.name}
        initialColumns={columns}
        initialRows={parsedRows}
        initialSensitivity={sensitivity}
        initialTags={tags}
      />
    );
  }

  if (isXlsx) {
    const blob = await readBlob(id);
    if (blob) {
      const XLSX = await import('xlsx');
      const wb = XLSX.read(blob.content, { type: 'buffer' });
      const sheets = wb.SheetNames.map((sheetName) => {
        const sheet = wb.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '', blankrows: false });
        return {
          name: sheetName,
          rows: rows.map((r) => (Array.isArray(r) ? r.map((c) => (c == null ? '' : String(c))) : [])),
        };
      });
      return (
        <SheetViewer
          doc={{ id: doc.id, name: doc.name, mimeType: mime, size: doc.size, tag: doc.tag, sensitivity, tags }}
          sheets={sheets}
        />
      );
    }
  }

  if (isDocx) {
    const blob = await readBlob(id);
    if (blob) {
      const mammoth = (await import('mammoth')).default;
      const result = await mammoth.convertToHtml({ buffer: blob.content });
      return (
        <DocxViewer
          doc={{ id: doc.id, name: doc.name, mimeType: mime, size: doc.size, tag: doc.tag, sensitivity, tags }}
          html={result.value}
        />
      );
    }
  }

  return <GenericViewer doc={{ id: doc.id, name: doc.name, mimeType: mime, size: doc.size, tag: doc.tag, sensitivity, tags }} />;
}
