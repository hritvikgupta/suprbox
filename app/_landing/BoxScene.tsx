'use client';

import React from 'react';
import { useTime, Easing, clamp } from './animations';

const LAYERS = [
  { name: 'AGENT SDK', sub: 'sdk · rest · X-Suprbox-Op', side: 'right' as const },
  { name: 'API KEY AUTH', sub: 'sb_live_… · scopes · vault bind', side: 'left' as const },
  { name: 'SESSION LEASE', sub: 'session-ttl · per-vault', side: 'right' as const },
  { name: 'RULES ENGINE', sub: 'classification · time · rate · scope', side: 'left' as const, accent: true },
  { name: 'APPROVALS', sub: 'human-in-loop · bypass window', side: 'right' as const },
  { name: 'AUDIT & MONITOR', sub: 'every read · deny · throttle', side: 'left' as const },
  { name: 'VAULT STORAGE', sub: 'aes-256 · per-vault keys', side: 'right' as const },
];

const W = 320,
  D = 320,
  T = 20;
const GAP = 56;
const STAGE_W = 1920,
  STAGE_H = 1080;
const CX = STAGE_W / 2;
const CY = STAGE_H / 2;
const N = LAYERS.length;

const C30 = Math.cos(Math.PI / 6);
const S30 = 0.5;
const proj = (x: number, y: number, z: number): [number, number] => [
  (x - y) * C30,
  (x + y) * S30 - z,
];

const SLAB_CY = (W + D) * 0.25 - T / 2;

const INK = '#ece9dd';
const INK_2 = '#a6a396';
const PAPER = '#111110';
const ACC_T = '#4a483f';
const ACC_R = '#33312a';
const ACC_L = '#211f1a';
const TOP_F = '#201f1a';
const RGT_F = '#191814';
const LFT_F = '#121110';

const explodedY = (i: number) => CY + (i - (N - 1) / 2) * (T + GAP);
const stackedY = (i: number) => CY + (i - (N - 1) / 2) * T;

function IsoLayer({
  accent = false,
  detail = null,
  w = W,
  d = D,
  t = T,
}: {
  accent?: boolean;
  detail?: React.ReactNode;
  w?: number;
  d?: number;
  t?: number;
}) {
  const C = {
    P000: proj(0, 0, 0),
    P100: proj(w, 0, 0),
    P110: proj(w, d, 0),
    P010: proj(0, d, 0),
    P001: proj(0, 0, t),
    P101: proj(w, 0, t),
    P111: proj(w, d, t),
    P011: proj(0, d, t),
  };
  const ptStr = (pts: Array<[number, number]>) =>
    pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
  const top = [C.P001, C.P101, C.P111, C.P011];
  const right = [C.P100, C.P101, C.P111, C.P110];
  const left = [C.P010, C.P011, C.P111, C.P110];

  const topFill = accent ? ACC_T : TOP_F;
  const rightFill = accent ? ACC_R : RGT_F;
  const leftFill = accent ? ACC_L : LFT_F;
  const stroke = INK;
  const sw = 1.6;

  const vbW = 2 * w * C30 + 40;
  const vbH = (w + d) * S30 + t + 40;
  const vbX = -w * C30 - 20;
  const vbY = -t - 20;
  return (
    <svg
      width={vbW}
      height={vbH}
      viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
      style={{ overflow: 'visible', display: 'block' }}
    >
      <polygon
        points={ptStr(right)}
        fill={rightFill}
        stroke={stroke}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      <polygon
        points={ptStr(left)}
        fill={leftFill}
        stroke={stroke}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      <polygon
        points={ptStr(top)}
        fill={topFill}
        stroke={stroke}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      {detail}
    </svg>
  );
}

