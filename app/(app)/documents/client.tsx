'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { File as FileIcon, FileSpreadsheet, FileText, Folder, FolderPlus, Upload, X, Plus, FilePlus, Table } from 'lucide-react';
import Link from 'next/link';
import type { documents as documentsSchema, vaults as vaultsSchema } from '@/lib/db/schema';

type Doc = typeof documentsSchema.$inferSelect & { vaultIds: number[]; vaultNames: string[] };
type Vault = typeof vaultsSchema.$inferSelect;

const fileIconMap: Record<string, React.ReactNode> = {
  Folder: <Folder size={14} style={{ color: 'var(--info)' }} />,
  FileSpreadsheet: <FileSpreadsheet size={14} style={{ color: 'var(--ok)' }} />,
  FileText: <FileText size={14} style={{ color: 'var(--info)' }} />,
  File: <FileIcon size={14} style={{ color: 'var(--info)' }} />,
};

const tagClassMap: Record<string, string> = {
  'tag-internal': 'chip-info',
  'tag-confidential': 'chip-warn',
  'tag-restricted': 'chip-err',
};

const sunkStyle: React.CSSProperties = {
  background: 'var(--surface)',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
};

const buttonStyle: React.CSSProperties = {
  height: 26,
  padding: '0 9px',
  background: 'transparent',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
  color: 'var(--ink-2)',
  fontSize: 11.5,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
};

