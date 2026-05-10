import { Upload, ListCheck, Plug, Eye, ArrowRight, Key, Check, FileText, Shield, Lock, History } from 'lucide-react';

export default function HowItWorks() {
  return (
    <div className="p-4">
      <div className="flex items-center justify-between p-5 px-[18px] mb-5" style={{ background: 'var(--surface-sunk)', borderRadius: 'var(--radius)', border: '0.5px solid var(--line)' }}>
        <FlowStep icon={<Upload size={16} />} title="1. Upload" desc="You add company docs to a vault" />
        <Arrow />
        <FlowStep icon={<ListCheck size={16} />} title="2. Configure" desc="You set rules and permissions" />
        <Arrow />
        <FlowStep icon={<Plug size={16} />} title="3. Connect" desc="External AI agent connects via API" />
        <Arrow />
        <FlowStep icon={<Eye size={16} />} title="4. Monitor" desc="Every request is logged & checked" />
      </div>

      <div className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--muted-2)' }}>
        What happens when an AI agent makes a request
      </div>
      <div className="rounded overflow-hidden mb-5" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
        <StepRow icon={<ArrowRight size={13} />} text={<><strong>Step 1.</strong> External AI agent sends request: "give me Q3 financials"</>} />
        <StepRow icon={<Key size={13} />} text={<><strong>Step 2.</strong> Suprbox checks the agent's permission for the Finance vault</>} />
        <StepRow icon={<ListCheck size={13} />} text={<><strong>Step 3.</strong> Suprbox runs every active rule (PII guard, time-of-day, rate limit)</>} />
        <StepRow icon={<Check size={13} />} text={<><strong>Step 4.</strong> If allowed, the document is returned. If not, request is denied.</>} />
        <StepRow icon={<FileText size={13} />} text={<><strong>Step 5.</strong> Result is written to the audit log — tamper-proof, exportable</>} />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card icon={<Shield size={16} />} title="Why use a box?" desc="Without a box, agents would have raw filesystem access. The box adds rules, identity, and a record of every interaction." />
        <Card icon={<Lock size={16} />} title="Encrypted at rest" desc="Documents are encrypted with AES-256. Each vault has its own key. Even Suprbox staff cannot read your files." />
        <Card icon={<History size={16} />} title="Full audit trail" desc="Every read, write, denial, and rule trigger is logged with timestamp and agent ID. Exportable for compliance." />
      </div>
    </div>
  );
}

function FlowStep({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex-1 text-center">
      <div className="w-8 h-8 rounded-md flex items-center justify-center mx-auto mb-2" style={{ background: 'var(--accent-2)', color: 'var(--accent)' }}>{icon}</div>
      <h4 className="text-xs font-medium mb-0.5 tracking-tight">{title}</h4>
      <p className="text-[11px] leading-relaxed" style={{ color: 'var(--muted)' }}>{desc}</p>
    </div>
  );
}

function Arrow() {
  return <div className="text-lg px-2 shrink-0 mb-6" style={{ color: 'var(--muted-2)' }}>→</div>;
}

function StepRow({ icon, text }: { icon: React.ReactNode; text: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2.5" style={{ borderBottom: '0.5px solid var(--line)' }}>
      <div className="w-6 h-6 rounded flex items-center justify-center shrink-0" style={{ background: 'var(--accent-2)', color: 'var(--accent)' }}>{icon}</div>
      <div className="text-[12.5px]">{text}</div>
    </div>
  );
}

function Card({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="p-4" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
      <div className="w-8 h-8 rounded-md flex items-center justify-center mb-3" style={{ background: 'var(--accent-2)', color: 'var(--accent)' }}>{icon}</div>
      <h3 className="text-[13px] font-medium mb-1.5 tracking-tight">{title}</h3>
      <p className="text-[12px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>{desc}</p>
    </div>
  );
}
