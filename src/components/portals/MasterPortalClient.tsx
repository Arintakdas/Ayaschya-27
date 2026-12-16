'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Download,
  KeyRound,
  LogOut,
  QrCode,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';

interface ApprovalItem {
  id: string;
  actionType: string;
  amountPaise: number | null;
  reason: string;
  status: string;
  requestedById: string;
}

interface AuditLogItem {
  id: string;
  seq: number;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  detailsJson: string;
  createdAt: string;
}

interface TransactionItem {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  amountPaise: number;
  method: string;
  status: 'PENDING' | 'PAID';
  receiptNo: string;
  reference: string;
  confirmedBy: string;
  confirmedAt: string;
}

interface MasterStudentItem {
  id: string;
  name: string;
  email: string;
  college: string;
  gamesCount: number;
  gameNames: string[];
  status: 'INTERESTED' | 'PENDING' | 'PAID';
  method: string | null;
  receiptNo: string | null;
  amountPaise: number;
}

interface MasterPortalClientProps {
  user: { id: string; name: string };
  csrfToken: string;
  approvals: ApprovalItem[];
  auditLogs: AuditLogItem[];
  transactions: TransactionItem[];
  students: MasterStudentItem[];
  initialQr: {
    activeSlot: '1' | '2';
    qr1Data: string;
    qr2Data: string;
  };
}

function formatInr(paise: number): string {
  return `INR ${(paise / 100).toFixed(2)}`;
}

