import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { getSiteSettings } from '@/lib/site-data';
import { StudentPortalClient } from '@/components/portals/StudentPortalClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Student Portal',
  robots: { index: false, follow: false },
};

export default async function StudentPortalPage() {
  const session = await getPortalSession(Role.STUDENT);
  if (!session) {
    redirect('/student/login');
  }

  const [games, rawRegs, settings] = await Promise.all([
    csvDb.games.listActive(),
    csvDb.registrations.listByUserId(session.userId),
    getSiteSettings(),
  ]);

  const gameById = new Map(games.map((g) => [g.id, g]));
  const registrations = rawRegs.map((r) => {
    const g = gameById.get(r.gameId);
    return {
      id: r.id,
      ticketCode: r.ticketCode,
      paymentStatus: r.paymentStatus,
      game: { name: g?.name || 'Event', slug: g?.slug || '' },
    };
  });

  return (
    <StudentPortalClient
      user={{
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        emailVerified: session.user.emailVerified ? new Date(session.user.emailVerified) : null,
      }}
      csrfToken={session.csrfToken}
      games={games}
      registrations={registrations}
      organiserPublicKeyJson={settings.organiser_e2e_public_key}
    />
  );
}
