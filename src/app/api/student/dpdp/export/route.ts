import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';

export async function GET() {
  const session = await getPortalSession(Role.STUDENT);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [user, regs, games] = await Promise.all([
    csvDb.users.findById(session.userId),
    csvDb.registrations.listByUserId(session.userId),
    csvDb.games.listAll(),
  ]);
  const gameById = new Map(games.map((g) => [g.id, g]));

  await csvDb.dpdpRequests.create({
    userId: session.userId,
    type: 'EXPORT',
    status: 'COMPLETED',
  });

  const exportData = user
    ? {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        college: user.college,
        department: user.department,
        year: user.year,
        dpdpConsentAt: user.dpdpConsentAt,
        createdAt: user.createdAt,
        registrations: regs.map((r) => ({
          ticketCode: r.ticketCode,
          paymentStatus: r.paymentStatus,
          amountPaise: r.amountPaise,
          createdAt: r.createdAt,
          game: {
            name: gameById.get(r.gameId)?.name ?? null,
            slug: gameById.get(r.gameId)?.slug ?? null,
          },
        })),
      }
    : null;

  return new NextResponse(
    JSON.stringify({ exportedAt: new Date().toISOString(), data: exportData }, null, 2),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': 'attachment; filename="ayaschya27-dpdp-export.json"',
      },
    }
  );
}
