'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import './landing.css';
import ScrollStage from './ScrollStage';
import BoxScene from './BoxScene';
import FeaturesSection from './Features';
import SuperboxPipeline from './SuperboxPipeline';
import OurApproach from './OurApproach';
import AgentTools from './AgentTools';

const LAUNCH_BANNER_KEY = 'launch-banner:query-vault-2026-05-11';

function LaunchBanner() {
  const [dismissed, setDismissed] = useState(true); // start hidden to avoid flash

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(LAUNCH_BANNER_KEY) === '1');
    } catch {
      setDismissed(false);
    }
  }, []);

  if (dismissed) return null;

  function close(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    try {
      localStorage.setItem(LAUNCH_BANNER_KEY, '1');
    } catch {
      /* noop */
    }
    setDismissed(true);
  }

  return (
    <div className="launch-strip-wrap">
      <Link href="/blogs/2026-05-11-query-vault" className="launch-strip">
        <span className="launch-strip-tag">NEW</span>
        <span className="launch-strip-text">
          Suprbox Vault is live. Ask anything across every document in a vault.
        </span>
        <span className="launch-strip-cta">Read more →</span>
      </Link>
      <button
        type="button"
        onClick={close}
        className="launch-strip-close"
        aria-label="Dismiss announcement"
      >
        <X size={14} />
      </button>
    </div>
  );
}

function TopNav() {
  return (
    <header className="topnav">
      <div className="brand-cell" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <img src="/suprbox-icon-black.png" alt="" width={22} height={22} style={{ display: 'block' }} />
        <span
          className="brand-name"
          style={{
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: '24px',
            fontWeight: 400,
            letterSpacing: '-0.04em',
            lineHeight: 1,
          }}
        >
          suprbox
        </span>
      </div>
      <ul className="links">
        <li><Link href="/docs">Docs</Link></li>
        <li><Link href="/blogs">Blog</Link></li>
        <li><a href="#features">Features</a></li>
        <li><a href="#pricing">Pricing</a></li>
      </ul>
      <div className="cta-cell">
        <Link href="/login" className="kbd-btn solid">Launch App <span className="kbd">L</span></Link>
        <Link href="/register" className="kbd-btn">Get Demo <span className="kbd">G</span></Link>
      </div>
    </header>
  );
}

function LeftSidebar() {
  return <aside className="sidebar left" />;
}

function RightSidebar() {
  return (
    <aside className="sidebar right">
      <h5>On this page</h5>
      <ul className="toc">
        <li className="active">Overview</li>
        <li>The agent storage loop</li>
        <li>Architecture</li>
        <li>Policy primitives</li>
        <li>Open source. Self-host.</li>
        <li>Developers &amp; agents</li>
        <li>Scale &amp; security</li>
        <li>Why Suprbox?</li>
        <li>Get started</li>
        <li>FAQ</li>
      </ul>
    </aside>
  );
}

function Hero() {
  return (
    <section className="hero-card" data-screen-label="Hero">
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          marginBottom: 20,
        }}
      >
        <a
          href="https://www.producthunt.com/products/suprbox?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-suprbox"
          target="_blank"
          rel="noopener noreferrer"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt="Suprbox - Box for AI agents to secure enterprise data storage | Product Hunt"
            width={250}
            height={54}
            src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1143852&theme=dark&t=1778606479575"
          />
        </a>
      </div>
      <h1>
        <span className="hl">Secure your data</span> from{' '}
        <span className="hl">autonomous AI agents</span>.
      </h1>
      <p className="lede">
        Suprbox sits between your documents and any AI agent that wants to read them.
        Every request is identified, evaluated against your rules, and logged — before
        a single byte leaves the vault.
      </p>
      <div className="cta-row">
        <Link href="/register" className="kbd-btn solid">Start free <span className="kbd">S</span></Link>
        <Link href="/docs" className="kbd-btn">Documentation <span className="kbd">D</span></Link>
      </div>

      <div className="logo-wall-label">Works with the agents you already build with</div>
      <div className="logo-wall">
        <BrandTile name="Claude" src="/brands/claude.svg" />
        <BrandTile name="OpenAI" src="/brands/openai.svg" />
        <BrandTile name="Gemini" src="/brands/gemini.svg" />
        <BrandTile name="Llama" src="/brands/llama.svg" />
        <BrandTile name="Mistral" src="/brands/mistral.svg" />
        <BrandTile name="Cursor" src="/brands/cursor.svg" />
        <BrandTile name="LangChain" src="/brands/langchain.svg" />
        <BrandTile name="CrewAI" src="/brands/crewai.svg" />
        <BrandTile name="AutoGen" src="/brands/autogen.svg" />
        <BrandTile name="n8n" src="/brands/n8n.svg" />
        <BrandTile name="Zapier" src="/brands/zapier.svg" />
        <BrandTile name="MCP" src="/brands/mcp.svg" />
      </div>
    </section>
  );
}