function ApiDetail() {
  const t = T;
  const tlx = proj(40, 40, t),
    trx = proj(W - 40, 40, t);
  const blx = proj(40, D - 40, t),
    brx = proj(W - 40, D - 40, t);
  const ptStr = (pts: Array<[number, number]>) =>
    pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
  const dot = (x: number, y: number) => proj(x, y, t);
  const d1 = dot(W - 80, 60),
    d2 = dot(W - 110, 60),
    d3 = dot(W - 140, 60);
  return (
    <g>
      <polygon
        points={ptStr([tlx, trx, brx, blx])}
        fill="none"
        stroke={INK}
        strokeWidth={1.2}
        strokeDasharray="3 4"
        opacity="0.55"
      />
      <circle cx={d1[0]} cy={d1[1]} r="3" fill={INK} opacity="0.6" />
      <circle cx={d2[0]} cy={d2[1]} r="3" fill={INK} opacity="0.6" />
      <circle cx={d3[0]} cy={d3[1]} r="3" fill={INK} opacity="0.6" />
    </g>
  );
}

function CoreDetail() {
  const cx = W / 2,
    cy = D / 2;
  const center = proj(cx, cy, T);
  const ringR = 60;
  const innerR = 22;
  return (
    <g>
      <ellipse
        cx={center[0]}
        cy={center[1]}
        rx={ringR * C30}
        ry={ringR * S30}
        fill="none"
        stroke={INK}
        strokeWidth={1.4}
        opacity="0.85"
      />
      <ellipse
        cx={center[0]}
        cy={center[1]}
        rx={innerR * C30}
        ry={innerR * S30}
        fill="#111110"
        stroke={INK}
        strokeWidth={1.6}
      />
      <ellipse
        cx={center[0] - 2}
        cy={center[1] - 1}
        rx={6 * C30}
        ry={6 * S30}
        fill={INK}
      />
      {[110, 140].map((r, i) => (
        <ellipse
          key={i}
          cx={center[0]}
          cy={center[1]}
          rx={r * C30}
          ry={r * S30}
          fill="none"
          stroke={INK}
          strokeWidth={1}
          strokeDasharray="6 8"
          opacity="0.55"
        />
      ))}
    </g>
  );
}

function PolicyDetail() {
  const c = proj(W - 70, 70, T);
  return (
    <g transform={`translate(${c[0]}, ${c[1]})`}>
      <rect x={-10} y={-4} width={20} height={14} fill="#111110" stroke={INK} strokeWidth={1.4} />
      <path d={`M -6 -4 v -6 a 6 6 0 0 1 12 0 v 6`} fill="none" stroke={INK} strokeWidth={1.4} />
    </g>
  );
}

function VectorDetail() {
  const dots: React.ReactNode[] = [];
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 6; j++) {
      const p = proj(60 + i * 48, 60 + j * 48, T);
      dots.push(
        <circle key={`${i}-${j}`} cx={p[0]} cy={p[1]} r="1.6" fill={INK} opacity="0.45" />,
      );
    }
  }
  return <g>{dots}</g>;
}

function LedgerDetail() {
  const lines: React.ReactNode[] = [];
  for (let i = 0; i < 5; i++) {
    const y = 60 + i * 50;
    const a = proj(50, y, T),
      b = proj(W - 50, y, T);
    lines.push(
      <line
        key={i}
        x1={a[0]}
        y1={a[1]}
        x2={b[0]}
        y2={b[1]}
        stroke={INK}
        strokeWidth={1}
        strokeDasharray={i % 2 ? '4 6' : '12 6'}
        opacity={0.55}
      />,
    );
  }
  return <g>{lines}</g>;
}

function StorageDetail() {
  const blocks: React.ReactNode[] = [];
  const rows = 3,
    cols = 4;
  const w = (W - 80) / cols;
  const h = (D - 80) / rows;
  const ptStr = (pts: Array<[number, number]>) =>
    pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = proj(40 + c * w, 40 + r * h, T);
      const b = proj(40 + (c + 1) * w - 8, 40 + r * h, T);
      const cc = proj(40 + (c + 1) * w - 8, 40 + (r + 1) * h - 8, T);
      const dd = proj(40 + c * w, 40 + (r + 1) * h - 8, T);
      blocks.push(
        <polygon
          key={`${r}-${c}`}
          points={ptStr([a, b, cc, dd])}
          fill="none"
          stroke={INK}
          strokeWidth={1}
          opacity={0.5}
        />,
      );
    }
  }
  return <g>{blocks}</g>;
}

