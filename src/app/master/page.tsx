import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { MasterPortalClient } from '@/components/portals/MasterPortalClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Master Launch-Key Vault',
  robots: { index: false, follow: false },
};

export default async function MasterPortalPage() {
  const session = await getPortalSession(Role.MASTER);
  if (!session) {
    redirect('/master/login');
  }

  const approvals = await csvDb.approvals.listRecent(25);

  return (
    <MasterPortalClient
      user={{ id: session.user.id, name: session.user.name }}
      csrfToken={session.csrfToken}
      approvals={approvals}
    />
  );
}
