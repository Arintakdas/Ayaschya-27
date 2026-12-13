import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';

export const PORTAL_COOKIE_NAMES: Record<Role, string> = {
  STUDENT: 'ayaschya_student_sess',
  ADMIN: 'ayaschya_admin_sess',
  MASTER: 'ayaschya_master_sess',
};

const PORTAL_TTL_MS: Record<Role, number> = {
  STUDENT: 2 * 60 * 60 * 1000,
  ADMIN: 60 * 60 * 1000,
  MASTER: 30 * 60 * 1000,
};

export function hashToken(rawToken: string): string {
  const secret = process.env.SESSION_SECRET || 'dev-session-secret';
  return crypto.createHmac('sha256', secret).update(rawToken).digest('hex');
}

export interface CreateSessionOptions {
  userId: string;
  role: Role;
  mfaVerified?: boolean;
  webauthnVerified?: boolean;
  rotatedFrom?: string;
  ipHash?: string;
  userAgent?: string;
}

export async function createPortalSession(opts: CreateSessionOptions) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + PORTAL_TTL_MS[opts.role]);

  const session = await csvDb.sessions.create({
    userId: opts.userId,
    role: opts.role,
    tokenHash,
    csrfToken,
    mfaVerified: opts.mfaVerified ?? false,
    webauthnVerified: opts.webauthnVerified ?? false,
    expiresAt: expiresAt.toISOString(),
    rotatedFrom: opts.rotatedFrom ?? null,
    ipHash: opts.ipHash ?? null,
    userAgent: opts.userAgent ?? null,
  });

  const isHttps =
    process.env.VERCEL === '1' ||
    Boolean(process.env.NEXT_PUBLIC_APP_URL?.startsWith('https://'));

  const cookieStore = await cookies();
  cookieStore.set(PORTAL_COOKIE_NAMES[opts.role], rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && isHttps,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });

  return { session, rawToken, csrfToken };
}

export async function getPortalSession(expectedRole: Role) {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(PORTAL_COOKIE_NAMES[expectedRole])?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const session = await csvDb.sessions.findByTokenHash(tokenHash);
  if (!session) return null;

  if (new Date(session.expiresAt) <= new Date()) {
    await csvDb.sessions.deleteById(session.id).catch(() => {});
    return null;
  }

  const user = await csvDb.users.findById(session.userId);
  if (!user || user.deletedAt) return null;

  if (session.role !== expectedRole || user.role !== expectedRole) {
    return null;
  }
  if (expectedRole === Role.ADMIN && !session.mfaVerified) {
    return null;
  }
  if (expectedRole === Role.MASTER && !session.webauthnVerified) {
    return null;
  }

  return {
    ...session,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      emailVerified: user.emailVerified,
      totpEnabled: user.totpEnabled,
      avatarUrl: user.avatarUrl ?? null,
      deletedAt: user.deletedAt,
    },
  };
}

export async function rotatePortalSession(currentSessionId: string, expectedRole: Role) {
  const existing = await csvDb.sessions.findById(currentSessionId);
  if (!existing || existing.role !== expectedRole) {
    throw new Error('Cannot rotate invalid session');
  }
  await csvDb.sessions.deleteById(currentSessionId);
  return createPortalSession({
    userId: existing.userId,
    role: expectedRole,
    mfaVerified: existing.mfaVerified,
    webauthnVerified: existing.webauthnVerified,
    rotatedFrom: existing.id,
  });
}

export async function destroyPortalSession(expectedRole: Role) {
  const cookieStore = await cookies();
  const cookieName = PORTAL_COOKIE_NAMES[expectedRole];
  const rawToken = cookieStore.get(cookieName)?.value;
  if (rawToken) {
    await csvDb.sessions.deleteByTokenHash(hashToken(rawToken));
  }
  cookieStore.delete(cookieName);
}

export function assertPortalRole(
  sessionRole: Role | null | undefined,
  requiredRole: Role
): boolean {
  if (!sessionRole) return false;
  return sessionRole === requiredRole;
}
