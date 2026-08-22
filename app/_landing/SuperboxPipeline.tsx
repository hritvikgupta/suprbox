'use client';

import React from 'react';

const SBP = {
  ink: '#d4d4d4',
  ink2: '#999999',
  ink3: '#666666',
  line: '#2a2a2a',
  line2: '#333333',
  paper: '#181818',
  paperWarm: '#1c1c1c',
  surface: '#222222',
  brand: '#d4d4d4',
  brand2: '#aaaaaa',
  brandTint: 'rgba(212,212,212,0.06)',
  good: '#4ade80',
  bad: '#f87171',
};

type SourceKind = 'doc' | 'json' | 'table' | 'image' | 'cloud' | 'mail';
type Source = { id: string; name: string; meta: string; icon: SourceKind };
type Agent = { id: string; name: string; scope: string; verdict: 'allow' | 'deny' };

const SOURCES: Source[] = [
  { id: 'invoice', name: 'INV_2026_0420.pdf', meta: 'invoice · 2 pages', icon: 'doc' },
  { id: 'chart', name: 'patient_chart.json', meta: 'PHI · structured', icon: 'json' },
  { id: 'msa', name: 'MSA_v3.docx', meta: 'contract · 14 pages', icon: 'doc' },
  { id: 'ledger', name: 'q1_ledger.csv', meta: '124 rows · finance', icon: 'table' },
  { id: 'scan', name: 'license_scan.png', meta: 'KYC · image', icon: 'image' },
  { id: 'bucket', name: 's3://acme-prod/…', meta: '4.2 GB · 12k files', icon: 'cloud' },
  { id: 'email', name: 'thread_8821.eml', meta: 'email · 6 attachments', icon: 'mail' },
];

const AGENTS: Agent[] = [
  { id: 'a1', name: 'claude-finance-bot', scope: 'read invoices', verdict: 'allow' },
  { id: 'a2', name: 'gpt-legal-reviewer', scope: 'read MSA_v3.docx', verdict: 'allow' },
  { id: 'a3', name: 'unknown-agent-7f3a', scope: 'read patient_chart', verdict: 'deny' },
  { id: 'a4', name: 'ops-runbook-agent', scope: 'read q1_ledger.csv', verdict: 'allow' },
  { id: 'a5', name: 'shadow-tool-9c2', scope: 'read s3://acme-prod/*', verdict: 'deny' },
  { id: 'a6', name: 'kyc-verify-agent', scope: 'read license_scan.png', verdict: 'allow' },
  { id: 'a7', name: 'support-summary', scope: 'read thread_8821.eml', verdict: 'allow' },
];

