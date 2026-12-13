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

  const [games, rawRegs, payment, settings] = await Promise.all([
    csvDb.games.listActive(),
    csvDb.registrations.listByUserId(session.userId),
    csvDb.payments.findByStudentId(session.userId),
    getSiteSettings(),
  ]);

  const gameById = new Map(games.map((g) => [g.id, g]));
  const registrations = rawRegs.map((r) => {
    const g = gameById.get(r.gameId);
    return {
      id: r.id,
      gameId: r.gameId,
      ticketCode: r.ticketCode,
      paymentStatus: r.paymentStatus,
      amountPaise: g?.entryFeePaise ?? r.amountPaise,
      game: { name: g?.name || 'Event', slug: g?.slug || '' },
    };
  });

  return (
    <StudentPortalClient
      user={{
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        emailVerified: session.user.emailVerified,
        avatarUrl: session.user.avatarUrl,
      }}
      csrfToken={session.csrfToken}
      games={games}
      registrations={registrations}
      payment={payment}
      organiserPublicKeyJson={settings.organiser_e2e_public_key}
    />
  );
}
