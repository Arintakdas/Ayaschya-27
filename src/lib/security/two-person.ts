import { ApprovalActionType, ApprovalStatus, Role } from '@/lib/types';

export interface ApprovalCandidate {
  id: string;
  actionType: ApprovalActionType;
  requestedById: string;
  approvedById: string | null;
  status: ApprovalStatus;
  expiresAt: Date | string;
}

export function requiresDualApproval(
  actionType: ApprovalActionType,
  amountPaise?: number | null,
  refundLimitPaise = 50000
): boolean {
  if (actionType === ApprovalActionType.PAYOUT) return true;
  if (actionType === ApprovalActionType.ROLE_CHANGE) return true;
  if (actionType === ApprovalActionType.REFUND_OVER_LIMIT) {
    return (amountPaise ?? 0) > refundLimitPaise;
  }
  return false;
}

export function validateSecondApprover(
  request: ApprovalCandidate,
  approverId: string,
  approverRole: Role,
  now = new Date()
): { ok: true } | { ok: false; reason: string } {
  if (approverRole !== Role.MASTER) {
    return { ok: false, reason: 'Only MASTER role can approve launch-key requests' };
  }
  if (request.status !== ApprovalStatus.PENDING) {
    return { ok: false, reason: `Request is already ${request.status}` };
  }
  const expires = typeof request.expiresAt === 'string' ? new Date(request.expiresAt) : request.expiresAt;
  if (expires <= now) {
    return { ok: false, reason: 'Approval request has expired' };
  }
  if (request.requestedById === approverId) {
    return {
      ok: false,
      reason: '2-person rule violation: requester cannot approve their own request',
    };
  }
  return { ok: true };
}
