'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';

export function AdminAuthForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, totpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Admin login failed');
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <ShieldAlert className="h-5 w-5 text-glow" aria-hidden="true" />
        <h1 className="font-sans text-2xl font-bold text-ink">
          Admin Command Login
        </h1>
      </div>
      <p className="mb-6 text-xs text-muted">
        Argon2id credentials + 6-digit TOTP MFA required. No payout or role controls
        are accessible from this portal.
      </p>

      {error && (
        <div role="alert" className="mb-4 rounded border border-red-500/50 bg-red-950/40 p-3 font-mono text-xs text-red-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="a-email" className="mb-1 block font-mono text-xs uppercase text-muted">
            Admin Email
          </label>
          <input
            id="a-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
          />
        </div>
        <div>
          <label htmlFor="a-pass" className="mb-1 block font-mono text-xs uppercase text-muted">
            Password
          </label>
          <input
            id="a-pass"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
          />
        </div>
        <div>
          <label htmlFor="a-totp" className="mb-1 block font-mono text-xs uppercase text-muted">
            Authenticator TOTP (6 digits)
          </label>
          <input
            id="a-totp"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            required
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value)}
            placeholder="000000"
            className="w-full rounded border border-border bg-bg px-3 py-2 font-mono text-sm tracking-widest text-ink"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-glow py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#040c09] disabled:opacity-50"
        >
          {loading ? 'VERIFYING MFA...' : 'UNLOCK ADMIN COMMAND'}
        </button>
      </form>
    </div>
  );
}
