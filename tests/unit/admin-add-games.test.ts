import { describe, expect, it } from 'vitest';
import { csvDb } from '@/lib/db';
import { PaymentMethod, PaymentStatus, Role } from '@/lib/types';
import { sendPaymentConfirmationEmail } from '@/lib/email';
import { signWithMlDsa, verifyWithMlDsa } from '@/lib/security/pq-crypto';
import {
  createOtpChallengeToken,
  generateSixDigitOtp,
  verifyAdminRolePasskey,
  verifyOtpChallengeToken,
  verifyOtpCodeAgainstChallenge,
} from '@/lib/security/admin-otp';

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

describe('Admin Bunker Sign-In: Role Passkeys & 6-Digit Email OTP Challenge', () => {
  it('validates role passkeys and verifies 6-digit OTP challenges', () => {
    expect(verifyAdminRolePasskey('FEST-ADMIN-2026-KEY', Role.ADMIN)).toBe(true);
    expect(verifyAdminRolePasskey('FEST-SUPER-2026-KEY', Role.ADMIN)).toBe(false);
    expect(verifyAdminRolePasskey('FEST-SUPER-2026-KEY', Role.MASTER)).toBe(true);
    expect(verifyAdminRolePasskey('FEST-ADMIN-2026-KEY', Role.MASTER)).toBe(false);

    const code = generateSixDigitOtp();
    expect(code).toMatch(/^\d{6}$/);

    const token = createOtpChallengeToken({
      userId: 'usr_admin_1',
      role: Role.ADMIN,
      email: 'admin@ayaschya.gcetts.ac.in',
      code,
    });
    const parsed = verifyOtpChallengeToken(token);
    expect(parsed).not.toBeNull();
    expect(verifyOtpCodeAgainstChallenge(parsed!, code)).toBe(true);
    expect(verifyOtpCodeAgainstChallenge(parsed!, code === '000000' ? '999999' : '000000')).toBe(false);
  });
});
