'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';

export function AdminAuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'enroll'>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [totpSecret, setTotpSecret] = useState('');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'enroll') {
        const res = await fetch('/api/auth/admin/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, phone, password, inviteCode }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Admin enrollment failed');
          return;
        }
        setInfo(data.message);
        setQrDataUrl(data.qrDataUrl || '');
        setTotpSecret(data.totpSecret || '');
        setMode('login');
        return;
      }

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

  const inputCls =
    'w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08]/60 px-3.5 py-2.5 text-sm text-[#F2F7F4] placeholder:text-[#98ABA2]/60 backdrop-blur-sm focus:border-[#22F08C] focus:outline-none';

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-[#22F08C]" aria-hidden="true" />
          <h1 className="font-sans text-2xl font-bold text-[#F2F7F4]">
            {mode === 'login' ? 'Admin Command Login' : 'Admin Enrollment'}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'enroll' : 'login');
            setError('');
          }}
          className="font-mono text-xs uppercase text-[#22F08C] hover:underline"
        >
          {mode === 'login' ? 'Enroll Admin' : 'Back to Login'}
        </button>
      </div>

      <p className="mb-6 text-xs leading-relaxed text-[#98ABA2]">
        Argon2id credentials + 6-digit TOTP MFA required. No payout or role controls
        are accessible from this portal.
      </p>

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-500/50 bg-red-950/40 p-3 font-mono text-xs text-red-200">
          {error}
        </div>
      )}

      {info && (
        <div role="status" className="mb-4 space-y-3 rounded-lg border border-[rgba(34,240,140,0.35)] bg-[#050A08]/75 p-4 font-mono text-xs text-[#22F08C]">
          <p>{info}</p>
          {qrDataUrl && (
            <div className="flex flex-col items-center gap-2 pt-1">
              <img
                src={qrDataUrl}
                alt="Admin TOTP Authenticator QR"
                width={180}
                height={180}
                className="rounded-lg bg-white p-1.5"
              />
              {totpSecret && (
                <p className="break-all text-[11px] text-[#C2D4CA]">
                  Secret: {totpSecret}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'enroll' && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="a-name" className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98ABA2]">
                  Full Name
                </label>
                <input
                  id="a-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="a-phone" className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98ABA2]">
                  Phone
                </label>
                <input
                  id="a-phone"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label htmlFor="a-invite" className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98ABA2]">
                Admin Invite Code
              </label>
              <input
                id="a-invite"
                type="password"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="Provided by Master / Committee"
                className={inputCls}
              />
            </div>
          </>
        )}

        <div>
          <label htmlFor="a-email" className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98ABA2]">
            Admin Email
          </label>
          <input
            id="a-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="a-pass" className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98ABA2]">
            Password {mode === 'enroll' && '(min 10 chars)'}
          </label>
          <input
            id="a-pass"
            type="password"
            required
            minLength={mode === 'enroll' ? 10 : 8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputCls}
          />
        </div>

        {mode === 'login' && (
          <div>
            <label htmlFor="a-totp" className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[#98ABA2]">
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
              className={`${inputCls} font-mono tracking-widest`}
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-[#22F08C] py-3 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#050A08] shadow-[0_0_20px_rgba(34,240,140,0.28)] transition-all hover:bg-[#38f59a] disabled:opacity-50"
        >
          {loading
            ? 'VERIFYING...'
            : mode === 'login'
              ? 'UNLOCK ADMIN COMMAND'
              : 'ENROLL & GENERATE TOTP QR'}
        </button>
      </form>
    </div>
  );
}
