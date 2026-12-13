import { describe, expect, it } from 'vitest';
import { csvDb } from '@/lib/db';
import { readCsvTable } from '@/lib/csv-db';
import { hashPassword, verifyPassword } from '@/lib/security/password';
import { STUDENT_SUMMARY_HEADERS, syncStudentSummarySheet } from '@/lib/student-summary';
import { sendRegistrationConfirmationEmail } from '@/lib/email';
import { Role } from '@/lib/types';

describe('Student Login, Signup & Student Summary Sheet Sync', () => {
  it('creates a student with AY27 ID, verifies password, syncs student_summary, and logs welcome mail', async () => {
    const suffix = Date.now().toString(36).toUpperCase();
    const studentId = `AY27-${suffix.slice(-6)}`;
    const email = `student.${suffix.toLowerCase()}@gcetts.ac.in`;
    const password = 'BunkerPass#2027!';
    const passwordHash = await hashPassword(password);

    const created = await csvDb.users.create({
      id: studentId,
      email,
      name: 'Precision Test Student',
      phone: '9876543210',
      college: 'GCETTS, Serampore',
      department: 'CSE',
      year: '3rd Year',
      role: Role.STUDENT,
      passwordHash,
      emailVerified: new Date().toISOString(),
      emailVerifyToken: null,
      totpSecret: null,
      totpEnabled: false,
      dpdpConsentAt: new Date().toISOString(),
      dpdpConsentText: 'DPDP consent test',
      deletedAt: null,
    });

    expect(created.id).toBe(studentId);

    const found = await csvDb.users.findByEmail(email);
    expect(found).not.toBeNull();
    expect(found!.id).toBe(studentId);
    expect(await verifyPassword(found!.passwordHash!, password)).toBe(true);
    expect(await verifyPassword(found!.passwordHash!, 'WrongPass#2027')).toBe(false);

    await syncStudentSummarySheet(studentId);
    const summaryRows = await readCsvTable('student_summary', STUDENT_SUMMARY_HEADERS);
    const row = summaryRows.find((r) => r.uniqueId === studentId);
    expect(row).toBeDefined();
    expect(row!.email).toBe(email);
    expect(row!.paymentStatus).toBe('REGISTERED (NO GAMES SELECTED)');

    const mailRes = await sendRegistrationConfirmationEmail({
      to: email,
      name: created.name,
      uniqueId: studentId,
    });
    expect(mailRes.skipped).toBe(false);
    expect(mailRes.log.status).toBe('SENT');
  });
});