function useNow() {
  const [t, setT] = React.useState(0);
  React.useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setT((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return t;
}

const ease = {
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1),
  out: (t: number) => 1 - Math.pow(1 - t, 3),
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function SrcIcon({ kind, color = SBP.brand }: { kind: SourceKind; color?: string }) {
  const c = {
    stroke: color,
    strokeWidth: 1.5,
    fill: 'none',
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
  };
  const icons: Record<SourceKind, React.ReactNode> = {
    doc: (
      <g>
        <path d="M5 3 H14 L19 8 V21 H5 Z" {...c} />
        <path d="M14 3 V8 H19" {...c} />
        <line x1="8" y1="13" x2="16" y2="13" {...c} />
        <line x1="8" y1="16" x2="14" y2="16" {...c} />
      </g>
    ),
    json: (
      <g>
        <path d="M9 4 Q5 4 5 8 V11 Q5 12 4 12 Q5 12 5 13 V16 Q5 20 9 20" {...c} />
        <path d="M15 4 Q19 4 19 8 V11 Q19 12 20 12 Q19 12 19 13 V16 Q19 20 15 20" {...c} />
      </g>
    ),
    table: (
      <g>
        <rect x="4" y="5" width="16" height="14" {...c} />
        <line x1="4" y1="10" x2="20" y2="10" {...c} />
        <line x1="4" y1="14" x2="20" y2="14" {...c} />
        <line x1="12" y1="5" x2="12" y2="19" {...c} />
      </g>
    ),
    image: (
      <g>
        <rect x="4" y="5" width="16" height="14" {...c} />
        <circle cx="9" cy="10" r="1.6" {...c} />
        <path d="M4 17 L10 12 L14 15 L20 11" {...c} />
      </g>
    ),
    cloud: (
      <g>
        <path d="M7 17 Q3 17 3 13 Q3 10 6 10 Q6 6 11 6 Q15 6 16 10 Q21 10 21 14 Q21 17 17 17 Z" {...c} />
      </g>
    ),
    mail: (
      <g>
        <rect x="3" y="6" width="18" height="13" {...c} />
        <path d="M3 7 L12 14 L21 7" {...c} />
      </g>
    ),
  };
  return (
    <svg width="20" height="20" viewBox="0 0 24 24">
      {icons[kind] || icons.doc}
    </svg>
  );
}

function Packet({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" style={{ filter: 'drop-shadow(0 4px 8px rgba(212,212,212,0.18))' }}>
      <rect x="2" y="2" width="22" height="22" rx="2" fill={SBP.surface} stroke={SBP.brand} strokeWidth="1.4" />
      <line x1="2.5" y1="9" x2="23.5" y2="9" stroke={SBP.brand} strokeWidth="1" />
      <circle cx="13" cy="16" r="2.8" fill={SBP.brand} />
      <rect x="11.6" y="13.6" width="2.8" height="2.6" fill={SBP.brand} />
      <path d="M11 14.4 Q11 12.6 13 12.6 Q15 12.6 15 14.4" stroke={SBP.brand} strokeWidth="1" fill="none" />
    </svg>
  );
}

function VaultMark({ pulse = 0 }: { pulse?: number }) {
  const accent = SBP.brand;
  const scale = 1 + 0.04 * pulse;
  return (
    <div
      style={{
        position: 'relative',
        width: 200,
        height: 200,
        background: SBP.surface,
        border: `1px solid ${SBP.line2}`,
        borderRadius: 4,
        boxShadow: `0 1px 0 rgba(0,0,0,0.0), 0 16px 40px rgba(212,212,212,${0.12 + pulse * 0.15})`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'box-shadow 240ms ease-out',
      }}
    >
      <svg width="200" height="200" style={{ position: 'absolute', inset: 0, opacity: 0.06 }}>
        {Array.from({ length: 11 }).map((_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 20} x2="200" y2={i * 20} stroke={accent} strokeWidth="0.7" />
        ))}
        {Array.from({ length: 11 }).map((_, i) => (
          <line key={`v${i}`} x1={i * 20} y1="0" x2={i * 20} y2="200" stroke={accent} strokeWidth="0.7" />
        ))}
      </svg>
      <div
        style={{
          width: 96,
          height: 96,
          transform: `rotate(45deg) scale(${scale})`,
          transition: 'transform 240ms ease-out',
          border: `2.2px solid ${accent}`,
          borderRadius: 2,
          position: 'relative',
          background: `rgba(212,212,212,${0.06 + pulse * 0.08})`,
        }}
      >
        <div style={{ position: 'absolute', inset: 12, border: `1.8px solid ${accent}`, borderRadius: 1, opacity: 0.7 }} />
        <div style={{ position: 'absolute', inset: 26, border: `1.4px solid ${accent}`, opacity: 0.5 }} />
        <div style={{ position: 'absolute', inset: 38, background: accent, opacity: 0.92 }} />
      </div>
      {[
        [10, 10],
        [180, 10],
        [10, 180],
        [180, 180],
      ].map(([x, y], i) => (
        <svg key={i} width="10" height="10" style={{ position: 'absolute', left: x, top: y, opacity: 0.55 }}>
          <line x1="5" y1="0" x2="5" y2="10" stroke={accent} strokeWidth="0.9" />
          <line x1="0" y1="5" x2="10" y2="5" stroke={accent} strokeWidth="0.9" />
        </svg>
      ))}
    </div>
  );
}

function SourceRow({
  src,
  slideOut,
  highlight,
  fadeIn,
}: {
  src: Source;
  slideOut: number;
  highlight: boolean;
  fadeIn: number;
}) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '36px 1fr auto',
        gap: 12,
        alignItems: 'center',
        height: 52,
        padding: '0 14px',
        background: SBP.surface,
        border: `1px solid ${highlight ? SBP.brand : SBP.line2}`,
        borderRadius: 4,
        boxShadow: highlight ? `0 0 0 3px ${SBP.brandTint}` : '0 1px 0 rgba(0,0,0,0.0)',
        transform: `translateX(${slideOut * 18}px)`,
        opacity: fadeIn,
        transition: 'border-color 200ms, box-shadow 200ms',
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          border: `1px solid ${SBP.line2}`,
          borderRadius: 3,
          background: SBP.paperWarm,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <SrcIcon kind={src.icon} color={highlight ? SBP.brand : SBP.ink} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: 13,
            color: SBP.ink,
            fontWeight: 500,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            letterSpacing: '-0.005em',
          }}
        >
          {src.name}
        </div>
        <div
          style={{
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: 10.5,
            color: SBP.ink2,
            letterSpacing: '0.04em',
            marginTop: 2,
          }}
        >
          {src.meta}
        </div>
      </div>
      <div
        style={{
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: 10,
          letterSpacing: '0.16em',
          padding: '4px 8px',
          borderRadius: 3,
          color: highlight ? SBP.surface : SBP.ink3,
          background: highlight ? SBP.brand : 'transparent',
          border: `1px solid ${highlight ? SBP.brand : SBP.line2}`,
          textTransform: 'uppercase',
        }}
      >
        {highlight ? 'Sealing' : 'Queued'}
      </div>
    </div>
  );
}

