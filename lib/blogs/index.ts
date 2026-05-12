/**
 * Read blog posts from /content/blogs/*.md at request time (server-only).
 *
 * Front-matter contract (YAML):
 *   ---
 *   title: "Some title"
 *   excerpt: "One line summary."
 *   date: 2026-05-11
 *   author: "Hritvik"
 *   tag: "Launch"        # optional
 *   ---
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import GithubSlugger from 'github-slugger';

export type BlogMeta = {
  slug: string;
  title: string;
  excerpt: string;
  date: string;            // ISO yyyy-mm-dd
  author?: string;
  tag?: string;
  readingMinutes: number;
};

export type TocEntry = {
  id: string;
  text: string;
  level: 2 | 3;
};

export type BlogPost = BlogMeta & {
  content: string;
  toc: TocEntry[];
};

const POSTS_DIR = path.join(process.cwd(), 'content', 'blogs');

async function listMarkdownFiles(): Promise<string[]> {
  try {
    const entries = await fs.readdir(POSTS_DIR);
    return entries.filter((f) => f.endsWith('.md')).sort().reverse();
  } catch {
    return [];
  }
}

function slugFromFilename(filename: string): string {
  return filename.replace(/\.md$/, '');
}

function readingMinutes(markdown: string): number {
  const words = markdown.replace(/```[\s\S]*?```/g, '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/**
 * Extract h2/h3 entries from markdown content. Slugs match what
 * rehype-slug will generate at render time, so anchor links line up
 * with the rendered DOM.
 */
export function buildToc(markdown: string): TocEntry[] {
  const slugger = new GithubSlugger();
  const lines = markdown.split('\n');
  const toc: TocEntry[] = [];
  let inCode = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const m = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (!m) continue;
    const level = m[1].length === 2 ? 2 : 3;
    const text = m[2]
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
    toc.push({ id: slugger.slug(text), text, level: level as 2 | 3 });
  }
  return toc;
}

function metaFromFront(slug: string, front: Record<string, unknown>, content: string): BlogMeta {
  return {
    slug,
    title: String(front.title ?? slug),
    excerpt: String(front.excerpt ?? ''),
    date: String(front.date ?? new Date().toISOString().slice(0, 10)),
    author: front.author ? String(front.author) : undefined,
    tag: front.tag ? String(front.tag) : undefined,
    readingMinutes: readingMinutes(content),
  };
}

export async function listBlogs(): Promise<BlogMeta[]> {
  const files = await listMarkdownFiles();
  const all = await Promise.all(
    files.map(async (file) => {
      const slug = slugFromFilename(file);
      const raw = await fs.readFile(path.join(POSTS_DIR, file), 'utf-8');
      const { data, content } = matter(raw);
      return metaFromFront(slug, data, content);
    }),
  );
  // Newest first (by `date`, lexicographic since ISO yyyy-mm-dd)
  return all.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export async function getBlog(slug: string): Promise<BlogPost | null> {
  try {
    const raw = await fs.readFile(path.join(POSTS_DIR, `${slug}.md`), 'utf-8');
    const { data, content } = matter(raw);
    return { ...metaFromFront(slug, data, content), content, toc: buildToc(content) };
  } catch {
    return null;
  }
}

export async function listBlogSlugs(): Promise<string[]> {
  const files = await listMarkdownFiles();
  return files.map(slugFromFilename);
}