function RequestFlow() {
  return (
    <section className="flow-section">
      <div className="flow-head">
        <div className="features-eyebrow">FIG.00 · ONE REQUEST, END-TO-END</div>
        <h2>One request. Three checkpoints. A signed answer.</h2>
        <p>
          Every call your agent makes flows through the same gate — authenticated, evaluated against
          your rules, and logged before a single byte leaves the vault.
        </p>
      </div>

      <SuperboxPipeline />
    </section>
  );
}

function ArchIntro() {
  return (
    <div className="arch-intro" data-screen-label="Architecture intro">
      <div>
        <div className="label">FIG.01 · ARCHITECTURE</div>
        <h2>Seven layers, one secure box.</h2>
      </div>
      <div>
        <p>
          Scroll to lift the lid. Each tier is independently isolated, audited,
          and replaceable — a clear contract from the agent-facing API down
          to the durable substrate.
        </p>
      </div>
    </div>
  );
}

const useCases = [
  {
    num: 'CASE / 01',
    title: 'A sales team running a customer-research bot.',
    body:
      'Bot needs revenue and pipeline data, but should never see the salary file in the same Finance folder. Read-only on Finance, salary restriction rule, audit log on every access.',
    tag: 'FINANCE / SALES',
  },
  {
    num: 'CASE / 02',
    title: 'A legal team using an AI contract reviewer.',
    body:
      'Reviewer reads contracts, must not modify them. Read-only enforcement on Legal vault, human approval on anything tagged Restricted, full chain-of-custody log for compliance.',
    tag: 'LEGAL / COMPLIANCE',
  },
  {
    num: 'CASE / 03',
    title: 'An engineering org with a fleet of agents.',
    body:
      'Twelve agents, six vaults, four teams. Every agent gets its own API key with scoped permissions. The Permissions matrix shows who can do what at a glance, and the Audit log proves it.',
    tag: 'ENGINEERING / IT',
  },
  {
    num: 'CASE / 04',
    title: 'An HR department with sensitive everything.',
    body:
      'Onboarding bot, policy bot, internal-comms bot. PII guard catches accidental exposure. Business-hours rule keeps weekends quiet. Per-vault encryption keys mean even a key leak is contained.',
    tag: 'HR / PEOPLE OPS',
  },
];

