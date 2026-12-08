'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, LogOut, QrCode, Settings } from 'lucide-react';

interface AdminGame {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  summary: string;
  details: string;
  venue: string | null;
  time: string | null;
  date: string | null;
  iconKey: string;
  sort: number;
  active: boolean;
  minTeamSize: number;
  maxTeamSize: number;
  entryFeePaise: number;
}

interface AdminPortalClientProps {
  userName: string;
  csrfToken: string;
  games: AdminGame[];
  settings: {
    college_address: string;
    copyright_holder: string;
    copyright_year: string;
    credit_text: string;
    credit_enabled: string;
    contact_email: string;
    contact_phone: string;
  };
  totalRegistrations: number;
}

export function AdminPortalClient({
  userName,
  csrfToken,
  games,
  settings,
  totalRegistrations,
}: AdminPortalClientProps) {
  const router = useRouter();
  const [ticketCode, setTicketCode] = useState('');
  const [checkinMsg, setCheckinMsg] = useState('');
  const [selectedGameId, setSelectedGameId] = useState(games[0]?.id || '');
  const selectedGame = games.find((g) => g.id === selectedGameId) || games[0];

  const [venue, setVenue] = useState(selectedGame?.venue || '');
  const [time, setTime] = useState(selectedGame?.time || '');
  const [date, setDate] = useState(selectedGame?.date || '');
  const [copyrightHolder, setCopyrightHolder] = useState(settings.copyright_holder);
  const [creditText, setCreditText] = useState(settings.credit_text);
  const [collegeAddress, setCollegeAddress] = useState(settings.college_address);
  const [statusMsg, setStatusMsg] = useState('');

  async function handleCheckin(e: React.FormEvent) {
    e.preventDefault();
    setCheckinMsg('');
    const res = await fetch('/api/admin/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
      body: JSON.stringify({ ticketCode }),
    });
    const data = await res.json();
    setCheckinMsg(
      res.ok
        ? `VERIFIED ML-DSA PASS: ${data.participant} (${data.game})`
        : `REJECTED: ${data.error}`
    );
  }

  async function handleSaveGameSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGame) return;
    const res = await fetch('/api/admin/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
      body: JSON.stringify({
        ...selectedGame,
        venue: venue || null,
        time: time || null,
        date: date || null,
      }),
    });
    const data = await res.json();
    setStatusMsg(res.ok ? `Updated schedule for ${selectedGame.name}` : data.error);
    if (res.ok) router.refresh();
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
      body: JSON.stringify({
        copyright_holder: copyrightHolder,
        credit_text: creditText,
        college_address: collegeAddress,
      }),
    });
    setStatusMsg(res.ok ? 'Footer & site settings updated.' : 'Failed to update settings');
    if (res.ok) router.refresh();
  }

  async function handleLogout() {
    await fetch('/api/auth/logout?portal=ADMIN', { method: 'POST' });
    router.push('/admin/login');
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-glow">
            // ADMIN COMMAND (MFA VERIFIED &bull; NO PAYOUT/ROLE ACCESS)
          </p>
          <h1 className="font-sans text-3xl font-bold text-ink">Admin Portal — {userName}</h1>
          <p className="font-mono text-xs text-muted">
            Active Games: {games.length} &bull; Total Registrations: {totalRegistrations}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded border border-border bg-card px-4 py-2 font-mono text-xs text-ink"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>

      {statusMsg && (
        <div role="status" className="rounded border border-glow/40 bg-card p-3 font-mono text-xs text-glow">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* QR Check-in */}
        <section className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-glow" />
            <h2 className="font-sans text-xl font-bold text-ink">ML-DSA QR Check-In</h2>
          </div>
          <form onSubmit={handleCheckin} className="space-y-3">
            <input
              required
              placeholder="AY27-..."
              value={ticketCode}
              onChange={(e) => setTicketCode(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 font-mono text-sm text-ink"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md bg-glow px-5 py-2 font-mono text-xs font-bold uppercase text-[#040c09]"
            >
              <CheckCircle2 className="h-4 w-4" /> Verify &amp; Check In
            </button>
          </form>
          {checkinMsg && <p className="font-mono text-xs text-silver-green">{checkinMsg}</p>}
        </section>

        {/* Game Schedule Editor */}
        <section className="rounded-xl border border-border bg-card p-6 space-y-4">
          <h2 className="font-sans text-xl font-bold text-ink">Edit Game Venue / Time / Date</h2>
          <form onSubmit={handleSaveGameSchedule} className="space-y-3">
            <select
              value={selectedGameId}
              onChange={(e) => {
                const g = games.find((item) => item.id === e.target.value);
                setSelectedGameId(e.target.value);
                setVenue(g?.venue || '');
                setTime(g?.time || '');
                setDate(g?.date || '');
              }}
              className="w-full rounded border border-border bg-bg px-3 py-2 text-sm text-ink"
            >
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                placeholder="Venue (blank = TBA)"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="rounded border border-border bg-bg px-3 py-2 text-xs text-ink"
              />
              <input
                placeholder="Time (blank = TBA)"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="rounded border border-border bg-bg px-3 py-2 text-xs text-ink"
              />
              <input
                placeholder="Date (blank = TBA)"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded border border-border bg-bg px-3 py-2 text-xs text-ink"
              />
            </div>
            <button
              type="submit"
              className="rounded-md border border-glow bg-glow/15 px-5 py-2 font-mono text-xs font-bold uppercase text-glow"
            >
              Save Game Details
            </button>
          </form>
        </section>
      </div>

      {/* Site & Footer Settings */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-glow" />
          <h2 className="font-sans text-xl font-bold text-ink">
            Footer, Address &amp; Copyright Settings
          </h2>
        </div>
        <form onSubmit={handleSaveSettings} className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase text-muted">
              Copyright Holder
            </label>
            <input
              value={copyrightHolder}
              onChange={(e) => setCopyrightHolder(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 text-xs text-ink"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase text-muted">
              Credit Text
            </label>
            <input
              value={creditText}
              onChange={(e) => setCreditText(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 text-xs text-ink"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase text-muted">
              College Address
            </label>
            <input
              value={collegeAddress}
              onChange={(e) => setCollegeAddress(e.target.value)}
              className="w-full rounded border border-border bg-bg px-3 py-2 text-xs text-ink"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="rounded-md bg-glow px-5 py-2 font-mono text-xs font-bold uppercase text-[#040c09]"
            >
              Update Site Settings
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
