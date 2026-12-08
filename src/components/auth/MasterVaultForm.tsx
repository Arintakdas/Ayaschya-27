'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { startAuthentication } from '@simplewebauthn/browser';
import { KeyRound, ShieldCheck } from 'lucide-react';

export function MasterVaultForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [mode, setMode] = useState<'webauthn' | 'shamir'>('webauthn');
  const [share1, setShare1] = useState('');
  const [share2, setShare2] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleWebAuthn(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('Requesting FIDO2 challenge from Launch-Key Vault...');
    setLoading(true);
    try {
      const optRes = await fetch('/api/auth/master/webauthn/options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const optData = await optRes.json();
      if (!optRes.ok) {
        setError(optData.error || 'Could not initiate WebAuthn challenge');
        return;
      }

      setStatus('Touch your hardware security key now...');
      const assertion = await startAuthentication({ optionsJSON: optData.options });

      const verRes = await fetch('/api/auth/master/webauthn/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, assertion }),
      });
      const verData = await verRes.json();
      if (!verRes.ok) {
        setError(verData.error || 'Hardware security key verification failed');
        return;
      }
      router.push('/master');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'WebAuthn ceremony cancelled or failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleShamirRecovery(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('Reconstructing Shamir 2-of-3 vault recovery key...');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/master/shamir-recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, shares: [share1, share2] }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Shamir 2-of-3 recovery failed');
        return;
      }
      setStatus(data.message || 'Recovery verified. Register a new hardware key.');
    } catch {
      setError('Recovery request failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-2.5">
        <div className="rounded border border-glow/60 bg-bg p-2 text-glow">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h1 className="font-sans text-2xl font-bold text-ink">
            Launch-Key Vault
          </h1>
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
            FIDO2 / WebAuthn Hardware Key Required
          </p>
        </div>
      </div>

      <div className="mb-5 rounded border border-glow/30 bg-bg/80 p-3 font-mono text-[11px] text-silver-green">
        <ShieldCheck className="mr-1.5 inline h-3.5 w-3.5 text-glow" aria-hidden="true" />
        Zero shared passwords. Payouts, refunds over limit, and role changes require
        2-person Master approval. Recovery split via Shamir 2-of-3.
      </div>

      <div className="mb-4 flex gap-2 font-mono text-xs">
        <button
          type="button"
          onClick={() => setMode('webauthn')}
          className={`flex-1 rounded border py-2 ${
            mode === 'webauthn' ? 'border-glow bg-glow/15 text-glow' : 'border-border text-muted'
          }`}
        >
          Hardware Key (FIDO2)
        </button>
        <button
          type="button"
          onClick={() => setMode('shamir')}
          className={`flex-1 rounded border py-2 ${
            mode === 'shamir' ? 'border-glow bg-glow/15 text-glow' : 'border-border text-muted'
          }`}
        >
          Shamir 2-of-3 Recovery
        </button>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded border border-red-500/50 bg-red-950/40 p-3 font-mono text-xs text-red-200">
          {error}
        </div>
      )}
      {status && !error && (
        <div role="status" className="mb-4 rounded border border-glow/40 bg-bg p-3 font-mono text-xs text-glow">
          {status}
        </div>
      )}

      {mode === 'webauthn' ? (
        <form onSubmit={handleWebAuthn} className="space-y-4">
          <div>
            <label htmlFor="m-email" className="mb-1 block font-mono text-xs uppercase text-muted">
              Master Operator Email
            </label>
            <input
              id="m-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-glow py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#040c09] shadow-[0_0_20px_rgba(57,255,136,0.35)] disabled:opacity-50"
          >
            {loading ? 'AWAITING HARDWARE KEY...' : 'INSERT & TAP LAUNCH KEY'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleShamirRecovery} className="space-y-3">
          <div>
            <label htmlFor="ms-email" className="mb-1 block font-mono text-xs uppercase text-muted">
              Master Operator Email
            </label>
            <input
              id="ms-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
            />
          </div>
          <div>
            <label htmlFor="ms-s1" className="mb-1 block font-mono text-xs uppercase text-muted">
              Shamir Share #1 (v1:idx:hex)
            </label>
            <input
              id="ms-s1"
              required
              value={share1}
              onChange={(e) => setShare1(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 font-mono text-xs text-ink"
            />
          </div>
          <div>
            <label htmlFor="ms-s2" className="mb-1 block font-mono text-xs uppercase text-muted">
              Shamir Share #2 (v1:idx:hex)
            </label>
            <input
              id="ms-s2"
              required
              value={share2}
              onChange={(e) => setShare2(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 font-mono text-xs text-ink"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md border border-glow bg-glow/15 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-glow"
          >
            RECOVER VAULT ACCESS
          </button>
        </form>
      )}
    </div>
  );
}
