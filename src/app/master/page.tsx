import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { getSiteSettings } from '@/lib/site-data';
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

  const [approvals, auditOrdered, payments, students, regs, games, settings] = await Promise.all([
    csvDb.approvals.listRecent(25),
    csvDb.auditLog.listOrdered(),
    csvDb.payments.listAll(),
    csvDb.users.listStudents(),
    csvDb.registrations.listAll(),
    csvDb.games.listAll(),
    getSiteSettings(),
  ]);

  const studentById = new Map(students.map((s) => [s.id, s]));
  const gameById = new Map(games.map((g) => [g.id, g]));

  // Resolve actor names for audit log (including admins/masters if present)
  const actorIds = Array.from(
    new Set(auditOrdered.map((a) => a.actorId).filter((id): id is string => Boolean(id)))
  );
  const actorMap = new Map<string, string>();
  for (const s of students) actorMap.set(s.id, `${s.name} (${s.email})`);
  await Promise.all(
    actorIds
      .filter((id) => !actorMap.has(id))
      .map(async (id) => {
        const u = await csvDb.users.findById(id).catch(() => null);
        if (u) actorMap.set(id, `${u.name} (${u.email})`);
      })
  );

  const auditLogs = [...auditOrdered]
    .reverse()
    .slice(0, 120)
    .map((a) => ({
      id: a.id,
      seq: a.seq,
      actorId: a.actorId || 'SYSTEM',
      actorName: (a.actorId && actorMap.get(a.actorId)) || a.actorId || 'SYSTEM',
      actorRole: a.actorRole || 'SYSTEM',
      action: a.action,
      targetType: a.targetType || '',
      targetId: a.targetId || '',
      detailsJson: a.detailsJson,
      createdAt: a.createdAt,
    }));

  const transactions = [...payments]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((p) => {
      const stu = studentById.get(p.studentId);
      const confirmer = p.confirmedBy ? actorMap.get(p.confirmedBy) || p.confirmedBy : '';
      return {
        id: p.id,
        studentId: p.studentId,
        studentName: stu?.name || p.studentId,
        studentEmail: stu?.email || '',
        amountPaise: p.amountPaise,
        method: p.method || 'PENDING',
        status: p.status,
        receiptNo: p.receiptNo || '',
        reference: p.reference || '',
        confirmedBy: confirmer,
        confirmedAt: p.confirmedAt || p.updatedAt,
      };
    });

  const studentSummaries = students.map((s) => {
    const sRegs = regs.filter((r) => r.userId === s.id);
    const pay = payments.find((p) => p.studentId === s.id) ?? null;
    const gameNames = sRegs.map((r) => gameById.get(r.gameId)?.name || 'Event');
    const duePaise = sRegs.reduce(
      (sum, r) => sum + (gameById.get(r.gameId)?.entryFeePaise ?? r.amountPaise),
      0
    );
    return {
      id: s.id,
      name: s.name,
      email: s.email,
      college: s.college || 'GCETTS',
      gamesCount: sRegs.length,
      gameNames,
      status: (pay?.status === 'PAID'
        ? 'PAID'
        : sRegs.length > 0
          ? 'PENDING'
          : 'INTERESTED') as 'INTERESTED' | 'PENDING' | 'PAID',
      method: pay?.method || null,
      receiptNo: pay?.receiptNo || null,
      amountPaise: pay?.status === 'PAID' ? pay.amountPaise : duePaise,
    };
  });

  return (
    <MasterPortalClient
      user={{ id: session.user.id, name: session.user.name }}
      csrfToken={session.csrfToken}
      approvals={approvals}
      auditLogs={auditLogs}
      transactions={transactions}
      students={studentSummaries}
      initialQr={{
        activeSlot: settings.active_payment_qr === '2' ? '2' : '1',
        qr1Data: settings.payment_qr_1_data || '',
        qr2Data: settings.payment_qr_2_data || '',
      }}
    />
  );
}
