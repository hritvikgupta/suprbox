'use client';

import Link from 'next/link';
import { ArrowLeft, Download } from 'lucide-react';

type Doc = {
  id: number;
  name: string;
  mimeType: string;
  size: string;
  tag: string;
  sensitivity: string;
  tags: string[];
};

export default function DocxViewer({ doc, html }: { doc: Doc; html: string }) {
  const contentUrl = `/api/documents/${doc.id}/content`;
  return (
    <div className="p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/documents" className="btn" style={{ height: 28 }}>
            <ArrowLeft size={13} /> Back
          </Link>
          <div>
            <div className="text-[14px] font-semibold tracking-tight">{doc.name}</div>
            <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
              Word document · {doc.size} · {doc.sensitivity || doc.tag}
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
          background: 'var(--surface-sunk)',
          border: '0.5px solid var(--line)',
          borderRadius: 'var(--radius)',
          padding: '24px 0',
          minHeight: 600,
        }}
      >
        <div
          className="docx-page"
          style={{
            maxWidth: 820,
            margin: '0 auto',
            background: '#ffffff',
            color: '#1f2328',
            padding: '64px 72px',
            borderRadius: 4,
            boxShadow: '0 1px 3px rgba(0,0,0,0.08), 0 4px 16px rgba(0,0,0,0.06)',
            fontFamily: '"Calibri", "Segoe UI", system-ui, sans-serif',
            fontSize: 14.5,
            lineHeight: 1.7,
          }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>

      <style jsx global>{`
        .docx-page h1 {
          font-size: 26px;
          font-weight: 700;
          margin: 18px 0 10px;
          letter-spacing: -0.01em;
        }
        .docx-page h2 {
          font-size: 20px;
          font-weight: 700;
          margin: 18px 0 8px;
        }
        .docx-page h3 {
          font-size: 17px;
          font-weight: 600;
          margin: 16px 0 6px;
        }
        .docx-page p {
          margin: 8px 0;
        }
        .docx-page ul,
        .docx-page ol {
          padding-left: 28px;
          margin: 8px 0;
        }
        .docx-page table {
          border-collapse: collapse;
          margin: 12px 0;
        }
        .docx-page table td,
        .docx-page table th {
          border: 1px solid #d0d7de;
          padding: 6px 10px;
        }
        .docx-page img {
          max-width: 100%;
          height: auto;
        }
        .docx-page a {
          color: #0969da;
          text-decoration: underline;
        }
        .docx-page blockquote {
          margin: 12px 0;
          padding: 4px 14px;
          border-left: 3px solid #d0d7de;
          color: #57606a;
        }
      `}</style>
    </div>
  );
}