function formatTimestamp(iso: string): string {
  if (!iso) return '—';
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)} UTC`;
}

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function MasterPortalClient({
  user,
  csrfToken,
  approvals,
  auditLogs,
  transactions,
  students,
  initialQr,
}: MasterPortalClientProps) {
  const router = useRouter();
  const [auditResult, setAuditResult] = useState<string>('');
  const [actionMsg, setActionMsg] = useState<string>('');
  const [auditFilter, setAuditFilter] = useState<'ALL' | 'ADMIN' | 'STUDENT' | 'PAYMENTS'>('ALL');
  const [studentQuery, setStudentQuery] = useState('');
  const [activeQrSlot, setActiveQrSlot] = useState<'1' | '2'>(initialQr.activeSlot);
  const [qr1Data, setQr1Data] = useState(initialQr.qr1Data);
  const [qr2Data, setQr2Data] = useState(initialQr.qr2Data);
  const [busy, setBusy] = useState(false);

  const txStats = useMemo(() => {
    let totalCollected = 0;
    let cashCollected = 0;
    let qrCollected = 0;
    let pendingDues = 0;
    let paidCount = 0;
    for (const tx of transactions) {
      if (tx.status === 'PAID') {
        totalCollected += tx.amountPaise;
        paidCount += 1;
        if (tx.method === 'CASH') cashCollected += tx.amountPaise;
        else qrCollected += tx.amountPaise;
      } else {
        pendingDues += tx.amountPaise;
      }
    }
    return { totalCollected, cashCollected, qrCollected, pendingDues, paidCount };
  }, [transactions]);

  const filteredAudit = useMemo(() => {
    return auditLogs.filter((a) => {
      if (auditFilter === 'ADMIN') return a.actorRole === 'ADMIN' || a.actorRole === 'MASTER';
      if (auditFilter === 'STUDENT') return a.actorRole === 'STUDENT';
      if (auditFilter === 'PAYMENTS') return a.action.includes('PAYMENT') || a.action.includes('GAMES');
      return true;
    });
  }, [auditLogs, auditFilter]);

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.receiptNo || '').toLowerCase().includes(q)
    );
  }, [students, studentQuery]);

  async function verifyAuditChain() {
    const res = await fetch('/api/master/audit/verify');
    const data = await res.json();
    setAuditResult(
      data.valid
        ? `AUDIT CHAIN INTACT: ${data.checkedCount} entries verified with SHA-256 + ML-DSA-65.`
        : `CHAIN TAMPERED at seq ${data.brokenAtSeq}: ${data.reason}`
    );
  }

  async function decideApproval(approvalId: string, decision: 'APPROVE' | 'REJECT') {
    const res = await fetch('/api/master/approvals', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
      body: JSON.stringify({ approvalId, decision }),
    });
    const data = await res.json();
    setActionMsg(res.ok ? `Request ${decision}D.` : data.error);
    if (res.ok) router.refresh();
  }

  async function switchQrSlot(slot: '1' | '2') {
    setActiveQrSlot(slot);
    const res = await fetch('/api/admin/payment-qr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
      body: JSON.stringify({ activeSlot: slot }),
    });
    const data = await res.json();
    setActionMsg(res.ok ? `Switched active desk QR to QR ${slot}.` : data.error || 'QR switch failed');
  }

  async function handleQrUpload(e: React.ChangeEvent<HTMLInputElement>, slot: '1' | '2') {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const rawUrl = String(reader.result || '');
      let dataUrl = rawUrl;
      if (rawUrl.length > 42_000) {
        const img = new Image();
        dataUrl = await new Promise<string>((resolve) => {
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const size = 260;
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, size, size);
              ctx.drawImage(img, 0, 0, size, size);
              resolve(canvas.toDataURL('image/png'));
            } else {
              resolve(rawUrl);
            }
          };
          img.onerror = () => resolve(rawUrl);
          img.src = rawUrl;
        });
      }
      const res = await fetch('/api/admin/payment-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ slot, activeSlot: slot, dataUrl }),
      });
      const data = await res.json();
      if (res.ok) {
        if (slot === '2') setQr2Data(dataUrl);
        else setQr1Data(dataUrl);
        setActiveQrSlot(slot);
        setActionMsg(`Uploaded & activated QR ${slot} in Google Sheets.`);
      } else {
        setActionMsg(data.error || 'Failed to upload QR');
      }
    };
    reader.readAsDataURL(file);
  }

  async function reversePayment(studentId: string, studentName: string) {
    setBusy(true);
    setActionMsg('');
    try {
      const res = await fetch('/api/master/payments/reverse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ studentId, reason: 'Reversed by Master Control' }),
      });
      const data = await res.json();
      setActionMsg(res.ok ? `Reversed payment for ${studentName} back to PENDING.` : data.error);
      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout?portal=MASTER', { method: 'POST' });
    router.push('/master/login');
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-glow/40 pb-4">
        <div className="flex items-center gap-3">
          <KeyRound className="h-7 w-7 text-glow" />
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-glow">
              {'//'} MASTER LAUNCH-KEY VAULT (MASTER CONTROL)
            </p>
            <h1 className="font-sans text-3xl font-bold text-ink">Master Console — {user.name}</h1>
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
            <LogOut className="h-3.5 w-3.5" /> Lock Vault
          </button>
        </div>
      </div>

      {actionMsg && (
        <div role="status" className="rounded border border-glow/40 bg-card p-3 font-mono text-xs text-glow">
          {actionMsg}
        </div>
      )}

      {/* 1. Transaction Summary & Download Section */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-sans text-xl font-bold text-ink">
              Transaction Summary &amp; Financial Export
            </h2>
            <p className="text-xs text-muted">
              Live revenue across Cash and QR payments synced from your Google Sheet.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'ayaschya27-transactions.csv',
                [
                  'ReceiptNo',
                  'StudentID',
                  'StudentName',
                  'Email',
                  'AmountINR',
                  'Method',
                  'Status',
                  'ConfirmedBy',
                  'Reference',
                  'Timestamp',
                ],
                transactions.map((t) => [
                  t.receiptNo,
                  t.studentId,
                  t.studentName,
                  t.studentEmail,
                  (t.amountPaise / 100).toFixed(2),
                  t.method,
                  t.status,
                  t.confirmedBy,
                  t.reference,
                  t.confirmedAt,
                ])
              )
            }
            className="inline-flex items-center gap-1.5 rounded-md bg-glow px-4 py-2 font-mono text-xs font-bold uppercase text-[#040c09]"
          >
            <Download className="h-3.5 w-3.5" /> Download Transactions CSV
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-border bg-bg p-4">
            <p className="font-mono text-[10px] uppercase text-muted">Total Collected</p>
            <p className="mt-1 font-mono text-2xl font-bold text-glow">
              {formatInr(txStats.totalCollected)}
            </p>
            <p className="font-mono text-[11px] text-muted">{txStats.paidCount} paid receipts</p>
          </div>
          <div className="rounded-lg border border-border bg-bg p-4">
            <p className="font-mono text-[10px] uppercase text-muted">Cash Desk</p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink">
              {formatInr(txStats.cashCollected)}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-bg p-4">
            <p className="font-mono text-[10px] uppercase text-muted">QR / Online</p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink">
              {formatInr(txStats.qrCollected)}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-bg p-4">
            <p className="font-mono text-[10px] uppercase text-muted">Pending Dues</p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-300">
              {formatInr(txStats.pendingDues)}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border font-mono text-[11px] uppercase text-glow">
              <tr>
                <th className="py-2 pr-3">Receipt</th>
                <th className="py-2 pr-3">Student</th>
                <th className="py-2 pr-3">Method</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Amount</th>
                <th className="py-2 pr-3">Confirmed By</th>
                <th className="py-2">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {transactions.map((tx) => (
                <tr key={tx.id}>
                  <td className="py-2 pr-3 font-mono text-glow">{tx.receiptNo || '—'}</td>
                  <td className="py-2 pr-3">
                    <span className="font-medium text-ink">{tx.studentName}</span>
                    <span className="ml-1.5 font-mono text-[10px] text-muted">{tx.studentId}</span>
                  </td>
                  <td className="py-2 pr-3 font-mono">{tx.method === 'ONLINE' ? 'QR' : tx.method}</td>
                  <td className="py-2 pr-3 font-mono">{tx.status}</td>
                  <td className="py-2 pr-3 font-mono text-ink">{formatInr(tx.amountPaise)}</td>
                  <td className="py-2 pr-3 text-muted">{tx.confirmedBy || '—'}</td>
                  <td className="py-2 font-mono text-[10px] text-muted">
                    {formatTimestamp(tx.confirmedAt)}
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-4 text-center text-muted">
                    No transactions recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. QR Switcher (QR 1 / QR 2) */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-glow" />
            <h2 className="font-sans text-xl font-bold text-ink">
              Desk Payment QR Switcher (QR 1 / QR 2)
            </h2>
          </div>
          <div className="flex gap-2 font-mono text-xs">
            <button
              type="button"
              onClick={() => switchQrSlot('1')}
              className={`rounded px-3.5 py-1.5 uppercase ${
                activeQrSlot === '1'
                  ? 'bg-glow font-bold text-[#040c09]'
                  : 'border border-border text-muted hover:border-glow'
              }`}
            >
              Active: QR 1 (Akash Kundu)
            </button>
            <button
              type="button"
              onClick={() => switchQrSlot('2')}
              className={`rounded px-3.5 py-1.5 uppercase ${
                activeQrSlot === '2'
                  ? 'bg-glow font-bold text-[#040c09]'
                  : 'border border-border text-muted hover:border-glow'
              }`}
            >
              Active: QR 2 (Bapan Mahato)
            </button>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {(['1', '2'] as const).map((slot) => {
            const src =
              slot === '1'
                ? qr1Data || '/asset/Akash_Qr.png'
                : qr2Data || '/asset/Bapan_Qr.png';
            const isActive = activeQrSlot === slot;
            return (
              <div
                key={slot}
                className={`flex items-center justify-between gap-4 rounded-lg border p-4 ${
                  isActive ? 'border-glow bg-bg' : 'border-border bg-bg/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  {src ? (
                    <img src={src} alt={`Payment QR ${slot}`} className="h-20 w-20 rounded bg-white p-1" />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded border border-dashed border-border bg-card font-mono text-[10px] text-muted">
                      Empty
                    </div>
                  )}
                  <div>
                    <p className="font-mono text-xs font-bold text-ink">
                      QR {slot} — {slot === '1' ? 'Akash Kundu' : 'Bapan Mahato'} {isActive ? '(ACTIVE)' : ''}
                    </p>
                    <p className="text-[11px] text-muted">Synced to Google Sheets settings</p>
                  </div>
                </div>
                <label className="cursor-pointer rounded border border-glow/40 px-3 py-1.5 font-mono text-xs text-glow hover:bg-glow hover:text-[#040c09]">
                  Upload QR {slot}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => handleQrUpload(e, slot)}
                    className="sr-only"
                  />
                </label>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Live Audit Logs & Admin/Student Login History */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-glow" />
            <h2 className="font-sans text-xl font-bold text-ink">
              Live Audit Logs (Admin Logins, Student Logins &amp; Actions)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'ayaschya27-audit-log.csv',
                  ['Seq', 'Timestamp', 'Actor', 'Role', 'Action', 'Target', 'Details'],
                  filteredAudit.map((a) => [
                    String(a.seq),
                    a.createdAt,
                    a.actorName,
                    a.actorRole,
                    a.action,
                    `${a.targetType}:${a.targetId}`,
                    a.detailsJson,
                  ])
                )
              }
              className="inline-flex items-center gap-1.5 rounded border border-border px-3 py-2 font-mono text-xs text-ink hover:border-glow"
            >
              <Download className="h-3.5 w-3.5" /> Export Audit CSV
            </button>
            <button
              type="button"
              onClick={verifyAuditChain}
              className="rounded-md bg-glow px-4 py-2 font-mono text-xs font-bold uppercase text-[#040c09]"
            >
              Verify Full Chain
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 font-mono text-[11px]">
          {(
            [
              { id: 'ALL', label: `All (${auditLogs.length})` },
              { id: 'ADMIN', label: 'Admins & Master Control' },
              { id: 'STUDENT', label: 'Students' },
              { id: 'PAYMENTS', label: 'Payments & Games' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setAuditFilter(f.id)}
              className={`rounded border px-3 py-1 uppercase ${
                auditFilter === f.id
                  ? 'border-glow bg-glow font-bold text-[#040c09]'
                  : 'border-border text-muted hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {auditResult && (
          <p className="rounded border border-glow/40 bg-bg p-3 font-mono text-xs text-glow">
            {auditResult}
          </p>
        )}

        <div className="max-h-96 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-card border-b border-border font-mono text-[11px] uppercase text-glow">
              <tr>
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">When</th>
                <th className="py-2 pr-3">Who (Admin / Student)</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredAudit.map((a) => (
                <tr key={a.id}>
                  <td className="py-2 pr-3 font-mono text-muted">{a.seq}</td>
                  <td className="py-2 pr-3 font-mono text-[10px] text-muted">
                    {formatTimestamp(a.createdAt)}
                  </td>
                  <td className="py-2 pr-3 text-ink">{a.actorName}</td>
                  <td className="py-2 pr-3 font-mono text-glow">{a.actorRole}</td>
                  <td className="py-2 pr-3 font-mono">{a.action}</td>
                  <td className="py-2 font-mono text-[10px] text-muted">{a.detailsJson}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Student Directory & Payment Reversal */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-sans text-xl font-bold text-ink">
            Student Registrations &amp; Payment Reversal ({filteredStudents.length})
          </h2>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
            <input
              type="search"
              placeholder="Search Unique ID, name, email..."
              value={studentQuery}
              onChange={(e) => setStudentQuery(e.target.value)}
              className="w-64 rounded border border-border bg-bg py-2 pl-9 pr-3 text-xs text-ink"
            />
          </div>
        </div>
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-card border-b border-border font-mono text-[11px] uppercase text-glow">
              <tr>
                <th className="py-2 pr-3">Student</th>
                <th className="py-2 pr-3">Games</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Amount</th>
                <th className="py-2 text-right">Master Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredStudents.map((s) => (
                <tr key={s.id}>
                  <td className="py-2 pr-3">
                    <span className="font-semibold text-ink">{s.name}</span>
                    <span className="ml-2 font-mono text-[10px] text-glow">{s.id}</span>
                    <div className="text-[11px] text-muted">{s.email}</div>
                  </td>
                  <td className="py-2 pr-3 text-muted">
                    {s.gamesCount > 0 ? s.gameNames.join(', ') : 'None yet'}
                  </td>
                  <td className="py-2 pr-3 font-mono">{s.status}</td>
                  <td className="py-2 pr-3 font-mono">{formatInr(s.amountPaise)}</td>
                  <td className="py-2 text-right">
                    {s.status === 'PAID' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => reversePayment(s.id, s.name)}
                        className="inline-flex items-center gap-1 rounded border border-amber-500/40 px-2.5 py-1 font-mono text-[10px] text-amber-300 hover:bg-amber-500/20 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" /> Reverse to Pending
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. 2-Person Rule Queue */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-4">
        <h2 className="font-sans text-xl font-bold text-ink">
          2-Person Approval Queue (Payouts, Refunds Over Limit, Role Changes)
        </h2>
        {approvals.length === 0 ? (
          <p className="text-xs text-muted">No pending approval requests.</p>
        ) : (
          <div className="space-y-3">
            {approvals.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded border border-border bg-bg p-4 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-glow">{a.actionType}</span>
                  <p className="mt-1 text-ink">{a.reason}</p>
                  {a.amountPaise !== null && (
                    <p className="font-mono text-muted">Amount: INR {(a.amountPaise / 100).toFixed(2)}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded border border-border px-2 py-1 font-mono">{a.status}</span>
                  {a.status === 'PENDING' && a.requestedById !== user.id && (
                    <>
                      <button
                        type="button"
                        onClick={() => decideApproval(a.id, 'APPROVE')}
                        className="rounded bg-glow px-3 py-1.5 font-mono font-bold text-[#040c09]"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => decideApproval(a.id, 'REJECT')}
                        className="rounded border border-red-500/50 px-3 py-1.5 font-mono text-red-200"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
