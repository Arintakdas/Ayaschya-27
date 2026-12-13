'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Shield,
  ShieldCheck,
  Sparkles,
  Unlock,
  User,
} from 'lucide-react';

interface AdminChallenge {
  challengeToken: string;
  maskedEmail: string;
  role: 'superadmin' | 'admin';
  expiresInSeconds: number;
  resendCooldownSeconds: number;
  devOtpPreview?: string;
}

interface DefaultAccountSeed {
  name: string;
  role: 'superadmin' | 'admin';
  password: string;
  passkey: string;
}

interface AdminAuthFormProps {
  defaultAccounts?: DefaultAccountSeed[];
}

function formatCountdown(seconds: number) {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function CountdownRing({ remaining, total }: { remaining: number; total: number }) {
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const progress = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="flex items-center gap-2 font-mono text-xs text-[#F2F7F4]" title="Passcode time remaining">
      <svg width="38" height="38" viewBox="0 0 38 38" className="-rotate-90">
        <circle cx="19" cy="19" r={radius} fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth="3" />
        <circle
          cx="19"
          cy="19"
          r={radius}
          fill="none"
          stroke="#22F08C"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.9s linear' }}
        />
      </svg>
      <span>{formatCountdown(remaining)}</span>
    </div>
  );
}

function SegmentedOtpInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  function updateAt(index: number, char: string) {
    const next = digits.slice();
    next[index] = char;
    onChange(next.join(''));
  }

  function handleChange(index: number, e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) {
      updateAt(index, '');
      return;
    }
    if (raw.length > 1) {
      const merged = raw.slice(0, 6);
      onChange(merged);
      inputsRef.current[Math.min(merged.length, 5)]?.focus();
      return;
    }
    updateAt(index, raw);
    if (index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        updateAt(index - 1, '');
        inputsRef.current[index - 1]?.focus();
      } else {
        updateAt(index, '');
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLDivElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted) {
      onChange(pasted);
      inputsRef.current[Math.min(pasted.length, 5)]?.focus();
    }
  }

  return (
    <div className="grid grid-cols-6 gap-2.5" onPaste={handlePaste} role="group" aria-label="6-digit email passcode">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          aria-label={`Digit ${index + 1}`}
          className={`h-12 sm:h-14 w-full rounded-xl border bg-[#050A08]/85 text-center font-mono text-xl font-bold text-[#F2F7F4] transition-all focus:border-[#22F08C] focus:outline-none focus:ring-2 focus:ring-[#22F08C]/25 ${
            digit ? 'border-[#22F08C]/70 shadow-[0_0_12px_rgba(34,240,140,0.16)]' : 'border-[rgba(34,240,140,0.28)]'
          }`}
        />
      ))}
    </div>
  );
}

