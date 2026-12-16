import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { verifyPassword } from '@/lib/security/password';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { createPortalSession } from '@/lib/security/session';
import { recordAuditEvent } from '@/lib/security/audit';
import { ensureDefaultAdmins, verifyAdminRolePasskey } from '@/lib/security/admin-otp';

const adminLoginSchema = z.object({
  name: z.string().trim().min(1).max(160),
  password: z.string().min(6).max(128),
  passkey: z.string().trim().min(4).max(128),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const ipRl = checkRateLimit(`admin-login-ip:${ip}`, 120, 15 * 60 * 1000);
  if (!ipRl.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Please wait and try again.' }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Admin Name, Password, and Passkey are required.' }, { status: 400 });
  }

  const acctRl = checkRateLimit(`admin-login:${ip}:${parsed.data.name.toLowerCase()}`, 25, 15 * 60 * 1000);
  if (!acctRl.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Please wait and try again.' }, { status: 429 });
  }

  await ensureDefaultAdmins();

  const user = await csvDb.users.findAdminOrMasterByIdentifier(parsed.data.name);
  if (!user || !user.passwordHash) {
    return NextResponse.json({ error: 'Invalid Admin Name, Password, or Passkey.' }, { status: 401 });
  }

  const passOk = await verifyPassword(user.passwordHash, parsed.data.password);
  const passkeyOk = verifyAdminRolePasskey(parsed.data.passkey, user.role);

  if (!passOk || !passkeyOk) {
    return NextResponse.json({ error: 'Invalid Admin Name, Password, or Passkey.' }, { status: 401 });
  }

  const { csrfToken } = await createPortalSession({
    userId: user.id,
    role: user.role,
    mfaVerified: true,
    webauthnVerified: user.role === Role.MASTER,
    userAgent: request.headers.get('user-agent') || undefined,
  });

  after(async () => {
    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: 'ADMIN_LOGIN_PASSKEY',
      targetType: 'User',
      targetId: user.id,
      details: { role: user.role },
    }).catch(() => {});
  });

  const displayRole = user.role === Role.MASTER ? 'superadmin' : 'admin';

  return NextResponse.json({
    ok: true,
    csrfToken,
    role: displayRole,
    fullName: user.name,
    redirectTo: user.role === Role.MASTER ? '/master' : '/admin',
  });
}
