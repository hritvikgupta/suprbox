'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Settings, Upload, Files, ListCheck, Activity,
  FolderPlus, Folder, FileSpreadsheet, FileText, Info,
  ListFilter, EyeOff, Shield, Clock, AlertTriangle, Eye, Ban, Pencil,
  Trash, Check, FileX, X,
} from 'lucide-react';
import { ChatToggleButton } from '@/components/VaultChatPanel';
import { useVaultChat } from '@/components/VaultChatContext';

const tabs = [
  { id: 'docs', label: 'Documents', icon: Files },
  { id: 'rules', label: 'Rules', icon: ListCheck },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
];

type DocRow = { id: number; name: string; icon: string; modified: string; size: string; tag: string; tagClass: string };

export default function VaultDetailClient({
  vault,
  docs,
  availableDocs,
  rules,
  libraryRules,
  perms,
  activity,
  blockedToday,
  keysWithAccess,
}: {
  vault: { id: number; name: string; description: string; icon: string; color: string; docs: number; status: string; dot: string };
  docs: DocRow[];
  availableDocs: DocRow[];
  rules: { id: number; title: string; description: string; hits: number; icon: string; color: string; active: boolean }[];
  libraryRules: { id: number; title: string; description: string; hits: number; icon: string; color: string; active: boolean }[];
  perms: { id: number; key: string; owner: string; lastAccess: string; level: string; status: string; dot: string }[];
  activity: { id: number; type: string; icon: string; key: string; action: string; file: string; vault: string; badge: string; label: string; time: string }[];
  blockedToday: number;
  keysWithAccess: number;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('docs');
  const [vaultRules, setVaultRules] = useState(rules);
  const [importOpen, setImportOpen] = useState(false);
  const [importingRuleId, setImportingRuleId] = useState<number | null>(null);
  const [importError, setImportError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{ name: string; detected: string[]; sensitivity: string | null } | null>(null);
  const vaultChat = useVaultChat();
  const chatIsOpenHere =
    vaultChat.isOpen && vaultChat.target?.vaultId === vault.id;
  const [uploadError, setUploadError] = useState('');
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [pickedDocIds, setPickedDocIds] = useState<Set<number>>(new Set());
  const [addBusy, setAddBusy] = useState(false);
  const [addError, setAddError] = useState('');


  async function addDocsToVault() {
    if (pickedDocIds.size === 0) return;
    setAddBusy(true);
    setAddError('');
    const response = await fetch(`/api/vaults/${vault.id}/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentIds: Array.from(pickedDocIds) }),
    });
    setAddBusy(false);
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setAddError(data?.error || 'Could not add');
      return;
    }
    setAddOpen(false);
    setPickedDocIds(new Set());
    router.refresh();
  }

  async function removeDocFromVault(documentId: number) {
    if (!confirm('Remove this document from this vault? It stays in your storage and other vaults.')) return;
    const response = await fetch(`/api/vaults/${vault.id}/documents?documentId=${documentId}`, { method: 'DELETE' });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setAddError(data?.error || 'Could not remove');
      return;
    }
    router.refresh();
  }

  async function handleUpload(file: File) {
    setUploading(true);
    setUploadError('');
    setUploadResult(null);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('vaultId', String(vault.id));
    const response = await fetch('/api/documents', { method: 'POST', body: formData });
    setUploading(false);
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setUploadError(data?.error || 'Upload failed');
      return;
    }
    const data = (await response.json()) as { name: string; detectedTypes: string[]; inferredSensitivity: string | null };
    setUploadResult({ name: data.name, detected: data.detectedTypes, sensitivity: data.inferredSensitivity });
    router.refresh();
  }

  const fileIconMap: Record<string, React.ReactNode> = {
    Folder: <Folder size={14} style={{ color: 'var(--info)' }} />,
    FileSpreadsheet: <FileSpreadsheet size={14} style={{ color: 'var(--ok)' }} />,
    FileText: <FileText size={14} style={{ color: 'var(--info)' }} />,
  };

  const tagClassMap: Record<string, string> = {
    'tag-internal': 'chip-info',
    'tag-confidential': 'chip-warn',
    'tag-restricted': 'chip-err',
  };

  const ruleIconMap: Record<string, React.ReactNode> = {
    AlertTriangle: <AlertTriangle size={16} />,
    Clock: <Clock size={16} />,
    EyeOff: <EyeOff size={16} />,
    FileX: <FileX size={16} />,
    ListFilter: <ListFilter size={16} />,
    Shield: <Shield size={16} />,
  };

  const availableLibraryRules = libraryRules.filter(
    (rule) => !vaultRules.some((vaultRule) => vaultRule.title === rule.title),
  );

  async function importRule(ruleId: number) {
    setImportingRuleId(ruleId);
    setImportError('');

    const response = await fetch('/api/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sourceRuleId: ruleId,
        vaultId: vault.id,
        active: true,
      }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setImportError(data?.error || 'Could not import rule');
      setImportingRuleId(null);
      return;
    }

    const created = await response.json();
    setVaultRules((current) => [created, ...current]);
    setImportingRuleId(null);
    setImportOpen(false);
    router.refresh();
  }

  return (
    <div className="p-4">
      <div className="flex items-center gap-3 mb-5">
        <Link href="/vaults" className="btn" style={{ padding: '6px 8px' }}><ArrowLeft size={14} /></Link>
        <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0" style={{ background: 'var(--accent-2)', color: 'var(--accent)', margin: 0 }}>
          <Check size={15} />
        </div>
        <div className="flex-1">
          <div className="text-[15px] font-semibold tracking-tight">{vault.name} vault</div>
          <div className="text-[11px]" style={{ color: 'var(--muted)' }}>{vault.description} · {docs.length} documents · {vaultRules.length} active rules</div>
        </div>
        <div className="flex gap-2">
          <ChatToggleButton
            open={chatIsOpenHere}
            onToggle={() => vaultChat.toggle({ vaultId: vault.id, vaultName: vault.name })}
          />
          <input
            ref={uploadInputRef}
            type="file"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) handleUpload(file);
              event.target.value = '';
            }}
          />
        </div>
      </div>

      {uploadError && (
        <div
          className="mb-3 p-2.5 text-[12px]"
          style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)', color: 'var(--err)' }}
        >
          {uploadError}
        </div>
      )}
      {uploadResult && (
        <div
          className="mb-3 p-2.5 text-[12px] flex items-center gap-2 flex-wrap"
          style={{ background: 'var(--surface)', border: '0.5px solid var(--accent)', borderRadius: 'var(--radius)' }}
        >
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

      <div className="grid grid-cols-4 gap-3 mb-5">
        <Metric label="Documents" value={docs.length.toString()} sub="In this vault" />
        <Metric label="API keys with access" value={keysWithAccess.toString()} sub={keysWithAccess === 1 ? 'Active key' : 'Active keys'} />
        <Metric label="Vault-specific rules" value={vaultRules.length.toString()} sub="Imported from library" tone="warn" />
        <Metric label="Blocked today" value={blockedToday.toString()} sub="Last 24 hours" tone={blockedToday > 0 ? 'err' : undefined} />
      </div>

      <div className="flex gap-0 mb-4" style={{ borderBottom: '0.5px solid var(--line)' }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] cursor-default transition-colors"
            style={{
              color: activeTab === t.id ? 'var(--ink)' : 'var(--muted)',
              fontWeight: activeTab === t.id ? '500' : '400',
              background: activeTab === t.id ? 'var(--surface-sunk)' : 'transparent',
              borderRadius: '4px 4px 0 0',
              borderBottom: activeTab === t.id ? '2px solid var(--accent)' : '2px solid transparent',
              marginBottom: '-1px',
            }}
          >
            <t.icon size={14} />
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'docs' && (
        <div>
          <div className="flex justify-between mb-3">
            <div className="flex gap-2">
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '5px 10px', fontSize: '12px' }}
                onClick={() => setAddOpen(true)}
              >
                <FolderPlus size={13} /> Add documents
              </button>
            </div>
            <div className="text-[11px] py-1.5" style={{ color: 'var(--muted-2)' }}>{docs.length} items</div>
          </div>

          {addError && (
            <div className="mb-3 p-2.5 text-[12px]" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)', color: 'var(--err)' }}>
              {addError}
            </div>
          )}

          {addOpen && (
            <div className="mb-3 p-3 flex flex-col gap-2" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
              <div className="flex items-center justify-between">
                <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>
                  Pick documents from your storage
                </div>
                <button
                  type="button"
                  onClick={() => { setAddOpen(false); setPickedDocIds(new Set()); }}
                  style={{ height: 24, padding: '0 8px', background: 'transparent', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)', color: 'var(--ink-2)' }}
                >
                  <X size={11} />
                </button>
              </div>
              {availableDocs.length === 0 ? (
                <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
                  No other documents in your storage yet. Upload one from the Documents page.
                </div>
              ) : (
                <div className="flex flex-col gap-1 max-h-[260px] overflow-y-auto">
                  {availableDocs.map((doc) => {
                    const checked = pickedDocIds.has(doc.id);
                    return (
                      <label
                        key={doc.id}
                        className="flex items-center gap-2 p-2 cursor-pointer"
                        style={{ background: checked ? 'var(--surface-sunk)' : 'transparent', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const next = new Set(pickedDocIds);
                            if (next.has(doc.id)) next.delete(doc.id);
                            else next.add(doc.id);
                            setPickedDocIds(next);
                          }}
                        />
                        {fileIconMap[doc.icon] || <FileText size={14} />}
                        <span className="text-[12.5px] font-medium flex-1 min-w-0 truncate">{doc.name}</span>
                        <span className={`chip ${tagClassMap[doc.tagClass]}`}>{doc.tag}</span>
                        <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{doc.size}</span>
                      </label>
                    );
                  })}
                </div>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={pickedDocIds.size === 0 || addBusy}
                  onClick={addDocsToVault}
                >
                  <FolderPlus size={12} /> {addBusy ? 'Adding...' : `Add ${pickedDocIds.size || 0} to ${vault.name}`}
                </button>
              </div>
            </div>
          )}

          <div className="rounded overflow-hidden" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
            <div className="grid gap-2 px-4 py-2 text-[11px] font-medium uppercase tracking-wider" style={{ background: 'var(--surface-sunk)', color: 'var(--muted)', gridTemplateColumns: '28px 2fr 1fr 1fr 100px 80px' }}>
              <div></div><div>Name</div><div>Modified</div><div>Size</div><div>Sensitivity</div><div></div>
            </div>
            {docs.length === 0 ? (
              <div className="px-4 py-6 text-center text-[12px]" style={{ color: 'var(--muted)' }}>
                No documents in this vault yet. Click <strong>Add documents</strong> to pick from your storage.
              </div>
            ) : (
              docs.map((d) => (
                <div key={d.id} className="grid gap-2 px-4 py-2 text-[12.5px] items-center" style={{ borderTop: '0.5px solid var(--line)', gridTemplateColumns: '28px 2fr 1fr 1fr 100px 80px' }}>
                  {fileIconMap[d.icon] || <FileText size={14} />}
                  <div className="font-medium tracking-tight">{d.name}</div>
                  <div style={{ color: 'var(--muted)' }}>{d.modified}</div>
                  <div style={{ color: 'var(--muted)' }}>{d.size}</div>
                  <span className={`chip ${tagClassMap[d.tagClass]}`}>{d.tag}</span>
                  <button
                    type="button"
                    onClick={() => removeDocFromVault(d.id)}
                    className="text-[11px]"
                    style={{ height: 24, padding: '0 8px', background: 'transparent', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)', color: 'var(--err)' }}
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'rules' && (
        <div>
          <div className="flex gap-2.5 rounded p-3 px-3.5 mb-3.5 text-[12px] leading-relaxed" style={{ background: 'color-mix(in oklab, var(--info) 8%, var(--surface))', color: 'var(--info)', borderRadius: 'var(--radius)', border: '0.5px solid var(--line)' }}>
            <Info size={15} className="shrink-0 mt-0.5" />
            <div><strong>Rule library workflow:</strong> Create reusable rules in the main Rules page, then import the ones this vault should enforce.</div>
          </div>
          <div className="flex justify-between mb-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>Vault-specific rules</div>
            <button className="btn btn-primary" style={{ padding: '5px 10px', fontSize: '12px' }} onClick={() => setImportOpen(true)}><ListCheck size={13} /> Import rule</button>
          </div>
          <div className="flex flex-col gap-2.5 mb-5">
            {vaultRules.map((r) => (
              <div key={r.id} className="flex gap-3 rounded p-3.5 px-4 items-start" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
                <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0" style={{ background: 'var(--accent-2)', color: 'var(--accent)' }}>
                  {ruleIconMap[r.icon] || <Shield size={16} />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <div className="text-[13px] font-medium tracking-tight">{r.title}</div>
                    <span className={r.active ? 'chip chip-ok' : 'chip'}>{r.active ? 'Active' : 'Paused'}</span>
                    <span className={r.hits > 0 ? 'chip chip-warn' : 'chip'}>{r.hits} hits</span>
                  </div>
                  <div className="text-[12.5px]" style={{ color: 'var(--ink-2)' }}>{r.description}</div>
                </div>
                <Link
                  href={`/rules/${r.id}/edit`}
                  className="btn"
                  style={{ padding: '5px 9px', fontSize: 12 }}
                  title="View / edit this rule"
                >
                  <Eye size={12} /> View
                </Link>
                <button
                  type="button"
                  className="btn"
                  style={{ padding: '5px 9px', fontSize: 12, color: 'var(--err)' }}
                  onClick={async () => {
                    if (!confirm(`Remove "${r.title}" from this vault? The reusable rule in your library is not affected.`)) return;
                    const response = await fetch(`/api/rules/${r.id}`, { method: 'DELETE' });
                    if (!response.ok) {
                      const data = await response.json().catch(() => null);
                      alert(data?.error || 'Could not remove rule');
                      return;
                    }
                    setVaultRules((prev) => prev.filter((x) => x.id !== r.id));
                    router.refresh();
                  }}
                  title="Remove this rule from the vault"
                >
                  <Trash size={12} /> Remove
                </button>
              </div>
            ))}
            {vaultRules.length === 0 && (
              <div className="p-4 text-[12.5px] text-center" style={{ color: 'var(--muted)', background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
                No rules attached to this vault yet. Click <strong>Import rule</strong> to add one from your library.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'activity' && (
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--muted-2)' }}>Recent activity in this vault</div>
          <div className="rounded overflow-hidden" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
            {activity.map((a) => (
              <div key={a.id} className="flex items-center gap-3 px-4 py-2.5" style={{ borderBottom: '0.5px solid var(--line)' }}>
                <div className="w-6 h-6 rounded flex items-center justify-center shrink-0" style={{ background: 'var(--surface-sunk)', color: 'var(--muted)' }}>
                  <Eye size={13} />
                </div>
                <div className="flex-1 text-[12.5px]"><strong>{a.key}</strong> <span style={{ color: 'var(--muted)' }}>{a.action}</span> {a.file}</div>
                <span className={`chip chip-${a.badge === 'badge-read' ? 'info' : a.badge === 'badge-deny' ? 'err' : a.badge === 'badge-write' ? 'ok' : 'warn'}`}>{a.label}</span>
                <div className="text-[11px] whitespace-nowrap" style={{ color: 'var(--muted-2)' }}>{a.time}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="flex flex-col gap-3 max-w-[580px]">
          <div className="p-4" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
            <div className="text-[13px] font-medium tracking-tight mb-2">Vault name</div>
            <div className="text-[13px] px-3 py-2 rounded" style={{ background: 'var(--surface-sunk)', border: '0.5px solid var(--line)' }}>{vault.name}</div>
          </div>
          <div className="p-4" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
            <div className="text-[13px] font-medium tracking-tight mb-1.5">Description</div>
            <div className="text-[12.5px]" style={{ color: 'var(--ink-2)' }}>{vault.description}</div>
          </div>
          <div className="flex items-center gap-3 p-4" style={{ background: 'var(--surface)', border: '0.5px solid var(--err)', borderRadius: 'var(--radius)' }}>
            <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0" style={{ background: 'color-mix(in oklab, var(--err) 12%, var(--surface))', color: 'var(--err)' }}><Trash size={16} /></div>
            <div className="flex-1">
              <div className="text-[13px] font-medium tracking-tight mb-0.5" style={{ color: 'var(--err)' }}>Delete vault</div>
              <div className="text-[12.5px]" style={{ color: 'var(--ink-2)' }}>Removes this vault and detaches its {docs.length} document{docs.length === 1 ? '' : 's'}. Documents stay in your storage and other vaults.</div>
            </div>
            <button
              type="button"
              className="btn btn-danger"
              style={{ padding: '5px 10px', fontSize: '12px' }}
              onClick={async () => {
                if (!confirm(`Delete vault "${vault.name}"? Documents stay in storage; their membership in this vault is removed.`)) return;
                const response = await fetch(`/api/vaults/${vault.id}`, { method: 'DELETE' });
                if (response.ok) {
                  router.push('/vaults');
                  router.refresh();
                }
              }}
            >
              Delete
            </button>
          </div>
        </div>
      )}

      {importOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center p-4"
          style={{ background: 'rgba(0, 0, 0, 0.55)' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-rule-title"
        >
          <div
            className="w-full max-w-[680px] overflow-hidden"
            style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}
          >
            <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '0.5px solid var(--line)' }}>
              <div>
                <div id="import-rule-title" className="text-[14px] font-semibold tracking-tight">
                  Import rule into {vault.name}
                </div>
                <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
                  Pick a reusable rule from the main Rules library.
                </div>
              </div>
              <button type="button" className="icon-btn" onClick={() => setImportOpen(false)} title="Close">
                <X size={14} />
              </button>
            </div>

            <div className="p-4">
              {availableLibraryRules.length === 0 ? (
                <div
                  className="p-4 text-[12.5px]"
                  style={{ color: 'var(--muted)', background: 'var(--surface-sunk)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}
                >
                  No reusable rules are available to import. Create rules from the main Rules page first.
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {availableLibraryRules.map((rule) => (
                    <div
                      key={rule.id}
                      className="flex gap-3 p-3.5"
                      style={{ background: 'var(--surface-sunk)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}
                    >
                      <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0" style={{ background: 'var(--accent-2)', color: 'var(--accent)' }}>
                        {ruleIconMap[rule.icon] || <Shield size={16} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="text-[13px] font-medium tracking-tight">{rule.title}</div>
                          <span className="chip chip-info">Reusable</span>
                        </div>
                        <div className="text-[12.5px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                          {rule.description}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary shrink-0"
                        disabled={importingRuleId === rule.id}
                        onClick={() => importRule(rule.id)}
                      >
                        {importingRuleId === rule.id ? 'Importing...' : 'Import'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {importError && (
                <div className="mt-3 text-[12px]" style={{ color: 'var(--err)' }}>
                  {importError}
                </div>
              )}

              <div className="mt-4 flex justify-end">
                <button type="button" className="btn" onClick={() => setImportOpen(false)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: 'warn' | 'err' }) {
  const valColor = tone === 'warn' ? 'var(--warn)' : tone === 'err' ? 'var(--err)' : 'var(--ink)';
  return (
    <div className="p-4" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
      <div className="text-[11px] mb-2" style={{ color: 'var(--muted)' }}>{label}</div>
      <div className="text-[22px] font-semibold tracking-tight" style={{ color: valColor }}>{value}</div>
      <div className="text-[11px] mt-1" style={{ color: 'var(--muted-2)' }}>{sub}</div>
    </div>
  );
}
