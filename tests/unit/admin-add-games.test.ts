import { describe, expect, it } from 'vitest';
import { csvDb } from '@/lib/db';
import { PaymentMethod, PaymentStatus, Role } from '@/lib/types';
import { sendPaymentConfirmationEmail } from '@/lib/email';
import { signWithMlDsa, verifyWithMlDsa } from '@/lib/security/pq-crypto';
import { verifyAdminRolePasskey } from '@/lib/security/admin-otp';

describe('Admin Desk: Add More Games + Cumulative Cash/QR Payment + Mail', () => {
  it('accumulates total paid across initial and additional game registrations and logs confirmation email', async () => {
    const studentId = `stu_add_${Date.now()}`;
    const first = await csvDb.payments.markPaidIdempotent({
      studentId,
      amountPaise: 5000,
      method: PaymentMethod.CASH,
      confirmedBy: 'admin_desk_1',
      reference: 'CASH-1',
      receiptNo: 'AY27-RCP-INIT1',
      idempotencyKey: `pay_${studentId}`,
    });
    expect(first.alreadyPaid).toBe(false);
    expect(first.payment.amountPaise).toBe(5000);

    // Admin adds more games worth 10000 paise via ONLINE QR (total paid becomes 15000)
    const updated = await csvDb.payments.recordAdditionalPaid({
      studentId,
      totalPaidPaise: 15000,
      method: PaymentMethod.ONLINE,
      confirmedBy: 'admin_desk_1',
      reference: 'UTR-998877',
      receiptNo: 'AY27-RCP-ADD02',
      idempotencyKey: `addgames_${studentId}_AY27-RCP-ADD02`,
    });
    expect(updated.status).toBe('PAID');
    expect(updated.amountPaise).toBe(15000);
    expect(updated.method).toBe(PaymentMethod.ONLINE);
    expect(updated.receiptNo).toBe('AY27-RCP-ADD02');

    // Verify ML-DSA pass signature & confirmation email delivery log
    const ticketCode = `AY27-DECODE-${Date.now().toString(16).toUpperCase()}`;
    const sig = signWithMlDsa(`${ticketCode}|${studentId}|game-decode`);
    expect(verifyWithMlDsa(`${ticketCode}|${studentId}|game-decode`, sig)).toBe(true);

    const mailRes = await sendPaymentConfirmationEmail({
      to: `student_${Date.now()}@gcetts.ac.in`,
      studentName: 'Test Student',
      games: [{ name: 'Decode', pricePaise: 10000, ticketCode }],
      totalPaise: 10000,
      method: 'ONLINE',
      receiptNo: 'AY27-RCP-ADD02',
      paymentId: updated.id,
      idempotencyKey: `addgames_${studentId}_AY27-RCP-ADD02`,
      qrPayload: JSON.stringify({ receiptNo: 'AY27-RCP-ADD02', studentId, tickets: [ticketCode] }),
    });
    expect(mailRes.skipped).toBe(false);
    expect(mailRes.log.status).toBe('SENT');
    expect(PaymentStatus.PAID).toBe('PAID');
  });
});

describe('Admin Bunker Sign-In: Role Passkeys', () => {
  it('validates role passkeys for Admin and Master Control', () => {
    const adminKey = process.env.ADMIN_AUTH_KEY || process.env.ADMIN_INVITE_CODE || 'FEST-ADMIN-2026-KEY';
    const superKey = process.env.SUPERADMIN_AUTH_KEY || 'FEST-MASTER-2026-KEY';
    expect(verifyAdminRolePasskey(adminKey, Role.ADMIN)).toBe(true);
    expect(verifyAdminRolePasskey(superKey, Role.ADMIN)).toBe(false);
    expect(verifyAdminRolePasskey(superKey, Role.MASTER)).toBe(true);
    expect(verifyAdminRolePasskey(adminKey, Role.MASTER)).toBe(false);
  });
});
