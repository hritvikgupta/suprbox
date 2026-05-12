import type { MetadataRoute } from 'next';
import { listBlogs } from '@/lib/blogs';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://app.suprbox.com').replace(/\/$/, '');

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const posts = await listBlogs();

  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${SITE}/`,       lastModified: now, changeFrequency: 'weekly',  priority: 1.0 },
    { url: `${SITE}/blogs`,  lastModified: now, changeFrequency: 'weekly',  priority: 0.8 },
    { url: `${SITE}/docs`,   lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE}/login`,  lastModified: now, changeFrequency: 'yearly',  priority: 0.3 },
    { url: `${SITE}/register`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ];

  const blogEntries: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${SITE}/blogs/${p.slug}`,
    lastModified: new Date(p.date),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...staticEntries, ...blogEntries];
}
