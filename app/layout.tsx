import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://suprbox.com'),
  title: 'Suprbox — Secure document storage for AI agents',
  description: 'Box Storage For AI Agents to secure data.',
  alternates: {
    canonical: 'https://suprbox.com',
    languages: {
      'x-default': 'https://suprbox.com',
    },
  },
  icons: {
    icon: [
      { url: '/suprbox-icon-white.png', type: 'image/png' },
    ],
    shortcut: '/suprbox-icon-white.png',
    apple: '/suprbox-icon-white.png',
  },
  openGraph: {
    title: 'Suprbox — Secure document storage for AI agents',
    description: 'Box Storage For AI Agents to secure data.',
    url: 'https://suprbox.com',
    siteName: 'Suprbox',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Suprbox — Box Storage For AI Agents to secure data',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Suprbox — Secure document storage for AI agents',
    description: 'Box Storage For AI Agents to secure data.',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="light">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;450;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
