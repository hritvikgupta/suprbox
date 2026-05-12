'use client';

import Link from 'next/link';
import { ArrowLeft, Download } from 'lucide-react';

export default function GenericViewer({
  doc,
}: {
  doc: {
    id: number;
    name: string;
    mimeType: string;
    size: string;
    tag: string;
    sensitivity: string;
    tags: string[];
  };
}) {
  const contentUrl = `/api/documents/${doc.id}/content`;
  const mime = doc.mimeType;
  const isPdf = mime === 'application/pdf' || doc.name.toLowerCase().endsWith('.pdf');
  const isImage = mime.startsWith('image/');
  const isText = mime.startsWith('text/') || /\.(txt|json|log)$/i.test(doc.name);

  return (
    <div className="p-4 flex flex-col gap-3" style={{ height: '100%' }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/documents" className="btn" style={{ height: 28 }}>
            <ArrowLeft size={13} /> Back
          </Link>
          <div>
            <div className="text-[14px] font-semibold tracking-tight">{doc.name}</div>
            <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
              {mime || 'unknown'} · {doc.size} · {doc.sensitivity || doc.tag}
              {doc.tags.length > 0 && ` · ${doc.tags.join(', ')}`}
            </div>
          </div>
        </div>
        <a href={contentUrl} download={doc.name} className="btn">
          <Download size={13} /> Download
        </a>
      </div>

      <div
        style={{
          flex: 1,
          minHeight: 520,
          background: 'var(--surface)',
          border: '0.5px solid var(--line)',
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {isPdf ? (
          <iframe
            src={contentUrl}
            title={doc.name}
            style={{ width: '100%', height: '100%', border: 'none', minHeight: 520 }}
          />
        ) : isImage ? (
          <img
            src={contentUrl}
            alt={doc.name}
            style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain' }}
          />
        ) : isText ? (
          <TextPreview url={contentUrl} />
        ) : (
          <div className="text-[12.5px] p-6 text-center" style={{ color: 'var(--muted)' }}>
            Preview not available for this file type.
            <br />
            <a href={contentUrl} download={doc.name} style={{ color: 'var(--accent)' }}>
              Download {doc.name}
            </a>{' '}
            to view it.
          </div>
        )}
      </div>
    </div>
  );
}

function TextPreview({ url }: { url: string }) {
  return (
    <iframe
      src={url}
      title="text-preview"
      style={{
        width: '100%',
        height: '100%',
        border: 'none',
        background: 'var(--surface)',
        minHeight: 520,
      }}
    />
  );
}