export function AdminAuthForm({ defaultAccounts = [] }: AdminAuthFormProps) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [passkey, setPasskey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasskey, setShowPasskey] = useState(false);
  const [showDefaults, setShowDefaults] = useState(false);

  const [challenge, setChallenge] = useState<AdminChallenge | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [expiryTotal, setExpiryTotal] = useState(300);
  const [expiryRemaining, setExpiryRemaining] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [granted, setGranted] = useState<{ role: 'superadmin' | 'admin'; fullName: string } | null>(null);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!challenge) return undefined;
    const timer = setInterval(() => {
      setExpiryRemaining((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [challenge]);

  function applyDefaultAccount(acc: DefaultAccountSeed) {
    setName(acc.name);
    setPassword(acc.password);
    setPasskey(acc.passkey);
    setError('');
    setInfo(`Filled default ${acc.role === 'superadmin' ? 'Super Admin' : 'Normal Admin'} credentials.`);
  }

  async function handleStep1Submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), password, passkey: passkey.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Admin verification failed');
        return;
      }
      const total = data.expiresInSeconds ?? 300;
      setChallenge(data);
      setOtpCode('');
      setExpiryTotal(total);
      setExpiryRemaining(total);
      setResendCooldown(data.resendCooldownSeconds ?? 30);
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!challenge) return;
    if (otpCode.length !== 6) {
      setError('Please enter all 6 digits of your email passcode.');
      return;
    }

    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/admin/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeToken: challenge.challengeToken,
          code: otpCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid 6-digit passcode');
        return;
      }

      setGranted({ role: data.role, fullName: data.fullName || name });
      setTimeout(() => {
        router.push(data.redirectTo || '/admin');
        router.refresh();
      }, 650);
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    if (!challenge || resendCooldown > 0) return;
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/admin/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeToken: challenge.challengeToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not resend passcode');
        return;
      }
      const total = data.expiresInSeconds ?? 300;
      setChallenge(data);
      setOtpCode('');
      setExpiryTotal(total);
      setExpiryRemaining(total);
      setResendCooldown(data.resendCooldownSeconds ?? 30);
      setInfo(data.message || 'New 6-digit passcode sent.');
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  if (granted) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-2xl border border-[#22F08C]/50 bg-[#22F08C]/15 text-[#22F08C] shadow-[0_0_28px_rgba(34,240,140,0.3)]">
          <Unlock className="h-8 w-8" />
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-bold uppercase ${
            granted.role === 'superadmin'
              ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
              : 'border-[#22F08C]/40 bg-[#22F08C]/15 text-[#22F08C]'
          }`}
        >
          {granted.role === 'superadmin' ? <Crown className="h-3.5 w-3.5" /> : <Shield className="h-3.5 w-3.5" />}
          {granted.role === 'superadmin' ? 'Super Admin Clearance' : 'Normal Admin Clearance'}
        </span>
        <h2 className="font-sans text-2xl font-bold text-[#F2F7F4]">Access Granted</h2>
        <p className="text-sm text-[#98ABA2]">Welcome back, {granted.fullName}. Unlocking bunker...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl border border-[#22F08C]/40 bg-[#0a1913] text-[#22F08C]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#22F08C]">
              AYASCHYA 27 {'//'} GCETTS TEXAVISION 2K27
            </p>
            <h1 className="font-sans text-2xl font-bold tracking-tight text-[#F2F7F4]">
              Admin Bunker Sign In
            </h1>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-[#98ABA2]">
          Sign in as a <strong className="text-[#F2F7F4]">Super Admin</strong> or{' '}
          <strong className="text-[#F2F7F4]">Normal Admin</strong> using your Name, Password, and Passkey,
          then verify with a 6-digit email passcode.
        </p>
      </div>

      {/* 2-Step Progress Rail */}
      <div className="flex items-center gap-2.5 rounded-xl border border-[rgba(34,240,140,0.2)] bg-[#050A08]/80 px-3 py-2.5">
        <div
          className={`flex items-center gap-1.5 text-xs font-semibold ${
            !challenge ? 'text-[#F2F7F4]' : 'text-[#22F08C]'
          }`}
        >
          <span
            className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
              !challenge ? 'bg-[#22F08C] text-[#050A08]' : 'bg-[#22F08C]/15 text-[#22F08C]'
            }`}
          >
            01
          </span>
          <span>Name, Password &amp; Passkey</span>
        </div>
        <div
          className={`h-0.5 flex-1 rounded ${
            challenge ? 'bg-gradient-to-r from-[#22F08C] to-cyan-400' : 'bg-[rgba(34,240,140,0.18)]'
          }`}
        />
        <div
          className={`flex items-center gap-1.5 text-xs font-semibold ${
            challenge ? 'text-[#F2F7F4]' : 'text-[#98ABA2]'
          }`}
        >
          <span
            className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
              challenge ? 'bg-[#22F08C] text-[#050A08]' : 'bg-[rgba(34,240,140,0.12)] text-[#98ABA2]'
            }`}
          >
            02
          </span>
          <span>6-Digit Email Code</span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-500/45 bg-red-950/40 p-3 font-mono text-xs text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {info && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[#22F08C]/40 bg-[#22F08C]/10 p-3 font-mono text-xs text-[#22F08C]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{info}</span>
        </div>
      )}

      {!challenge ? (
        <>
          <form onSubmit={handleStep1Submit} className="space-y-4">
            <div>
              <label htmlFor="bunker-name" className="mb-1.5 block text-xs font-semibold text-[#C2D4CA]">
                Admin Name
              </label>
              <div className="relative flex items-center">
                <User className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#98ABA2]" />
                <input
                  id="bunker-name"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="Super Admin or Normal Admin"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[rgba(34,240,140,0.22)] bg-[#050A08]/80 py-2.5 pr-4 pl-10 text-sm text-[#F2F7F4] placeholder:text-[#98ABA2]/60 focus:border-[#22F08C] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="bunker-pass" className="mb-1.5 block text-xs font-semibold text-[#C2D4CA]">
                Password
              </label>
              <div className="relative flex items-center">
                <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#98ABA2]" />
                <input
                  id="bunker-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[rgba(34,240,140,0.22)] bg-[#050A08]/80 py-2.5 pr-10 pl-10 text-sm text-[#F2F7F4] placeholder:text-[#98ABA2]/60 focus:border-[#22F08C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 text-[#98ABA2] hover:text-[#F2F7F4]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="bunker-key" className="mb-1.5 block text-xs font-semibold text-[#C2D4CA]">
                Passkey
              </label>
              <div className="relative flex items-center">
                <KeyRound className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#98ABA2]" />
                <input
                  id="bunker-key"
                  type={showPasskey ? 'text' : 'password'}
                  required
                  autoComplete="off"
                  placeholder="Enter your Super Admin or Normal Admin passkey"
                  value={passkey}
                  onChange={(e) => setPasskey(e.target.value)}
                  className="w-full rounded-xl border border-[rgba(34,240,140,0.22)] bg-[#050A08]/80 py-2.5 pr-10 pl-10 text-sm text-[#F2F7F4] placeholder:text-[#98ABA2]/60 focus:border-[#22F08C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPasskey((v) => !v)}
                  aria-label={showPasskey ? 'Hide passkey' : 'Show passkey'}
                  className="absolute right-3 text-[#98ABA2] hover:text-[#F2F7F4]"
                >
                  {showPasskey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#22F08C] py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#050A08] shadow-[0_0_24px_rgba(34,240,140,0.3)] transition-all hover:bg-[#38f59a] disabled:opacity-50"
            >
              <span>{loading ? 'Verifying Credentials...' : 'Continue to 6-Digit Email Code'}</span>
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          {defaultAccounts.length > 0 && (
            <div className="border-t border-[rgba(34,240,140,0.16)] pt-3">
              <button
                type="button"
                onClick={() => setShowDefaults((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-semibold text-[#98ABA2] hover:text-[#22F08C]"
              >
                <span>Default Seeded Accounts</span>
                {showDefaults ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>

              {showDefaults && (
                <div className="mt-2.5 space-y-2">
                  {defaultAccounts.map((acc) => (
                    <div
                      key={acc.role}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[rgba(34,240,140,0.18)] bg-[#050A08]/80 p-3"
                    >
                      <div className="space-y-1">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            acc.role === 'superadmin'
                              ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                              : 'border-[#22F08C]/40 bg-[#22F08C]/15 text-[#22F08C]'
                          }`}
                        >
                          {acc.role === 'superadmin' ? <Crown className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
                          {acc.role === 'superadmin' ? 'Super Admin' : 'Normal Admin'}
                        </span>
                        <div className="flex flex-wrap gap-2 font-mono text-[11px] text-[#98ABA2]">
                          <span>Name: {acc.name}</span>
                          <span>Pass: {acc.password}</span>
                          <span>Key: {acc.passkey}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => applyDefaultAccount(acc)}
                        className="rounded-lg border border-[rgba(34,240,140,0.35)] bg-[#22F08C]/10 px-2.5 py-1 font-mono text-xs font-bold text-[#22F08C] hover:bg-[#22F08C] hover:text-[#050A08]"
                      >
                        Use
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setChallenge(null);
                setOtpCode('');
                setError('');
                setInfo('');
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#98ABA2] hover:text-[#22F08C]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>

            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase ${
                challenge.role === 'superadmin'
                  ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                  : 'border-[#22F08C]/40 bg-[#22F08C]/15 text-[#22F08C]'
              }`}
            >
              {challenge.role === 'superadmin' ? <Crown className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
              {challenge.role === 'superadmin' ? 'Super Admin' : 'Normal Admin'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-sans text-lg font-bold text-[#F2F7F4]">Enter 6-Digit Passcode</h2>
              <p className="text-xs text-[#98ABA2]">
                Sent to <strong className="text-[#F2F7F4]">{challenge.maskedEmail}</strong>
              </p>
            </div>
            <CountdownRing remaining={expiryRemaining} total={expiryTotal} />
          </div>

          {challenge.devOtpPreview && (
            <div className="rounded-xl border border-dashed border-[#22F08C]/45 bg-[#22F08C]/10 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#22F08C]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Dev Email Preview (No Mail Provider Configured)</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <code className="font-mono text-lg font-bold tracking-[0.28em] text-[#F2F7F4]">
                  {challenge.devOtpPreview}
                </code>
                <button
                  type="button"
                  onClick={() => setOtpCode(challenge.devOtpPreview || '')}
                  className="rounded-lg border border-[#22F08C]/40 bg-[#050A08] px-2.5 py-1 font-mono text-xs font-bold text-[#22F08C] hover:bg-[#22F08C] hover:text-[#050A08]"
                >
                  Auto-Fill
                </button>
              </div>
            </div>
          )}

          <SegmentedOtpInput
            value={otpCode}
            onChange={setOtpCode}
            disabled={loading || expiryRemaining === 0}
          />

          <button
            type="submit"
            disabled={loading || otpCode.length !== 6 || expiryRemaining === 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#22F08C] py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#050A08] shadow-[0_0_24px_rgba(34,240,140,0.3)] transition-all hover:bg-[#38f59a] disabled:opacity-50"
          >
            <span>{loading ? 'Unlocking Vault...' : 'Verify Passcode & Sign In'}</span>
            {!loading && <Unlock className="h-4 w-4" />}
          </button>

          <div className="flex items-center justify-between text-xs text-[#98ABA2]">
            <span>Didn&apos;t receive the code?</span>
            <button
              type="button"
              disabled={loading || resendCooldown > 0}
              onClick={handleResendOtp}
              className="font-semibold text-[#22F08C] disabled:text-[#98ABA2]"
            >
              {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend 6-Digit Code'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
