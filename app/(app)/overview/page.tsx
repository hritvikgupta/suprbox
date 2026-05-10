import { Shield, Folder, Eye, ListCheck, Info } from 'lucide-react';

export default function Overview() {
  return (
    <div className="p-4">
      <div
        className="flex items-start gap-4 p-5 mb-5"
        style={{
          background: 'var(--accent-2)',
          borderRadius: 'var(--radius)',
          border: '0.5px solid var(--line)',
        }}
      >
        <div
          className="shrink-0 grid place-items-center text-white"
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '8px',
            background: 'var(--accent)',
          }}
        >
          <Shield size={22} />
        </div>
        <div>
          <h1 className="text-[15px] font-semibold tracking-tight mb-1" style={{ color: 'var(--ink)' }}>
            The secure storage box for AI agents
          </h1>
          <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
            You drop your internal company documents into vaults. AI agents — built by you, your
            team, or third parties — connect to the vault to read what they need. Suprbox
            watches every request, enforces your rules, and logs everything.
          </p>
        </div>
      </div>

      <div className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--muted-2)' }}>
        What Suprbox does
      </div>
      <div className="grid grid-cols-3 gap-3 mb-5">
        <Card icon={<Folder size={16} />} title="Stores documents" desc="Organize internal company files into vaults — encrypted folders for HR, finance, legal, engineering, and more." />
        <Card icon={<Eye size={16} />} title="Monitors access" desc="See every request from every AI agent in real time. Who asked, what they wanted, and whether it was allowed." />
        <Card icon={<ListCheck size={16} />} title="Enforces rules" desc="Define guardrails: block PII, restrict salary docs, set time windows, rate-limit, require human approval." />
      </div>

      <div
        className="flex items-start gap-4 p-5"
        style={{
          background: 'color-mix(in oklab, var(--warn) 10%, var(--surface))',
          borderRadius: 'var(--radius)',
          border: '0.5px solid var(--line)',
        }}
      >
        <div
          className="shrink-0 grid place-items-center text-white"
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '8px',
            background: 'var(--warn)',
          }}
        >
          <Info size={22} />
        </div>
        <div>
          <h1 className="text-[15px] font-semibold tracking-tight mb-1" style={{ color: 'var(--warn)' }}>
            Suprbox does not build AI agents
          </h1>
          <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
            You bring your own agents. Suprbox is the secure container they connect to. Think
            of it like a bank vault — the vault doesn't hire the people who use it. It just
            protects what's inside.
          </p>
        </div>
      </div>
    </div>
  );
}

function Card({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div
      className="p-4"
      style={{
        background: 'var(--surface)',
        border: '0.5px solid var(--line)',
        borderRadius: 'var(--radius)',
      }}
    >
      <div
        className="w-8 h-8 rounded-md flex items-center justify-center mb-3"
        style={{ background: 'var(--accent-2)', color: 'var(--accent)' }}
      >
        {icon}
      </div>
      <h3 className="text-[13px] font-medium mb-1.5 tracking-tight">{title}</h3>
      <p className="text-[12px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>{desc}</p>
    </div>
  );
}
