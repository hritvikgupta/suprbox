'use client';

import { useState, useEffect, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import {
  Sun,
  Moon,
  Book,
  Route,
  LayoutDashboard,
  Archive,
  Files,
  ListCheck,
  FileText,
  Settings,
  HelpCircle,
  LogOut,
  Key,
  CheckCircle2,
} from 'lucide-react';

const sections = [
  {
    title: 'Workspace',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { label: 'Vaults', to: '/vaults', icon: Archive },
      { label: 'Documents', to: '/documents', icon: Files },
    ],
  },
  {
    title: 'Access control',
    items: [
      { label: 'Rules', to: '/rules', icon: ListCheck },
      { label: 'Agent keys', to: '/agent-keys', icon: Key },
      { label: 'Approvals', to: '/approvals', icon: CheckCircle2 },
      { label: 'Audit logs', to: '/audit', icon: FileText },
    ],
  },
  {
    title: 'More',
    items: [
      { label: 'Settings', to: '/settings', icon: Settings },
      { label: 'FAQ', to: '/faq', icon: HelpCircle },
      { label: 'What is this?', to: '/overview', icon: Book },
      { label: 'How it works', to: '/how', icon: Route },
    ],
  },
];

import { VaultChatProvider, useVaultChat } from './VaultChatContext';
import VaultChatPanel, { VaultChatHeader } from './VaultChatPanel';

export default function AppLayout({
  children,
  user,
}: {
  children: React.ReactNode;
  user: { name?: string | null; email?: string | null };
}) {
  return (
    <VaultChatProvider>
      <AppLayoutInner user={user}>{children}</AppLayoutInner>
    </VaultChatProvider>
  );
}