function AgentRow({
  agent,
  fadeIn,
  verdictReveal,
  deliveryReveal,
}: {
  agent: Agent | undefined;
  fadeIn: number;
  verdictReveal: number;
  deliveryReveal: number;
}) {
  if (!agent) return null;
  const isAllow = agent.verdict === 'allow';
  const verdictColor = isAllow ? SBP.good : SBP.bad;
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '36px 1fr 84px',
        gap: 12,
        alignItems: 'center',
        height: 52,
        padding: '0 14px',
        background: SBP.surface,
        border: `1px solid ${SBP.line2}`,
        borderRadius: 4,
        boxShadow: '0 1px 0 rgba(0,0,0,0.0)',
        opacity: fadeIn,
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          border: `1px solid ${SBP.line2}`,
          borderRadius: 3,
          background: SBP.paperWarm,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={SBP.ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="3,4 6,8 3,12" />
          <line x1="8" y1="12" x2="13" y2="12" />
        </svg>
      </div>
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: 13,
            color: SBP.ink,
            fontWeight: 500,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {agent.name}
        </div>
        <div
          style={{
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: 10.5,
            color: SBP.ink2,
            marginTop: 2,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {agent.scope}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 }}>
        <div
          style={{
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: 10,
            letterSpacing: '0.16em',
            padding: '3px 7px',
            borderRadius: 3,
            border: `1px solid ${verdictColor}`,
            color: verdictColor,
            background: isAllow ? 'rgba(74,222,128,0.15)' : 'rgba(248,113,113,0.15)',
            opacity: verdictReveal,
            textTransform: 'uppercase',
          }}
        >
          {isAllow ? 'Allow' : 'Deny'}
        </div>
        <div
          style={{
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: 9.5,
            letterSpacing: '0.08em',
            color: SBP.ink2,
            opacity: deliveryReveal * (isAllow ? 1 : 0),
            height: 11,
          }}
        >
          sealed ✓
        </div>
      </div>
    </div>
  );
}

