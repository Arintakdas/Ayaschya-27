'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

export function StudentAuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resetTokenParam = searchParams.get('resetToken') || '';
  const verifiedParam = searchParams.get('verified');

  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'reset'>(
    resetTokenParam ? 'reset' : 'login'
  );
  const [error, setError] = useState('');
  const [info, setInfo] = useState(
    verifiedParam ? 'Email verified! You can now sign in.' : ''
  );
  const [verifyLink, setVerifyLink] = useState('');
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetToken, setResetToken] = useState(resetTokenParam);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [college, setCollege] = useState('GCETTS, Serampore');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('3rd Year');
  const [dpdpConsent, setDpdpConsent] = useState(false);

  useEffect(() => {
    if (resetTokenParam) {
      setResetToken(resetTokenParam);
      setMode('reset');
    }
  }, [resetTokenParam]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setVerifyLink('');
    setLoading(true);
    try {
      if (mode === 'forgot') {
        const res = await fetch('/api/auth/student/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Request failed');
          return;
        }
        setInfo(data.message);
        if (data.resetUrl) setVerifyLink(data.resetUrl);
        return;
      }

      if (mode === 'reset') {
        const res = await fetch('/api/auth/student/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: resetToken, newPassword }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Reset failed');
          return;
        }
        setInfo(data.message);
        setMode('login');
        return;
      }

      const endpoint = mode === 'login' ? '/api/auth/student/login' : '/api/auth/student/signup';
      const body =
        mode === 'login'
          ? { email, password }
          : { name, email, phone, college, department, year, password, dpdpConsent };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed');
        return;
      }
      if (mode === 'signup') {
        setInfo(data.message || 'Account created! Verify your email before signing in.');
        if (data.verifyUrl) setVerifyLink(data.verifyUrl);
        setMode('login');
        return;
      }
      router.push('/student');
      router.refresh();
    } catch {
      setError('Network error while contacting bunker auth');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-sans text-2xl font-bold text-ink">
          {mode === 'login'
            ? 'Student Bunker Login'
            : mode === 'signup'
              ? 'Student Enlistment'
              : mode === 'forgot'
                ? 'Forgot Password'
                : 'Reset Password'}
        </h1>
        <button
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login');
            setError('');
          }}
          className="font-mono text-xs uppercase text-glow hover:underline"
        >
          {mode === 'login' ? 'Create Account' : 'Back to Login'}
        </button>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded border border-red-500/50 bg-red-950/40 p-3 font-mono text-xs text-red-200">
          {error}
        </div>
      )}
      {info && (
        <div role="status" className="mb-4 space-y-2 rounded border border-glow/50 bg-bg p-3 font-mono text-xs text-glow">
          <p>{info}</p>
          {verifyLink && (
            <a href={verifyLink} className="block break-all underline">
              {verifyLink}
            </a>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'signup' && (
          <>
            <div>
              <label htmlFor="s-name" className="mb-1 block font-mono text-xs uppercase text-muted">
                Full Name
              </label>
              <input
                id="s-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="s-phone" className="mb-1 block font-mono text-xs uppercase text-muted">
                  Phone / WhatsApp
                </label>
                <input
                  id="s-phone"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="s-year" className="mb-1 block font-mono text-xs uppercase text-muted">
                  Year
                </label>
                <input
                  id="s-year"
                  required
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="s-college" className="mb-1 block font-mono text-xs uppercase text-muted">
                  College
                </label>
                <input
                  id="s-college"
                  required
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="s-dept" className="mb-1 block font-mono text-xs uppercase text-muted">
                  Department
                </label>
                <input
                  id="s-dept"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
                />
              </div>
            </div>
          </>
        )}

        {(mode === 'login' || mode === 'signup' || mode === 'forgot') && (
          <div>
            <label htmlFor="s-email" className="mb-1 block font-mono text-xs uppercase text-muted">
              Email Address
            </label>
            <input
              id="s-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
            />
          </div>
        )}

        {(mode === 'login' || mode === 'signup') && (
          <div>
            <label htmlFor="s-pass" className="mb-1 block font-mono text-xs uppercase text-muted">
              Password {mode === 'signup' && '(min 10 chars)'}
            </label>
            <input
              id="s-pass"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
            />
          </div>
        )}

        {mode === 'reset' && (
          <>
            <div>
              <label htmlFor="s-rtok" className="mb-1 block font-mono text-xs uppercase text-muted">
                Reset Token
              </label>
              <input
                id="s-rtok"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="w-full rounded border border-border bg-bg px-3 py-2 font-mono text-xs text-ink"
              />
            </div>
            <div>
              <label htmlFor="s-npass" className="mb-1 block font-mono text-xs uppercase text-muted">
                New Password (min 10 chars)
              </label>
              <input
                id="s-npass"
                type="password"
                required
                minLength={10}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
              />
            </div>
          </>
        )}

        {mode === 'signup' && (
          <label className="flex items-start gap-2.5 text-xs text-muted">
            <input
              type="checkbox"
              checked={dpdpConsent}
              onChange={(e) => setDpdpConsent(e.target.checked)}
              required
              className="mt-0.5 accent-[#22F08C]"
            />
            <span>
              I consent to GCETTS processing my registration data under the India DPDP Act 2023
              as described in the{' '}
              <Link href="/privacy" className="text-glow underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-glow py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#050A08] disabled:opacity-50"
        >
          {loading
            ? 'AUTHENTICATING...'
            : mode === 'login'
              ? 'ENTER STUDENT PORTAL'
              : mode === 'signup'
                ? 'REGISTER ACCOUNT'
                : mode === 'forgot'
                  ? 'SEND RESET LINK'
                  : 'UPDATE PASSWORD'}
        </button>

        {mode === 'login' && (
          <div className="text-right">
            <button
              type="button"
              onClick={() => setMode('forgot')}
              className="font-mono text-[11px] uppercase text-muted hover:text-glow"
            >
              Forgot password?
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
