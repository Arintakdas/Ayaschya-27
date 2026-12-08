import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { getSiteSettings } from '@/lib/site-data';
import { AdminPortalClient } from '@/components/portals/AdminPortalClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin Portal',
  robots: { index: false, follow: false },
};

export default async function AdminPortalPage() {
  const session = await getPortalSession(Role.ADMIN);
  if (!session) {
    redirect('/admin/login');
  }

  const [games, settings, totalRegistrations] = await Promise.all([
    csvDb.games.listAll(),
    getSiteSettings(),
    csvDb.registrations.countAll(),
  ]);

  return (
    <AdminPortalClient
      userName={session.user.name}
      csrfToken={session.csrfToken}
      games={games}
      settings={settings}
      totalRegistrations={totalRegistrations}
    />
  );
}
