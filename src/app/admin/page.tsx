import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { csvDb } from '@/lib/db';
import { PaymentStatus, Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { getSiteSettings } from '@/lib/site-data';
import { AdminPortalClient, type AdminStudentRow } from '@/components/portals/AdminPortalClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin Payment Desk',
  robots: { index: false, follow: false },
};

export default async function AdminPortalPage() {
  const session = await getPortalSession(Role.ADMIN);
  if (!session) {
    redirect('/admin/login');
  }

  const [games, students, allRegs, allPayments, emailLogs, settings, organizers, sponsors] = await Promise.all([
    csvDb.games.listAll(),
    csvDb.users.listStudents(),
    csvDb.registrations.listAll(),
    csvDb.payments.listAll(),
    csvDb.emailLogs.listAll(),
    getSiteSettings(),
    csvDb.organizers.listActive(),
    csvDb.sponsors.listActive(),
  ]);

  const gameById = new Map(games.map((g) => [g.id, g]));
  const paymentByStudent = new Map(allPayments.map((p) => [p.studentId, p]));

  const regCountsByGame = new Map<string, number>();
  for (const r of allRegs) {
    regCountsByGame.set(r.gameId, (regCountsByGame.get(r.gameId) || 0) + 1);
  }

  const gamesWithCounts = games.map((g) => ({
    ...g,
    registeredCount: regCountsByGame.get(g.id) || 0,
  }));

  const studentRows: AdminStudentRow[] = students.map((s) => {
    const regs = allRegs.filter((r) => r.userId === s.id);
    const pay = paymentByStudent.get(s.id) ?? null;
    const chosenGames = regs.map((r) => {
      const g = gameById.get(r.gameId);
      return {
        gameId: r.gameId,
        name: g?.name || 'Event',
        pricePaise: g?.entryFeePaise ?? r.amountPaise,
        ticketCode: r.ticketCode,
        paymentStatus: r.paymentStatus,
      };
    });
    const totalPaise = chosenGames.reduce((sum, g) => sum + g.pricePaise, 0);
    const paidFromRegsPaise = chosenGames
      .filter((g) => g.paymentStatus === PaymentStatus.PAID || g.paymentStatus === PaymentStatus.FREE)
      .reduce((sum, g) => sum + g.pricePaise, 0);
    const paidTotalPaise =
      pay?.status === 'PAID'
        ? Math.max(pay.amountPaise, paidFromRegsPaise)
        : paidFromRegsPaise;

    const emailLog =
      emailLogs.find((e) => e.to === s.email && e.template === 'PAYMENT_CONFIRMATION') ?? null;

    return {
      id: s.id,
      name: s.name,
      email: s.email,
      phone: s.phone || '',
      college: s.college || '',
      department: s.department || '',
      year: s.year || '',
      status: pay?.status === 'PAID' ? 'PAID' : regs.length > 0 ? 'PENDING' : 'INTERESTED',
      method: pay?.method || null,
      receiptNo: pay?.receiptNo || null,
      reference: pay?.reference || null,
      totalPaise: pay?.status === 'PAID' ? Math.max(pay.amountPaise, totalPaise) : totalPaise,
      paidTotalPaise,
      games: chosenGames,
      emailStatus: emailLog?.status || null,
    };
  });

  return (
    <AdminPortalClient
      userName={session.user.name}
      csrfToken={session.csrfToken}
      games={gamesWithCounts}
      students={studentRows}
      settings={settings}
      organizers={organizers}
      sponsors={sponsors}
      totalRegistrations={allRegs.length}
    />
  );
}
