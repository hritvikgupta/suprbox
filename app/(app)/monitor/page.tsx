import { Filter, Eye } from 'lucide-react';
import { getDb } from '@/lib/db';
import { monitorEvents } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { eq } from 'drizzle-orm';

export default async function MonitorPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const events = await getDb().select().from(monitorEvents).where(eq(monitorEvents.userId, user.id)).all();

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>Monitor</div>
        <button className="btn"><Filter size={13} /> Filter</button>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="p-4" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
          <div className="text-[11px] mb-2" style={{ color: 'var(--muted)' }}>Access events today</div>
          <div className="text-[22px] font-semibold tracking-tight" style={{ color: 'var(--ok)' }}>{events.length}</div>
        </div>
        <div className="p-4" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
          <div className="text-[11px] mb-2" style={{ color: 'var(--muted)' }}>Rule violations</div>
          <div className="text-[22px] font-semibold tracking-tight" style={{ color: 'var(--warn)' }}>3</div>
        </div>
        <div className="p-4" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
          <div className="text-[11px] mb-2" style={{ color: 'var(--muted)' }}>Blocked requests</div>
          <div className="text-[22px] font-semibold tracking-tight" style={{ color: 'var(--err)' }}>7</div>
        </div>
      </div>

      <div className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--muted-2)' }}>Live access stream</div>
      <div className="rounded overflow-hidden" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
        {events.map((e) => (
          <div key={e.id} className="flex items-center gap-3 px-4 py-2.5" style={{ borderBottom: '0.5px solid var(--line)' }}>
            <div className="w-6 h-6 rounded flex items-center justify-center shrink-0" style={{ background: 'var(--surface-sunk)', color: 'var(--muted)' }}>
              <Eye size={13} />
            </div>
            <div className="flex-1 text-[12.5px]"><strong>{e.key}</strong> <span style={{ color: 'var(--muted)' }}>{e.action}</span> {e.file} <span className="text-[11px]" style={{ color: 'var(--muted-2)' }}>[{e.vault}]</span></div>
            <span className={`chip chip-${e.badge === 'badge-read' ? 'info' : e.badge === 'badge-deny' ? 'err' : e.badge === 'badge-write' ? 'ok' : 'warn'}`}>{e.label}</span>
            <div className="text-[11px] whitespace-nowrap" style={{ color: 'var(--muted-2)' }}>{e.time}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
