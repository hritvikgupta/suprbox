import type { NextConfig } from 'next';

// Authed routes that must run on the Fly app at app.suprbox.com.
// When this build is deployed to Vercel as the marketing site (suprbox.com),
// these paths get 302'd to the Fly subdomain.
const APP_ROUTES = [
  '/login',
  '/register',
  '/dashboard',
  '/vaults',
  '/vaults/:path*',
  '/documents',
  '/documents/:path*',
  '/agent-keys',
  '/agent-keys/:path*',
  '/rules',
  '/rules/:path*',
  '/approvals',
  '/audit',
  '/monitor',
  '/permissions',
  '/settings',
  '/overview',
  '/how',
  '/faq',
  '/api/:path*',
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist', 'mammoth', 'xlsx'],
  // Skip type-checking files outside the Next app (agent-demo workspace, sdk, scripts)
  typescript: { ignoreBuildErrors: false, tsconfigPath: './tsconfig.json' },
  eslint: { ignoreDuringBuilds: true },
  async redirects() {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || '';
    const isMarketingSite =
      siteUrl === 'https://suprbox.com' || siteUrl === 'https://www.suprbox.com';
    if (!isMarketingSite) return [];
    return APP_ROUTES.map((source) => ({
      source,
      destination: `https://app.suprbox.com${source.replace(':path*', ':path*')}`,
      permanent: false,
    }));
  },
};

export default nextConfig;
