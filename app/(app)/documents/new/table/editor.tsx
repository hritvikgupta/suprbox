'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save, Plus, Trash2, Settings2 } from 'lucide-react';
import MetadataPanel from '../../_shared/MetadataPanel';

type Column = { id: string; name: string };
type Row = Record<string, string>;

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

export type TableEditorProps = {
  documentId?: number;
  initialName?: string;
  initialColumns?: Column[];
  initialRows?: Row[];
  initialSensitivity?: string;
  initialTags?: string[];
};

function toCSV(columns: Column[], rows: Row[]): string {
  const escape = (v: string) => {
    if (v == null) return '';
    const needs = /[",\n\r]/.test(v);
    const s = v.replace(/"/g, '""');
    return needs ? `"${s}"` : s;
  };
  const header = columns.map((c) => escape(c.name)).join(',');
  const body = rows.map((r) => columns.map((c) => escape(r[c.id] ?? '')).join(',')).join('\n');
  return body ? `${header}\n${body}\n` : `${header}\n`;
}

export default function TableEditor({
  documentId,
  initialName,
  initialColumns,
  initialRows,
  initialSensitivity = '',
  initialTags = [],
}: TableEditorProps = {}) {
  const router = useRouter();
  const isEditMode = typeof documentId === 'number';
  const [name, setName] = useState(initialName ?? 'untitled.csv');
  const [columns, setColumns] = useState<Column[]>(
    initialColumns ?? [
      { id: uid(), name: 'Name' },
      { id: uid(), name: 'Status' },
      { id: uid(), name: 'Notes' },
    ],
  );
  const [rows, setRows] = useState<Row[]>(initialRows ?? [{}, {}, {}]);
  const [sensitivity, setSensitivity] = useState(initialSensitivity);
  const [tags, setTags] = useState<string[]>(initialTags);
  const [showMeta, setShowMeta] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editingHeader, setEditingHeader] = useState<string | null>(null);

  function addColumn() {
    setColumns((cs) => [...cs, { id: uid(), name: `Column ${cs.length + 1}` }]);
  }
  function deleteColumn(id: string) {
    setColumns((cs) => cs.filter((c) => c.id !== id));
    setRows((rs) =>
      rs.map((r) => {
        const { [id]: _, ...rest } = r;
        return rest;
      }),
    );
  }
  function renameColumn(id: string, name: string) {
    setColumns((cs) => cs.map((c) => (c.id === id ? { ...c, name } : c)));
  }
  function addRow() {
    setRows((rs) => [...rs, {}]);
  }
  function deleteRow(idx: number) {
    setRows((rs) => rs.filter((_, i) => i !== idx));
  }
  function setCell(rowIdx: number, colId: string, value: string) {
    setRows((rs) => rs.map((r, i) => (i === rowIdx ? { ...r, [colId]: value } : r)));
  }

  async function handleSave() {
    const filename = name.trim().endsWith('.csv') ? name.trim() : `${name.trim() || 'untitled'}.csv`;
    setSaving(true);
    setError('');
    const csv = toCSV(columns, rows);

    if (isEditMode) {
      const putRes = await fetch(`/api/documents/${documentId}/content`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: csv, mimeType: 'text/csv' }),
      });
      if (!putRes.ok) {
        const data = await putRes.json().catch(() => null);
        setSaving(false);
        setError(data?.error || 'Save failed');
        return;
      }
      await fetch(`/api/documents/${documentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: filename, sensitivity: sensitivity || null, tags }),
      });
      setSaving(false);
      router.push('/documents');
      router.refresh();
      return;
    }

    const blob = new Blob([csv], { type: 'text/csv' });
    const file = new File([blob], filename, { type: 'text/csv' });
    const fd = new FormData();
    fd.append('file', file);
    if (sensitivity) fd.append('sensitivity', sensitivity);
    if (tags.length) fd.append('tags', JSON.stringify(tags));
    const res = await fetch('/api/documents', { method: 'POST', body: fd });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error || 'Save failed');
      return;
    }
    router.push('/documents');
    router.refresh();
  }

  return (
    <div className="p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/documents" className="btn" style={{ height: 28 }}>
            <ArrowLeft size={13} /> Back
          </Link>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="filename.csv"
            style={{
              height: 28,
              padding: '0 10px',
              fontSize: 13,
              fontWeight: 600,
              minWidth: 240,
              border: '0.5px solid var(--line)',
              borderRadius: 'var(--radius)',
              background: 'var(--surface)',
            }}
          />
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="btn" onClick={addRow}>
            <Plus size={13} /> Row
          </button>
          <button type="button" className="btn" onClick={addColumn}>
            <Plus size={13} /> Column
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setShowMeta((v) => !v)}
            style={{ borderColor: showMeta ? 'var(--accent)' : undefined }}
            title="Sensitivity & tags"
          >
            <Settings2 size={13} /> {sensitivity || 'Internal'}
            {tags.length > 0 && (
              <span style={{ color: 'var(--muted)', fontSize: 11 }}>· {tags.length} tag{tags.length === 1 ? '' : 's'}</span>
            )}
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
            <Save size={13} /> {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {showMeta && (
        <MetadataPanel
          sensitivity={sensitivity}
          tags={tags}
          onChange={(m) => {
            setSensitivity(m.sensitivity);
            setTags(m.tags);
          }}
        />
      )}

      {error && (
        <div
          className="p-2.5 text-[12px]"
          style={{
            background: 'var(--surface)',
            border: '0.5px solid var(--err)',
            borderRadius: 'var(--radius)',
            color: 'var(--err)',
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          background: 'var(--surface)',
          border: '0.5px solid var(--line)',
          borderRadius: 'var(--radius)',
          overflow: 'auto',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
          <thead>
            <tr style={{ background: 'var(--surface-sunk)' }}>
              <th
                style={{
                  width: 36,
                  padding: '6px 8px',
                  borderBottom: '0.5px solid var(--line)',
                  borderRight: '0.5px solid var(--line)',
                  color: 'var(--muted)',
                  fontWeight: 500,
                  fontSize: 11,
                }}
              >
                #
              </th>
              {columns.map((c) => (
                <th
                  key={c.id}
                  style={{
                    padding: 0,
                    borderBottom: '0.5px solid var(--line)',
                    borderRight: '0.5px solid var(--line)',
                    textAlign: 'left',
                    fontWeight: 600,
                    minWidth: 140,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '0 8px' }}>
                    <HeaderInput
                      value={c.name}
                      editing={editingHeader === c.id}
                      onStart={() => setEditingHeader(c.id)}
                      onCommit={(v) => {
                        renameColumn(c.id, v);
                        setEditingHeader(null);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => deleteColumn(c.id)}
                      title="Delete column"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--muted)',
                        padding: 4,
                      }}
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </th>
              ))}
              <th style={{ width: 36, borderBottom: '0.5px solid var(--line)' }} />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr key={rIdx}>
                <td
                  style={{
                    padding: '4px 8px',
                    borderBottom: '0.5px solid var(--line)',
                    borderRight: '0.5px solid var(--line)',
                    color: 'var(--muted)',
                    fontSize: 11,
                    background: 'var(--surface-sunk)',
                    textAlign: 'center',
                  }}
                >
                  {rIdx + 1}
                </td>
                {columns.map((c) => (
                  <td
                    key={c.id}
                    style={{
                      padding: 0,
                      borderBottom: '0.5px solid var(--line)',
                      borderRight: '0.5px solid var(--line)',
                    }}
                  >
                    <input
                      value={row[c.id] ?? ''}
                      onChange={(e) => setCell(rIdx, c.id, e.target.value)}
                      style={{
                        width: '100%',
                        height: 30,
                        padding: '0 8px',
                        border: 'none',
                        outline: 'none',
                        background: 'transparent',
                        fontSize: 12.5,
                        color: 'var(--ink)',
                      }}
                    />
                  </td>
                ))}
                <td style={{ borderBottom: '0.5px solid var(--line)', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => deleteRow(rIdx)}
                    title="Delete row"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--muted)',
                      padding: 4,
                    }}
                  >
                    <Trash2 size={11} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          type="button"
          onClick={addRow}
          style={{
            width: '100%',
            padding: '8px 12px',
            background: 'transparent',
            border: 'none',
            borderTop: '0.5px solid var(--line)',
            cursor: 'pointer',
            color: 'var(--muted)',
            fontSize: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Plus size={12} /> Add row
        </button>
      </div>
    </div>
  );
}

function HeaderInput({
  value,
  editing,
  onStart,
  onCommit,
}: {
  value: string;
  editing: boolean;
  onStart: () => void;
  onCommit: (v: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      setDraft(value);
      ref.current?.focus();
      ref.current?.select();
    }
  }, [editing, value]);

  if (!editing) {
    return (
      <button
        type="button"
        onClick={onStart}
        style={{
          flex: 1,
          textAlign: 'left',
          background: 'transparent',
          border: 'none',
          padding: '8px 0',
          cursor: 'text',
          color: 'var(--ink)',
          fontSize: 12.5,
          fontWeight: 600,
        }}
      >
        {value || <span style={{ color: 'var(--muted)' }}>Untitled</span>}
      </button>
    );
  }
  return (
    <input
      ref={ref}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => onCommit(draft)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onCommit(draft);
        if (e.key === 'Escape') onCommit(value);
      }}
      style={{
        flex: 1,
        height: 28,
        padding: '0 0',
        border: 'none',
        outline: 'none',
        background: 'transparent',
        fontSize: 12.5,
        fontWeight: 600,
        color: 'var(--ink)',
      }}
    />
  );
}
