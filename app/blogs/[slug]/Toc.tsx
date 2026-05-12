'use client';

import { useEffect, useState } from 'react';
import type { TocEntry } from '@/lib/blogs';

export default function Toc({ entries }: { entries: TocEntry[] }) {
  const [activeId, setActiveId] = useState<string>('');

  useEffect(() => {
    if (entries.length === 0) return;
    const headings = entries
      .map((e) => document.getElementById(e.id))
      .filter((el): el is HTMLElement => el !== null);

    // IntersectionObserver-based scroll spy. We mark a heading "active" once
    // it scrolls past a band near the top of the viewport.
    const observer = new IntersectionObserver(
      (records) => {
        const visible = records
          .filter((r) => r.isIntersecting)
          .map((r) => ({ id: r.target.id, top: r.boundingClientRect.top }));
        if (visible.length === 0) return;
        visible.sort((a, b) => a.top - b.top);
        setActiveId(visible[0].id);
      },
      {
        // Only count headings that have crossed into the top third of the screen.
        rootMargin: '-15% 0px -65% 0px',
        threshold: 0,
      },
    );
    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [entries]);

  // Initial: if the page loads with a hash, sync that as the active entry.
  useEffect(() => {
    if (!window.location.hash) return;
    setActiveId(window.location.hash.replace(/^#/, ''));
  }, []);

  function handleClick(e: React.MouseEvent<HTMLAnchorElement>, id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', `#${id}`);
    setActiveId(id);
  }

  if (entries.length === 0) return null;

  return (
    <nav aria-label="Table of contents" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          color: 'var(--muted)',
        }}
      >
        On this page
      </div>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {entries.map((e) => {
          const active = activeId === e.id;
          return (
            <li key={e.id}>
              <a
                href={`#${e.id}`}
                onClick={(ev) => handleClick(ev, e.id)}
                style={{
                  display: 'block',
                  padding: '5px 10px 5px 12px',
                  paddingLeft: e.level === 3 ? 24 : 12,
                  fontSize: 12.5,
                  lineHeight: 1.45,
                  color: active ? 'var(--ink)' : 'var(--muted)',
                  fontWeight: active ? 600 : 400,
                  borderLeft: `2px solid ${active ? 'var(--accent)' : 'transparent'}`,
                  textDecoration: 'none',
                  transition: 'color .12s ease, border-color .12s ease',
                }}
              >
                {e.text}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
