'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  Save,
  Eye,
  Edit3,
  Bold,
  Italic,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  Code,
  Code2,
  Link as LinkIcon,
  Table as TableIcon,
  Minus,
  Columns,
  Settings2,
} from 'lucide-react';
import MetadataPanel from '../../_shared/MetadataPanel';

const STARTER = `# Untitled

Write your document here. Markdown is supported, including **bold**, _italic_, ~~strike~~, [links](https://example.com), and \`inline code\`.

## Lists

- Bullet item
- Another item
  - Nested item

1. First
2. Second

## Task list

- [x] Done
- [ ] Todo

## Table

| Feature | Status |
| ------- | ------ |
| Editor  | ✅     |
| Preview | ✅     |

## Code

\`\`\`ts
export function greet(name: string) {
  return \`Hello, \${name}!\`;
}
\`\`\`

> Quote blocks render with an accent border.
`;

type WrapMode = 'inline' | 'line' | 'block';

const mdComponents: Components = {
  h1: (props) => <h1 style={{ fontSize: 26, fontWeight: 700, margin: '18px 0 10px', letterSpacing: '-0.01em' }} {...props} />,
  h2: (props) => <h2 style={{ fontSize: 20, fontWeight: 700, margin: '20px 0 8px', letterSpacing: '-0.01em', borderBottom: '0.5px solid var(--line)', paddingBottom: 4 }} {...props} />,
  h3: (props) => <h3 style={{ fontSize: 16, fontWeight: 600, margin: '16px 0 6px' }} {...props} />,
  h4: (props) => <h4 style={{ fontSize: 14, fontWeight: 600, margin: '14px 0 6px' }} {...props} />,
  p: (props) => <p style={{ margin: '8px 0', lineHeight: 1.65 }} {...props} />,
  ul: (props) => <ul style={{ margin: '8px 0', paddingLeft: 22, lineHeight: 1.65 }} {...props} />,
  ol: (props) => <ol style={{ margin: '8px 0', paddingLeft: 22, lineHeight: 1.65 }} {...props} />,
  li: (props) => <li style={{ margin: '2px 0' }} {...props} />,
  a: (props) => <a style={{ color: 'var(--accent)', textDecoration: 'underline', textUnderlineOffset: 2 }} target="_blank" rel="noreferrer" {...props} />,
  blockquote: (props) => (
    <blockquote
      style={{
        margin: '12px 0',
        padding: '6px 14px',
        borderLeft: '3px solid var(--accent)',
        background: 'var(--surface-sunk)',
        color: 'var(--ink-2)',
        fontStyle: 'italic',
        borderRadius: 4,
      }}
      {...props}
    />
  ),
  hr: () => <hr style={{ border: 'none', borderTop: '0.5px solid var(--line)', margin: '18px 0' }} />,
  code: ({ inline, children, ...props }: { inline?: boolean; children?: React.ReactNode } & React.HTMLAttributes<HTMLElement>) => {
    if (inline) {
      return (
        <code
          style={{
            background: 'var(--surface-sunk)',
            border: '0.5px solid var(--line)',
            padding: '1px 5px',
            borderRadius: 4,
            fontSize: '0.88em',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          }}
          {...props}
        >
          {children}
        </code>
      );
    }
    return (
      <code
        style={{
          display: 'block',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: 12.5,
          lineHeight: 1.55,
        }}
        {...props}
      >
        {children}
      </code>
    );
  },
  pre: (props) => (
    <pre
      style={{
        background: '#0e1117',
        color: '#e6edf3',
        padding: 14,
        borderRadius: 6,
        overflow: 'auto',
        margin: '12px 0',
        border: '0.5px solid var(--line)',
      }}
      {...props}
    />
  ),
  table: (props) => (
    <div style={{ overflowX: 'auto', margin: '12px 0' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }} {...props} />
    </div>
  ),
  thead: (props) => <thead style={{ background: 'var(--surface-sunk)' }} {...props} />,
  th: (props) => <th style={{ textAlign: 'left', padding: '6px 10px', borderBottom: '1px solid var(--line)', fontWeight: 600 }} {...props} />,
  td: (props) => <td style={{ padding: '6px 10px', borderBottom: '0.5px solid var(--line)' }} {...props} />,
  input: (props) => {
    if (props.type === 'checkbox') {
      return <input {...props} readOnly style={{ marginRight: 6, verticalAlign: 'middle' }} />;
    }
    return <input {...props} />;
  },
  img: (props) => <img style={{ maxWidth: '100%', borderRadius: 4, margin: '8px 0' }} alt="" {...props} />,
};

export type MarkdownEditorProps = {
  documentId?: number;
  initialName?: string;
  initialContent?: string;
  initialSensitivity?: string;
  initialTags?: string[];
};

