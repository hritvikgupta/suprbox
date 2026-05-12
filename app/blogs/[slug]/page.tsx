import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import { ArrowLeft, Calendar, Clock, User } from 'lucide-react';
import { getBlog, listBlogSlugs, listBlogs } from '@/lib/blogs';
import Toc from './Toc';

type Params = { slug: string };

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://app.suprbox.com').replace(/\/$/, '');

export async function generateStaticParams(): Promise<Params[]> {
  const slugs = await listBlogSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlog(slug);
  if (!post) return { title: 'Post not found — Suprbox' };

  const url = `${SITE}/blogs/${slug}`;
  const ogImage = `${SITE}/og-image.png`;
  return {
    title: `${post.title} | Suprbox Blog`,
    description: post.excerpt,
    keywords: [
      'Suprbox',
      'AI agent storage',
      'document policy',
      'RAG',
      'agent governance',
      post.tag ?? '',
    ].filter(Boolean) as string[],
    authors: post.author ? [{ name: post.author }] : undefined,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      url,
      title: post.title,
      description: post.excerpt,
      siteName: 'Suprbox',
      publishedTime: post.date,
      authors: post.author ? [post.author] : undefined,
      tags: post.tag ? [post.tag] : undefined,
      images: [{ url: ogImage, width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
      images: [ogImage],
    },
  };
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export default async function BlogPostPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const post = await getBlog(slug);
  if (!post) notFound();

  const url = `${SITE}/blogs/${slug}`;
  const all = await listBlogs();
  const related = all.filter((p) => p.slug !== slug).slice(0, 3);

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    headline: post.title,
    description: post.excerpt,
    image: [`${SITE}/og-image.png`],
    datePublished: post.date,
    dateModified: post.date,
    author: post.author
      ? { '@type': 'Person', name: post.author }
      : { '@type': 'Organization', name: 'Suprbox' },
    publisher: {
      '@type': 'Organization',
      name: 'Suprbox',
      logo: { '@type': 'ImageObject', url: `${SITE}/suprbox-icon-black.png` },
    },
    keywords: post.tag,
    articleSection: post.tag,
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE}/blogs` },
      { '@type': 'ListItem', position: 3, name: post.title, item: url },
    ],
  };

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh', color: 'var(--ink)' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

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
            maxWidth: 1280,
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
          <div style={{ flex: 1 }} />
          <Link
            href="/blogs"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              color: 'var(--ink-2)',
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={14} /> All posts
          </Link>
        </div>
      </header>

      <main
        style={{
          maxWidth: 1280,
          margin: '0 auto',
          padding: '56px 28px 96px',
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 220px) minmax(0, 720px) minmax(0, 220px)',
          gap: 48,
          alignItems: 'start',
        }}
        className="blog-layout"
      >
        {/* LEFT: TOC */}
        <aside
          style={{
            position: 'sticky',
            top: 36,
            maxHeight: 'calc(100vh - 56px)',
            overflowY: 'auto',
            paddingRight: 8,
          }}
          className="blog-toc"
        >
          <Toc entries={post.toc} />
        </aside>

        {/* CENTER: article */}
        <article style={{ minWidth: 0 }}>
          {post.tag && (
            <Link
              href="/blogs"
              style={{
                display: 'inline-block',
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: 'var(--accent)',
                marginBottom: 14,
                textDecoration: 'none',
              }}
            >
              {post.tag}
            </Link>
          )}
          <h1
            style={{
              fontSize: 40,
              fontWeight: 600,
              letterSpacing: '-0.02em',
              lineHeight: 1.15,
              margin: '0 0 18px',
            }}
          >
            {post.title}
          </h1>
          {post.excerpt && (
            <p
              style={{
                fontSize: 17,
                lineHeight: 1.55,
                color: 'var(--ink-2)',
                margin: '0 0 24px',
              }}
            >
              {post.excerpt}
            </p>
          )}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              fontSize: 12,
              color: 'var(--muted)',
              paddingBottom: 28,
              marginBottom: 36,
              borderBottom: '0.5px solid var(--line)',
              flexWrap: 'wrap',
            }}
          >
            {post.author && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <User size={12} /> {post.author}
              </span>
            )}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Calendar size={12} /> {formatDate(post.date)}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Clock size={12} /> {post.readingMinutes} min read
            </span>
          </div>

          <div className="blog-md">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[
                rehypeSlug,
                [
                  rehypeAutolinkHeadings,
                  {
                    behavior: 'wrap',
                    properties: { className: 'heading-anchor' },
                  },
                ],
              ]}
            >
              {post.content}
            </ReactMarkdown>
          </div>

          <footer
            style={{
              marginTop: 64,
              paddingTop: 28,
              borderTop: '0.5px solid var(--line)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              flexWrap: 'wrap',
            }}
          >
            <Link
              href="/blogs"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                color: 'var(--ink-2)',
                textDecoration: 'none',
              }}
            >
              <ArrowLeft size={14} /> Back to all posts
            </Link>
            <Link
              href="/register"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                fontSize: 13,
                fontWeight: 500,
                color: '#fff',
                background: 'var(--accent)',
                borderRadius: 8,
                textDecoration: 'none',
              }}
            >
              Try Suprbox free
            </Link>
          </footer>

          {related.length > 0 && (
            <section style={{ marginTop: 72 }}>
              <h2
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  color: 'var(--muted)',
                  margin: '0 0 18px',
                }}
              >
                Continue reading
              </h2>
              <div style={{ display: 'grid', gap: 12 }}>
                {related.map((p) => (
                  <Link
                    key={p.slug}
                    href={`/blogs/${p.slug}`}
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      justifyContent: 'space-between',
                      gap: 16,
                      padding: '14px 18px',
                      border: '1px solid var(--line)',
                      borderRadius: 10,
                      background: 'var(--surface)',
                      textDecoration: 'none',
                      color: 'inherit',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      {p.tag && (
                        <div
                          style={{
                            fontSize: 10,
                            fontWeight: 600,
                            letterSpacing: '0.16em',
                            textTransform: 'uppercase',
                            color: 'var(--accent)',
                            marginBottom: 4,
                          }}
                        >
                          {p.tag}
                        </div>
                      )}
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>
                        {p.title}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                        {p.readingMinutes} min read
                      </div>
                    </div>
                    <span style={{ color: 'var(--accent)', fontSize: 18, lineHeight: 1 }}>→</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* RIGHT: spacer/share rail */}
        <aside />
      </main>
    </div>
  );
}
