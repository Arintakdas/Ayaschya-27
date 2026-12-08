'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, QrCode, Download, Trash2, LogOut } from 'lucide-react';
import { hybridEncryptMessage } from '@/lib/security/pq-crypto';

interface GameOption {
  id: string;
  name: string;
  slug: string;
  entryFeePaise: number;
}

interface RegistrationItem {
  id: string;
  ticketCode: string;
  paymentStatus: string;
  game: { name: string; slug: string };
}

interface StudentPortalClientProps {
  user: { id: string; name: string; email: string; emailVerified: Date | null };
  csrfToken: string;
  games: GameOption[];
  registrations: RegistrationItem[];
  organiserPublicKeyJson: string;
}

export function StudentPortalClient({
  user,
  csrfToken,
  games,
  registrations,
  organiserPublicKeyJson,
}: StudentPortalClientProps) {
  const router = useRouter();
  const [selectedGameId, setSelectedGameId] = useState(games[0]?.id || '');
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback('');
    try {
      const res = await fetch('/api/student/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({ gameId: selectedGameId }),
      });
      const data = await res.json();
      setFeedback(res.ok ? `Ticket issued: ${data.registration.ticketCode}` : data.error);
      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSendEncrypted(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback('');
    try {
      let pubBundle: { mlKemPublicKeyHex: string; x25519PublicKeyHex: string };
      if (!organiserPublicKeyJson) {
        setFeedback('Organiser E2E public key not configured yet in Master settings.');
        return;
      }
      pubBundle = JSON.parse(organiserPublicKeyJson);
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

  async function handleLogout() {
    await fetch('/api/auth/logout?portal=STUDENT', { method: 'POST' });
    router.push('/student/login');
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-glow">
            // STUDENT BUNKER PORTAL
          </p>
          <h1 className="font-sans text-3xl font-bold text-ink">Welcome, {user.name}</h1>
          <p className="font-mono text-xs text-muted">
            {user.email} &bull; {user.emailVerified ? 'Email Verified' : 'Pending Verification'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded border border-border bg-card px-4 py-2 font-mono text-xs text-ink hover:border-glow"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>

      {feedback && (
        <div role="status" className="rounded border border-glow/50 bg-card p-3 font-mono text-xs text-glow">
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Event Registration */}
        <section className="rounded-xl border border-border bg-card p-6 space-y-4">
          <h2 className="font-sans text-xl font-bold text-ink">Register for a Game</h2>
          <form onSubmit={handleRegister} className="space-y-4">
            <select
              value={selectedGameId}
              onChange={(e) => setSelectedGameId(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
            >
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.entryFeePaise === 0 ? 'FREE' : `INR ${(g.entryFeePaise / 100).toFixed(2)}`})
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={busy}
              className="rounded-md bg-glow px-5 py-2.5 font-mono text-xs font-bold uppercase text-[#040c09]"
            >
              Issue ML-DSA Signed Pass
            </button>
          </form>

          <div className="pt-4 border-t border-border space-y-2">
            <h3 className="font-mono text-xs uppercase text-glow">Your QR Passes</h3>
            {registrations.length === 0 ? (
              <p className="text-xs text-muted">No active registrations yet.</p>
            ) : (
              registrations.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded border border-border bg-bg p-3 text-xs">
                  <div>
                    <p className="font-bold text-ink">{r.game.name}</p>
                    <p className="font-mono text-glow">{r.ticketCode}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 font-mono text-[10px]">
                    <QrCode className="h-3.5 w-3.5 text-glow" /> {r.paymentStatus}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* E2E Encrypted Messages */}
        <section className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-glow" />
            <h2 className="font-sans text-xl font-bold text-ink">
              E2E Encrypted Message to Organisers
            </h2>
          </div>
          <p className="text-xs text-muted">
            Encrypted in your browser using hybrid ML-KEM-768 + X25519 + AES-256-GCM.
            Server stores ciphertext only; admins cannot search or recover E2E data.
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
              rows={4}
              placeholder="Message or document reference..."
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-md border border-glow bg-glow/15 px-5 py-2.5 font-mono text-xs font-bold uppercase text-glow"
            >
              Encrypt &amp; Dispatch
            </button>
          </form>
        </section>
      </div>

      {/* DPDP Act Rights */}
      <section className="rounded-xl border border-border bg-card p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-sans text-lg font-bold text-ink">India DPDP Act Data Controls</h2>
          <p className="text-xs text-muted">Export your personal data or request permanent erasure.</p>
        </div>
        <div className="flex gap-3">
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
  );
}