export default function SuperboxPipeline() {
  const t = useNow();

  const CYCLE = 3.6;
  const cycleIdx = Math.floor(t / CYCLE);
  const cyclePhase = (t % CYCLE) / CYCLE;

  const VISIBLE = 5;
  const ACTIVE_SLOT = 2;
  const activeAgent = AGENTS[((cycleIdx % AGENTS.length) + AGENTS.length) % AGENTS.length] || AGENTS[0];

  const inSrc = ease.out(clamp01(cyclePhase / 0.18));
  const packetOutT = clamp01((cyclePhase - 0.18) / 0.22);
  const inAgent = ease.out(clamp01((cyclePhase - 0.30) / 0.18));
  const verdictT = ease.out(clamp01((cyclePhase - 0.50) / 0.18));
  const replyT = clamp01((cyclePhase - 0.65) / 0.30);
  const replyAllow = activeAgent.verdict === 'allow' ? 1 : 0;

  const vaultPulse = (() => {
    const a = clamp01((cyclePhase - 0.36) / 0.10);
    const b = 1 - clamp01((cyclePhase - 0.46) / 0.16);
    return a * b;
  })();

  const securedBase = 1247203;
  const securedCount = securedBase + cycleIdx + (cyclePhase > 0.42 ? 1 : 0);

  const STG_W = 1280;
  const STG_H = 520;
  const SRC_RIGHT_X = 360;
  const AGENT_LEFT_X = STG_W - 360;
  const VAULT_X = STG_W / 2;
  const VAULT_Y = STG_H / 2;

  const outX = SRC_RIGHT_X + (VAULT_X - SRC_RIGHT_X) * ease.inOut(packetOutT);
  const outOpacity = packetOutT > 0 && packetOutT < 1 ? 1 : 0;
  const repX = VAULT_X + (AGENT_LEFT_X - VAULT_X) * ease.inOut(replyT);
  const repOpacity = (replyT > 0 && replyT < 1 ? 1 : 0) * replyAllow;

  const sourceRows: React.ReactNode[] = [];
  for (let i = 0; i < VISIBLE; i++) {
    const idx = (cycleIdx - ACTIVE_SLOT + i + SOURCES.length * 100) % SOURCES.length;
    const src = SOURCES[idx];
    const isActive = i === ACTIVE_SLOT;
    sourceRows.push(
      <SourceRow
        key={`${cycleIdx}-${i}`}
        src={src}
        fadeIn={i === 0 ? inSrc : 1}
        slideOut={isActive ? packetOutT : 0}
        highlight={isActive && cyclePhase < 0.42}
      />,
    );
  }
  const agentRows: React.ReactNode[] = [];
  for (let i = 0; i < VISIBLE; i++) {
    const idx = (cycleIdx - ACTIVE_SLOT + i + AGENTS.length * 100) % AGENTS.length;
    const agent = AGENTS[idx];
    const isActive = i === ACTIVE_SLOT;
    agentRows.push(
      <AgentRow
        key={`${cycleIdx}-a-${i}`}
        agent={agent}
        fadeIn={i === 0 ? inAgent : 1}
        verdictReveal={isActive ? verdictT : i < ACTIVE_SLOT ? 1 : 0}
        deliveryReveal={isActive ? clamp01(replyT * 1.2) : i < ACTIVE_SLOT ? 1 : 0}
      />,
    );
  }

  let phaseLabel = 'Ingesting';
  if (cyclePhase >= 0.18 && cyclePhase < 0.5) phaseLabel = 'Encrypting';
  else if (cyclePhase >= 0.5 && cyclePhase < 0.65) phaseLabel = 'Evaluating policy';
  else if (cyclePhase >= 0.65) phaseLabel = 'Signing & delivering';

  return (
    <div
      style={{
        position: 'relative',
        background: 'transparent',
        border: 'none',
        borderRadius: 6,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: '1fr 280px 1fr',
          alignItems: 'center',
          padding: '32px',
          gap: 0,
        }}
      >
        <div style={{ paddingRight: 56 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              marginBottom: 14,
              paddingLeft: 2,
            }}
          >
            <div
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: '0.04em',
                color: SBP.ink,
                textTransform: 'uppercase',
              }}
            >
              Documents in
            </div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 10,
                color: SBP.ink2,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: SBP.good }} />
              Streaming
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{sourceRows}</div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
            position: 'relative',
            zIndex: 5,
          }}
        >
          <div
            style={{
              width: 200,
              height: 200,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `scale(${1 + 0.04 * vaultPulse})`,
              transition: 'transform 240ms ease-out',
              filter: `drop-shadow(0 16px 40px rgba(212,212,212,${0.12 + vaultPulse * 0.15}))`,
            }}
          >
            <img
              src="/suprbox-icon-black.png"
              alt="suprbox"
              width={170}
              height={170}
              style={{ display: 'block' }}
            />
          </div>
          <div
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 22,
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: SBP.ink,
              lineHeight: 1,
            }}
          >
            suprbox
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '8px 16px',
              background: SBP.paperWarm,
              border: `1px solid ${SBP.line2}`,
              borderRadius: 4,
              minWidth: 200,
            }}
          >
            <div
              style={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 9.5,
                letterSpacing: '0.18em',
                color: SBP.ink2,
                textTransform: 'uppercase',
              }}
            >
              Documents sealed
            </div>
            <div
              style={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 20,
                fontWeight: 600,
                color: SBP.ink,
                letterSpacing: '0.02em',
                marginTop: 2,
                transform: vaultPulse > 0.3 ? 'scale(1.04)' : 'scale(1)',
                transition: 'transform 200ms ease-out',
              }}
            >
              {securedCount.toLocaleString()}
            </div>
          </div>
        </div>

        <div style={{ paddingLeft: 56 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              marginBottom: 14,
              paddingRight: 2,
            }}
          >
            <div
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: '0.04em',
                color: SBP.ink,
                textTransform: 'uppercase',
              }}
            >
              Agents requesting
            </div>
            <div
              style={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 10,
                color: SBP.ink2,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
            >
              Policy-gated
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{agentRows}</div>
        </div>

        {/* connector arrows in the gap between row columns and the center icon */}
        <svg
          style={{
            position: 'absolute',
            left: 'calc(50% - 190px)',
            top: '50%',
            transform: 'translateY(-50%)',
            pointerEvents: 'none',
          }}
          width="90"
          height="14"
          viewBox="0 0 90 14"
        >
          <line x1="0" y1="7" x2="80" y2="7" stroke={SBP.ink3} strokeWidth="1" strokeDasharray="3 5" />
          <polygon points="80,7 74,4 74,10" fill={SBP.ink2} />
        </svg>
        <svg
          style={{
            position: 'absolute',
            left: 'calc(50% + 100px)',
            top: '50%',
            transform: 'translateY(-50%)',
            pointerEvents: 'none',
          }}
          width="90"
          height="14"
          viewBox="0 0 90 14"
        >
          <line x1="0" y1="7" x2="80" y2="7" stroke={SBP.ink3} strokeWidth="1" strokeDasharray="3 5" />
          <polygon points="80,7 74,4 74,10" fill={SBP.ink2} />
        </svg>

        <div
          style={{
            position: 'absolute',
            left: `calc(${(outX / STG_W) * 100}% - 12px)`,
            top: '50%',
            transform: 'translateY(-50%)',
            opacity: outOpacity,
            transition: 'opacity 120ms',
            pointerEvents: 'none',
          }}
        >
          <Packet />
        </div>
        <div
          style={{
            position: 'absolute',
            left: `calc(${(repX / STG_W) * 100}% - 12px)`,
            top: '50%',
            transform: 'translateY(-50%)',
            opacity: repOpacity,
            transition: 'opacity 120ms',
            pointerEvents: 'none',
          }}
        >
          <Packet />
        </div>
      </div>

      <div
        style={{
          position: 'relative',
          marginTop: 8,
          height: 56,
          padding: '0 32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTop: `1px solid ${SBP.line}`,
          background: 'transparent',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
          {[
            { n: '01', label: 'Ingest & encrypt', active: cyclePhase < 0.4 },
            { n: '02', label: 'Evaluate policy', active: cyclePhase >= 0.4 && cyclePhase < 0.65 },
            { n: '03', label: 'Sign & deliver', active: cyclePhase >= 0.65 },
          ].map((s) => (
            <div
              key={s.n}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                opacity: s.active ? 1 : 0.45,
                transition: 'opacity 200ms',
              }}
            >
              <span
                style={{
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: 10,
                  letterSpacing: '0.1em',
                  padding: '2px 6px',
                  border: `1px solid ${s.active ? SBP.brand : SBP.line2}`,
                  color: s.active ? SBP.brand : SBP.ink2,
                  borderRadius: 2,
                }}
              >
                {s.n}
              </span>
              <span
                style={{
                  fontFamily: 'Inter, system-ui, sans-serif',
                  fontSize: 12.5,
                  color: SBP.ink,
                  fontWeight: s.active ? 600 : 400,
                  letterSpacing: '-0.005em',
                }}
              >
                {s.label}
              </span>
            </div>
          ))}
        </div>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 12px',
            background: SBP.surface,
            border: `1px solid ${SBP.line2}`,
            borderRadius: 3,
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: 11,
            color: SBP.ink,
            letterSpacing: '0.04em',
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: vaultPulse > 0.2 ? SBP.brand : SBP.good,
              boxShadow: vaultPulse > 0.2 ? `0 0 0 3px ${SBP.brandTint}` : 'none',
              transition: 'background 150ms',
            }}
          />
          {phaseLabel}
        </div>
      </div>
    </div>
  );
}
