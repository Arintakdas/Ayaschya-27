import { describe, expect, it } from 'vitest';
import { ApprovalActionType, ApprovalStatus, PaymentMethod, Role } from '@/lib/types';
import { parseCsv, serializeCsv } from '@/lib/csv-db';
import { csvDb } from '@/lib/db';
import { sendEmailIdempotent } from '@/lib/email';
import { hashPassword, verifyPassword } from '@/lib/security/password';
import { assertPortalRole, PORTAL_COOKIE_NAMES } from '@/lib/security/session';
import { requiresDualApproval, validateSecondApprover } from '@/lib/security/two-person';
import {
  computeAuditEntryHash,
  generateHybridOrganiserKeypair,
  hybridDecryptMessage,
  hybridEncryptMessage,
  signWithMlDsa,
  verifyWithMlDsa,
} from '@/lib/security/pq-crypto';
import { verifyAuditChainEntries } from '@/lib/security/audit';
import { combineShares, splitSecret } from '@/lib/security/shamir';
import { verifyRazorpayWebhookSignature } from '@/lib/security/razorpay';
import crypto from 'node:crypto';

describe('Auth & Password Hashing (Argon2id)', () => {
  it('hashes and verifies passwords with Argon2id and rejects wrong passwords', async () => {
    const hash = await hashPassword('DoomsdayBunker#27');
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(await verifyPassword(hash, 'DoomsdayBunker#27')).toBe(true);
    expect(await verifyPassword(hash, 'WrongPassword#27')).toBe(false);
  });
});

describe('Role Separation & Portal Isolation', () => {
  it('uses distinct session cookie names per portal', () => {
    const names = new Set(Object.values(PORTAL_COOKIE_NAMES));
    expect(names.size).toBe(3);
  });

  it('enforces strict role equality for each portal', () => {
    expect(assertPortalRole(Role.STUDENT, Role.STUDENT)).toBe(true);
    expect(assertPortalRole(Role.STUDENT, Role.ADMIN)).toBe(false);
    expect(assertPortalRole(Role.ADMIN, Role.MASTER)).toBe(false);
    expect(assertPortalRole(Role.MASTER, Role.MASTER)).toBe(true);
    expect(assertPortalRole(null, Role.STUDENT)).toBe(false);
  });
});

describe('Master 2-Person Approval Flow', () => {
  const future = new Date(Date.now() + 60_000);
  const past = new Date(Date.now() - 60_000);

  it('requires dual approval for payouts, role changes, and refunds over limit', () => {
    expect(requiresDualApproval(ApprovalActionType.PAYOUT, 1000)).toBe(true);
    expect(requiresDualApproval(ApprovalActionType.ROLE_CHANGE)).toBe(true);
    expect(requiresDualApproval(ApprovalActionType.REFUND_OVER_LIMIT, 60000, 50000)).toBe(true);
    expect(requiresDualApproval(ApprovalActionType.REFUND_OVER_LIMIT, 40000, 50000)).toBe(false);
  });

  it('rejects self-approval by the requester', () => {
    const res = validateSecondApprover(
      {
        id: 'req-1',
        actionType: ApprovalActionType.PAYOUT,
        requestedById: 'master-1',
        approvedById: null,
        status: ApprovalStatus.PENDING,
        expiresAt: future,
      },
      'master-1',
      Role.MASTER
    );
    expect(res.ok).toBe(false);
  });

  it('rejects non-MASTER approvers and expired requests', () => {
    const nonMaster = validateSecondApprover(
      {
        id: 'req-1',
        actionType: ApprovalActionType.PAYOUT,
        requestedById: 'master-1',
        approvedById: null,
        status: ApprovalStatus.PENDING,
        expiresAt: future,
      },
      'admin-1',
      Role.ADMIN
    );
    expect(nonMaster.ok).toBe(false);

    const expired = validateSecondApprover(
      {
        id: 'req-2',
        actionType: ApprovalActionType.PAYOUT,
        requestedById: 'master-1',
        approvedById: null,
        status: ApprovalStatus.PENDING,
        expiresAt: past,
      },
      'master-2',
      Role.MASTER
    );
    expect(expired.ok).toBe(false);
  });

  it('accepts a distinct second MASTER approver on a valid pending request', () => {
    const res = validateSecondApprover(
      {
        id: 'req-1',
        actionType: ApprovalActionType.PAYOUT,
        requestedById: 'master-1',
        approvedById: null,
        status: ApprovalStatus.PENDING,
        expiresAt: future,
      },
      'master-2',
      Role.MASTER
    );
    expect(res.ok).toBe(true);
  });
});

describe('Post-Quantum Hybrid E2E Message Round-Trip (ML-KEM-768 + X25519 + AES-256-GCM)', () => {
  it('encrypts in browser/client and decrypts only with organiser secret keys', async () => {
    const keys = generateHybridOrganiserKeypair();
    const subject = 'Team Roster Update for Decode';
    const body = 'Our 2nd team member ID is GCETTS-2027-042.';

    const encrypted = await hybridEncryptMessage(
      {
        mlKemPublicKeyHex: keys.mlKemPublicKeyHex,
        x25519PublicKeyHex: keys.x25519PublicKeyHex,
      },
      subject,
      body
    );

    expect(encrypted.algorithm).toBe('ML-KEM-768+X25519+AES-256-GCM');
    expect(encrypted.bodyCiphertext).not.toContain('GCETTS-2027-042');

    const decrypted = await hybridDecryptMessage(
      {
        mlKemSecretKeyHex: keys.mlKemSecretKeyHex,
        x25519SecretKeyHex: keys.x25519SecretKeyHex,
      },
      encrypted
    );

    expect(decrypted.subject).toBe(subject);
    expect(decrypted.body).toBe(body);
  });
});

