'use client';

import React from 'react';

const STEPS = [
  {
    eyebrow: "WHAT'S BROKEN",
    body:
      "AI agents break in ways traditional software doesn't. And since agents are non-deterministic, the same input can pass one run and fail the next. Vulnerabilities surface in those gaps, and attackers exploit these edge cases. So fixing one doesn't mean you're protected from the next.",
  },
  {
    eyebrow: 'WHAT WE DO',
    body:
      "We sit between your data and your agents. Every read passes through a policy gate — checked against rules you set, signed, and recorded in an immutable audit log. The agent never holds raw credentials to your storage; it holds a scoped key into Suprbox, and Suprbox decides what it sees.",
  },
  {
    eyebrow: 'WHY IT HOLDS',
    body:
      "Because the protection lives at the data layer, not at the prompt. A jailbroken model, a poisoned tool, a forgotten test key — none of it matters once the rules say no. You stop trusting agents to behave, and start enforcing what they can reach.",
  },
];

export default function OurApproach() {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [active, setActive] = React.useState(0);

  React.useEffect(() => {
    const onScroll = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportH = window.innerHeight;
      // progress 0 → 1 as the section moves through the viewport
      const total = rect.height - viewportH;
      const passed = -rect.top;
      const p = Math.max(0, Math.min(1, passed / total));
      // map to step index
      const idx = Math.min(STEPS.length - 1, Math.floor(p * STEPS.length));
      setActive(idx);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <section
      ref={containerRef}
      style={{
        background: '#0b0b0d',
        color: '#f4f1e6',
        position: 'relative',
        height: `${STEPS.length * 100}vh`,
      }}
    >
      <div
        style={{
          position: 'sticky',
          top: 64,
          height: 'calc(100vh - 64px)',
          display: 'grid',
          gridTemplateColumns: '320px 1fr',
          gap: 48,
          padding: '64px 80px',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h2
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 'clamp(28px, 3vw, 40px)',
                fontWeight: 500,
                letterSpacing: '-0.02em',
                lineHeight: 1.05,
                margin: 0,
                color: '#f4f1e6',
              }}
            >
              Our Approach
            </h2>
            <div
              style={{
                marginTop: 28,
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 11,
                letterSpacing: '0.18em',
                color: '#9aa0ad',
              }}
            >
              {String(active + 1).padStart(2, '0')} / {String(STEPS.length).padStart(2, '0')}
            </div>
            <div
              style={{
                marginTop: 12,
                width: 64,
                height: 1,
                background: 'rgba(244,241,230,0.18)',
                position: 'relative',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: `${((active + 1) / STEPS.length) * 100}%`,
                  background: '#f4f1e6',
                  transition: 'width 300ms ease-out',
                }}
              />
            </div>
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          {STEPS.map((s, i) => {
            const isActive = i === active;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: 0,
                  right: 0,
                  transform: 'translateY(-50%)',
                  maxWidth: 900,
                  opacity: isActive ? 1 : 0,
                  visibility: isActive ? 'visible' : 'hidden',
                  transition: 'opacity 400ms ease-out, visibility 0s linear 400ms',
                  pointerEvents: isActive ? 'auto' : 'none',
                }}
              >
                <div
                  style={{
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: 12,
                    letterSpacing: '0.22em',
                    color: '#9aa0ad',
                    marginBottom: 24,
                  }}
                >
                  {s.eyebrow}
                </div>
                <p
                  style={{
                    fontFamily: 'Inter, system-ui, sans-serif',
                    fontSize: 'clamp(28px, 2.6vw, 40px)',
                    lineHeight: 1.32,
                    color: '#f4f1e6',
                    margin: 0,
                    letterSpacing: '-0.015em',
                    fontWeight: 400,
                  }}
                >
                  {s.body}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