function IdentityDetail() {
  const c = proj(80, D / 2, T);
  const c2 = proj(W - 70, D / 2, T);
  return (
    <g>
      <circle cx={c[0]} cy={c[1]} r="14" fill="#111110" stroke={INK} strokeWidth={1.4} />
      <circle cx={c[0]} cy={c[1]} r="5" fill="none" stroke={INK} strokeWidth={1.2} />
      <line
        x1={c[0] + 12}
        y1={c[1] + 2}
        x2={c2[0] - 30}
        y2={c[1] + 2}
        stroke={INK}
        strokeWidth={1.4}
      />
      <line
        x1={c2[0] - 60}
        y1={c[1] + 2}
        x2={c2[0] - 60}
        y2={c[1] + 10}
        stroke={INK}
        strokeWidth={1.4}
      />
      <line
        x1={c2[0] - 38}
        y1={c[1] + 2}
        x2={c2[0] - 38}
        y2={c[1] + 12}
        stroke={INK}
        strokeWidth={1.4}
      />
    </g>
  );
}

const DETAILS = [
  <ApiDetail key="d0" />,
  <IdentityDetail key="d1" />,
  <PolicyDetail key="d2" />,
  <CoreDetail key="d3" />,
  <VectorDetail key="d4" />,
  <LedgerDetail key="d5" />,
  <StorageDetail key="d6" />,
];

function Paper() {
  const dots: React.ReactNode[] = [];
  const spacing = 32;
  for (let x = 0; x < STAGE_W; x += spacing) {
    for (let y = 0; y < STAGE_H; y += spacing) {
      dots.push(
        <circle key={`${x}-${y}`} cx={x} cy={y} r="0.8" fill={INK} opacity="0.07" />,
      );
    }
  }
  return (
    <svg width={STAGE_W} height={STAGE_H} style={{ position: 'absolute', inset: 0 }}>
      <rect width={STAGE_W} height={STAGE_H} fill={PAPER} />
      <g>{dots}</g>
    </svg>
  );
}

function Guides({ revealT }: { revealT: number }) {
  const topY = explodedY(0);
  const botY = explodedY(N - 1);

  const tR = proj(W, 0, T);
  const bR = proj(W, 0, 0);
  const tL = proj(0, D, T);
  const bL = proj(0, D, 0);
  const tF = proj(W, D, T);
  const bF = proj(W, D, 0);
  const tBk = proj(0, 0, T);
  const bBk = proj(0, 0, 0);

  const guides: Array<[[number, number], [number, number]]> = [
    [tR, bR],
    [tL, bL],
    [tF, bF],
    [tBk, bBk],
  ];

  return (
    <svg
      width={STAGE_W}
      height={STAGE_H}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      {guides.map(([a, b], i) => {
        const x1 = CX + a[0];
        const y1 = topY + a[1] - SLAB_CY;
        const x2 = CX + b[0];
        const y2 = botY + b[1] - SLAB_CY;
        const total = Math.hypot(x2 - x1, y2 - y1);
        const offset = (1 - revealT) * total;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={INK}
            strokeWidth={1.1}
            strokeDasharray="6 8"
            strokeDashoffset={offset}
            opacity={0.55 * revealT}
          />
        );
      })}
    </svg>
  );
}

