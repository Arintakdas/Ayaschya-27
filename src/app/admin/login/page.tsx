import type { Metadata } from 'next';
import { LoginShell } from '@/components/auth/LoginShell';
import { AdminAuthForm } from '@/components/auth/AdminAuthForm';
import { getActiveGames } from '@/lib/site-data';
import { getDefaultAdminSeeds } from '@/lib/security/admin-otp';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin Login',
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const games = await getActiveGames();
  const isDev = process.env.NODE_ENV !== 'production';
  const defaultAccounts = isDev
    ? getDefaultAdminSeeds().map((a) => ({
        name: a.name,
        role: a.displayRole,
        password: a.password,
        passkey: a.passkey,
      }))
    : [];

  return (
    <LoginShell games={games} portalLabel="PORTAL 02 // ADMIN BUNKER SIGN IN" vaultStyled>
      <AdminAuthForm defaultAccounts={defaultAccounts} />
    </LoginShell>
  );
}
