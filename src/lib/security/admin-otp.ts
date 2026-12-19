import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { safeEqual } from './csrf';
import { hashPassword, verifyPassword } from './password';

export function verifyAdminRolePasskey(providedKey: string, role: Role): boolean {
  const trimmed = providedKey.trim();
  if (!trimmed) return false;

  if (role === Role.MASTER) {
    const expectedSuperKey = process.env.SUPERADMIN_AUTH_KEY || 'FEST-MASTER-2026-KEY';
    return safeEqual(trimmed, expectedSuperKey);
  }

  if (role === Role.ADMIN) {
    const expectedAdminKey =
      process.env.ADMIN_AUTH_KEY || process.env.ADMIN_INVITE_CODE || 'FEST-ADMIN-2026-KEY';
    return safeEqual(trimmed, expectedAdminKey);
  }

  return false;
}

export function getDefaultAdminSeeds() {
  return [
    {
      name: process.env.DEFAULT_SUPERADMIN_NAME || 'Master Control',
      email: (process.env.DEFAULT_SUPERADMIN_EMAIL || 'anushkasaha880+super@gmail.com').toLowerCase(),
      legacyEmail: 'superadmin@ayaschya.gcetts.ac.in',
      password: process.env.DEFAULT_SUPERADMIN_PASSWORD || 'Master@2026',
      passkey: process.env.SUPERADMIN_AUTH_KEY || 'FEST-MASTER-2026-KEY',
      role: Role.MASTER,
      displayRole: 'superadmin' as const,
    },
    {
      name: process.env.DEFAULT_ADMIN_NAME || 'Normal Admin',
      email: (process.env.DEFAULT_ADMIN_EMAIL || 'anushkasaha880@gmail.com').toLowerCase(),
      legacyEmail: 'admin@ayaschya.gcetts.ac.in',
      password: process.env.DEFAULT_ADMIN_PASSWORD || 'Admin@2026',
      passkey: process.env.ADMIN_AUTH_KEY || process.env.ADMIN_INVITE_CODE || 'FEST-ADMIN-2026-KEY',
      role: Role.ADMIN,
      displayRole: 'admin' as const,
    },
  ];
}

let adminsEnsuredPromise: Promise<void> | null = null;

/**
 * Ensure default Master Control and Admin accounts exist in csvDb.users (cached per warm container).
 */
export async function ensureDefaultAdmins(): Promise<void> {
  if (!adminsEnsuredPromise) {
    adminsEnsuredPromise = (async () => {
      const seeds = getDefaultAdminSeeds();
      for (const seed of seeds) {
        const existing = await csvDb.users.findByEmail(seed.email);
        if (existing) {
          const targetYear = seed.role === Role.MASTER ? 'Master Control' : 'Admin';
          const needsMetaUpdate = existing.name !== seed.name || existing.year !== targetYear;
          const passwordMatches = existing.passwordHash
            ? await verifyPassword(existing.passwordHash, seed.password)
            : false;
          if (needsMetaUpdate || !passwordMatches) {
            const passwordHash = passwordMatches
              ? existing.passwordHash
              : await hashPassword(seed.password);
            await csvDb.users.update(existing.id, {
              name: seed.name,
              year: targetYear,
              passwordHash,
            });
          }
          continue;
        }

        const legacy = await csvDb.users.findByEmail(seed.legacyEmail);
        if (legacy) {
          const targetYear = seed.role === Role.MASTER ? 'Master Control' : 'Admin';
          const passwordHash = await hashPassword(seed.password);
          await csvDb.users.update(legacy.id, {
            email: seed.email,
            name: seed.name,
            year: targetYear,
            passwordHash,
          });
          continue;
        }

        const passwordHash = await hashPassword(seed.password);
        await csvDb.users.create({
          email: seed.email,
          name: seed.name,
          phone: '+91 90000 00000',
          college: 'GCETTS, Serampore',
          department: 'Committee 2K26-27',
          year: seed.role === Role.MASTER ? 'Master Control' : 'Admin',
          role: seed.role,
          passwordHash,
          emailVerified: new Date().toISOString(),
          emailVerifyToken: null,
          totpSecret: null,
          totpEnabled: true,
          dpdpConsentAt: new Date().toISOString(),
          dpdpConsentText: 'Default Ayaschya 27 Admin Account',
          deletedAt: null,
        });
      }
    })().catch((err) => {
      adminsEnsuredPromise = null;
      throw err;
    });
  }
  return adminsEnsuredPromise;
}
