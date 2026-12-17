'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Camera, Check, Download, Lock, LogOut, Receipt, Trash2, User } from 'lucide-react';
import { hybridEncryptMessage } from '@/lib/security/pq-crypto';

interface GameOption {
  id: string;
  name: string;
  slug: string;
  summary: string;
  date: string | null;
  time: string | null;
  entryFeePaise: number;
}

interface RegistrationItem {
  id: string;
  gameId: string;
  ticketCode: string;
  paymentStatus: string;
  amountPaise: number;
  game: { name: string; slug: string };
}

interface PaymentInfo {
  id: string;
  amountPaise: number;
  method: string | null;
  status: 'PENDING' | 'PAID';
  receiptNo: string | null;
  confirmedAt: string | null;
}

interface StudentPortalClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    emailVerified: string | null;
    avatarUrl?: string | null;
  };
  csrfToken: string;
  games: GameOption[];
  registrations: RegistrationItem[];
  payment: PaymentInfo | null;
  organiserPublicKeyJson: string;
}

export function StudentPortalClient({
  user,
  csrfToken,
  games,
  registrations,
  payment,
  organiserPublicKeyJson,
}: StudentPortalClientProps) {
  const router = useRouter();
  const isPaid = payment?.status === 'PAID';

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    registrations.map((r) => r.gameId)
  );
  const [step, setStep] = useState<'choose' | 'summary'>(() =>
    registrations.length > 0 ? 'summary' : 'choose'
  );
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl ?? null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const statusLabel = isPaid
    ? 'Paid'
    : registrations.length > 0
      ? 'Pending payment'
      : 'Interested';

  function toggleGame(gameId: string) {
    if (isPaid) return;
    setSelectedIds((prev) =>
      prev.includes(gameId) ? prev.filter((id) => id !== gameId) : [...prev, gameId]
    );
  }

  async function handleSaveSelection() {
    if (selectedIds.length < 8) {
      setFeedback(`Select at least 8 games to proceed (${selectedIds.length}/8 selected).`);
      return;
    }
    setBusy(true);
    setFeedback('');
    try {
      const res = await fetch('/api/student/selection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({ gameIds: selectedIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || 'Could not save selection');
        return;
      }
      setFeedback('Selection saved. Status: Pending payment.');
      setStep('summary');
      router.refresh();
    } catch {
      setFeedback('Connection interrupted while saving. Refreshing status...');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSendEncrypted(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback('');
    try {
      if (!organiserPublicKeyJson) {
        setFeedback('Organiser E2E public key not configured yet in Master settings.');
        return;
      }
      const pubBundle = JSON.parse(organiserPublicKeyJson);
      const encrypted = await hybridEncryptMessage(pubBundle, msgSubject, msgBody);
      const res = await fetch('/api/student/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({ recipientRole: 'ADMIN', ...encrypted }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback('E2E encrypted message dispatched (ML-KEM-768 + X25519 + AES-256-GCM).');
        setMsgSubject('');
        setMsgBody('');
      } else {
        setFeedback(data.error || 'Failed to send encrypted message');
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Encryption error');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteAccount() {
    if (!confirm('DPDP Act Erasure: Permanently anonymize and delete your account?')) return;
    await fetch('/api/student/dpdp/delete', {
      method: 'POST',
      headers: { 'x-csrf-token': csrfToken },
    });
    router.push('/');
  }

  async function compressAvatar(file: File): Promise<string> {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read image'));
      reader.readAsDataURL(file);
    });
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Invalid image file'));
      image.src = dataUrl;
    });

    const size = 160;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');

    const minSide = Math.min(img.width, img.height);
    const sx = (img.width - minSide) / 2;
    const sy = (img.height - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

    let compressed = canvas.toDataURL('image/jpeg', 0.78);
    if (compressed.length > 42_000) {
      compressed = canvas.toDataURL('image/jpeg', 0.55);
    }
    return compressed;
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback('Please choose a PNG, JPEG, or WebP image.');
      return;
    }
    setAvatarBusy(true);
    setFeedback('');
    try {
      const compressed = await compressAvatar(file);
      const res = await fetch('/api/student/avatar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({ avatarDataUrl: compressed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || 'Could not update profile picture');
        return;
      }
      setAvatarUrl(data.avatarUrl);
      setFeedback('Profile picture saved.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to upload profile picture');
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleRemoveAvatar() {
    setAvatarBusy(true);
    setFeedback('');
    try {
      const res = await fetch('/api/student/avatar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({ avatarDataUrl: null }),
      });
      if (res.ok) {
        setAvatarUrl(null);
        setFeedback('Profile picture removed.');
      }
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout?portal=STUDENT', { method: 'POST' });
    router.push('/student/login');
  }

  const serverSummaryTotalPaise = registrations.reduce((s, r) => s + r.amountPaise, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-4">
          <div className="relative flex flex-col items-center gap-1.5">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-glow/50 bg-card text-glow">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={`${user.name} profile`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-7 w-7" />
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              aria-label="Upload profile picture"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-0.5 font-mono text-[10px] uppercase text-muted hover:border-glow hover:text-glow disabled:opacity-50"
              >
                <Camera className="h-3 w-3" />
                {avatarBusy ? 'Saving...' : avatarUrl ? 'Change' : 'Upload'}
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  disabled={avatarBusy}
                  onClick={handleRemoveAvatar}
                  aria-label="Remove profile picture"
                  className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-red-300 hover:border-red-400 disabled:opacity-50"
                >
                  ×
                </button>
              )}
            </div>
          </div>
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-glow">
              STUDENT BUNKER PORTAL
            </p>
            <h1 className="font-sans text-3xl font-bold text-ink">Welcome, {user.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-xs text-muted">
              <span>{user.email}</span>
              <span className="rounded border border-glow/40 bg-bg px-2.5 py-0.5 text-glow">
                STATUS: {statusLabel.toUpperCase()}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded border border-border bg-card px-4 py-2 font-mono text-xs text-ink hover:border-glow"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded border border-border bg-card px-4 py-2 font-mono text-xs text-ink hover:border-glow"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {feedback && (
        <div role="status" className="rounded border border-glow/50 bg-card p-3 font-mono text-xs text-glow">
          {feedback}
        </div>
      )}

      {/* Step 1: Choose your games */}
      {step === 'choose' && !isPaid && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-sans text-2xl font-bold text-ink">Choose your games</h2>
              <p className="text-sm text-muted">
                Toggle Interested on at least 8 events ({selectedIds.length}/8 minimum), then click Next to lock in your summary. Only Admin can reduce games later at the desk.
              </p>
            </div>
            <button
              type="button"
              disabled={busy || selectedIds.length < 8}
              onClick={handleSaveSelection}
              className="rounded-lg bg-glow px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#050A08] disabled:opacity-50"
            >
              {busy
                ? 'SAVING...'
                : selectedIds.length < 8
                  ? `Select ${8 - selectedIds.length} more (${selectedIds.length}/8)`
                  : `Next (${selectedIds.length} Selected)`}
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((g) => {
              const interested = selectedIds.includes(g.id);
              return (
                <div
                  key={g.id}
                  className={`flex flex-col justify-between rounded-[14px] border p-5 transition-colors ${
                    interested
                      ? 'border-glow bg-card'
                      : 'border-border bg-card/70 hover:border-glow/40'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-sans text-lg font-bold text-ink">{g.name}</h3>
                      <span className="font-mono text-xs font-bold text-glow">
                        INR {(g.entryFeePaise / 100).toFixed(0)}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-muted">{g.summary}</p>
                    <p className="mt-2 font-mono text-[11px] text-silver-green">
                      {g.date || 'TBA'} &bull; {g.time || 'TBA'}
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-pressed={interested}
                    onClick={() => toggleGame(g.id)}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border py-2 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
                      interested
                        ? 'border-glow bg-glow text-[#050A08]'
                        : 'border-border bg-bg text-ink hover:border-glow'
                    }`}
                  >
                    {interested && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    {interested ? 'Interested' : 'Mark Interested'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Step 2: Summary & QR Ticket */}
      {(step === 'summary' || isPaid) && (
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-[14px] border border-border bg-card p-6 lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-sans text-xl font-bold text-ink">
                {isPaid ? 'Confirmed Registration & Passes' : 'Registration Summary'}
              </h2>
              {!isPaid && (
                <button
                  type="button"
                  onClick={() => setStep('choose')}
                  className="rounded border border-glow/40 px-3 py-1.5 font-mono text-xs uppercase text-glow hover:bg-glow hover:text-[#050A08]"
                >
                  Edit Selection
                </button>
              )}
            </div>

            <div className="divide-y divide-border">
              {registrations.map((r) => (
                <div key={r.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-semibold text-ink">{r.game.name}</p>
                    <p className="font-mono text-xs text-muted">{r.ticketCode}</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-silver-green">
                    INR {(r.amountPaise / 100).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4 font-mono">
              <span className="text-xs uppercase text-muted">
                Total ({statusLabel})
              </span>
              <span className="text-lg font-bold text-glow">
                INR {((payment?.amountPaise ?? serverSummaryTotalPaise) / 100).toFixed(2)}
              </span>
            </div>

            {!isPaid && (
              <p className="rounded border border-border bg-bg p-3 font-mono text-xs text-muted">
                Pay Cash or Online QR at the GCETTS registration desk. Your selection remains editable until payment is confirmed.
              </p>
            )}
          </div>

          <div className="rounded-[14px] border border-border bg-card p-6 lg:col-span-5 flex flex-col items-center justify-center text-center space-y-3">
            <Receipt className="h-6 w-6 text-glow" />
            <h3 className="font-sans text-lg font-bold text-ink">
              {isPaid ? 'Desk Bill Receipt' : 'Admin Desk Payment'}
            </h3>
            {isPaid ? (
              <div className="w-full space-y-2 rounded-lg border border-glow/40 bg-bg p-4 text-left font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">Receipt No</span>
                  <span className="font-bold text-glow">{payment?.receiptNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Method</span>
                  <span className="text-ink">{payment?.method}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Total Paid</span>
                  <span className="font-bold text-glow">
                    INR {((payment?.amountPaise ?? serverSummaryTotalPaise) / 100).toFixed(2)}
                  </span>
                </div>
                <p className="pt-2 text-[11px] text-muted">
                  Payment confirmed at the GCETTS Admin Desk. Show your Student ID or Receipt No at check-in.
                </p>
              </div>
            ) : (
              <p className="text-xs text-muted">
                Visit the GCETTS Admin Desk (in front of the help desk) to pay by Cash or scan the Admin&apos;s UPI QR code.
              </p>
            )}
          </div>
        </section>
      )}

      {/* E2E Encrypted Messages + DPDP */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[14px] border border-border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-glow" />
            <h2 className="font-sans text-xl font-bold text-ink">
              E2E Encrypted Message to Organisers
            </h2>
          </div>
          <p className="text-xs text-muted">
            Encrypted in your browser using hybrid ML-KEM-768 + X25519 + AES-256-GCM.
            Server stores ciphertext only.
          </p>
          <form onSubmit={handleSendEncrypted} className="space-y-3">
            <input
              required
              placeholder="Encrypted subject"
              value={msgSubject}
              onChange={(e) => setMsgSubject(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
            />
            <textarea
              required
              rows={3}
              placeholder="Message..."
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-md border border-glow bg-glow/15 px-5 py-2 font-mono text-xs font-bold uppercase text-glow"
            >
              Encrypt &amp; Dispatch
            </button>
          </form>
        </section>

        <section className="rounded-[14px] border border-border bg-card p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-sans text-lg font-bold text-ink">India DPDP Act Data Controls</h2>
            <p className="mt-1 text-xs text-muted">
              Export your personal data or request permanent erasure.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="/api/student/dpdp/export"
              className="inline-flex items-center gap-1.5 rounded border border-border bg-bg px-4 py-2 font-mono text-xs text-ink hover:border-glow"
            >
              <Download className="h-3.5 w-3.5 text-glow" /> Export JSON
            </a>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-1.5 rounded border border-red-500/40 bg-red-950/30 px-4 py-2 font-mono text-xs text-red-200"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Account
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
