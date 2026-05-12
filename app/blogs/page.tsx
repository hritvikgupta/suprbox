import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ArrowLeft, Calendar, Clock } from 'lucide-react';
import { listBlogs } from '@/lib/blogs';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://app.suprbox.com').replace(/\/$/, '');

export const metadata: Metadata = {
  title: 'Blog | Suprbox — Secure storage for AI agents',
  description:
    'Architecture notes, launch updates, and product deep-dives from the team building Suprbox: the policy-aware document layer for autonomous AI agents.',
  keywords: ['Suprbox blog', 'AI agent storage', 'RAG', 'document policy', 'agent governance'],
  alternates: { canonical: `${SITE}/blogs` },
  openGraph: {
    title: 'Suprbox Blog',
    description:
      'Architecture notes, launch updates, and product deep-dives from the team building Suprbox.',
    url: `${SITE}/blogs`,
    siteName: 'Suprbox',
    type: 'website',
    images: [{ url: `${SITE}/og-image.png`, width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Suprbox Blog',
    description:
      'Architecture notes, launch updates, and product deep-dives from the team building Suprbox.',
    images: [`${SITE}/og-image.png`],
  },
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export default async function BlogsIndex() {
  const posts = await listBlogs();
  const [featured, ...rest] = posts;

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh', color: 'var(--ink)' }}>
      <header
        style={{
          borderBottom: '0.5px solid var(--line)',
          background: 'var(--bg)',
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backdropFilter: 'saturate(180%) blur(8px)',
        }}
      >
        <div
          style={{
            maxWidth: 1080,
            margin: '0 auto',
            padding: '12px 28px',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              textDecoration: 'none',
              color: 'var(--ink)',
            }}
            aria-label="Suprbox home"
          >
            <img
              src="/suprbox-icon-black.png"
              alt=""
              width={22}
              height={22}
              style={{ display: 'block' }}
            />
            <span
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 20,
                fontWeight: 400,
                letterSpacing: '-0.04em',
                lineHeight: 1,
              }}
            >
              suprbox
            </span>
          </Link>
          <span style={{ color: 'var(--muted-2)' }}>/</span>
          <span style={{ fontSize: 13, fontWeight: 600 }}>Blog</span>
        </div>
      </header>

      <main style={{ maxWidth: 1080, margin: '0 auto', padding: '64px 28px 96px' }}>
        <div style={{ marginBottom: 48 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: 'var(--muted)',
              marginBottom: 10,
            }}
          >
            Updates from the team
          </div>
          <h1 style={{ fontSize: 40, fontWeight: 600, letterSpacing: '-0.02em', margin: 0 }}>
            Blog
          </h1>
        </div>

        {posts.length === 0 && (
          <p style={{ color: 'var(--muted)', fontSize: 14 }}>No posts yet — check back soon.</p>
        )}

        {featured && <FeaturedCard post={featured} />}

        {rest.length > 0 && (
          <div
            style={{
              marginTop: 44,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: 20,
            }}
          >
            {rest.map((p) => (
              <PostCard key={p.slug} post={p} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function FeaturedCard({ post }: { post: Awaited<ReturnType<typeof listBlogs>>[number] }) {
  return (
    <Link
      href={`/blogs/${post.slug}`}
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 36,
        padding: 28,
        border: '1px solid var(--line)',
        borderRadius: 14,
        background: 'var(--surface)',
        textDecoration: 'none',
        color: 'inherit',
      }}
    >
      <div
        aria-hidden
        style={{
          minHeight: 240,
          borderRadius: 10,
          background:
            'radial-gradient(120% 80% at 20% 20%, color-mix(in srgb, var(--accent) 14%, transparent), transparent 60%), linear-gradient(135deg, color-mix(in srgb, var(--accent) 12%, var(--surface-2)) 0%, var(--surface-2) 100%)',
          border: '1px solid var(--line)',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            bottom: 18,
            left: 18,
            fontSize: 11,
            fontWeight: 600,
            color: 'var(--accent)',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            background: 'var(--surface)',
            padding: '4px 8px',
            borderRadius: 999,
            border: '0.5px solid var(--line)',
          }}
        >
          {post.tag ?? 'Featured'}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <PostMeta date={post.date} readingMinutes={post.readingMinutes} />
        <h2
          style={{
            fontSize: 26,
            fontWeight: 600,
            letterSpacing: '-0.01em',
            margin: '10px 0 12px',
          }}
        >
          {post.title}
        </h2>
        <p style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--ink-2)', margin: 0 }}>
          {post.excerpt}
        </p>
        <div
          style={{
            marginTop: 18,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            fontWeight: 500,
            color: 'var(--accent)',
          }}
        >
          Read post <ArrowRight size={14} />
        </div>
      </div>
    </Link>
  );
}

function PostCard({ post }: { post: Awaited<ReturnType<typeof listBlogs>>[number] }) {
  return (
    <Link
      href={`/blogs/${post.slug}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        padding: 18,
        border: '1px solid var(--line)',
        borderRadius: 12,
        background: 'var(--surface)',
        textDecoration: 'none',
        color: 'inherit',
      }}
    >
      <div
        aria-hidden
        style={{
          height: 120,
          borderRadius: 8,
          marginBottom: 14,
          background:
            'linear-gradient(135deg, color-mix(in srgb, var(--accent) 14%, var(--surface-2)) 0%, var(--surface-2) 100%)',
          border: '0.5px solid var(--line)',
        }}
      />
      {post.tag && (
        <div
          style={{
            display: 'inline-block',
            alignSelf: 'flex-start',
            fontSize: 10,
            fontWeight: 600,
            color: 'var(--accent)',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            marginBottom: 8,
          }}
        >
          {post.tag}
        </div>
      )}
      <h3 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 6px', letterSpacing: '-0.005em' }}>
        {post.title}
      </h3>
      <p style={{ fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.5, margin: '0 0 12px' }}>
        {post.excerpt}
      </p>
      <PostMeta date={post.date} readingMinutes={post.readingMinutes} />
    </Link>
  );
}

function PostMeta({ date, readingMinutes }: { date: string; readingMinutes: number }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        fontSize: 11,
        color: 'var(--muted)',
        flexWrap: 'wrap',
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <Calendar size={11} /> {formatDate(date)}
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <Clock size={11} /> {readingMinutes} min read
      </span>
    </div>
  );
}
