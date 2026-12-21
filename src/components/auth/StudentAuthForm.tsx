'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';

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
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetToken, setResetToken] = useState(resetTokenParam);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [college, setCollege] = useState('GCETTS, Serampore');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('');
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
          body: JSON.stringify({ email, phone, newPassword }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data) {
          setError(data?.error || 'Could not update password. Please verify your email and phone number.');
          return;
        }
        setInfo(data.message);
        setPassword('');
        setNewPassword('');
        setMode('login');
        return;
      }

      if (mode === 'reset') {
        const res = await fetch('/api/auth/student/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: resetToken, newPassword }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data) {
          setError(data?.error || 'Reset request timed out. Please try again.');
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
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        setError(
          data?.error ||
            (res.status >= 500
              ? 'Server took too long to respond. Please try signing in—your account may already be created.'
              : 'Authentication failed')
        );
        return;
      }
      if (mode === 'signup') {
        setInfo(
          data.studentId
            ? `Enlisted as ${data.studentId}. Entering Student Portal...`
            : 'Account created! Entering Student Portal...'
        );
        window.location.assign('/student');
        return;
      }
      setInfo(
        data.name
          ? `Welcome back, ${data.name}. Entering Student Portal...`
          : 'Authenticated! Entering Student Portal...'
      );
      window.location.assign('/student');
    } catch {
      setError('Network error while contacting bunker auth');
    } finally {
      setLoading(false);
    }
  }

  const inputCls =
    'w-full rounded-lg border border-[rgba(34,240,140,0.2)] bg-[#050A08]/60 px-3.5 py-2.5 text-sm text-[#F2F7F4] placeholder:text-[#98ABA2]/60 backdrop-blur-sm focus:border-[#22F08C] focus:outline-none';

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-sans text-2xl font-bold text-ink">
          {mode === 'login'
            ? 'Student Bunker Login'
            : mode === 'signup'
              ? 'Student Enlistment'
              : mode === 'forgot'
                ? 'Forgot Password'
                : 'Reset Password'}
        </h1>
      </div>

      {(mode === 'login' || mode === 'signup') && (
        <div
          role="tablist"
          aria-label="Student authentication mode"
          className="mb-5 grid grid-cols-2 rounded-lg border border-[rgba(34,240,140,0.22)] bg-[#050A08]/80 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => {
              setMode('login');
              setError('');
              setInfo('');
            }}
            className={`rounded-md py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
              mode === 'login'
                ? 'bg-[#22F08C] text-[#050A08]'
                : 'text-[#98ABA2] hover:text-[#F2F7F4]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => {
              setMode('signup');
              setError('');
              setInfo('');
            }}
            className={`rounded-md py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
              mode === 'signup'
                ? 'bg-[#22F08C] text-[#050A08]'
                : 'text-[#98ABA2] hover:text-[#F2F7F4]'
            }`}
          >
            Register
          </button>
        </div>
      )}

      {(mode === 'forgot' || mode === 'reset') && (
        <div className="mb-4">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setInfo('');
            }}
            className="font-mono text-xs uppercase text-glow hover:underline"
          >
            ← Back to Sign In
          </button>
        </div>
      )}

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
                autoComplete="name"
                placeholder="e.g. Anushka Saha"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputCls}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="s-phone" className="mb-1 block font-mono text-xs uppercase text-muted">
                  Phone / WhatsApp
                </label>
                <input
                  id="s-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="s-year" className="mb-1 block font-mono text-xs uppercase text-muted">
                  Year
                </label>
                <select
                  id="s-year"
                  required
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className={inputCls}
                >
                  <option value="" disabled>
                    Select Year
                  </option>
                  <option value="1st">1st</option>
                  <option value="2nd">2nd</option>
                  <option value="3rd">3rd</option>
                  <option value="4th">4th</option>
                </select>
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
                  autoComplete="organization"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="s-dept" className="mb-1 block font-mono text-xs uppercase text-muted">
                  Department
                </label>
                <select
                  id="s-dept"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className={inputCls}
                >
                  <option value="" disabled>
                    Select Department
                  </option>
                  <option value="CSE">CSE</option>
                  <option value="IT">IT</option>
                  <option value="TT">TT</option>
                  <option value="APM">APM</option>
                </select>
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
              autoComplete="email"
              placeholder="you@college.edu.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </div>
        )}

        {(mode === 'login' || mode === 'signup') && (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="s-pass" className="block font-mono text-xs uppercase text-muted">
                Password {mode === 'signup' && '(min 10 chars)'}
              </label>
              {mode === 'signup' && (
                <span
                  className={`font-mono text-[11px] ${
                    password.length >= 10 ? 'text-[#22F08C]' : 'text-[#98ABA2]'
                  }`}
                >
                  {password.length}/10+
                </span>
              )}
            </div>
            <div className="relative">
              <input
                id="s-pass"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={mode === 'signup' ? 10 : 8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputCls} pr-10`}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#98ABA2] hover:text-[#22F08C]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        )}

        {mode === 'forgot' && (
          <>
            <div>
              <label htmlFor="s-fphone" className="mb-1 block font-mono text-xs uppercase text-muted">
                Registered Phone Number
              </label>
              <input
                id="s-fphone"
                required
                type="tel"
                autoComplete="tel"
                placeholder="10-digit registered mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="s-fnpass" className="mb-1 block font-mono text-xs uppercase text-muted">
                New Password (min 10 chars)
              </label>
              <div className="relative">
                <input
                  id="s-fnpass"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  minLength={10}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={`${inputCls} pr-10`}
                />
                <button
                  type="button"
                  aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#98ABA2] hover:text-[#22F08C]"
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1 font-mono text-[10px] text-muted">
                No email link needed. If you forgot your phone number too, ask the Admin desk to reset it.
              </p>
            </div>
          </>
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
                className={`${inputCls} font-mono text-xs`}
              />
            </div>
            <div>
              <label htmlFor="s-npass" className="mb-1 block font-mono text-xs uppercase text-muted">
                New Password (min 10 chars)
              </label>
              <div className="relative">
                <input
                  id="s-npass"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  minLength={10}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={`${inputCls} pr-10`}
                />
                <button
                  type="button"
                  aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#98ABA2] hover:text-[#22F08C]"
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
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
                  ? 'RESET PASSWORD NOW'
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
