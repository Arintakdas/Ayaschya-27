import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { safeEqual } from '@/lib/security/csrf';
import { hashPassword } from '@/lib/security/password';
import { recordAuditEvent } from '@/lib/security/audit';

export const maxDuration = 30;

const directResetSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().min(10, 'Enter your registered 10-digit phone number').max(20),
  newPassword: z.string().min(10, 'New password must be at least 10 characters').max(128),
});

function last10Digits(raw: string | null | undefined): string {
  const digits = (raw || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const ipRl = checkRateLimit(`forgot-ip:${ip}`, 200, 15 * 60 * 1000);
  if (!ipRl.allowed) {
    return NextResponse.json({ error: 'Too many requests. Please wait.' }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = directResetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Email, registered phone, and new password (min 10 chars) are required.' },
      { status: 400 }
    );
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const acctRl = checkRateLimit(`forgot:${ip}:${normalizedEmail}`, 8, 15 * 60 * 1000);
  if (!acctRl.allowed) {
    return NextResponse.json(
      { error: 'Too many reset attempts for this email. Please wait or ask the Admin desk.' },
      { status: 429 }
    );
  }

  let user = await csvDb.users.findByEmail(normalizedEmail);
  if (!user) {
    user = await csvDb.users.findByEmail(normalizedEmail, true);
  }

  if (!user || user.deletedAt || String(user.role || '').trim().toUpperCase() !== Role.STUDENT) {
    return NextResponse.json(
      { error: 'Email and registered phone number do not match any student account.' },
      { status: 400 }
    );
  }

  const storedPhone = last10Digits(user.phone);
  const enteredPhone = last10Digits(parsed.data.phone);
  if (!storedPhone || enteredPhone.length !== 10 || !safeEqual(storedPhone, enteredPhone)) {
    return NextResponse.json(
      { error: 'Email and registered phone number do not match any student account.' },
      { status: 400 }
    );
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  try {
    await csvDb.users.update(user.id, {
      passwordHash,
      passwordResetToken: null,
      passwordResetExpiresAt: null,
    });
  } catch (err) {
    console.error('[forgot-password] Failed updating password:', err);
    return NextResponse.json(
      { error: 'Database took too long to respond. Please try again in a moment.' },
      { status: 503 }
    );
  }

  after(async () => {
    await recordAuditEvent({
      actorId: user.id,
      actorRole: Role.STUDENT,
      action: 'STUDENT_PASSWORD_RESET_IN_APP',
      targetType: 'User',
      targetId: user.id,
      details: {},
    }).catch(() => {});
  });

  return NextResponse.json({
    ok: true,
    message: 'Password updated! You can now sign in with your new password.',
  });
}
