import type { Metadata } from 'next';
import { LoginShell } from '@/components/auth/LoginShell';
import { AdminAuthForm } from '@/components/auth/AdminAuthForm';
import { getActiveGames } from '@/lib/site-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin Login',
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const games = await getActiveGames();
  return (
    <LoginShell games={games} portalLabel="PORTAL 02 // ADMIN MFA ACCESS">
      <AdminAuthForm />
    </LoginShell>
  );
}
