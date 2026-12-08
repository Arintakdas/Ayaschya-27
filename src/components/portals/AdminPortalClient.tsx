'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Download,
  LogOut,
  Mail,
  QrCode,
  Search,
  Settings,
} from 'lucide-react';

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

export interface AdminStudentRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  year: string;
  status: 'INTERESTED' | 'PENDING' | 'PAID';
  method: 'CASH' | 'ONLINE' | null;
  receiptNo: string | null;
  reference: string | null;
  totalPaise: number;
  games: Array<{ name: string; pricePaise: number; ticketCode: string }>;
  emailStatus: string | null;
}

interface AdminPortalClientProps {
  userName: string;
  csrfToken: string;
  games: AdminGame[];
  students: AdminStudentRow[];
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

type PaymentFilter = 'ALL' | 'PENDING' | 'PAID_CASH' | 'PAID_ONLINE';

export function AdminPortalClient({
  userName,
  csrfToken,
  games,
  students,
  settings,
  totalRegistrations,
}: AdminPortalClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<PaymentFilter>('ALL');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(students[0]?.id || '');
  const [reference, setReference] = useState('');
  const [showOnlineConfirm, setShowOnlineConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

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
  const [qrVersion, setQrVersion] = useState(0);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (filter === 'PENDING' && s.status !== 'PENDING') return false;
      if (filter === 'PAID_CASH' && !(s.status === 'PAID' && s.method === 'CASH')) return false;
      if (filter === 'PAID_ONLINE' && !(s.status === 'PAID' && s.method === 'ONLINE')) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q)
      );
    });
  }, [students, search, filter]);

  const activeStudent =
    students.find((s) => s.id === selectedStudentId) || filteredStudents[0] || null;

  async function confirmPayment(method: 'CASH' | 'ONLINE') {
    if (!activeStudent || busy) return;
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/payments/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({
          studentId: activeStudent.id,
          method,
          reference: reference.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || 'Payment confirmation failed');
        return;
      }
      setShowOnlineConfirm(false);
      setReference('');
      setStatusMsg(
        data.alreadyPaid
          ? 'Already confirmed — duplicate email prevented.'
          : `Confirmed ${method} payment (${data.payment.receiptNo}). Email status: ${data.emailStatus}.`
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleResendEmail(studentId: string) {
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/payments/resend-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ studentId }),
      });
      const data = await res.json();
      setStatusMsg(res.ok ? `Confirmation email resent (${data.status}).` : data.error);
    } finally {
      setBusy(false);
    }
  }

  function exportFilteredCsv() {
    const headers = ['Name', 'Email', 'Phone', 'Department', 'Year', 'Status', 'Method', 'TotalINR', 'Receipt'];
    const lines = [
      headers.join(','),
      ...filteredStudents.map((s) =>
        [
          s.name,
          s.email,
          s.phone,
          s.department,
          s.year,
          s.status,
          s.method || '',
          (s.totalPaise / 100).toFixed(2),
          s.receiptNo || '',
        ]
          .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ayaschya27-students.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleQrUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      const res = await fetch('/api/admin/payment-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (res.ok) {
        setQrVersion((v) => v + 1);
        setStatusMsg('Updated /public/payment-qr.png successfully.');
      } else {
        setStatusMsg(data.error || 'Failed to update QR image');
      }
    };
    reader.readAsDataURL(file);
  }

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
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-glow">
            ADMIN PAYMENT DESK (MFA VERIFIED &bull; NO MASTER/PRICE CONTROLS)
          </p>
          <h1 className="font-sans text-3xl font-bold text-ink">Admin Portal — {userName}</h1>
          <p className="font-mono text-xs text-muted">
            Students: {students.length} &bull; Registrations: {totalRegistrations}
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

      {/* Students Table + Payment Desk */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-[14px] border border-border bg-card p-5 lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
              <input
                type="search"
                aria-label="Search students by name, email, or phone"
                placeholder="Search name, email, or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded border border-border bg-bg py-2 pl-9 pr-3 text-sm text-ink"
              />
            </div>
            <button
              type="button"
              onClick={exportFilteredCsv}
              className="inline-flex items-center gap-1.5 rounded border border-glow/40 bg-bg px-3 py-2 font-mono text-xs text-glow hover:bg-glow hover:text-[#050A08]"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-2 font-mono text-[11px]">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'PENDING', label: 'Pending' },
                { id: 'PAID_CASH', label: 'Paid (cash)' },
                { id: 'PAID_ONLINE', label: 'Paid (online)' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded border px-3 py-1 uppercase ${
                  filter === f.id
                    ? 'border-glow bg-glow font-bold text-[#050A08]'
                    : 'border-border bg-bg text-muted hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border font-mono uppercase text-muted">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Contact</th>
                  <th className="py-2 pr-3">Dept / Yr</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredStudents.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => {
                      setSelectedStudentId(s.id);
                      setShowOnlineConfirm(false);
                    }}
                    className={`cursor-pointer transition-colors hover:bg-bg/70 ${
                      activeStudent?.id === s.id ? 'bg-bg/90' : ''
                    }`}
                  >
                    <td className="py-2.5 pr-3 font-medium text-ink">{s.name}</td>
                    <td className="py-2.5 pr-3 text-muted">
                      <div>{s.email}</div>
                      <div className="font-mono text-[11px]">{s.phone}</div>
                    </td>
                    <td className="py-2.5 pr-3 text-muted">
                      {s.department} / {s.year}
                    </td>
                    <td className="py-2.5 pr-3 font-mono">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] ${
                          s.status === 'PAID'
                            ? 'bg-glow/20 text-glow'
                            : 'border border-border text-silver-green'
                        }`}
                      >
                        {s.status === 'PAID' ? `PAID (${s.method})` : s.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold text-ink">
                      INR {(s.totalPaise / 100).toFixed(2)}
                    </td>
                  </tr>
                ))}
                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-muted">
                      No matching students found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Student Detail & Payment Panel */}
        <section className="rounded-[14px] border border-border bg-card p-6 lg:col-span-5 space-y-5">
          {!activeStudent ? (
            <p className="text-sm text-muted">Select a student from the table to view details and confirm payment.</p>
          ) : (
            <>
              <div className="border-b border-border pb-3">
                <p className="font-mono text-[11px] uppercase text-glow">STUDENT DETAIL</p>
                <h2 className="font-sans text-xl font-bold text-ink">{activeStudent.name}</h2>
                <p className="font-mono text-xs text-muted">
                  {activeStudent.email} &bull; {activeStudent.phone}
                </p>
              </div>

              <div>
                <h3 className="mb-2 font-mono text-xs uppercase text-muted">Selected Games</h3>
                {activeStudent.games.length === 0 ? (
                  <p className="text-xs text-muted">No games selected yet.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {activeStudent.games.map((g) => (
                      <li key={g.ticketCode} className="flex justify-between">
                        <span className="text-ink">{g.name}</span>
                        <span className="font-mono text-silver-green">
                          INR {(g.pricePaise / 100).toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 flex justify-between border-t border-border pt-3 font-mono text-sm font-bold">
                  <span className="text-muted">TOTAL</span>
                  <span className="text-glow">INR {(activeStudent.totalPaise / 100).toFixed(2)}</span>
                </div>
              </div>

              {activeStudent.status === 'PAID' ? (
                <div className="space-y-3 rounded border border-glow/40 bg-bg p-4 font-mono text-xs">
                  <p className="font-bold text-glow">
                    PAID ({activeStudent.method}) &bull; {activeStudent.receiptNo}
                  </p>
                  {activeStudent.reference && <p className="text-muted">Ref: {activeStudent.reference}</p>}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleResendEmail(activeStudent.id)}
                    className="inline-flex items-center gap-1.5 rounded border border-border px-3 py-1.5 text-ink hover:border-glow"
                  >
                    <Mail className="h-3.5 w-3.5 text-glow" /> Resend email
                  </button>
                </div>
              ) : (
                <div className="space-y-4 border-t border-border pt-4">
                  <div>
                    <label htmlFor="pay-ref" className="mb-1 block font-mono text-[11px] uppercase text-muted">
                      Transaction ID / Reference Note (Optional)
                    </label>
                    <input
                      id="pay-ref"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="UTR / Cash slip #..."
                      className="w-full rounded border border-border bg-bg px-3 py-2 text-xs text-ink"
                    />
                  </div>

                  {/* Option A: CASH */}
                  <button
                    type="button"
                    disabled={busy || activeStudent.games.length === 0}
                    onClick={() => confirmPayment('CASH')}
                    className="w-full rounded-lg bg-glow py-2.5 font-mono text-xs font-bold uppercase text-[#050A08] disabled:opacity-50"
                  >
                    Mark as paid (cash)
                  </button>

                  {/* Option B: ONLINE QR */}
                  <div className="rounded-lg border border-border bg-bg p-4 space-y-3">
                    <div className="flex items-center gap-4">
                      <img
                        src={`/payment-qr.png?v=${qrVersion}`}
                        alt="Online Payment QR"
                        width={110}
                        height={110}
                        className="rounded border border-border bg-white p-1"
                      />
                      <div>
                        <p className="font-mono text-[11px] uppercase text-muted">ONLINE QR AMOUNT</p>
                        <p className="font-mono text-lg font-bold text-glow">
                          INR {(activeStudent.totalPaise / 100).toFixed(2)}
                        </p>
                      </div>
                    </div>

                    {!showOnlineConfirm ? (
                      <button
                        type="button"
                        disabled={busy || activeStudent.games.length === 0}
                        onClick={() => setShowOnlineConfirm(true)}
                        className="w-full rounded-lg border border-glow/60 py-2 font-mono text-xs font-bold uppercase text-glow hover:bg-glow hover:text-[#050A08] disabled:opacity-50"
                      >
                        Payment done
                      </button>
                    ) : (
                      <div role="dialog" aria-label="Confirm Online Payment" className="space-y-2 rounded border border-glow bg-card p-3">
                        <p className="font-mono text-[11px] text-ink">
                          Confirm student showed proof for INR {(activeStudent.totalPaise / 100).toFixed(2)}?
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => confirmPayment('ONLINE')}
                            className="flex-1 rounded bg-glow py-1.5 font-mono text-xs font-bold text-[#050A08]"
                          >
                            Confirm Online Paid
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowOnlineConfirm(false)}
                            className="rounded border border-border px-3 py-1.5 font-mono text-xs text-muted"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* QR Check-in + Game Schedule (no prices) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[14px] border border-border bg-card p-6 space-y-4">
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
              className="inline-flex items-center gap-2 rounded-md bg-glow px-5 py-2 font-mono text-xs font-bold uppercase text-[#050A08]"
            >
              <CheckCircle2 className="h-4 w-4" /> Verify &amp; Check In
            </button>
          </form>
          {checkinMsg && <p className="font-mono text-xs text-silver-green">{checkinMsg}</p>}
        </section>

        <section className="rounded-[14px] border border-border bg-card p-6 space-y-4">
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

      {/* Site Settings & Replace Payment QR */}
      <section className="rounded-[14px] border border-border bg-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-glow" />
          <h2 className="font-sans text-xl font-bold text-ink">
            Footer, Copyright &amp; Payment QR Settings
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
          <div className="flex flex-wrap items-center justify-between gap-4 sm:col-span-3">
            <button
              type="submit"
              className="rounded-md bg-glow px-5 py-2 font-mono text-xs font-bold uppercase text-[#050A08]"
            >
              Update Site Settings
            </button>
            <label className="cursor-pointer rounded border border-border bg-bg px-4 py-2 font-mono text-xs text-silver-green hover:border-glow">
              Replace /public/payment-qr.png
              <input type="file" accept="image/png" onChange={handleQrUpload} className="sr-only" />
            </label>
          </div>
        </form>
      </section>
    </div>
  );
}
