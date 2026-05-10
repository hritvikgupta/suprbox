'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Key, Plus, ShieldOff, X } from 'lucide-react';
import type { vaults } from '@/lib/db/schema';
import { validScopes } from '@/lib/auth/scopes';
import type { AgentScope } from '@/lib/auth/scopes';

type Vault = typeof vaults.$inferSelect;

type AgentKeyRow = {
  id: number;
  agentName: string;
  keyId: string;
  scopes: AgentScope[];
  vaultIds: number[];
  ratePerHour: number;
  expiresAt: string | null;
  revokedAt: string | null;
  lastUsedAt: string | null;
  createdAt: string | null;
};

const sunkStyle: React.CSSProperties = {
  background: 'var(--surface)',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
};

const inputStyle: React.CSSProperties = {
  height: '32px',
  background: 'var(--surface-sunk)',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
  color: 'var(--ink)',
};

const buttonStyle: React.CSSProperties = {
  height: 28,
  padding: '0 8px',
  background: 'transparent',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
  color: 'var(--ink-2)',
};

export default function AgentKeysClient({
  initialKeys,
  userVaults,
}: {
  initialKeys: AgentKeyRow[];
  userVaults: Vault[];
}) {
  const router = useRouter();
  const [keys, setKeys] = useState<AgentKeyRow[]>(initialKeys);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [issued, setIssued] = useState<{ fullKey: string; agentName: string } | null>(null);

  async function revoke(id: number) {
    if (!confirm('Revoke this key? Active agents using it will be cut off immediately.')) return;
    setError('');
    const response = await fetch(`/api/agent-keys/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.error || 'Could not revoke');
      return;
    }
    setKeys((prev) => prev.map((row) => (row.id === id ? { ...row, revokedAt: new Date().toISOString() } : row)));
    router.refresh();
  }

  return (
    <div className="p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[15px] font-semibold tracking-tight">Agent keys</div>
          <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
            Issue a key to let an AI agent connect through the gateway. Each key is scoped to one or more vaults and a coarse capability band.
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
          <Plus size={13} /> New agent key
        </button>
      </div>

      {error && (
        <div className="p-2.5 text-[12px]" style={{ ...sunkStyle, color: 'var(--err)' }}>
          {error}
        </div>
      )}

      {issued && (
        <div className="p-3" style={{ ...sunkStyle, borderColor: 'var(--accent)' }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--accent)' }}>
            New key for {issued.agentName} — copy now, won&apos;t be shown again
          </div>
          <div className="flex items-center gap-2 mt-2">
            <code
              className="font-mono text-[12px] px-2 py-1 flex-1 break-all"
              style={{ background: 'var(--surface-sunk)', borderRadius: 'var(--radius)' }}
            >
              {issued.fullKey}
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(issued.fullKey).catch(() => {});
              }}
              style={buttonStyle}
            >
              <Copy size={12} /> Copy
            </button>
            <button type="button" onClick={() => setIssued(null)} style={buttonStyle}>
              <X size={12} />
            </button>
          </div>
        </div>
      )}

      {creating && (
        <CreateKeyForm
          vaults={userVaults}
          onClose={() => setCreating(false)}
          onCreated={(row, fullKey) => {
            setCreating(false);
            setIssued({ fullKey, agentName: row.agentName });
            setKeys((prev) => [row, ...prev]);
          }}
          onError={(message) => setError(message)}
        />
      )}

      {keys.length === 0 ? (
        <div className="p-6 text-center" style={sunkStyle}>
          <Key size={20} style={{ color: 'var(--muted)' }} />
          <div className="text-[13px] font-medium mt-2 mb-1">No agent keys yet</div>
          <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
            Create one to let an AI agent connect.
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {keys.map((row) => {
            const revoked = Boolean(row.revokedAt);
            return (
              <div key={row.id} className="p-3.5 px-4 flex flex-col gap-1" style={sunkStyle}>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[13px] font-medium tracking-tight">{row.agentName}</span>
                  <span className={revoked ? 'chip' : 'chip chip-ok'}>{revoked ? 'Revoked' : 'Active'}</span>
                  {row.scopes.map((scope) => (
                    <span key={scope} className="chip chip-info">
                      {scope}
                    </span>
                  ))}
                  <span className="chip">{row.vaultIds.length} vault{row.vaultIds.length === 1 ? '' : 's'}</span>
                  <span className="chip chip-warn">{row.ratePerHour}/h</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <code className="font-mono text-[11.5px]" style={{ color: 'var(--muted)' }}>
                    {row.keyId}
                  </code>
                  {row.lastUsedAt && (
                    <span className="text-[11px]" style={{ color: 'var(--muted)' }}>
                      • last used {new Date(row.lastUsedAt).toLocaleString()}
                    </span>
                  )}
                </div>
                {!revoked && (
                  <div className="mt-1">
                    <button
                      type="button"
                      onClick={() => revoke(row.id)}
                      className="flex items-center gap-1 text-[11.5px]"
                      style={{ ...buttonStyle, color: 'var(--err)' }}
                    >
                      <ShieldOff size={12} /> Revoke
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CreateKeyForm({
  vaults: allVaults,
  onClose,
  onCreated,
  onError,
}: {
  vaults: Vault[];
  onClose: () => void;
  onCreated: (row: AgentKeyRow, fullKey: string) => void;
  onError: (message: string) => void;
}) {
  const [agentName, setAgentName] = useState('Research bot');
  const [scopes, setScopes] = useState<Set<AgentScope>>(new Set<AgentScope>(['read']));
  const [vaultIds, setVaultIds] = useState<Set<number>>(new Set());
  const [ratePerHour, setRatePerHour] = useState(500);
  const [submitting, setSubmitting] = useState(false);

  function toggleScope(scope: AgentScope) {
    setScopes((prev) => {
      const next = new Set(prev);
      if (next.has(scope)) next.delete(scope);
      else next.add(scope);
      return next;
    });
  }

  function toggleVault(id: number) {
    setVaultIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function submit() {
    setSubmitting(true);
    const response = await fetch('/api/agent-keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentName,
        scopes: Array.from(scopes),
        vaultIds: Array.from(vaultIds),
        ratePerHour,
      }),
    });
    setSubmitting(false);
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      onError(data?.error || 'Could not create key');
      return;
    }
    const data = (await response.json()) as { id: number; keyId: string; fullKey: string; agentName: string; scopes: AgentScope[]; vaultIds: number[] };
    onCreated(
      {
        id: data.id,
        agentName: data.agentName,
        keyId: data.keyId,
        scopes: data.scopes,
        vaultIds: data.vaultIds,
        ratePerHour,
        expiresAt: null,
        revokedAt: null,
        lastUsedAt: null,
        createdAt: new Date().toISOString(),
      },
      data.fullKey,
    );
  }

  return (
    <div className="p-4 flex flex-col gap-3" style={sunkStyle}>
      <div className="flex items-center justify-between">
        <div className="text-[13px] font-medium">New agent key</div>
        <button type="button" onClick={onClose} style={buttonStyle}>
          <X size={12} />
        </button>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>
          Agent name
        </span>
        <input
          value={agentName}
          onChange={(event) => setAgentName(event.target.value)}
          className="px-3 w-full max-w-[360px]"
          style={inputStyle}
        />
      </label>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>
          Scopes
        </span>
        <div className="flex flex-wrap gap-2">
          {validScopes.map((scope) => {
            const checked = scopes.has(scope);
            return (
              <button
                key={scope}
                type="button"
                className={checked ? 'chip chip-accent' : 'chip'}
                style={{ height: 26, padding: '0 9px' }}
                onClick={() => toggleScope(scope)}
              >
                {scope}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>
          Vaults this key can access
        </span>
        {allVaults.length === 0 ? (
          <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
            No vaults yet. Create a vault first.
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {allVaults.map((vault) => {
              const checked = vaultIds.has(vault.id);
              return (
                <button
                  key={vault.id}
                  type="button"
                  className={checked ? 'chip chip-accent' : 'chip'}
                  style={{ height: 26, padding: '0 9px' }}
                  onClick={() => toggleVault(vault.id)}
                >
                  {vault.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <label className="flex flex-col gap-1.5 max-w-[320px]">
        <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>
          Rate limit (reads / hour)
        </span>
        <input
          type="number"
          min="10"
          value={ratePerHour}
          onChange={(event) => setRatePerHour(Number(event.target.value))}
          className="px-3 w-full"
          style={inputStyle}
        />
      </label>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn btn-primary"
          disabled={submitting || scopes.size === 0 || vaultIds.size === 0 || !agentName}
          onClick={submit}
        >
          <Key size={12} /> {submitting ? 'Issuing...' : 'Issue key'}
        </button>
        <button type="button" onClick={onClose} style={buttonStyle}>
          Cancel
        </button>
      </div>
    </div>
  );
}
