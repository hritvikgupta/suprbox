import type { Metadata } from 'next';
import Landing from './_landing/Landing';

export const metadata: Metadata = {
  title: 'Suprbox — Secure Storage for Autonomous AI Agents',
  description:
    'Suprbox is a purpose-built memory fabric where agents store context, recall vectors, and execute under tight policy.',
};

export default function HomePage() {
  return <Landing />;
}
