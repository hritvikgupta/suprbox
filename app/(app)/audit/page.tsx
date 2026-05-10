import { Download } from 'lucide-react';
import { getDb } from '@/lib/db';
import { auditLogs, agentKeys } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { eq } from 'drizzle-orm';

export default async function AuditPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const db = getDb();
  const logs = await db.select().from(auditLogs).where(eq(auditLogs.userId, user.id)).all();
  const keys = await db.select({ keyId: agentKeys.keyId, agentName: agentKeys.agentName }).from(agentKeys).where(eq(agentKeys.userId, user.id)).all();
  const nameByKey = new Map(keys.map((k) => [k.keyId, k.agentName]));

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>Audit logs</div>
        <button className="btn"><Download size={13} /> Export CSV</button>
      </div>
      <div className="rounded overflow-hidden" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
        <div className="grid gap-2 px-4 py-2 text-[11px] font-medium uppercase tracking-wider" style={{ background: 'var(--surface-sunk)', color: 'var(--muted)', gridTemplateColumns: '140px 110px 1.5fr 1fr 80px 100px' }}>
          <div>Timestamp</div>
          <div>Requester</div>
          <div>Document</div>
          <div>Vault</div>
          <div>Action</div>
          <div>Result</div>
        </div>
        {logs.map((r) => (
          <div key={r.id} className="grid gap-2 px-4 py-2 text-[12.5px] items-center" style={{ borderTop: '0.5px solid var(--line)', gridTemplateColumns: '140px 110px 1.5fr 1fr 80px 100px' }}>
            <div className="font-mono text-[11px]" style={{ color: 'var(--muted-2)' }}>{r.ts}</div>
            <div className="text-[12.5px] truncate" title={r.key}>{nameByKey.get(r.key) ?? r.key}</div>
            <div style={{ color: 'var(--ink-2)' }}>{r.doc}</div>
            <div style={{ color: 'var(--muted)' }}>{r.vault}</div>
            <div>{r.action}</div>
            <div>
              <span className={`chip chip-${r.badge === 'badge-read' ? 'info' : r.badge === 'badge-deny' ? 'err' : 'warn'}`}>{r.result}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
