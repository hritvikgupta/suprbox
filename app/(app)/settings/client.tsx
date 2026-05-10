'use client';

import { useState } from 'react';
import { Lock, Bell, Calendar, UserCheck } from 'lucide-react';
import type { UserPreferences } from '@/lib/settings/preferences';

const retentionOptions = [3, 6, 12, 24, 36];

export default function SettingsClient({ initial }: { initial: UserPreferences }) {
  const [prefs, setPrefs] = useState<UserPreferences>(initial);
  const [saving, setSaving] = useState<keyof UserPreferences | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function patch(update: Partial<UserPreferences>, key: keyof UserPreferences) {
    setSaving(key);
    setError(null);
    const previous = prefs;
    const optimistic = { ...prefs, ...update } as UserPreferences;
    setPrefs(optimistic);
    try {
      const res = await fetch('/api/settings/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(update),
      });
      if (!res.ok) throw new Error('save_failed');
      const next = (await res.json()) as UserPreferences;
      setPrefs(next);
    } catch {
      setPrefs(previous);
      setError('Could not save. Try again.');
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="p-4">
      <div className="text-[11px] font-semibold uppercase tracking-wider mb-4" style={{ color: 'var(--muted-2)' }}>Settings</div>
      {error && (
        <div
          className="mb-3 px-3 py-2 text-[12px] max-w-[580px]"
          style={{ background: 'var(--err-bg, rgba(220,40,40,0.08))', color: 'var(--err)', border: '0.5px solid var(--err)', borderRadius: 'var(--radius)' }}
        >
          {error}
        </div>
      )}
      <div className="flex flex-col gap-3 max-w-[580px]">
        <Row
          icon={<Lock size={16} />}
          title="Encryption"
          desc="All documents are encrypted at rest using AES-256. Keys are managed per-vault."
        >
          <Toggle
            on={prefs.encryption}
            busy={saving === 'encryption'}
            onChange={(v) => patch({ encryption: v }, 'encryption')}
          />
        </Row>

        <Row
          icon={<Bell size={16} />}
          title="Access notifications"
          desc="Send email alerts when a request is denied or triggers a rule."
        >
          <Toggle
            on={prefs.accessNotifications}
            busy={saving === 'accessNotifications'}
            onChange={(v) => patch({ accessNotifications: v }, 'accessNotifications')}
          />
        </Row>

        <Row
          icon={<Calendar size={16} />}
          title="Audit retention"
          desc={`Keep audit logs for ${prefs.auditRetentionMonths} month${prefs.auditRetentionMonths === 1 ? '' : 's'} before archival.`}
        >
          <select
            value={prefs.auditRetentionMonths}
            disabled={saving === 'auditRetentionMonths'}
            onChange={(e) => patch({ auditRetentionMonths: Number(e.target.value) }, 'auditRetentionMonths')}
            className="text-[12.5px] px-2 py-1 cursor-pointer"
            style={{ background: 'var(--surface-sunk)', color: 'var(--ink)', border: '0.5px solid var(--line)', borderRadius: 6 }}
          >
            {retentionOptions.map((m) => (
              <option key={m} value={m}>{m} mo</option>
            ))}
          </select>
        </Row>

        <Row
          icon={<UserCheck size={16} />}
          title="Human approval for restricted docs"
          desc="Documents marked Restricted require human approval before being returned."
        >
          <Toggle
            on={prefs.humanApprovalRestricted}
            busy={saving === 'humanApprovalRestricted'}
            onChange={(v) => patch({ humanApprovalRestricted: v }, 'humanApprovalRestricted')}
          />
        </Row>
      </div>
    </div>
  );
}

function Row({ icon, title, desc, children }: { icon: React.ReactNode; title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 p-4" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
      <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0" style={{ background: 'var(--accent-2)', color: 'var(--accent)' }}>
        {icon}
      </div>
      <div className="flex-1">
        <div className="text-[13px] font-medium tracking-tight mb-0.5">{title}</div>
        <div className="text-[12.5px]" style={{ color: 'var(--ink-2)' }}>{desc}</div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ on, busy, onChange }: { on: boolean; busy: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={busy}
      onClick={() => onChange(!on)}
      className="w-9 h-5 rounded-full relative shrink-0 cursor-pointer"
      style={{
        background: on ? 'var(--accent)' : 'var(--surface-sunk)',
        border: '0.5px solid var(--line)',
        opacity: busy ? 0.6 : 1,
        transition: 'background 120ms ease',
      }}
    >
      <span
        className="absolute top-[2px] w-3.5 h-3.5 rounded-full bg-white"
        style={{
          right: on ? 2 : undefined,
          left: on ? undefined : 2,
          transition: 'left 120ms ease, right 120ms ease',
          boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
        }}
      />
    </button>
  );
}