export default function MarkdownEditor({
  documentId,
  initialName,
  initialContent,
  initialSensitivity = '',
  initialTags = [],
}: MarkdownEditorProps = {}) {
  const router = useRouter();
  const isEditMode = typeof documentId === 'number';
  const [name, setName] = useState(initialName ?? 'untitled.md');
  const [content, setContent] = useState(initialContent ?? STARTER);
  const [sensitivity, setSensitivity] = useState(initialSensitivity);
  const [tags, setTags] = useState<string[]>(initialTags);
  const [mode, setMode] = useState<'edit' | 'split' | 'preview'>('split');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showMeta, setShowMeta] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function applyWrap(before: string, after: string, placeholder: string, wrapMode: WrapMode = 'inline') {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = content.slice(start, end);
    const text = selected || placeholder;

    let insert: string;
    let cursorStart: number;
    let cursorEnd: number;

    if (wrapMode === 'line') {
      const lineStart = content.lastIndexOf('\n', start - 1) + 1;
      const before2 = content.slice(0, lineStart);
      const after2 = content.slice(lineStart);
      const lineSelEnd = end + (lineStart - start);
      const lines = content.slice(lineStart, end).split('\n');
      const modified = lines.map((ln) => `${before}${ln || placeholder}`).join('\n');
      const next = before2 + modified + content.slice(end);
      setContent(next);
      const newPos = lineStart + modified.length;
      requestAnimationFrame(() => {
        ta.focus();
        ta.setSelectionRange(newPos, newPos);
      });
      return;
    }

    if (wrapMode === 'block') {
      const needsNewlineBefore = start > 0 && content[start - 1] !== '\n';
      const needsNewlineAfter = end < content.length && content[end] !== '\n';
      insert = `${needsNewlineBefore ? '\n' : ''}${before}${text}${after}${needsNewlineAfter ? '\n' : ''}`;
      cursorStart = start + (needsNewlineBefore ? 1 : 0) + before.length;
      cursorEnd = cursorStart + text.length;
    } else {
      insert = `${before}${text}${after}`;
      cursorStart = start + before.length;
      cursorEnd = cursorStart + text.length;
    }

    const next = content.slice(0, start) + insert + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(cursorStart, cursorEnd);
    });
  }

  function insertSnippet(snippet: string) {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const needsNewlineBefore = start > 0 && content[start - 1] !== '\n';
    const block = `${needsNewlineBefore ? '\n' : ''}${snippet}`;
    const next = content.slice(0, start) + block + content.slice(end);
    setContent(next);
    const pos = start + block.length;
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(pos, pos);
    });
  }

  async function handleSave() {
    const filename = name.trim().endsWith('.md') ? name.trim() : `${name.trim() || 'untitled'}.md`;
    setSaving(true);
    setError('');

    if (isEditMode) {
      const putRes = await fetch(`/api/documents/${documentId}/content`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, mimeType: 'text/markdown' }),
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

    const blob = new Blob([content], { type: 'text/markdown' });
    const file = new File([blob], filename, { type: 'text/markdown' });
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

  const tbBtn: React.CSSProperties = {
    height: 26,
    minWidth: 26,
    padding: '0 6px',
    background: 'transparent',
    border: 'none',
    color: 'var(--ink-2)',
    cursor: 'pointer',
    borderRadius: 4,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  };
  const tbSep: React.CSSProperties = {
    width: 1,
    height: 16,
    background: 'var(--line)',
    margin: '0 4px',
  };

  return (
    <div className="p-4 flex flex-col gap-3" style={{ height: '100%' }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/documents" className="btn" style={{ height: 28 }}>
            <ArrowLeft size={13} /> Back
          </Link>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="filename.md"
            style={{
              height: 28,
              padding: '0 10px',
              fontSize: 13,
              fontWeight: 600,
              minWidth: 260,
              border: '0.5px solid var(--line)',
              borderRadius: 'var(--radius)',
              background: 'var(--surface)',
            }}
          />
        </div>
        <div className="flex items-center gap-2">
          <div
            style={{
              display: 'inline-flex',
              border: '0.5px solid var(--line)',
              borderRadius: 'var(--radius)',
              overflow: 'hidden',
            }}
          >
            {(
              [
                { key: 'edit', icon: <Edit3 size={11} /> },
                { key: 'split', icon: <Columns size={11} /> },
                { key: 'preview', icon: <Eye size={11} /> },
              ] as const
            ).map((m, i, arr) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMode(m.key)}
                style={{
                  padding: '4px 10px',
                  fontSize: 11.5,
                  background: mode === m.key ? 'var(--surface-sunk)' : 'transparent',
                  border: 'none',
                  borderRight: i < arr.length - 1 ? '0.5px solid var(--line)' : 'none',
                  cursor: 'pointer',
                  color: 'var(--ink-2)',
                  textTransform: 'capitalize',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                {m.icon}
                {m.key}
              </button>
            ))}
          </div>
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

      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
          padding: '4px 6px',
          background: 'var(--surface-sunk)',
          border: '0.5px solid var(--line)',
          borderRadius: 'var(--radius)',
        }}
      >
        <button type="button" title="Heading 1" style={tbBtn} onClick={() => applyWrap('# ', '', 'Heading 1', 'line')}>
          <Heading1 size={14} />
        </button>
        <button type="button" title="Heading 2" style={tbBtn} onClick={() => applyWrap('## ', '', 'Heading 2', 'line')}>
          <Heading2 size={14} />
        </button>
        <button type="button" title="Heading 3" style={tbBtn} onClick={() => applyWrap('### ', '', 'Heading 3', 'line')}>
          <Heading3 size={14} />
        </button>
        <div style={tbSep} />
        <button type="button" title="Bold (Ctrl/⌘+B)" style={tbBtn} onClick={() => applyWrap('**', '**', 'bold')}>
          <Bold size={13} />
        </button>
        <button type="button" title="Italic (Ctrl/⌘+I)" style={tbBtn} onClick={() => applyWrap('_', '_', 'italic')}>
          <Italic size={13} />
        </button>
        <button type="button" title="Strikethrough" style={tbBtn} onClick={() => applyWrap('~~', '~~', 'strike')}>
          <Strikethrough size={13} />
        </button>
        <button type="button" title="Inline code" style={tbBtn} onClick={() => applyWrap('`', '`', 'code')}>
          <Code size={13} />
        </button>
        <div style={tbSep} />
        <button type="button" title="Bullet list" style={tbBtn} onClick={() => applyWrap('- ', '', 'item', 'line')}>
          <List size={14} />
        </button>
        <button type="button" title="Numbered list" style={tbBtn} onClick={() => applyWrap('1. ', '', 'item', 'line')}>
          <ListOrdered size={14} />
        </button>
        <button type="button" title="Task list" style={tbBtn} onClick={() => applyWrap('- [ ] ', '', 'task', 'line')}>
          <ListChecks size={14} />
        </button>
        <button type="button" title="Quote" style={tbBtn} onClick={() => applyWrap('> ', '', 'quote', 'line')}>
          <Quote size={13} />
        </button>
        <div style={tbSep} />
        <button type="button" title="Link" style={tbBtn} onClick={() => applyWrap('[', '](https://)', 'text')}>
          <LinkIcon size={13} />
        </button>
        <button
          type="button"
          title="Code block"
          style={tbBtn}
          onClick={() => insertSnippet('```ts\ncode\n```\n')}
        >
          <Code2 size={14} />
        </button>
        <button
          type="button"
          title="Table"
          style={tbBtn}
          onClick={() =>
            insertSnippet('| Column A | Column B |\n| -------- | -------- |\n| cell     | cell     |\n')
          }
        >
          <TableIcon size={13} />
        </button>
        <button
          type="button"
          title="Horizontal rule"
          style={tbBtn}
          onClick={() => insertSnippet('---\n')}
        >
          <Minus size={14} />
        </button>
      </div>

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
          flex: 1,
          minHeight: 480,
          display: 'grid',
          gridTemplateColumns: mode === 'split' ? '1fr 1fr' : '1fr',
          gap: 10,
        }}
      >
        {mode !== 'preview' && (
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => {
              const meta = e.metaKey || e.ctrlKey;
              if (meta && e.key.toLowerCase() === 'b') {
                e.preventDefault();
                applyWrap('**', '**', 'bold');
              } else if (meta && e.key.toLowerCase() === 'i') {
                e.preventDefault();
                applyWrap('_', '_', 'italic');
              } else if (meta && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                applyWrap('[', '](https://)', 'text');
              } else if (meta && e.key.toLowerCase() === 's') {
                e.preventDefault();
                void handleSave();
              } else if (e.key === 'Tab') {
                e.preventDefault();
                const ta = e.currentTarget;
                const s = ta.selectionStart;
                const en = ta.selectionEnd;
                const next = content.slice(0, s) + '  ' + content.slice(en);
                setContent(next);
                requestAnimationFrame(() => ta.setSelectionRange(s + 2, s + 2));
              }
            }}
            spellCheck={false}
            style={{
              width: '100%',
              height: '100%',
              minHeight: 480,
              padding: 18,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: 13.5,
              lineHeight: 1.65,
              background: 'var(--surface)',
              border: '0.5px solid var(--line)',
              borderRadius: 'var(--radius)',
              color: 'var(--ink)',
              resize: 'none',
              outline: 'none',
              tabSize: 2,
            }}
          />
        )}
        {mode !== 'edit' && (
          <div
            style={{
              padding: '24px 28px',
              overflow: 'auto',
              background: 'var(--surface)',
              border: '0.5px solid var(--line)',
              borderRadius: 'var(--radius)',
              fontSize: 14,
              lineHeight: 1.65,
              color: 'var(--ink)',
              maxWidth: '100%',
            }}
          >
            <div style={{ maxWidth: 760, margin: '0 auto' }}>
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
                {content}
              </ReactMarkdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
