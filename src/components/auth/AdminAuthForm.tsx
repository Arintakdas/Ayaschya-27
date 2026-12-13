'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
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
  Unlock,
  User,
} from 'lucide-react';

interface DefaultAccountSeed {
  name: string;
  role: 'superadmin' | 'admin';
  password: string;
  passkey: string;
}

interface AdminAuthFormProps {
  defaultAccounts?: DefaultAccountSeed[];
}

export function AdminAuthForm({ defaultAccounts = [] }: AdminAuthFormProps) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [passkey, setPasskey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasskey, setShowPasskey] = useState(false);
  const [showDefaults, setShowDefaults] = useState(false);

  const [granted, setGranted] = useState<{ role: 'superadmin' | 'admin'; fullName: string } | null>(null);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function applyDefaultAccount(acc: DefaultAccountSeed) {
    setName(acc.name);
    setPassword(acc.password);
    setPasskey(acc.passkey);
    setError('');
    setInfo(`Filled default ${acc.role === 'superadmin' ? 'Super Admin' : 'Normal Admin'} credentials.`);
  }

  async function handleSubmit(e: React.FormEvent) {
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
        setError(data.error || 'Admin sign-in failed');
        return;
      }

      setGranted({ role: data.role, fullName: data.fullName || name });
      setTimeout(() => {
        router.push(data.redirectTo || '/admin');
        router.refresh();
      }, 550);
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
          <strong className="text-[#F2F7F4]">Normal Admin</strong> using your Name, Password, and Passkey.
        </p>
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

      <form onSubmit={handleSubmit} className="space-y-4">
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
          <span>{loading ? 'Unlocking Bunker...' : 'Sign In to Admin Bunker'}</span>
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
    </div>
  );
}
