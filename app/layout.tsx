import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Suprbox — Secure document storage for AI agents',
  icons: {
    icon: [
      { url: '/suprbox-icon-white.png', type: 'image/png' },
    ],
    shortcut: '/suprbox-icon-white.png',
    apple: '/suprbox-icon-white.png',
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
