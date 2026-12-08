import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { ApprovalActionType, ApprovalStatus, Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { masterApprovalCreateSchema } from '@/lib/security/validation';
import { validateSecondApprover } from '@/lib/security/two-person';
import { recordAuditEvent } from '@/lib/security/audit';

export async function POST(request: Request) {
  if (!verifyOriginHeader(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const session = await getPortalSession(Role.MASTER);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!verifyCsrfToken(session.csrfToken, request.headers.get('x-csrf-token'))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = masterApprovalCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid approval request' }, { status: 400 });
  }

  const created = await csvDb.approvals.create({
    actionType: parsed.data.actionType as ApprovalActionType,
    payload: JSON.stringify(parsed.data.payload),
    amountPaise: parsed.data.amountPaise ?? null,
    targetUserId: parsed.data.targetUserId ?? null,
    requestedById: session.userId,
    approvedById: null,
    status: ApprovalStatus.PENDING,
    reason: parsed.data.reason,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  });

  await recordAuditEvent({
    actorId: session.userId,
    actorRole: Role.MASTER,
    action: 'MASTER_APPROVAL_REQUESTED',
    targetType: 'ApprovalRequest',
    targetId: created.id,
    details: { actionType: created.actionType, amountPaise: created.amountPaise },
  }).catch(() => {});

  return NextResponse.json({ ok: true, approval: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  if (!verifyOriginHeader(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const session = await getPortalSession(Role.MASTER);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!verifyCsrfToken(session.csrfToken, request.headers.get('x-csrf-token'))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  const { approvalId, decision } = (await request.json().catch(() => ({}))) as {
    approvalId?: string;
    decision?: 'APPROVE' | 'REJECT';
  };
  if (!approvalId || (decision !== 'APPROVE' && decision !== 'REJECT')) {
    return NextResponse.json({ error: 'approvalId and decision required' }, { status: 400 });
  }

  const existing = await csvDb.approvals.findById(approvalId);
  if (!existing) {
    return NextResponse.json({ error: 'Approval request not found' }, { status: 404 });
  }

  const check = validateSecondApprover(existing, session.userId, session.role);
  if (!check.ok) {
    return NextResponse.json({ error: check.reason }, { status: 403 });
  }

  const nextStatus =
    decision === 'APPROVE' ? ApprovalStatus.APPROVED : ApprovalStatus.REJECTED;

  const updated = await csvDb.approvals.update(existing.id, {
    status: nextStatus,
    approvedById: session.userId,
  });

  await recordAuditEvent({
    actorId: session.userId,
    actorRole: Role.MASTER,
    action: `MASTER_APPROVAL_${nextStatus}`,
    targetType: 'ApprovalRequest',
    targetId: existing.id,
    details: { requestedById: existing.requestedById, approvedById: session.userId },
  }).catch(() => {});

  return NextResponse.json({ ok: true, approval: updated });
}
