import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist', 'mammoth', 'xlsx', 'better-sqlite3'],
};

export default nextConfig;
