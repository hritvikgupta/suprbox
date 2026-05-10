'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, File, Building, ChartBar, Code, Gavel, Megaphone, Server, X } from 'lucide-react';
import type { vaults } from '@/lib/db/schema';

type Vault = typeof vaults.$inferSelect;

const iconMap: Record<string, React.ReactNode> = {
  Building: <Building size={15} />,
  ChartBar: <ChartBar size={15} />,
  Code: <Code size={15} />,
  Gavel: <Gavel size={15} />,
  Megaphone: <Megaphone size={15} />,
  Server: <Server size={15} />,
};

const iconChoices = ['Building', 'ChartBar', 'Code', 'Gavel', 'Megaphone', 'Server'];
const colorChoices = ['purple', 'teal', 'blue', 'coral', 'amber'];

const sunkStyle: React.CSSProperties = {
  background: 'var(--surface)',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
};

const inputStyle: React.CSSProperties = {
  height: 32,
  background: 'var(--surface-sunk)',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
  color: 'var(--ink)',
};

const buttonStyle: React.CSSProperties = {
  height: 28,
  padding: '0 10px',
  background: 'transparent',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
  color: 'var(--ink-2)',
};

export default function VaultsClient({ initialVaults }: { initialVaults: Vault[] }) {
  const router = useRouter();
  const [items, setItems] = useState<Vault[]>(initialVaults);
  const [creating, setCreating] = useState(false);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>
          All vaults — {items.length}
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
          <Plus size={13} /> New vault
        </button>
      </div>

      {creating && (
        <div className="mb-4">
          <CreateVaultForm
            onClose={() => setCreating(false)}
            onCreated={(vault) => {
              setItems((prev) => [...prev, vault]);
              setCreating(false);
              router.refresh();
            }}
          />
        </div>
      )}

      {items.length === 0 ? (
        <div className="p-6 text-center" style={sunkStyle}>
          <div className="text-[13px] font-medium mb-1">No vaults yet</div>
          <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
            Vaults are containers for documents and the rules that gate them.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((v) => (
            <Link
              key={v.id}
              href={`/vaults/${v.id}`}
              className="block p-4 cursor-default"
              style={sunkStyle}
            >
              <div className="flex gap-3">
                <div
                  className="w-8 h-8 rounded-md flex items-center justify-center shrink-0"
                  style={{ background: 'var(--accent-2)', color: 'var(--accent)' }}
                >
                  {iconMap[v.icon] || <Building size={15} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center">
                    <div className="text-[14px] font-medium tracking-tight">{v.name}</div>
                    <div className="text-[10.5px] font-mono" style={{ color: 'var(--muted-2)' }}>
                      <span
                        className="inline-block w-[6px] h-[6px] rounded-full mr-1"
                        style={{
                          background: v.dot === 'green' ? 'var(--ok)' : v.dot === 'amber' ? 'var(--warn)' : 'var(--err)',
                        }}
                      />
                      {v.status}
                    </div>
                  </div>
                  <div className="text-[11px] mb-2" style={{ color: 'var(--muted)' }}>
                    {v.description}
                  </div>
                  <div className="flex gap-3 text-[11px]" style={{ color: 'var(--ink-2)' }}>
                    <span>
                      <File size={13} className="inline align-text-bottom" /> {v.docs} {v.docs === 1 ? 'doc' : 'docs'}
                    </span>
                    <span className="ml-auto" style={{ color: 'var(--accent)' }}>
                      Open →
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function CreateVaultForm({ onClose, onCreated }: { onClose: () => void; onCreated: (vault: Vault) => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('Building');
  const [color, setColor] = useState('purple');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (!name.trim()) {
      setError('Name is required.');
      return;
    }
    setSubmitting(true);
    setError('');
    const response = await fetch('/api/vaults', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        description: description.trim() || 'No description',
        icon,
        color,
        status: 'Active',
        dot: 'green',
        docs: 0,
      }),
    });
    setSubmitting(false);
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.error || 'Could not create vault');
      return;
    }
    const created = (await response.json()) as Vault;
    onCreated(created);
  }

  return (
    <div className="p-4 flex flex-col gap-3" style={sunkStyle}>
      <div className="flex items-center justify-between">
        <div className="text-[13px] font-medium">New vault</div>
        <button type="button" onClick={onClose} style={buttonStyle}>
          <X size={12} />
        </button>
      </div>

      <label className="flex flex-col gap-1.5 max-w-[420px]">
        <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>
          Vault name
        </span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          placeholder="Finance"
          className="px-3 w-full"
          style={inputStyle}
        />
      </label>

      <label className="flex flex-col gap-1.5 max-w-[640px]">
        <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>
          Description
        </span>
        <input
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Reports, invoices, budgets"
          className="px-3 w-full"
          style={inputStyle}
        />
      </label>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>
          Icon
        </span>
        <div className="flex flex-wrap gap-2">
          {iconChoices.map((choice) => (
            <button
              key={choice}
              type="button"
              onClick={() => setIcon(choice)}
              className={icon === choice ? 'chip chip-accent' : 'chip'}
              style={{ height: 26, padding: '0 9px' }}
            >
              {choice}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>
          Color
        </span>
        <div className="flex flex-wrap gap-2">
          {colorChoices.map((choice) => (
            <button
              key={choice}
              type="button"
              onClick={() => setColor(choice)}
              className={color === choice ? 'chip chip-accent' : 'chip'}
              style={{ height: 26, padding: '0 9px' }}
            >
              {choice}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="text-[12px]" style={{ color: 'var(--err)' }}>
          {error}
        </div>
      )}

      <div className="flex items-center gap-2">
        <button type="button" className="btn btn-primary" disabled={submitting} onClick={submit}>
          <Plus size={12} /> {submitting ? 'Creating...' : 'Create vault'}
        </button>
        <button type="button" onClick={onClose} style={buttonStyle}>
          Cancel
        </button>
      </div>
    </div>
  );
}
