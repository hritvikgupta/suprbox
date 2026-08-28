'use client';

import React from 'react';

const FEATURES_TOP = [
  {
    title: 'Classification',
    body:
      'Match document sensitivity, tags, or labels. Wire rules to confidential, internal, or regulated tiers — the agent only sees what its clearance allows.',
    illo: 'classification' as const,
  },
  {
    title: 'Data detector',
    body:
      'Detect PII, secrets, API keys, and regulated data inline. Mask, redact, or block before a single token reaches the model.',
    illo: 'detector' as const,
  },
  {
    title: 'Content keywords',
    body:
      'Fire when the document text contains any of these phrases. Pattern-match on intent, vocabulary, or business-sensitive terms.',
    illo: 'keywords' as const,
  },
];

const FEATURES_BOT = [
  {
    title: 'Edit & delete',
    body:
      'Control write, edit, delete, and export operations. Require approval, hold for review, or block outright with a full audit trail.',
    illo: 'editdelete' as const,
  },
  {
    title: 'Rate limit',
    body:
      'Cap how many reads an agent can make per hour, per vault. Throttle runaway loops before they touch the bill or the data.',
    illo: 'ratelimit' as const,
  },
  {
    title: 'Time window',
    body:
      'Restrict access to approved hours of operation. Agents that wake at 3am stay locked out unless an on-call human says otherwise.',
    illo: 'timewindow' as const,
  },
  {
    title: 'Read scope',
    body:
      'Limit what the agent gets back — metadata only, full content, or excerpts up to N pages. Right-size the payload to the task.',
    illo: 'readscope' as const,
  },
  {
    title: 'Copy & download',
    body:
      'Block raw downloads, watermark every response, or strip attachments. Stop leaks before bytes leave the vault.',
    illo: 'copyprotect' as const,
  },
  {
    title: 'Session TTL',
    body:
      'Cap how long an agent lease lasts on a vault. After the TTL, every call returns lease_expired until a fresh session is opened.',
    illo: 'sessionttl' as const,
  },
];

const INK = '#ece9dd';
const INK_2 = '#a6a396';
const SURFACE = '#191815';
const SURFACE_TEXT = '#161511';

const illoStyle: React.CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  height: '58%',
  opacity: 0.85,
  pointerEvents: 'none',
  overflow: 'hidden',
};

function tiltWrap(children: React.ReactNode, key: string) {
  return (
    <div
      key={key}
      style={{
        ...illoStyle,
        perspective: '900px',
        perspectiveOrigin: '50% 0%',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: '10% -8% -20% -8%',
          transform: 'rotateX(48deg) rotateZ(-14deg)',
          transformStyle: 'preserve-3d',
          maskImage:
            'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 60%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 60%, rgba(0,0,0,0) 100%)',
        }}
      >
        {children}
      </div>
    </div>
  );
}

function pill(
  label: string,
  opts: { dark?: boolean; style?: React.CSSProperties } = {},
) {
  return (
    <div
      style={{
        position: 'absolute',
        padding: '6px 12px',
        background: opts.dark ? INK : SURFACE,
        color: opts.dark ? SURFACE_TEXT : INK,
        border: `1.2px solid ${INK}`,
        borderRadius: 8,
        fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
        fontSize: 12,
        letterSpacing: '0.04em',
        whiteSpace: 'nowrap',
        boxShadow: '0 6px 14px -8px rgba(0, 0, 0, 0.6)',
        ...opts.style,
      }}
    >
      {label}
    </div>
  );
}

function GridBg() {
  return (
    <svg
      width="100%"
      height="100%"
      style={{ position: 'absolute', inset: 0 }}
      preserveAspectRatio="none"
    >
      <defs>
        <pattern id="ftgrid" width="22" height="22" patternUnits="userSpaceOnUse">
          <path
            d="M 22 0 L 0 0 0 22"
            fill="none"
            stroke={INK}
            strokeWidth="0.6"
            opacity="0.18"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#ftgrid)" />
    </svg>
  );
}

function IlloClassification() {
  return tiltWrap(
    <>
      <GridBg />
      {pill('CONFIDENTIAL', { dark: true, style: { left: '14%', top: '18%' } })}
      {pill('INTERNAL · TIER-2', { style: { left: '34%', top: '36%' } })}
      {pill('REGULATED · GDPR', { style: { left: '20%', top: '54%' } })}
      {pill('PUBLIC', { style: { left: '52%', top: '68%' } })}
    </>,
    'cls',
  );
}

