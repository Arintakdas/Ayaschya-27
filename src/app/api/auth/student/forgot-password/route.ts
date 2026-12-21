import crypto from 'node:crypto';
import { after, NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { sendPasswordResetEmail } from '@/lib/email';

export const maxDuration = 30;

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const ipRl = checkRateLimit(`forgot-ip:${ip}`, 200, 15 * 60 * 1000);
  if (!ipRl.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const { email } = (await request.json().catch(() => ({}))) as { email?: string };
  if (!email) {
    return NextResponse.json({ error: 'Email required' }, { status: 400 });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const acctRl = checkRateLimit(`forgot:${ip}:${normalizedEmail}`, 5, 15 * 60 * 1000);
  if (!acctRl.allowed) {
    return NextResponse.json({ error: 'Too many reset requests for this email. Please wait.' }, { status: 429 });
  }

  const user = await csvDb.users.findByEmail(normalizedEmail);
  let devResetUrl: string | undefined;

  if (user && !user.deletedAt) {
    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    try {
      await csvDb.users.update(user.id, {
        passwordResetToken: token,
        passwordResetExpiresAt: expiresAt,
      });
    } catch (err) {
      console.error('[forgot-password] Failed saving reset token:', err);
      return NextResponse.json(
        { error: 'Database took too long to respond. Please try again in a moment.' },
        { status: 503 }
      );
    }
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    const resetUrl = `${baseUrl}/student/login?resetToken=${token}`;
    after(async () => {
      await sendPasswordResetEmail(user.email, user.name, resetUrl).catch((err) => {
        console.error('[forgot-password] Email send failed:', err);
      });
    });
    if (process.env.NODE_ENV !== 'production') {
      devResetUrl = resetUrl;
    }
  }

  return NextResponse.json({
    ok: true,
    message: 'If an account exists for that email, a reset link has been sent.',
    ...(devResetUrl ? { resetUrl: devResetUrl } : {}),
  });
}
