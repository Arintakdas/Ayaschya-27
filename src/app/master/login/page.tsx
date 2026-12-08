import type { Metadata } from 'next';
import { LoginShell } from '@/components/auth/LoginShell';
import { MasterVaultForm } from '@/components/auth/MasterVaultForm';
import { getActiveGames } from '@/lib/site-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Master Launch-Key Vault',
  robots: { index: false, follow: false },
};

export default async function MasterLoginPage() {
  const games = await getActiveGames();
  return (
    <LoginShell games={games} portalLabel="PORTAL 03 // MASTER LAUNCH-KEY VAULT" vaultStyled>
      <MasterVaultForm />
    </LoginShell>
  );
}
