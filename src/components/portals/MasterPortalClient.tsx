'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, LogOut, ShieldCheck } from 'lucide-react';

interface ApprovalItem {
  id: string;
  actionType: string;
  amountPaise: number | null;
  reason: string;
  status: string;
  requestedById: string;
}

interface MasterPortalClientProps {
  user: { id: string; name: string };
  csrfToken: string;
  approvals: ApprovalItem[];
}

export function MasterPortalClient({
  user,
  csrfToken,
  approvals,
}: MasterPortalClientProps) {
  const router = useRouter();
  const [auditResult, setAuditResult] = useState<string>('');
  const [actionMsg, setActionMsg] = useState<string>('');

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

  async function handleLogout() {
    await fetch('/api/auth/logout?portal=MASTER', { method: 'POST' });
    router.push('/master/login');
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-glow/40 pb-4">
        <div className="flex items-center gap-3">
          <KeyRound className="h-7 w-7 text-glow" />
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-glow">
              {'//'} MASTER LAUNCH-KEY VAULT (FIDO2 VERIFIED)
            </p>
            <h1 className="font-sans text-3xl font-bold text-ink">Master Console — {user.name}</h1>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded border border-border bg-card px-4 py-2 font-mono text-xs text-ink"
        >
          <LogOut className="h-3.5 w-3.5" /> Lock Vault
        </button>
      </div>

      {actionMsg && (
        <div role="status" className="rounded border border-glow/40 bg-card p-3 font-mono text-xs text-glow">
          {actionMsg}
        </div>
      )}

      {/* 2-Person Rule Queue */}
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

      {/* Hash-chained ML-DSA Audit Log */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-glow" />
            <h2 className="font-sans text-xl font-bold text-ink">
              Hash-Chained ML-DSA-65 Audit Log
            </h2>
          </div>
          <button
            type="button"
            onClick={verifyAuditChain}
            className="rounded-md bg-glow px-4 py-2 font-mono text-xs font-bold uppercase text-[#040c09]"
          >
            Verify Full Chain
          </button>
        </div>
        {auditResult && (
          <p className="rounded border border-glow/40 bg-bg p-3 font-mono text-xs text-glow">
            {auditResult}
          </p>
        )}
      </section>
    </div>
  );
}
