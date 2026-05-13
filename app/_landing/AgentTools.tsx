'use client';

import React from 'react';

const ARROW_COLOR = '#f97316';

function DownArrow({ size = 36 }: { size?: number } = {}) {
  return (
    <svg
      className="at-arch-arrow"
      width={14}
      height={size}
      viewBox={`0 0 14 ${size}`}
      aria-hidden
    >
      <line
        x1="7"
        y1="0"
        x2="7"
        y2={size - 9}
        stroke={ARROW_COLOR}
        strokeWidth="1.5"
        strokeDasharray="3 3.5"
      />
      <path
        d={`M 2 ${size - 11} L 7 ${size - 3} L 12 ${size - 11}`}
        fill="none"
        stroke={ARROW_COLOR}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ArrowRowFull() {
  return (
    <div className="at-arch-arrow-row at-arch-arrow-row-1">
      <DownArrow />
    </div>
  );
}

function ArrowRowThree({
  cols = [true, true, true],
}: {
  cols?: [boolean, boolean, boolean];
}) {
  return (
    <div className="at-arch-arrow-row at-arch-arrow-row-3">
      {cols.map((show, i) => (
        <div key={i} className="at-arch-arrow-cell">
          {show ? <DownArrow /> : null}
        </div>
      ))}
    </div>
  );
}

export default function AgentTools() {
  return (
    <section className="at-arch">
      <div className="at-arch-bg" aria-hidden />

      <h2 className="at-arch-title">Core Architecture</h2>

      <div className="at-arch-canvas">
        {/* Row 1 — entry */}
        <div className="at-arch-row at-arch-row-full">
          <div className="at-arch-box at-arch-entry">Agent Tool Call</div>
        </div>

        <ArrowRowFull />

        {/* Row 2 */}
        <div className="at-arch-row at-arch-row-full">
          <div className="at-arch-box">
            API Key Authentication + Vault Scope Resolution
          </div>
        </div>

        <ArrowRowFull />

        {/* Row 3 */}
        <div className="at-arch-row at-arch-row-full">
          <div className="at-arch-box">
            Tool Dispatch
            <div className="at-arch-sub">
              ( discover · read · write · query · session )
            </div>
          </div>
        </div>

        <ArrowRowThree />

        {/* Row 4 — three columns */}
        <div className="at-arch-row at-arch-row-3">
          <div className="at-arch-box">Identity &amp; Scope Check</div>
          <div className="at-arch-box">
            Policy Rule Engine
            <div className="at-arch-sub">
              ( payload + embeddings + classification + metadata )
            </div>
          </div>
          <div className="at-arch-box">Response Routing</div>
        </div>

        <ArrowRowThree />

        {/* Row 5 — three columns continuation */}
        <div className="at-arch-row at-arch-row-3">
          <div className="at-arch-box">Resolved Permissions</div>
          <div className="at-arch-box">
            Rule Match
            <div className="at-arch-sub">
              | PII | Classification | Time | Rate | Sensitivity |
            </div>
          </div>
          <div className="at-arch-mini-grid">
            <div className="at-arch-mini">Redact</div>
            <div className="at-arch-mini">Watermark</div>
            <div className="at-arch-mini">Excerpt</div>
            <div className="at-arch-mini">Hold</div>
          </div>
        </div>

        <ArrowRowThree cols={[false, true, true]} />

        {/* Row 6 — Storage */}
        <div className="at-arch-row at-arch-row-full">
          <div className="at-arch-box at-arch-storage">Vault Storage</div>
        </div>
      </div>
    </section>
  );
}
