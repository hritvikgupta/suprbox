'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Ban,
  BookOpen,
  Clock,
  EyeOff,
  FileX,
  Hourglass,
  Link2,
  ListFilter,
  Pause,
  Pencil,
  Play,
  Plus,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import type { rules, vaults } from '@/lib/db/schema';
import { ruleTypeLabel } from '@/lib/rules/labels';

type Rule = typeof rules.$inferSelect;
type Vault = typeof vaults.$inferSelect;

const iconMap = { AlertTriangle, Ban, BookOpen, Clock, EyeOff, FileX, Hourglass, ListFilter, Shield };

function RuleIcon({ icon }: { icon: string }) {
  const Icon = iconMap[icon as keyof typeof iconMap] || Shield;
  return <Icon size={16} />;
}

const buttonStyle: React.CSSProperties = {
  height: 28,
  padding: '0 8px',
  background: 'transparent',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
  color: 'var(--ink-2)',
};

const sunkStyle: React.CSSProperties = {
  background: 'var(--surface-sunk)',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
};

export default function RulesClient({
  initialRules,
  userVaults,
}: {
  initialRules: Rule[];
  userVaults: Vault[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<Rule[]>(initialRules);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [attachingId, setAttachingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  async function togglePause(rule: Rule) {
    setBusyId(rule.id);
    setError('');
    const next = !rule.active;
    const response = await fetch(`/api/rules/${rule.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: next }),
    });
    setBusyId(null);
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.error || 'Could not update rule');
      return;
    }
    setItems((prev) => prev.map((item) => (item.id === rule.id ? { ...item, active: next } : item)));
  }

  async function deleteRule(rule: Rule) {
    if (!confirm(`Delete "${rule.title}"? This cannot be undone.`)) return;
    setBusyId(rule.id);
    setError('');
    const response = await fetch(`/api/rules/${rule.id}`, { method: 'DELETE' });
    setBusyId(null);
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.error || 'Could not delete rule');
      return;
    }
    setItems((prev) => prev.filter((item) => item.id !== rule.id));
  }

  return (
    <div className="p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>
          Rule library — {items.length} rule{items.length === 1 ? '' : 's'}
        </div>
        <Link href="/rules/new" className="btn btn-primary">
          <Plus size={13} /> New rule
        </Link>
      </div>

      {error && (
        <div className="text-[12px] p-2.5" style={{ ...sunkStyle, color: 'var(--err)' }}>
          {error}
        </div>
      )}

      {items.length === 0 ? (
        <div className="p-6 text-center" style={sunkStyle}>
          <div className="text-[13px] font-medium mb-1">No rules yet</div>
          <div className="text-[12px] mb-3" style={{ color: 'var(--muted)' }}>
            Build a reusable policy that AI agents must satisfy before reading documents.
          </div>
          <Link href="/rules/new" className="btn btn-primary">
            <Plus size={13} /> New rule
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {items.map((rule) => (
            <div key={rule.id} className="flex flex-col gap-2.5 p-3.5 px-4" style={sunkStyle}>
              <div className="flex gap-3">
                <div
                  className="w-8 h-8 rounded-md flex items-center justify-center shrink-0"
                  style={{ background: 'var(--accent-2)', color: 'var(--accent)' }}
                >
                  <RuleIcon icon={rule.icon} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <div className="text-[13px] font-medium tracking-tight">{rule.title}</div>
                    <span className={rule.active ? 'chip chip-ok' : 'chip'}>{rule.active ? 'Active' : 'Paused'}</span>
                    <span className="chip chip-info">{ruleTypeLabel(rule.ruleType)}</span>
                    {rule.severity && <span className="chip chip-warn">{rule.severity}</span>}
                    <span className={rule.hits > 0 ? 'chip chip-warn' : 'chip'}>{rule.hits} hits</span>
                    {rule.vaultId !== null ? (
                      <span className="chip">Vault-scoped</span>
                    ) : (
                      <span className="chip" title="Library template — only fires after being attached to a vault">Library template</span>
                    )}
                  </div>
                  <div className="text-[12.5px]" style={{ color: 'var(--ink-2)' }}>
                    {rule.description}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => togglePause(rule)}
                    disabled={busyId === rule.id}
                    title={rule.active ? 'Pause rule' : 'Resume rule'}
                    className="flex items-center gap-1 text-[11.5px]"
                    style={buttonStyle}
                  >
                    {rule.active ? <Pause size={12} /> : <Play size={12} />}
                    {rule.active ? 'Pause' : 'Resume'}
                  </button>
                  {rule.vaultId === null && (
                    <button
                      type="button"
                      onClick={() => setAttachingId(attachingId === rule.id ? null : rule.id)}
                      title="Attach to vault"
                      className="flex items-center gap-1 text-[11.5px]"
                      style={{
                        ...buttonStyle,
                        background: attachingId === rule.id ? 'var(--surface-sunk)' : 'transparent',
                        borderColor: attachingId === rule.id ? 'var(--accent)' : 'var(--line)',
                      }}
                    >
                      <Link2 size={12} /> Attach
                    </button>
                  )}
                  <Link
                    href={`/rules/${rule.id}/edit`}
                    title="Edit rule"
                    className="flex items-center gap-1 text-[11.5px]"
                    style={buttonStyle}
                  >
                    <Pencil size={12} /> Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => deleteRule(rule)}
                    disabled={busyId === rule.id}
                    title="Delete rule"
                    className="flex items-center gap-1 text-[11.5px]"
                    style={{ ...buttonStyle, color: 'var(--err)' }}
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>

              {attachingId === rule.id && rule.vaultId === null && (
                <AttachPanel
                  rule={rule}
                  vaults={userVaults}
                  onClose={() => setAttachingId(null)}
                  onAttached={() => {
                    setAttachingId(null);
                    router.refresh();
                  }}
                  onError={(message) => setError(message)}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AttachPanel({
  rule,
  vaults: allVaults,
  onClose,
  onAttached,
  onError,
}: {
  rule: Rule;
  vaults: Vault[];
  onClose: () => void;
  onAttached: () => void;
  onError: (message: string) => void;
}) {
  const [selected, setSelected] = useState<Set<number>>(
    () => (allVaults.length === 1 ? new Set<number>([allVaults[0].id]) : new Set<number>()),
  );
  const [submitting, setSubmitting] = useState(false);

  function toggle(vaultId: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(vaultId)) next.delete(vaultId);
      else next.add(vaultId);
      return next;
    });
  }

  async function attach() {
    if (selected.size === 0) return;
    setSubmitting(true);
    const ids = Array.from(selected);
    for (const vaultId of ids) {
      const response = await fetch('/api/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceRuleId: rule.id, vaultId, active: true }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        onError(data?.error || `Could not attach to vault ${vaultId}`);
        setSubmitting(false);
        return;
      }
    }
    setSubmitting(false);
    onAttached();
  }

  return (
    <div className="p-3 ml-11 flex flex-col gap-2" style={{ ...sunkStyle, background: 'var(--surface)' }}>
      <div className="flex items-center justify-between">
        <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>
          Attach to vaults
        </div>
        <button type="button" onClick={onClose} style={{ ...buttonStyle, height: 22, padding: '0 6px' }}>
          <X size={11} />
        </button>
      </div>
      {allVaults.length === 0 ? (
        <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
          No vaults yet. Create a vault first.
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {allVaults.map((vault) => {
            const isSelected = selected.has(vault.id);
            return (
              <button
                key={vault.id}
                type="button"
                onClick={() => toggle(vault.id)}
                className={isSelected ? 'chip chip-accent' : 'chip'}
                style={{ height: 26, padding: '0 9px' }}
              >
                {vault.name}
              </button>
            );
          })}
        </div>
      )}
      <div className="flex items-center gap-2 mt-1">
        <button
          type="button"
          onClick={attach}
          disabled={selected.size === 0 || submitting}
          className="btn btn-primary"
        >
          <Link2 size={12} /> {submitting ? 'Attaching...' : `Attach to ${selected.size} vault${selected.size === 1 ? '' : 's'}`}
        </button>
        <button type="button" onClick={onClose} style={buttonStyle}>
          Cancel
        </button>
      </div>
      <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
        Each attached vault gets its own copy of this rule. Edits to the library template won&apos;t propagate.
      </div>
    </div>
  );
}