export default function DocumentsClient({
  initialDocs,
  userVaults,
}: {
  initialDocs: Doc[];
  userVaults: Vault[];
}) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{ name: string; detected: string[]; sensitivity: string | null } | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  async function submitUpload(file: File, sensitivity: string, tags: string[]) {
    setUploading(true);
    setUploadError('');
    setUploadResult(null);
    const formData = new FormData();
    formData.append('file', file);
    if (sensitivity) formData.append('sensitivity', sensitivity);
    if (tags.length) formData.append('tags', JSON.stringify(tags));
    const response = await fetch('/api/documents', { method: 'POST', body: formData });
    setUploading(false);
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setUploadError(data?.error || 'Upload failed');
      return false;
    }
    const data = (await response.json()) as { name: string; detectedTypes: string[]; inferredSensitivity: string | null };
    setUploadResult({ name: data.name, detected: data.detectedTypes, sensitivity: sensitivity || data.inferredSensitivity });
    router.refresh();
    return true;
  }

  return (
    <div className="p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[15px] font-semibold tracking-tight">Storage</div>
          <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
            All documents you have uploaded. Add them to vaults to make them accessible to agents under that vault&apos;s policy.
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn"
            onClick={() => setCreateOpen(true)}
          >
            <FilePlus size={13} /> Create
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setModalOpen(true)}
            disabled={uploading}
          >
            <Upload size={13} /> {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </div>
        {createOpen && <CreateModal onClose={() => setCreateOpen(false)} />}
        {modalOpen && (
          <UploadModal
            onClose={() => setModalOpen(false)}
            onSubmit={async (file, sensitivity, tags) => {
              const ok = await submitUpload(file, sensitivity, tags);
              if (ok) setModalOpen(false);
            }}
            uploading={uploading}
          />
        )}
      </div>

      {uploadError && (
        <div className="p-2.5 text-[12px]" style={{ ...sunkStyle, color: 'var(--err)' }}>
          {uploadError}
        </div>
      )}

      {uploadResult && (
        <div className="p-2.5 text-[12px] flex items-center gap-2 flex-wrap" style={{ ...sunkStyle, borderColor: 'var(--accent)' }}>
          <span className="font-medium">{uploadResult.name}</span>
          <span style={{ color: 'var(--muted)' }}>indexed.</span>
          {uploadResult.sensitivity && <span className="chip chip-warn">{uploadResult.sensitivity}</span>}
          {uploadResult.detected.length > 0 ? (
            uploadResult.detected.map((type) => (
              <span key={type} className="chip chip-info">
                {type}
              </span>
            ))
          ) : (
            <span style={{ color: 'var(--muted)' }}>No PII detected.</span>
          )}
        </div>
      )}

      <div className="rounded overflow-visible" style={sunkStyle}>
        <div
          className="grid gap-2 px-4 py-2 text-[11px] font-medium uppercase tracking-wider"
          style={{ background: 'var(--surface-sunk)', color: 'var(--muted)', gridTemplateColumns: '28px 2fr 2fr 1fr 1fr 100px 110px' }}
        >
          <div></div>
          <div>Name</div>
          <div>In vaults</div>
          <div>Modified</div>
          <div>Size</div>
          <div>Sensitivity</div>
          <div></div>
        </div>
        {initialDocs.length === 0 ? (
          <div className="px-4 py-6 text-center text-[12px]" style={{ color: 'var(--muted)' }}>
            No documents yet. Click Upload to add one.
          </div>
        ) : (
          initialDocs.map((d) => (
            <div
              key={d.id}
              className="grid gap-2 px-4 py-2 text-[12.5px] items-center"
              style={{ borderTop: '0.5px solid var(--line)', gridTemplateColumns: '28px 2fr 2fr 1fr 1fr 100px 110px' }}
            >
              {fileIconMap[d.icon] || <FileText size={14} />}
              <Link
                href={`/documents/${d.id}`}
                className="font-medium tracking-tight"
                style={{ color: 'var(--ink)', textDecoration: 'none' }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--accent)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--ink)'; }}
              >
                {d.name}
              </Link>
              <div className="flex flex-wrap gap-1">
                {d.vaultNames.length === 0 ? (
                  <span className="text-[11px]" style={{ color: 'var(--muted)' }}>
                    not in any vault
                  </span>
                ) : (
                  d.vaultNames.map((name) => (
                    <span key={name} className="chip">
                      {name}
                    </span>
                  ))
                )}
              </div>
              <div style={{ color: 'var(--muted)' }}>{d.modified}</div>
              <div style={{ color: 'var(--muted)' }}>{d.size}</div>
              <span className={`chip ${tagClassMap[d.tagClass]}`}>{d.tag}</span>
              <AddToVaultDropdown
                docId={d.id}
                inVaultIds={d.vaultIds}
                userVaults={userVaults}
                onChanged={() => router.refresh()}
                onError={(message) => setUploadError(message)}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function AddToVaultDropdown({
  docId,
  inVaultIds,
  userVaults,
  onChanged,
  onError,
}: {
  docId: number;
  inVaultIds: number[];
  userVaults: Vault[];
  onChanged: () => void;
  onError: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const memberSet = new Set(inVaultIds);
  const allFull = userVaults.length > 0 && userVaults.every((v) => memberSet.has(v.id));
  const noVaults = userVaults.length === 0;

  useEffect(() => {
    if (!open) return;
    const handler = (event: MouseEvent) => {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(event.target as Node)) setOpen(false);
    };
    const escHandler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', escHandler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', escHandler);
    };
  }, [open]);

  async function toggleMembership(vaultId: number, currentlyIn: boolean) {
    setBusy(true);
    const url = `/api/vaults/${vaultId}/documents${currentlyIn ? `?documentId=${docId}` : ''}`;
    const init: RequestInit = currentlyIn
      ? { method: 'DELETE' }
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ documentIds: [docId] }),
        };
    const response = await fetch(url, init);
    setBusy(false);
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      onError(data?.error || 'Action failed');
      return;
    }
    onChanged();
  }

  const disabled = noVaults;

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => !disabled && setOpen((v) => !v)}
        disabled={disabled}
        title={noVaults ? 'Create a vault first' : allFull ? 'Already in every vault' : 'Add to vault'}
        style={{
          ...buttonStyle,
          opacity: disabled ? 0.5 : 1,
          cursor: disabled ? 'not-allowed' : 'pointer',
          borderColor: open ? 'var(--accent)' : 'var(--line)',
        }}
      >
        <FolderPlus size={11} /> Add to vault
      </button>
      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            right: 0,
            zIndex: 30,
            minWidth: 220,
            padding: 8,
            background: 'var(--surface)',
            border: '0.5px solid var(--line)',
            borderRadius: 'var(--radius)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
          }}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--muted-2)' }}>
            Vaults
          </div>
          <div className="flex flex-col gap-1">
            {userVaults.map((vault) => {
              const checked = memberSet.has(vault.id);
              return (
                <label
                  key={vault.id}
                  className="flex items-center gap-2 p-1.5 cursor-pointer"
                  style={{
                    borderRadius: 'var(--radius)',
                    background: checked ? 'var(--surface-sunk)' : 'transparent',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={busy}
                    onChange={() => toggleMembership(vault.id, checked)}
                  />
                  <span className="text-[12.5px] flex-1 min-w-0 truncate">{vault.name}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function UploadModal({
  onClose,
  onSubmit,
  uploading,
}: {
  onClose: () => void;
  onSubmit: (file: File, sensitivity: string, tags: string[]) => Promise<void>;
  uploading: boolean;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [sensitivity, setSensitivity] = useState<string>('');
  const [levels, setLevels] = useState<string[]>([]);
  const [tagOptions, setTagOptions] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [addingLevel, setAddingLevel] = useState(false);
  const [newLevel, setNewLevel] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/metadata').then(async (r) => {
      if (!r.ok) return;
      const data = (await r.json()) as { sensitivityLevels: string[]; tags: string[] };
      if (cancelled) return;
      setLevels(data.sensitivityLevels);
      setTagOptions(data.tags);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  async function handleAddLevel() {
    const value = newLevel.trim();
    if (!value) return;
    const response = await fetch('/api/metadata', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sensitivityLevel: value }),
    });
    if (response.ok) {
      const data = (await response.json()) as { sensitivityLevels: string[] };
      setLevels(data.sensitivityLevels);
      setSensitivity(value);
    }
    setNewLevel('');
    setAddingLevel(false);
  }

  function addTag(value: string) {
    const v = value.trim();
    if (!v) return;
    if (tags.includes(v)) return;
    setTags([...tags, v]);
    setTagInput('');
  }

  function handleSubmit() {
    if (!file) {
      setError('Choose a file first');
      return;
    }
    setError('');
    void onSubmit(file, sensitivity, tags);
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.4)',
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(560px, 100%)',
          background: 'var(--surface)',
          border: '0.5px solid var(--line)',
          borderRadius: 'var(--radius)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
          padding: 16,
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="text-[14px] font-semibold tracking-tight">Upload document</div>
          <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
            <X size={16} />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--muted-2)' }}>
              File
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full text-left p-2.5 text-[12.5px]"
              style={{
                background: 'var(--surface-sunk)',
                border: '1px dashed var(--line)',
                borderRadius: 'var(--radius)',
                cursor: 'pointer',
              }}
            >
              {file ? (
                <span>
                  <span className="font-medium">{file.name}</span>{' '}
                  <span style={{ color: 'var(--muted)' }}>({Math.round(file.size / 1024)} KB)</span>
                </span>
              ) : (
                <span style={{ color: 'var(--muted)' }}>Click to choose a file</span>
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setFile(f);
                e.target.value = '';
              }}
            />
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--muted-2)' }}>
              Sensitivity
            </div>
            <div className="flex flex-wrap gap-1.5">
              {levels.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setSensitivity(level === sensitivity ? '' : level)}
                  className={`chip ${sensitivity === level ? 'chip-warn' : ''}`}
                  style={{ cursor: 'pointer', border: sensitivity === level ? '1px solid var(--accent)' : '0.5px solid var(--line)' }}
                >
                  {level}
                </button>
              ))}
              {addingLevel ? (
                <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                  <input
                    autoFocus
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddLevel();
                      if (e.key === 'Escape') {
                        setAddingLevel(false);
                        setNewLevel('');
                      }
                    }}
                    placeholder="New level"
                    style={{
                      height: 22,
                      padding: '0 8px',
                      fontSize: 11.5,
                      border: '0.5px solid var(--line)',
                      borderRadius: 'var(--radius)',
                      background: 'var(--surface)',
                    }}
                  />
                  <button type="button" onClick={handleAddLevel} className="chip">
                    Save
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingLevel(true)}
                  className="chip"
                  style={{ cursor: 'pointer', display: 'inline-flex', gap: 3, alignItems: 'center' }}
                >
                  <Plus size={11} /> Add
                </button>
              )}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--muted-2)' }}>
              Tags
            </div>
            <div className="flex flex-wrap gap-1.5 mb-1.5">
              {tags.map((t) => (
                <span key={t} className="chip chip-info" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  {t}
                  <button
                    type="button"
                    onClick={() => setTags(tags.filter((x) => x !== t))}
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, lineHeight: 0 }}
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5 mb-1.5">
              {tagOptions
                .filter((t) => !tags.includes(t))
                .map((t) => (
                  <button key={t} type="button" onClick={() => addTag(t)} className="chip" style={{ cursor: 'pointer' }}>
                    + {t}
                  </button>
                ))}
            </div>
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTag(tagInput);
                }
              }}
              placeholder="Type a tag and press Enter"
              style={{
                width: '100%',
                height: 28,
                padding: '0 10px',
                fontSize: 12.5,
                border: '0.5px solid var(--line)',
                borderRadius: 'var(--radius)',
                background: 'var(--surface)',
              }}
            />
          </div>

          {error && (
            <div className="text-[12px]" style={{ color: 'var(--err)' }}>
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 mt-1">
            <button type="button" className="btn" onClick={onClose} disabled={uploading}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={uploading || !file}>
              {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const tile: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 6,
    padding: 14,
    background: 'var(--surface-sunk)',
    border: '0.5px solid var(--line)',
    borderRadius: 'var(--radius)',
    cursor: 'pointer',
    textAlign: 'left',
    color: 'var(--ink)',
    textDecoration: 'none',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.4)',
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(520px, 100%)',
          background: 'var(--surface)',
          border: '0.5px solid var(--line)',
          borderRadius: 'var(--radius)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
          padding: 16,
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-[14px] font-semibold tracking-tight">Create document</div>
            <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
              Choose a format. We&apos;ll save the result like any other document.
            </div>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
            <X size={16} />
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Link href="/documents/new/md" style={tile}>
            <FileText size={18} style={{ color: 'var(--info)' }} />
            <div className="text-[13px] font-semibold tracking-tight">Markdown</div>
            <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
              Long-form notes, docs, runbooks with live preview.
            </div>
          </Link>
          <Link href="/documents/new/table" style={tile}>
            <Table size={18} style={{ color: 'var(--ok)' }} />
            <div className="text-[13px] font-semibold tracking-tight">Table</div>
            <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
              Airtable-style grid. Saved as CSV.
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
