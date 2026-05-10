import Link from 'next/link';
import { Plus, Upload, Building, ChartBar, Code, Eye, Ban, AlertTriangle } from 'lucide-react';
import { getDb } from '@/lib/db';
import { vaults, monitorEvents, documents, vaultDocuments, auditLogs, approvals, agentKeys } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { and, desc, eq, gt, inArray } from 'drizzle-orm';
import { relativeTime } from '@/lib/utils/format';

const iconMap: Record<string, React.ReactNode> = {
  Building: <Building size={15} />,
  ChartBar: <ChartBar size={15} />,
  Code: <Code size={15} />,
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const db = getDb();
  const userVaults = await db.select().from(vaults).where(eq(vaults.userId, user.id)).all();
  const events = await db
    .select()
    .from(monitorEvents)
    .where(eq(monitorEvents.userId, user.id))
    .orderBy(desc(monitorEvents.createdAt))
    .limit(5)
    .all();
  const userKeys = await db
    .select({ keyId: agentKeys.keyId, agentName: agentKeys.agentName })
    .from(agentKeys)
    .where(eq(agentKeys.userId, user.id))
    .all();
  const agentNameByKey = new Map(userKeys.map((k) => [k.keyId, k.agentName]));

  const userDocs = await db.select({ id: documents.id }).from(documents).where(eq(documents.userId, user.id)).all();
  const totalDocs = userDocs.length;

  const vaultIds = userVaults.map((v) => v.id);
  const vaultMembership = vaultIds.length
    ? await db.select({ vaultId: vaultDocuments.vaultId, documentId: vaultDocuments.documentId }).from(vaultDocuments).where(inArray(vaultDocuments.vaultId, vaultIds)).all()
    : [];
  const docsPerVault = new Map<number, number>();
  for (const row of vaultMembership) {
    docsPerVault.set(row.vaultId, (docsPerVault.get(row.vaultId) ?? 0) + 1);
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const accessesTodayRows = await db
    .select({ id: auditLogs.id })
    .from(auditLogs)
    .where(and(eq(auditLogs.userId, user.id), gt(auditLogs.createdAt, startOfToday)))
    .all();
  const accessesToday = accessesTodayRows.length;

  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);
  const accessesYesterdayRows = await db
    .select({ id: auditLogs.id, createdAt: auditLogs.createdAt })
    .from(auditLogs)
    .where(and(eq(auditLogs.userId, user.id), gt(auditLogs.createdAt, startOfYesterday)))
    .all();
  const accessesYesterday = accessesYesterdayRows.filter((r) => r.createdAt && r.createdAt < startOfToday).length;
  const yesterdayDelta = accessesToday - accessesYesterday;

  const pendingRows = await db
    .select({ id: approvals.id })
    .from(approvals)
    .where(and(eq(approvals.userId, user.id), eq(approvals.status, 'pending')))
    .all();
  const pendingCount = pendingRows.length;

  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const blockedRows = await db
    .select({ id: auditLogs.id })
    .from(auditLogs)
    .where(and(eq(auditLogs.userId, user.id), eq(auditLogs.result, 'Denied'), gt(auditLogs.createdAt, since24h)))
    .all();
  const blockedCount = blockedRows.length;

  return (
    <div className="p-4">
      <div className="grid grid-cols-4 gap-3 mb-5">
        <Metric label="Total documents" value={totalDocs.toLocaleString()} sub={`Across ${userVaults.length} vault${userVaults.length === 1 ? '' : 's'}`} />
        <Metric
          label="Agent accesses today"
          value={accessesToday.toLocaleString()}
          sub={yesterdayDelta === 0 ? 'Same as yesterday' : `${yesterdayDelta > 0 ? '↑' : '↓'} ${Math.abs(yesterdayDelta)} from yesterday`}
        />
        <Metric label="Pending rule reviews" value={pendingCount.toString()} sub={pendingCount === 0 ? 'All clear' : 'Needs attention'} tone={pendingCount > 0 ? 'warn' : undefined} />
        <Metric label="Blocked accesses" value={blockedCount.toString()} sub="Last 24 hours" tone={blockedCount > 0 ? 'err' : undefined} />
      </div>

      <div className="flex items-center justify-between mb-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>Vaults</div>
        <Link href="/vaults" className="text-[11px] cursor-pointer" style={{ color: 'var(--accent)' }}>View all →</Link>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-5">
        {userVaults.slice(0, 3).map((v) => (
          <VaultCard key={v.id} vault={v} docCount={docsPerVault.get(v.id) ?? 0} />
        ))}
      </div>

      <div className="flex items-center justify-between mb-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>Recent access events</div>
        <Link href="/audit" className="text-[11px] cursor-pointer" style={{ color: 'var(--accent)' }}>View audit log →</Link>
      </div>
      <div className="rounded overflow-hidden" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
        {events.map((e) => (
          <ActivityRow key={e.id} event={e} displayName={agentNameByKey.get(e.key) ?? e.key} />
        ))}
      </div>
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

function VaultCard({ vault, docCount }: { vault: typeof vaults.$inferSelect; docCount: number }) {
  return (
    <Link
      href={`/vaults/${vault.id}`}
      className="block p-4 cursor-default"
      style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}
    >
      <div className="w-8 h-8 rounded-md flex items-center justify-center mb-3" style={{ background: 'var(--accent-2)', color: 'var(--accent)' }}>
        {iconMap[vault.icon] || <Building size={15} />}
      </div>
      <div className="text-[13px] font-medium tracking-tight mb-0.5">{vault.name}</div>
      <div className="text-[11px]" style={{ color: 'var(--muted)' }}>{vault.description}</div>
      <div className="flex items-center justify-between mt-3 pt-3" style={{ borderTop: '0.5px solid var(--line)' }}>
        <div className="text-[11px]" style={{ color: 'var(--ink-2)' }}>
          <span className="inline-block w-[6px] h-[6px] rounded-full mr-1.5" style={{ background: vault.dot === 'green' ? 'var(--ok)' : vault.dot === 'amber' ? 'var(--warn)' : 'var(--err)' }} />
          {vault.status} · {docCount} doc{docCount === 1 ? '' : 's'}
        </div>
      </div>
    </Link>
  );
}

function ActivityRow({ event, displayName }: { event: typeof monitorEvents.$inferSelect; displayName: string }) {
  const badgeMap: Record<string, string> = {
    'badge-read': 'chip-info',
    'badge-deny': 'chip-err',
    'badge-write': 'chip-ok',
    'badge-warn': 'chip-warn',
  };
  const when = event.createdAt ? relativeTime(event.createdAt) : event.time;
  return (
    <div className="flex items-start gap-3 px-4 py-3" style={{ borderBottom: '0.5px solid var(--line)' }}>
      <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-[1px]" style={{ background: 'var(--surface-sunk)', color: 'var(--muted)' }}>
        <Eye size={13} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[12.5px] font-medium tracking-tight truncate">{displayName}</span>
          <span className="chip" style={{ background: 'var(--surface-sunk)', color: 'var(--muted)', fontSize: '10.5px', padding: '1px 6px' }}>{event.action}</span>
        </div>
        <div className="text-[11.5px] truncate" style={{ color: 'var(--muted)' }}>{event.file}</div>
      </div>
      <div className="flex flex-col items-end gap-1 shrink-0">
        <span className={`chip ${badgeMap[event.badge] || 'chip-info'}`}>{event.label}</span>
        <div className="text-[11px] whitespace-nowrap" style={{ color: 'var(--muted-2)' }}>{when}</div>
      </div>
    </div>
  );
}
