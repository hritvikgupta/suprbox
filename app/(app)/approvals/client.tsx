'use client';

import { useState } from 'react';
import { Check, CheckCircle2, X } from 'lucide-react';

type Approval = {
  id: number;
  operation: string;
  status: string;
  documentId: number;
  documentName: string;
  agentName: string;
  createdAt: string | null;
  decidedAt: string | null;
  reason: string | null;
};

const sunkStyle: React.CSSProperties = {
  background: 'var(--surface)',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
};

const buttonStyle: React.CSSProperties = {
  height: 28,
  padding: '0 10px',
  background: 'transparent',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
  color: 'var(--ink-2)',
};

export default function ApprovalsClient({ initialApprovals }: { initialApprovals: Approval[] }) {
  const [items, setItems] = useState<Approval[]>(initialApprovals);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState('');

  async function decide(id: number, status: 'approved' | 'denied') {
    setBusyId(id);
    setError('');
    const response = await fetch(`/api/approvals/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    setBusyId(null);
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.error || 'Could not decide');
      return;
    }
    setItems((prev) => prev.map((row) => (row.id === id ? { ...row, status, decidedAt: new Date().toISOString() } : row)));
  }

  const pending = items.filter((row) => row.status === 'pending');
  const decided = items.filter((row) => row.status !== 'pending');

  return (
    <div className="p-4 flex flex-col gap-3">
      <div>
        <div className="text-[15px] font-semibold tracking-tight">Approvals</div>
        <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
          Agents waiting for human review. Approve to allow the requested operation; deny to block.
        </div>
      </div>

      {error && (
        <div className="p-2.5 text-[12px]" style={{ ...sunkStyle, color: 'var(--err)' }}>
          {error}
        </div>
      )}

      {pending.length === 0 ? (
        <div className="p-6 text-center" style={sunkStyle}>
          <CheckCircle2 size={20} style={{ color: 'var(--muted)' }} />
          <div className="text-[13px] font-medium mt-2 mb-1">No pending approvals</div>
          <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
            Agents will queue here when policy says require_approval.
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {pending.map((row) => (
            <div key={row.id} className="p-3.5 px-4 flex flex-col gap-1" style={sunkStyle}>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="chip chip-warn">{row.operation}</span>
                <span className="text-[13px] font-medium tracking-tight">{row.documentName}</span>
                <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                  by {row.agentName}
                </span>
              </div>
              <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
                Requested {row.createdAt ? new Date(row.createdAt).toLocaleString() : 'just now'}
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <button
                  type="button"
                  onClick={() => decide(row.id, 'approved')}
                  disabled={busyId === row.id}
                  className="btn btn-primary"
                >
                  <Check size={12} /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => decide(row.id, 'denied')}
                  disabled={busyId === row.id}
                  style={{ ...buttonStyle, color: 'var(--err)' }}
                >
                  <X size={12} /> Deny
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {decided.length > 0 && (
        <>
          <div className="text-[11px] font-semibold uppercase tracking-wider mt-3" style={{ color: 'var(--muted-2)' }}>
            History
          </div>
          <div className="flex flex-col gap-2">
            {decided.map((row) => (
              <div key={row.id} className="p-3 flex items-center gap-2 flex-wrap" style={sunkStyle}>
                <span className={row.status === 'approved' ? 'chip chip-ok' : 'chip'}>{row.status}</span>
                <span className="chip chip-info">{row.operation}</span>
                <span className="text-[12.5px] font-medium">{row.documentName}</span>
                <span className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
                  by {row.agentName}
                </span>
                {row.decidedAt && (
                  <span className="text-[11px]" style={{ color: 'var(--muted)' }}>
                    decided {new Date(row.decidedAt).toLocaleString()}
                  </span>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