describe('ML-DSA-65 Signatures & Hash-Chained Audit Log', () => {
  it('verifies valid ML-DSA-65 signed audit chains and detects tampering', () => {
    const genesis = '0'.repeat(64);
    const d1 = JSON.stringify({ action: 'FIRST' });
    const h1 = computeAuditEntryHash(genesis, d1);
    const s1 = signWithMlDsa(`${genesis}:${h1}:${d1}`);

    const d2 = JSON.stringify({ action: 'SECOND' });
    const h2 = computeAuditEntryHash(h1, d2);
    const s2 = signWithMlDsa(`${h1}:${h2}:${d2}`);

    const validResult = verifyAuditChainEntries([
      { seq: 1, prevHash: genesis, entryHash: h1, detailsJson: d1, mldsaSignature: s1 },
      { seq: 2, prevHash: h1, entryHash: h2, detailsJson: d2, mldsaSignature: s2 },
    ]);
    expect(validResult.valid).toBe(true);

    const tamperedResult = verifyAuditChainEntries([
      { seq: 1, prevHash: genesis, entryHash: h1, detailsJson: d1, mldsaSignature: s1 },
      { seq: 2, prevHash: h1, entryHash: h2, detailsJson: '{"action":"TAMPERED"}', mldsaSignature: s2 },
    ]);
    expect(tamperedResult.valid).toBe(false);
    expect(tamperedResult.brokenAtSeq).toBe(2);
  });

  it('signs and verifies QR ticket payloads with ML-DSA-65', () => {
    const payload = 'AY27-CHESS-ABCD1234|user-1|game-chess';
    const sig = signWithMlDsa(payload);
    expect(verifyWithMlDsa(payload, sig)).toBe(true);
    expect(verifyWithMlDsa(`${payload}|tampered`, sig)).toBe(false);
  });
});

describe('Shamir 2-of-3 Master Recovery', () => {
  it('reconstructs the exact 32-byte recovery key from any 2 of 3 shares', () => {
    const secret = crypto.randomBytes(32);
    const shares = splitSecret(secret, 2, 3);
    expect(shares).toHaveLength(3);

    expect(Buffer.from(combineShares([shares[0], shares[1]]))).toEqual(secret);
    expect(Buffer.from(combineShares([shares[1], shares[2]]))).toEqual(secret);
    expect(Buffer.from(combineShares([shares[0], shares[2]]))).toEqual(secret);
  });
});

describe('Razorpay Webhook HMAC Verification', () => {
  it('verifies valid HMAC-SHA256 signatures and rejects invalid ones', () => {
    const secret = 'rzp_test_webhook_secret';
    const rawBody = JSON.stringify({ event: 'payment.captured' });
    const sig = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

    expect(verifyRazorpayWebhookSignature(rawBody, sig, secret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(rawBody, 'bad-sig', secret)).toBe(false);
  });
});

describe('RFC 4180 CSV Database Engine', () => {
  it('round-trips commas, quotes, and newlines safely', () => {
    const headers = ['id', 'name', 'notes'];
    const input = [
      { id: '1', name: 'Rubik\'s Cube', notes: 'Line 1\nLine 2, "quoted"' },
    ];
    const csv = serializeCsv(headers, input);
    const parsed = parseCsv(csv);
    expect(parsed).toEqual(input);
  });
});

describe('Idempotent Payment Confirmation & Email Delivery', () => {
  it('marks payment PAID once and prevents duplicate emails on double-click', async () => {
    const studentId = `test_stu_${Date.now()}`;
    const first = await csvDb.payments.markPaidIdempotent({
      studentId,
      amountPaise: 15000,
      method: PaymentMethod.CASH,
      confirmedBy: 'admin_1',
      reference: 'SLIP-01',
      receiptNo: 'AY27-RCP-TEST01',
      idempotencyKey: `pay_${studentId}`,
    });
    expect(first.alreadyPaid).toBe(false);
    expect(first.payment.status).toBe('PAID');

    const second = await csvDb.payments.markPaidIdempotent({
      studentId,
      amountPaise: 15000,
      method: PaymentMethod.CASH,
      confirmedBy: 'admin_1',
      reference: 'SLIP-01',
      receiptNo: 'AY27-RCP-TEST02',
      idempotencyKey: `pay_${studentId}`,
    });
    expect(second.alreadyPaid).toBe(true);

    const idemKey = `email_idem_${studentId}`;
    const e1 = await sendEmailIdempotent({
      to: 'student-test@gcetts.ac.in',
      subject: 'Ayaschya 27: Payment confirmed',
      text: 'Confirmed',
      html: '<p>Confirmed</p>',
      template: 'PAYMENT_CONFIRMATION',
      paymentId: first.payment.id,
      idempotencyKey: idemKey,
    });
    expect(e1.skipped).toBe(false);

    const e2 = await sendEmailIdempotent({
      to: 'student-test@gcetts.ac.in',
      subject: 'Ayaschya 27: Payment confirmed',
      text: 'Confirmed',
      html: '<p>Confirmed</p>',
      template: 'PAYMENT_CONFIRMATION',
      paymentId: first.payment.id,
      idempotencyKey: idemKey,
    });
    expect(e2.skipped).toBe(true);
  });
});