function Annotation({
  layer,
  idx,
  t,
  layerY,
}: {
  layer: (typeof LAYERS)[number];
  idx: number;
  t: number;
  layerY: number;
}) {
  const explodeStart = (N - 1 - idx) * 0.1;
  const explodeEnd = explodeStart + 1.0;
  const labelStart = explodeEnd - 0.05;
  const labelEnd = labelStart + 0.5;

  const appear = clamp((t - labelStart) / (labelEnd - labelStart), 0, 1);
  const eased = Easing.easeOutCubic(appear);

  const isRight = layer.side === 'right';

  const ax = CX + (isRight ? W * C30 : -D * C30);
  const ay = layerY;

  const dx = isRight ? 220 : -220;
  const lx = ax + dx;
  const ly = ay;

  const lineLen = Math.hypot(lx - ax, ly - ay);

  const labelW = 320;
  const align = isRight ? 'left' : 'right';
  const textLeft = isRight ? lx + 14 : lx - labelW - 14;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        opacity: eased,
        transform: `translateX(${(1 - eased) * (isRight ? -8 : 8)}px)`,
        pointerEvents: 'none',
      }}
    >
      <svg
        width={STAGE_W}
        height={STAGE_H}
        style={{ position: 'absolute', inset: 0, overflow: 'visible' }}
      >
        <line
          x1={ax}
          y1={ay}
          x2={lx}
          y2={ly}
          stroke={INK}
          strokeWidth={1.2}
          strokeDasharray="4 5"
          strokeDashoffset={(1 - eased) * lineLen}
          opacity={0.9}
        />
        <circle cx={ax} cy={ay} r="2.6" fill={INK} />
        <line
          x1={lx}
          y1={ly}
          x2={isRight ? lx + 10 : lx - 10}
          y2={ly}
          stroke={INK}
          strokeWidth={1.2}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: textLeft,
          top: ly - 36,
          width: labelW,
          textAlign: align,
          fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
          color: INK,
          letterSpacing: '0.06em',
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 600, lineHeight: 1.1 }}>{layer.name}</div>
        <div
          style={{
            fontSize: 18,
            color: INK_2,
            marginTop: 6,
            textTransform: 'uppercase',
            letterSpacing: '0.14em',
          }}
        >
          {layer.sub}
        </div>
      </div>
    </div>
  );
}

function Chrome({ t }: { t: number }) {
  const revealStart = 1.4,
    revealEnd = 2.2;
  const reveal = Easing.easeOutCubic(
    clamp((t - revealStart) / (revealEnd - revealStart), 0, 1),
  );

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: reveal, pointerEvents: 'none' }}>
      {[
        [40, 40],
        [STAGE_W - 40, 40],
        [40, STAGE_H - 40],
        [STAGE_W - 40, STAGE_H - 40],
      ].map(([x, y], i) => (
        <svg
          key={i}
          width="22"
          height="22"
          style={{ position: 'absolute', left: x - 11, top: y - 11 }}
        >
          <line x1="11" y1="0" x2="11" y2="22" stroke={INK} strokeWidth="1" />
          <line x1="0" y1="11" x2="22" y2="11" stroke={INK} strokeWidth="1" />
        </svg>
      ))}
    </div>
  );
}


export default function BoxScene() {
  const t = useTime();

  const layerYs = LAYERS.map((_, i) => {
    const delay = (N - 1 - i) * 0.1;
    const explodeStart = delay;
    const explodeEnd = explodeStart + 1.0;
    const sY = stackedY(i);
    const eY = explodedY(i);
    if (t < explodeStart) return sY;
    if (t < explodeEnd) {
      const p = Easing.easeInOutCubic((t - explodeStart) / (explodeEnd - explodeStart));
      return sY + (eY - sY) * p;
    }
    return eY;
  });

  const guideRevealStart = 1.6,
    guideRevealEnd = 2.4;
  const guideReveal = clamp(
    (t - guideRevealStart) / (guideRevealEnd - guideRevealStart),
    0,
    1,
  );

  return (
    <>
      <Paper />
      <Guides revealT={guideReveal} />

      {LAYERS.map((_, j) => {
        const i = N - 1 - j;
        const layer = LAYERS[i];
        const yPos = layerYs[i];
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: CX,
              top: yPos,
              transform: 'translate(-50%, -50%)',
              zIndex: 10 + (N - i),
              willChange: 'top',
            }}
          >
            <IsoLayer accent={!!layer.accent} detail={DETAILS[i]} />
          </div>
        );
      })}

      {LAYERS.map((layer, i) => (
        <Annotation key={i} layer={layer} idx={i} t={t} layerY={layerYs[i]} />
      ))}

      <Chrome t={t} />
    </>
  );
}