function UseCases() {
  return (
    <section className="cases-section">
      <div className="cases-head">
        <div className="features-eyebrow">FIG.03 · WHO IS THIS FOR</div>
        <h2>Companies running real agents against real data.</h2>
      </div>
      <div className="cases-list">
        {useCases.map((c) => (
          <div className="case-row" key={c.num}>
            <div className="case-num">{c.num}</div>
            <div className="case-body">
              <div className="case-h">{c.title}</div>
              <div className="case-p">{c.body}</div>
            </div>
            <div className="case-tag">→ {c.tag}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

const trustItems = [
  {
    title: 'AES-256 at rest',
    body:
      'Per-vault encryption keys. Rotatable on demand. Zero-knowledge architecture means even Suprbox staff cannot read your documents.',
  },
  {
    title: 'SOC 2 Type II',
    body:
      'Annually audited. Reports available under NDA. Designed for compliance teams who need answers, not promises.',
  },
  {
    title: 'Tamper-proof audit',
    body:
      'Every event signed and chained. Exportable to S3, SIEM, or your destination of choice. Retention configurable up to 7 years.',
  },
  {
    title: 'Region pinning',
    body:
      'Pick where vaults live: US, EU, APAC. Data never leaves the region you chose. Useful for GDPR, less of a worry for everyone else.',
  },
];

function Trust() {
  return (
    <section className="trust-section">
      <div className="trust-head">
        <div className="features-eyebrow">FIG.04 · SECURITY POSTURE</div>
        <h2>Built like the thing your security team would have built.</h2>
        <p>No clever shortcuts. Standard, audited primitives, layered the way they should be.</p>
      </div>
      <div className="trust-grid-bx">
        {trustItems.map((t) => (
          <div className="trust-card" key={t.title}>
            <div className="trust-h">{t.title}</div>
            <div className="trust-p">{t.body}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

const tiers = [
  {
    name: 'Starter',
    label: null,
    price: '$0',
    period: '/ forever',
    description: 'For small teams putting together their first agent integration.',
    cta: 'Start free',
    featured: false,
    features: [
      ['yes', '1 vault, up to 100 documents'],
      ['yes', '3 API keys'],
      ['yes', 'All global rules'],
      ['yes', '30-day audit retention'],
      ['no', 'Per-vault rules'],
      ['no', 'SSO'],
    ] as Array<[string, string]>,
  },
  {
    name: 'Team',
    label: 'Coming soon',
    price: '$49',
    period: '/ user / mo',
    description: 'For organizations running multiple agents across departments.',
    cta: 'Coming soon',
    featured: true,
    features: [
      ['yes', 'Unlimited vaults & documents'],
      ['yes', 'Unlimited API keys'],
      ['yes', 'Per-vault rules & permissions'],
      ['yes', '1 year audit retention'],
      ['yes', 'SSO & SCIM'],
      ['yes', 'Priority support'],
    ] as Array<[string, string]>,
  },
  {
    name: 'Enterprise',
    label: 'Coming soon',
    price: 'Custom',
    period: null,
    description: 'For regulated industries, compliance-heavy teams, and large fleets.',
    cta: 'Coming soon',
    featured: false,
    features: [
      ['yes', 'Everything in Team'],
      ['yes', 'Region pinning (US / EU / APAC)'],
      ['yes', '7-year audit retention'],
      ['yes', 'SOC 2 reports & DPA'],
      ['yes', 'Dedicated support'],
      ['yes', 'Self-hosted option'],
    ] as Array<[string, string]>,
  },
];

function Pricing() {
  return (
    <section id="pricing" className="pricing-section">
      <div className="pricing-head">
        <div className="features-eyebrow">FIG.05 · PRICING</div>
        <h2>Three tiers. No surprises.</h2>
      </div>
      <div className="pricing-grid">
        {tiers.map((tier) => (
          <div className={tier.featured ? 'tier-card featured' : 'tier-card'} key={tier.name}>
            <div className="tier-top">
              <div className="tier-name">{tier.name}</div>
              {tier.label && <div className="tier-tag">{tier.label}</div>}
            </div>
            <div className="tier-price">
              <span className="num">{tier.price}</span>
              {tier.period && <span className="per">{tier.period}</span>}
            </div>
            <div className="tier-desc">{tier.description}</div>
            <ul className="tier-list">
              {tier.features.map(([state, label]) => (
                <li key={label} className={state === 'no' ? 'muted' : ''}>
                  <span className="tick" aria-hidden>
                    {state === 'no' ? '×' : '✓'}
                  </span>
                  {label}
                </li>
              ))}
            </ul>
            {tier.cta === 'Coming soon' ? (
              <button
                className={tier.featured ? 'kbd-btn solid tier-cta' : 'kbd-btn tier-cta'}
                disabled
                style={{ opacity: 0.6, cursor: 'not-allowed' }}
              >
                {tier.cta}
              </button>
            ) : (
              <Link
                href="/register"
                className={tier.featured ? 'kbd-btn solid tier-cta' : 'kbd-btn tier-cta'}
              >
                {tier.cta}
              </Link>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function FinalCTA() {
  return (
    <section className="final-section">
      <div className="features-eyebrow center">READY WHEN YOU ARE</div>
      <h2 className="final-h">
        Your documents. <span className="hl">Your rules.</span>
      </h2>
      <p className="final-sub">Spin up a vault in two minutes. Audit your first agent request in three.</p>
      <div className="final-cta-row">
        <Link href="/login" className="kbd-btn solid">Open the app</Link>
        <a href="mailto:hello@suprbox.com" className="kbd-btn">Book a demo</a>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="brand-block">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: '28px',
            fontWeight: 400,
            letterSpacing: '-0.04em',
            lineHeight: 1,
            color: 'var(--ink)',
            marginBottom: 10,
          }}
        >
          <img src="/suprbox-icon-black.png" alt="" width={26} height={26} style={{ display: 'block' }} />
          <span>suprbox</span>
        </div>
        <div>The secure storage fabric for autonomous agents.</div>
        <div
          style={{
            marginTop: 16,
            fontFamily: 'IBM Plex Mono, monospace',
            fontSize: 11.5,
            color: 'var(--ink-3)',
            letterSpacing: '0.05em',
          }}
        >
          © 2026 SUPRBOX · 2026
        </div>
      </div>
      <div>
        <h4>Product</h4>
        <ul>
          <li><a href="#features">Features</a></li>
          <li><a href="#pricing">Pricing</a></li>
          <li><Link href="/login">Launch app</Link></li>
        </ul>
      </div>
      <div>
        <h4>Resources</h4>
        <ul>
          <li><Link href="/docs">Docs</Link></li>
          <li><Link href="/register">Get started</Link></li>
        </ul>
      </div>
      <div>
        <h4>Company</h4>
        <ul>
          <li><a href="mailto:hello@suprbox.com">Contact</a></li>
        </ul>
      </div>
    </footer>
  );
}

function FloatingChrome() {
  return (
    <>
      <div className="hire-pill">
        <span className="emoji">🐂</span>
        <span>Hiring in Berlin and SF</span>
      </div>
      <div className="float-input">
        <input placeholder="Ask a question about Suprbox…" />
        <span
          style={{
            display: 'inline-block',
            padding: '2px 6px',
            border: '1px solid var(--line-2)',
            borderRadius: 4,
            fontFamily: 'IBM Plex Mono, monospace',
            fontSize: 11,
            color: 'var(--ink-2)',
          }}
        >
          A
        </span>
        <button className="send" aria-label="Send">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
        </button>
      </div>
      <div className="float-icons">
        <a aria-label="GitHub" href="#">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.6-4-1.6-.5-1.4-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.2 0 4.7-2.8 5.7-5.5 6 .4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3" />
          </svg>
        </a>
        <a aria-label="X" href="#">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M18.244 2H21l-6.5 7.43L22 22h-6.156l-4.82-6.3L5.5 22H2.74l6.96-7.96L2 2h6.31l4.36 5.77L18.244 2Zm-1.08 18.36h1.7L7.92 3.55H6.1l11.064 16.81Z" />
          </svg>
        </a>
        <div className="ask-ai">Ask AI <span className="kbd">A</span></div>
      </div>
    </>
  );
}

export default function Landing() {
  return (
    <div className="box-ai-page">
      <LaunchBanner />
      <div className="bg-hex"></div>
      <TopNav />
      <div className="shell">
        <main className="main">
          <Hero />
          <OurApproach />
          <RequestFlow />
          <ArchIntro />
          <ScrollStage
            width={1920}
            height={1080}
            duration={5}
            background="#1a1916"
            scrollHeight="360vh"
          >
            <BoxScene />
          </ScrollStage>
          <AgentTools />
          <FeaturesSection />
          <UseCases />
          <Trust />
          <Pricing />
          <FinalCTA />
          <Footer />
        </main>
      </div>
    </div>
  );
}

function BrandTile({ name, src }: { name: string; src: string }) {
  return (
    <div className="brand-tile">
      <span className="brand-tile-icon">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={name} />
      </span>
      <span className="brand-tile-name">{name}</span>
    </div>
  );
}

const ICON_SIZE = 18;

function ClaudeIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="currentColor">
      <path d="M5.6 18.5h2.7l-.9-2.4h-3l1.2-3.2 1.7 4.4h.4l1.7-4.4 1.2 3.2h-3l-.9 2.4h2.7L9.6 21h2.5l-3-7H7.5L4.4 21h2.4l-1.2-2.5zM18.4 5.5h-2.7l.9 2.4h3l-1.2 3.2L16.7 6.7h-.4l-1.7 4.4-1.2-3.2h3l.9-2.4h-2.7l1.5 2.5h-2.5l3 7h1.6l3.1-7H19l1.2 2.5z"/>
    </svg>
  );
}

function OpenAIIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="currentColor">
      <path d="M22.28 9.83a5.93 5.93 0 0 0-.51-4.86 6 6 0 0 0-6.46-2.87A6 6 0 0 0 4.99 4.18a5.93 5.93 0 0 0-3.96 2.87 6 6 0 0 0 .74 7.04 5.93 5.93 0 0 0 .51 4.86 6 6 0 0 0 6.46 2.87 5.97 5.97 0 0 0 4.5 2.01 6 6 0 0 0 5.83-4.06 5.93 5.93 0 0 0 3.96-2.87 6 6 0 0 0-.75-7.07Zm-9 12.6a4.46 4.46 0 0 1-2.85-1.03l.14-.08 4.73-2.73a.77.77 0 0 0 .39-.67v-6.67l2 1.16a.07.07 0 0 1 .04.06v5.52a4.5 4.5 0 0 1-4.45 4.44Zm-9.55-4.08a4.4 4.4 0 0 1-.53-2.96l.14.08 4.73 2.73c.24.14.53.14.77 0l5.78-3.34v2.31a.07.07 0 0 1-.03.06l-4.78 2.76a4.5 4.5 0 0 1-6.08-1.64Zm-1.25-10.3a4.47 4.47 0 0 1 2.34-1.97v5.62c0 .27.15.53.39.67l5.76 3.32-2 1.16a.07.07 0 0 1-.07 0l-4.78-2.77a4.5 4.5 0 0 1-1.64-6.04Zm16.42 3.82L13.13 8.55l1.99-1.15a.07.07 0 0 1 .07 0l4.78 2.76a4.5 4.5 0 0 1-.68 8.1v-5.62a.78.78 0 0 0-.39-.66Zm1.99-3 .14.08-.14-.08a4.5 4.5 0 0 0-2.74-2.04V1.21a4.5 4.5 0 0 1 4.43 4.5 4.41 4.41 0 0 1-.55 2.16ZM10 13.41l-2-1.16a.07.07 0 0 1-.04-.05V6.7a4.5 4.5 0 0 1 7.38-3.46l-.14.08-4.73 2.73a.77.77 0 0 0-.39.67Zm1.08-2.34L13.65 9.6l2.58 1.49v2.97l-2.57 1.48-2.58-1.49Z"/>
    </svg>
  );
}

function GeminiIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 1.5a10.5 10.5 0 0 1 10.5 10.5A10.5 10.5 0 0 1 12 22.5 10.5 10.5 0 0 1 1.5 12 10.5 10.5 0 0 1 12 1.5Zm0 4c-3.6 0-6.5 2.9-6.5 6.5 3.6 0 6.5 2.9 6.5 6.5 0-3.6 2.9-6.5 6.5-6.5-3.6 0-6.5-2.9-6.5-6.5Z"/>
    </svg>
  );
}

function MetaIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M3 12c2-4 4-6 6-6s3 2 6 6 4 6 6 6-3 0-6-3-3-9-6-9-6 5-9 6 1.5 3 3 3"/>
    </svg>
  );
}

function MistralIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="currentColor">
      <rect x="3" y="3" width="4" height="4"/>
      <rect x="3" y="10" width="4" height="4"/>
      <rect x="3" y="17" width="4" height="4"/>
      <rect x="10" y="3" width="4" height="4"/>
      <rect x="10" y="17" width="4" height="4"/>
      <rect x="17" y="3" width="4" height="4"/>
      <rect x="17" y="10" width="4" height="4"/>
      <rect x="17" y="17" width="4" height="4"/>
    </svg>
  );
}

function CursorIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 2v18l5-5h11l-7-7v-2L4 2z"/>
    </svg>
  );
}

function LangChainIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="9" width="8" height="6" rx="3"/>
      <rect x="13" y="9" width="8" height="6" rx="3"/>
      <line x1="9" y1="12" x2="15" y2="12"/>
    </svg>
  );
}

function CrewIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="currentColor">
      <circle cx="6" cy="8" r="3"/>
      <circle cx="12" cy="6" r="3"/>
      <circle cx="18" cy="8" r="3"/>
      <path d="M2 20c0-3 2-5 4-5s4 2 4 5zm6 0c0-3 2-5 4-5s4 2 4 5zm6 0c0-3 2-5 4-5s4 2 4 5z"/>
    </svg>
  );
}

function AutoGenIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M12 3v3m0 12v3m9-9h-3M6 12H3m12.5-6.5-2.1 2.1m-6.8 6.8-2.1 2.1m12-0-2.1-2.1M8.6 8.6 6.5 6.5"/>
    </svg>
  );
}

function N8nIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="5" cy="12" r="2.5"/>
      <circle cx="12" cy="6" r="2.5"/>
      <circle cx="12" cy="18" r="2.5"/>
      <circle cx="19" cy="12" r="2.5"/>
      <line x1="7" y1="12" x2="17" y2="12"/>
      <line x1="12" y1="9" x2="12" y2="15"/>
    </svg>
  );
}

function ZapierIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2 9 10H2l6 4-3 8 7-5 7 5-3-8 6-4h-7z"/>
    </svg>
  );
}

function MCPIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 14c4-4 8-4 8 0s4 4 8 0"/>
      <path d="M4 18c4-4 8-4 8 0s4 4 8 0"/>
      <path d="M4 10c4-4 8-4 8 0s4 4 8 0"/>
    </svg>
  );
}

function BrandMark({ size = 22 }: { size?: number } = {}) {
  return (
    <span
      aria-hidden
      style={{
        display: 'inline-grid',
        placeItems: 'center',
        width: size,
        height: size,
        borderRadius: 6,
        background: '#1a1a1a',
        color: '#fff',
        fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
        fontSize: size * 0.55,
        fontWeight: 700,
        letterSpacing: '-0.02em',
        flexShrink: 0,
      }}
    >
      S
    </span>
  );
}
