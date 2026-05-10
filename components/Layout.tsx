'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import {
  Search,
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
      { label: 'Vaults', to: '/vaults', icon: Archive, badge: '6' },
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

export default function AppLayout({
  children,
  user,
}: {
  children: React.ReactNode;
  user: { name?: string | null; email?: string | null };
}) {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);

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
        gridTemplateColumns: '216px 1fr',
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
          gridColumn: '1 / -1',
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
            className="grid place-items-center text-white font-bold text-[11px] tracking-wide"
            style={{
              width: '22px',
              height: '22px',
              borderRadius: '5px',
              background: 'var(--ink)',
            }}
          >
            S
          </div>
          <div className="font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
            Supr<b className="font-bold">box</b>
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
        <div className="px-3 pt-3 pb-2 shrink-0" style={{ borderBottom: '0.5px solid var(--line)' }}>
          <div
            className="flex items-center gap-2 cursor-text"
            style={{
              height: '28px',
              padding: '0 10px',
              background: 'var(--surface-sunk)',
              border: '0.5px solid var(--line)',
              borderRadius: '6px',
              color: 'var(--muted)',
            }}
          >
            <Search size={14} />
            <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-[12px]">
              Search...
            </span>
          </div>
        </div>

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
                return (
                  <Link
                    key={item.to}
                    href={item.to}
                    className="flex items-center gap-2 cursor-default"
                    style={{
                      padding: '5px 12px',
                      fontSize: '12.5px',
                      color: active ? 'var(--ink)' : 'var(--ink-2)',
                      fontWeight: active ? '500' : '400',
                      background: active ? 'var(--accent-2)' : 'transparent',
                      borderLeft: active
                        ? '2px solid var(--accent)'
                        : '2px solid transparent',
                    }}
                    onMouseEnter={(e) => {
                      if (!active) {
                        (e.currentTarget as HTMLElement).style.background =
                          'var(--surface-sunk)';
                        (e.currentTarget as HTMLElement).style.color =
                          'var(--ink)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!active) {
                        (e.currentTarget as HTMLElement).style.background =
                          'transparent';
                        (e.currentTarget as HTMLElement).style.color =
                          'var(--ink-2)';
                      }
                    }}
                  >
                    <item.icon
                      size={14}
                      style={{
                        color: active ? 'var(--accent)' : 'var(--muted)',
                        flexShrink: 0,
                      }}
                    />
                    <span className="flex-1">{item.label}</span>
                    {item.badge && (
                      <span
                        className="text-[10.5px] font-mono"
                        style={{ color: active ? 'var(--accent)' : 'var(--muted-2)' }}
                      >
                        {item.badge}
                      </span>
                    )}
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

    </div>
  );
}