function IlloDetector() {
  return tiltWrap(
    <>
      <GridBg />
      <div
        style={{
          position: 'absolute',
          left: '8%',
          right: '14%',
          top: '18%',
          fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
          fontSize: 13,
          color: INK,
          lineHeight: 1.7,
        }}
      >
        <div>
          email ={' '}
          <span
            style={{
              background: 'rgba(236,233,221,0.14)',
              borderBottom: `1.5px solid ${INK}`,
              padding: '0 4px',
            }}
          >
            jane@acme.io
          </span>
        </div>
        <div>
          card ={' '}
          <span
            style={{
              background: 'rgba(236,233,221,0.14)',
              borderBottom: `1.5px solid ${INK}`,
              padding: '0 4px',
            }}
          >
            4242 4242 ····
          </span>
        </div>
        <div>
          token ={' '}
          <span
            style={{
              background: 'rgba(236,233,221,0.14)',
              borderBottom: `1.5px solid ${INK}`,
              padding: '0 4px',
            }}
          >
            sk_live_7Hx···
          </span>
        </div>
      </div>
      {pill('PII · 3 hits', { dark: true, style: { right: '6%', bottom: '20%' } })}
    </>,
    'det',
  );
}

function IlloKeywords() {
  return tiltWrap(
    <>
      <GridBg />
      {pill('"acquisition"', { style: { left: '10%', top: '18%' } })}
      {pill('"layoff"', { dark: true, style: { left: '46%', top: '14%' } })}
      {pill('"merger talks"', { style: { left: '22%', top: '40%' } })}
      {pill('"q3 forecast"', { style: { left: '50%', top: '52%' } })}
      {pill('+ 12 phrases', { style: { left: '14%', top: '68%', opacity: 0.6 } })}
    </>,
    'kw',
  );
}

function IlloEditDelete() {
  const ops = [
    { l: 'read', d: false },
    { l: 'write', d: false },
    { l: 'edit', d: true },
    { l: 'delete', d: true },
    { l: 'export', d: true },
    { l: 'download', d: false },
  ];
  return tiltWrap(
    <>
      <GridBg />
      {ops.map((o, i) => (
        <React.Fragment key={i}>
          {pill(o.l, {
            dark: o.d,
            style: {
              left: `${10 + (i % 3) * 26}%`,
              top: `${20 + Math.floor(i / 3) * 28}%`,
            },
          })}
        </React.Fragment>
      ))}
      {pill('REQUIRE APPROVAL', {
        style: { right: '4%', bottom: '14%', borderColor: INK },
      })}
    </>,
    'ed',
  );
}

function IlloRateLimit() {
  return tiltWrap(
    <>
      <GridBg />
      <svg
        viewBox="0 0 200 80"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          left: '8%',
          right: '8%',
          top: '24%',
          width: '84%',
          height: '40%',
        }}
      >
        <line
          x1="0"
          y1="20"
          x2="200"
          y2="20"
          stroke={INK}
          strokeWidth="0.8"
          strokeDasharray="3 4"
          opacity="0.5"
        />
        <path
          d="M 0 60 L 18 50 L 32 55 L 48 30 L 64 38 L 82 18 L 98 22 L 116 12 L 134 30 L 152 26 L 170 44 L 200 40"
          fill="none"
          stroke={INK}
          strokeWidth="1.6"
        />
        <circle cx="116" cy="12" r="3" fill={INK} />
      </svg>
      {pill('60 / hr', { style: { left: '8%', top: '14%' } })}
      {pill('THROTTLED', { dark: true, style: { right: '8%', bottom: '18%' } })}
    </>,
    'rl',
  );
}

function IlloTimeWindow() {
  return tiltWrap(
    <>
      <GridBg />
      <div
        style={{
          position: 'absolute',
          left: '8%',
          right: '8%',
          top: '20%',
          display: 'grid',
          gridTemplateColumns: 'repeat(24, 1fr)',
          gap: 2,
        }}
      >
        {Array.from({ length: 24 }).map((_, h) => {
          const allowed = h >= 8 && h < 19;
          return (
            <div
              key={h}
              style={{
                height: 28,
                background: allowed ? INK : 'rgba(236, 233, 221, 0.12)',
                borderRadius: 2,
              }}
            />
          );
        })}
      </div>
      {pill('MON–FRI · 08:00–19:00', {
        dark: true,
        style: { left: '8%', bottom: '20%' },
      })}
      {pill('22:14 · DENIED', { style: { right: '8%', bottom: '20%' } })}
    </>,
    'tw',
  );
}

function IlloReadScope() {
  return tiltWrap(
    <>
      <GridBg />
      <div style={{ position: 'absolute', left: '10%', top: '18%', right: '10%' }}>
        <div
          style={{
            border: `1.4px solid ${INK}`,
            borderRadius: 8,
            padding: 10,
            background: SURFACE,
            fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
            fontSize: 12,
            color: INK,
          }}
        >
          <div style={{ opacity: 0.6, marginBottom: 6 }}>METADATA</div>
          <div
            style={{
              border: `1.2px dashed ${INK_2}`,
              borderRadius: 6,
              padding: 8,
              marginBottom: 6,
            }}
          >
            <div style={{ opacity: 0.6, fontSize: 11 }}>EXCERPT · 240 chars</div>
            <div
              style={{
                height: 4,
                background: 'rgba(236,233,221,0.18)',
                borderRadius: 2,
                marginTop: 6,
              }}
            />
            <div
              style={{
                height: 4,
                background: 'rgba(236,233,221,0.18)',
                borderRadius: 2,
                marginTop: 4,
                width: '70%',
              }}
            />
          </div>
          <div style={{ opacity: 0.45, fontSize: 11 }}>full content · withheld</div>
        </div>
      </div>
    </>,
    'rs',
  );
}

