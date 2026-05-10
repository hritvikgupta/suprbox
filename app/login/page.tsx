'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';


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
        <h1
          className="text-center mb-1 mt-2"
          style={{
            color: 'var(--ink)',
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: '38px',
            fontWeight: 400,
            letterSpacing: '-0.04em',
            lineHeight: 1,
          }}
        >
          suprbox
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

        <div className="flex items-center gap-3 my-4 text-[10.5px] uppercase tracking-wider" style={{ color: 'var(--muted-2)' }}>
          <div style={{ flex: 1, height: 0, borderTop: '0.5px solid var(--line)' }} />
          <span>or</span>
          <div style={{ flex: 1, height: 0, borderTop: '0.5px solid var(--line)' }} />
        </div>

        <button
          type="button"
          onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
          className="w-full flex items-center justify-center gap-2 text-sm rounded"
          style={{
            height: '36px',
            background: 'var(--surface)',
            border: '0.5px solid var(--line)',
            color: 'var(--ink)',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
            <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z" />
            <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.9v2.32A9 9 0 0 0 9 18Z" />
            <path fill="#FBBC05" d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.96H.9A9 9 0 0 0 0 9c0 1.45.35 2.83.9 4.04l3.07-2.32Z" />
            <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 9 0 9 9 0 0 0 .9 4.96l3.07 2.32C4.68 5.16 6.66 3.58 9 3.58Z" />
          </svg>
          Continue with Google
        </button>

        <div className="mt-6 text-center text-[11px]" style={{ color: 'var(--muted-2)' }}>
          <div className="mb-2">Demo account: <span className="font-mono">demo@suprbox.com</span> / <span className="font-mono">password</span></div>
          <div>Don&apos;t have an account? <Link href="/register" className="font-medium" style={{ color: 'var(--accent)' }}>Create one</Link></div>
        </div>
      </div>
    </div>
  );
}