function AppLayoutInner({
  children,
  user,
}: {
  children: React.ReactNode;
  user: { name?: string | null; email?: string | null };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isNavPending, startNavTransition] = useTransition();
  const [navTarget, setNavTarget] = useState<string | null>(null);
  const chat = useVaultChat();
  const [dark, setDark] = useState(false);

  // Clear pending state once the URL actually changes
  useEffect(() => {
    if (navTarget && (pathname === navTarget || pathname.startsWith(navTarget + '/'))) {
      setNavTarget(null);
    }
  }, [pathname, navTarget]);

  useEffect(() => {
    const saved = localStorage.getItem('theme');
    const isDark = saved ? saved === 'dark' : false;
    setDark(isDark);
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  const pageName =
    pathname === '/'
      ? 'Dashboard'
      : pathname
          .slice(1)
          .replace(/-/g, ' ')
          .replace(/^\w/, (c) => c.toUpperCase());

  const initials = user.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'AV';

  return (
    <div
      className="grid min-h-0"
      style={{
        gridTemplateColumns: chat.isOpen ? '216px 1fr min(460px, 38vw)' : '216px 1fr',
        gridTemplateRows: '46px 1fr',
        height: '100vh',
        background: 'var(--bg)',
        color: 'var(--ink)',
      }}
    >
      {/* Topbar */}
      <header
        className="flex items-center px-3.5 min-w-0"
        style={{
          gridColumn: '1 / 3',
          gridRow: 1,
          borderBottom: '0.5px solid var(--line)',
          background: 'var(--surface)',
        }}
      >
        <div
          className="flex items-center gap-2 shrink-0 pr-3 mr-2"
          style={{
            width: '202px',
            borderRight: '0.5px solid var(--line)',
            height: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              color: 'var(--ink)',
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: '20px',
              fontWeight: 400,
              letterSpacing: '-0.04em',
              lineHeight: 1,
            }}
          >
            <img
              src={dark ? '/suprbox-icon-white.png' : '/suprbox-icon-black.png'}
              alt=""
              width={18}
              height={18}
              style={{ display: 'block' }}
            />
            <span>suprbox</span>
          </div>
        </div>
        <div className="flex items-center text-[12px]" style={{ color: 'var(--muted)' }}>
          <span>Workspace</span>
          <span style={{ color: 'var(--muted-2)', margin: '0 6px' }}>/</span>
          <b className="font-medium" style={{ color: 'var(--ink)' }}>
            {pageName}
          </b>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className="flex flex-col min-h-0"
        style={{
          borderRight: '0.5px solid var(--line)',
          background: 'var(--surface)',
        }}
      >
        <nav className="flex-1 overflow-y-auto py-2">
          {sections.map((section, si) => (
            <div key={section.title}>
              {si > 0 && (
                <div
                  className="side-divider"
                  style={{
                    height: '0.5px',
                    background: 'var(--line)',
                    margin: '6px 12px',
                  }}
                />
              )}
              <div
                className="text-[10px] font-semibold uppercase tracking-widest px-3 pt-2 pb-1"
                style={{ color: 'var(--muted-2)' }}
              >
                {section.title}
              </div>
              {section.items.map((item) => {
                const active =
                  pathname === item.to || pathname.startsWith(item.to + '/');
                const pending = navTarget === item.to && !active;
                const showActive = active || pending;
                return (
                  <Link
                    key={item.to}
                    href={item.to}
                    prefetch
                    onClick={(e) => {
                      // Instant visual feedback: optimistically mark this item
                      // as the navigation target, then let React's transition
                      // run the server-rendered route change.
                      if (active) return;
                      e.preventDefault();
                      setNavTarget(item.to);
                      startNavTransition(() => {
                        router.push(item.to);
                      });
                    }}
                    className="flex items-center gap-2 cursor-default"
                    style={{
                      margin: '1px 8px',
                      padding: '5px 10px',
                      borderRadius: 6,
                      fontSize: '12.5px',
                      color: showActive ? 'var(--ink)' : 'var(--ink-2)',
                      fontWeight: showActive ? '500' : '400',
                      background: showActive ? 'var(--accent-2)' : 'transparent',
                      transition: 'background .12s ease, color .12s ease',
                      opacity: pending && isNavPending ? 0.85 : 1,
                    }}
                    onMouseEnter={(e) => {
                      if (!showActive) {
                        (e.currentTarget as HTMLElement).style.background =
                          'var(--surface-sunk)';
                        (e.currentTarget as HTMLElement).style.color = 'var(--ink)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!showActive) {
                        (e.currentTarget as HTMLElement).style.background = 'transparent';
                        (e.currentTarget as HTMLElement).style.color = 'var(--ink-2)';
                      }
                    }}
                  >
                    <item.icon
                      size={14}
                      style={{
                        color: showActive ? 'var(--accent)' : 'var(--muted)',
                        flexShrink: 0,
                        transition: 'color .12s ease',
                      }}
                    />
                    <span className="flex-1">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="shrink-0 px-3 py-2.5" style={{ borderTop: '0.5px solid var(--line)' }}>
          <div className="flex flex-col gap-1.5 mb-2">
            <button
              className="btn w-full justify-start"
              onClick={() => setDark((d) => !d)}
              title="Toggle theme"
              style={{ height: '30px', border: 'none' }}
            >
              {dark ? <Sun size={14} /> : <Moon size={14} />} Theme
            </button>
            <button
              className="btn w-full justify-start"
              title="Sign out"
              onClick={() => signOut({ callbackUrl: '/login' })}
              style={{ height: '30px', color: 'var(--err)', border: 'none' }}
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
          <div className="flex items-center gap-2 px-1">
            <div
              className="grid place-items-center text-white font-semibold text-[10px]"
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                background: 'var(--accent)',
              }}
            >
              {initials}
            </div>
            <div className="min-w-0 text-[11px] truncate" style={{ color: 'var(--muted)' }}>
              {user.email || user.name || 'Account'}
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main
        className="flex flex-col overflow-hidden min-w-0"
        style={{ background: 'var(--bg)' }}
      >
        <div className="flex-1 overflow-auto">{children}</div>
      </main>

      {/* Vault chat — header aligned with the topbar, body aligned with main */}
      {chat.isOpen && chat.target && (
        <>
          <div style={{ gridColumn: 3, gridRow: 1, minWidth: 0, overflow: 'hidden' }}>
            <VaultChatHeader vaultName={chat.target.vaultName} onClose={chat.close} />
          </div>
          <div
            style={{
              gridColumn: 3,
              gridRow: 2,
              minWidth: 0,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              background: 'var(--surface)',
            }}
          >
            <VaultChatPanel
              vaultId={chat.target.vaultId}
              vaultName={chat.target.vaultName}
              onClose={chat.close}
            />
          </div>
        </>
      )}
    </div>
  );
}
