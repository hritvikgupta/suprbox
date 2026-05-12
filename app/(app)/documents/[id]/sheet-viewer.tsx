'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, Search } from 'lucide-react';

type Sheet = { name: string; rows: string[][] };
type Doc = {
  id: number;
  name: string;
  mimeType: string;
  size: string;
  tag: string;
  sensitivity: string;
  tags: string[];
};

function colLabel(idx: number) {
  let s = '';
  let n = idx;
  while (n >= 0) {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  }
  return s;
}

export default function SheetViewer({ doc, sheets }: { doc: Doc; sheets: Sheet[] }) {
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState('');
  const contentUrl = `/api/documents/${doc.id}/content`;
  const sheet = sheets[active] ?? { name: '—', rows: [] };

  const maxCols = useMemo(() => {
    let m = 0;
    for (const r of sheet.rows) m = Math.max(m, r.length);
    return Math.max(m, 1);
  }, [sheet]);

  const filteredRows = useMemo(() => {
    if (!query.trim()) return sheet.rows;
    const q = query.toLowerCase();
    return sheet.rows.filter((r) => r.some((c) => String(c).toLowerCase().includes(q)));
  }, [sheet, query]);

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
              {doc.mimeType || 'spreadsheet'} · {doc.size} · {doc.sensitivity || doc.tag}
              {doc.tags.length > 0 && ` · ${doc.tags.join(', ')}`}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '0 8px',
              height: 28,
              border: '0.5px solid var(--line)',
              borderRadius: 'var(--radius)',
              background: 'var(--surface)',
            }}
          >
            <Search size={12} style={{ color: 'var(--muted)' }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search rows"
              style={{
                width: 180,
                height: 26,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontSize: 12,
                color: 'var(--ink)',
              }}
            />
          </div>
          <a href={contentUrl} download={doc.name} className="btn">
            <Download size={13} /> Download
          </a>
        </div>
      </div>

      {/* Sheet tabs */}
      {sheets.length > 1 && (
        <div
          style={{
            display: 'flex',
            gap: 2,
            padding: 4,
            background: 'var(--surface-sunk)',
            border: '0.5px solid var(--line)',
            borderRadius: 'var(--radius)',
            overflowX: 'auto',
          }}
        >
          {sheets.map((s, i) => (
            <button
              key={s.name + i}
              type="button"
              onClick={() => setActive(i)}
              style={{
                padding: '4px 12px',
                fontSize: 12,
                background: active === i ? 'var(--surface)' : 'transparent',
                border: active === i ? '0.5px solid var(--line)' : '0.5px solid transparent',
                borderRadius: 4,
                cursor: 'pointer',
                color: 'var(--ink-2)',
                whiteSpace: 'nowrap',
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      <div
        style={{
          flex: 1,
          background: 'var(--surface)',
          border: '0.5px solid var(--line)',
          borderRadius: 'var(--radius)',
          overflow: 'auto',
          minHeight: 480,
        }}
      >
        {filteredRows.length === 0 ? (
          <div className="p-6 text-center text-[12.5px]" style={{ color: 'var(--muted)' }}>
            {query ? 'No rows match your search.' : 'This sheet is empty.'}
          </div>
        ) : (
          <table
            style={{
              borderCollapse: 'collapse',
              fontSize: 12.5,
              minWidth: '100%',
              fontFamily: 'ui-sans-serif, system-ui, sans-serif',
            }}
          >
            <thead style={{ position: 'sticky', top: 0, zIndex: 2 }}>
              <tr>
                <th
                  style={{
                    minWidth: 44,
                    padding: '4px 8px',
                    background: 'var(--surface-sunk)',
                    borderBottom: '1px solid var(--line)',
                    borderRight: '0.5px solid var(--line)',
                    color: 'var(--muted)',
                    fontSize: 11,
                    fontWeight: 500,
                    position: 'sticky',
                    left: 0,
                    zIndex: 3,
                  }}
                />
                {Array.from({ length: maxCols }, (_, i) => (
                  <th
                    key={i}
                    style={{
                      minWidth: 110,
                      padding: '4px 10px',
                      background: 'var(--surface-sunk)',
                      borderBottom: '1px solid var(--line)',
                      borderRight: '0.5px solid var(--line)',
                      textAlign: 'left',
                      color: 'var(--muted)',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    {colLabel(i)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, rIdx) => (
                <tr key={rIdx}>
                  <td
                    style={{
                      padding: '4px 8px',
                      borderBottom: '0.5px solid var(--line)',
                      borderRight: '0.5px solid var(--line)',
                      background: 'var(--surface-sunk)',
                      color: 'var(--muted)',
                      fontSize: 11,
                      textAlign: 'center',
                      position: 'sticky',
                      left: 0,
                      zIndex: 1,
                    }}
                  >
                    {rIdx + 1}
                  </td>
                  {Array.from({ length: maxCols }, (_, cIdx) => (
                    <td
                      key={cIdx}
                      style={{
                        padding: '4px 10px',
                        borderBottom: '0.5px solid var(--line)',
                        borderRight: '0.5px solid var(--line)',
                        whiteSpace: 'nowrap',
                        color: 'var(--ink)',
                      }}
                      title={row[cIdx] ?? ''}
                    >
                      {row[cIdx] ?? ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
