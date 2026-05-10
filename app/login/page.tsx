'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Shield } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError('Invalid email or password');
    } else {
      router.push('/dashboard');
      router.refresh();
    }
  }

  return (
    <div
      className="flex items-center justify-center min-h-screen"
      style={{ background: 'var(--bg)' }}
    >
      <div
        className="w-full max-w-sm p-8"
        style={{
          background: 'var(--surface)',
          border: '0.5px solid var(--line)',
          borderRadius: 'var(--radius)',
        }}
      >
        <div className="flex items-center justify-center mb-8">
          <div
            className="grid place-items-center text-white"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              background: '#1a1a1a',
              color: '#fff',
              fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
              fontSize: '20px',
              fontWeight: 700,
              letterSpacing: '-0.02em',
            }}
          >
            S
          </div>
        </div>
        <h1
          className="text-center text-lg font-semibold tracking-tight mb-1"
          style={{ color: 'var(--ink)' }}
        >
          Suprbox
        </h1>
        <p className="text-center text-xs mb-6" style={{ color: 'var(--muted)' }}>
          Sign in to your secure workspace
        </p>

        {error && (
          <div
            className="mb-4 p-3 text-xs rounded"
            style={{
              background: 'color-mix(in oklab, var(--err) 10%, var(--surface))',
              color: 'var(--err)',
              border: '0.5px solid var(--line)',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className="block text-[11px] font-medium mb-1.5" style={{ color: 'var(--muted)' }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2 text-sm rounded outline-none"
              style={{
                background: 'var(--surface-sunk)',
                border: '0.5px solid var(--line)',
                color: 'var(--ink)',
              }}
              placeholder="you@company.com"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium mb-1.5" style={{ color: 'var(--muted)' }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3 py-2 text-sm rounded outline-none"
              style={{
                background: 'var(--surface-sunk)',
                border: '0.5px solid var(--line)',
                color: 'var(--ink)',
              }}
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary justify-center mt-2"
            style={{ height: '36px' }}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="mt-6 text-center text-[11px]" style={{ color: 'var(--muted-2)' }}>
          <div className="mb-2">Demo account: <span className="font-mono">demo@suprbox.com</span> / <span className="font-mono">password</span></div>
          <div>Don&apos;t have an account? <Link href="/register" className="font-medium" style={{ color: 'var(--accent)' }}>Create one</Link></div>
        </div>
      </div>
    </div>
  );
}
