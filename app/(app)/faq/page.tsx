const faqItems = [
  { q: 'Does Suprbox build the AI agents?', a: 'No. Suprbox is the secure storage box. You bring your own AI agents (or third-party ones), and they connect to Suprbox via API to read documents under your rules.' },
  { q: 'What is a vault?', a: 'A vault is an encrypted folder for one category of documents — e.g., HR, Finance, Legal. Each vault has its own encryption key, permissions, and rules.' },
  { q: 'What does monitoring mean here?', a: 'Every request to read or write a document is intercepted, evaluated against your rules, and recorded. The Monitor page streams it live; the Audit page is the permanent record.' },
  { q: 'What kinds of rules can I set?', a: 'PII guards, sensitivity-based blocks (e.g., no salary access), time-of-day restrictions, rate limits, read-only enforcement, and human-approval gates for restricted documents.' },
  { q: 'How do agents authenticate?', a: 'Each connecting service uses an API key tied to a permission profile. The Permissions page shows which keys have which level of access to which vault.' },
];

export default function FAQ() {
  return (
    <div className="p-4">
      <div className="text-[11px] font-semibold uppercase tracking-wider mb-4" style={{ color: 'var(--muted-2)' }}>FAQ</div>
      <div className="rounded py-1.5 px-5 max-w-[640px]" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
        {faqItems.map((item, i) => (
          <div key={i} className="py-3.5" style={{ borderBottom: i < faqItems.length - 1 ? '0.5px solid var(--line)' : 'none' }}>
            <div className="text-[13px] font-medium tracking-tight mb-1">{item.q}</div>
            <div className="text-[12.5px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>{item.a}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