function IlloCopyProtect() {
  return tiltWrap(
    <>
      <GridBg />
      <div
        style={{
          position: 'absolute',
          left: '12%',
          right: '12%',
          top: '18%',
          bottom: '14%',
          border: `1.4px solid ${INK}`,
          borderRadius: 8,
          background: SURFACE,
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          overflow: 'hidden',
        }}
      >
        <div style={{ height: 5, background: 'rgba(236,233,221,0.18)', borderRadius: 2 }} />
        <div style={{ height: 5, background: 'rgba(236,233,221,0.18)', borderRadius: 2, width: '70%' }} />
        <div style={{ height: 5, background: 'rgba(236,233,221,0.18)', borderRadius: 2 }} />
        <div style={{ height: 5, background: 'rgba(236,233,221,0.18)', borderRadius: 2, width: '55%' }} />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
            fontSize: 12,
            color: INK,
            opacity: 0.45,
            transform: 'rotate(-12deg)',
            letterSpacing: '0.18em',
          }}
        >
          AV · KEY_001
        </div>
      </div>
      {pill('NO DOWNLOAD', { dark: true, style: { left: '14%', top: '6%' } })}
      {pill('WATERMARK', { style: { right: '12%', bottom: '4%' } })}
    </>,
    'cp',
  );
}

function IlloSessionTtl() {
  // semi-circle clock-style indicator
  const ticks = Array.from({ length: 24 });
  return tiltWrap(
    <>
      <GridBg />
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          width: 130,
          height: 130,
          borderRadius: '50%',
          border: `1.6px solid ${INK}`,
          background: SURFACE,
        }}
      >
        {ticks.map((_, i) => {
          const angle = (i / 24) * 360 - 90;
          const len = i % 6 === 0 ? 12 : 6;
          const r = 60;
          const rad = (angle * Math.PI) / 180;
          const round = (n: number) => Number(n.toFixed(3));
          const x1 = round(65 + Math.cos(rad) * r);
          const y1 = round(65 + Math.sin(rad) * r);
          const x2 = round(65 + Math.cos(rad) * (r - len));
          const y2 = round(65 + Math.sin(rad) * (r - len));
          return (
            <svg
              key={i}
              width={130}
              height={130}
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
            >
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={1.2} opacity={0.55} />
            </svg>
          );
        })}
        {/* hand */}
        <svg width={130} height={130} style={{ position: 'absolute', inset: 0 }}>
          <line x1={65} y1={65} x2={65} y2={20} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
          <circle cx={65} cy={65} r={3} fill={INK} />
        </svg>
      </div>
      {pill('TTL · 15m', { dark: true, style: { left: '12%', top: '14%' } })}
      {pill('LEASE_EXPIRED', { style: { right: '8%', bottom: '14%' } })}
    </>,
    'st',
  );
}

const ILLOS = {
  classification: IlloClassification,
  detector: IlloDetector,
  keywords: IlloKeywords,
  editdelete: IlloEditDelete,
  ratelimit: IlloRateLimit,
  timewindow: IlloTimeWindow,
  readscope: IlloReadScope,
  copyprotect: IlloCopyProtect,
  sessionttl: IlloSessionTtl,
};

function FeatureCard({
  title,
  body,
  illo,
}: {
  title: string;
  body: string;
  illo: keyof typeof ILLOS;
}) {
  const Illo = ILLOS[illo];
  return (
    <div className="feat-card">
      <div className="feat-title">{title}</div>
      <div className="feat-body">{body}</div>
      {Illo ? <Illo /> : null}
    </div>
  );
}

export default function FeaturesSection() {
  return (
    <section id="features" className="features">
      <div className="features-head">
        <div className="features-eyebrow">FIG.02 · POLICY PRIMITIVES</div>
        <h2>Nine rule types. Every guardrail an agent needs.</h2>
        <p>
          Each rule type below is a primitive: a condition you match (sensitivity, content,
          time, rate, scope, lease) and an action you enforce (allow, throttle, require approval,
          enforce capability, deny). Stack them per vault to get exactly the policy you want.
        </p>
      </div>

      <div className="features-grid features-top">
        {FEATURES_TOP.map((f, i) => (
          <FeatureCard key={i} {...f} />
        ))}
      </div>
      <div className="features-grid features-bot">
        {FEATURES_BOT.map((f, i) => (
          <FeatureCard key={i} {...f} />
        ))}
      </div>
    </section>
  );
}
