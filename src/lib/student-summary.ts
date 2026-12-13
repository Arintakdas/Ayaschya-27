import { mutateCsvTable } from './csv-db';
import { csvDb } from './db';

export const STUDENT_SUMMARY_HEADERS = [
  'uniqueId',
  'name',
  'email',
  'phone',
  'college',
  'department',
  'year',
  'selectedGames',
  'selectedCount',
  'freeGames',
  'paidGames',
  'totalINR',
  'paymentStatus',
  'paymentMethod',
  'receiptNo',
  'updatedAt',
];

/**
 * Syncs a consolidated human-readable row into the `student_summary` tab
 * (Google Sheet + data/student_summary.csv) for instant organizer visibility.
 */
export async function syncStudentSummarySheet(studentId: string): Promise<void> {
  const [student, regs, payment, games] = await Promise.all([
    csvDb.users.findById(studentId),
    csvDb.registrations.listByUserId(studentId),
    csvDb.payments.findByStudentId(studentId),
    csvDb.games.listAll(),
  ]);

  if (!student || student.deletedAt) return;

  const gameById = new Map(games.map((g) => [g.id, g]));
  const selectedNames: string[] = [];
  const freeNames: string[] = [];
  const paidNames: string[] = [];
  let totalPaise = 0;

  for (const r of regs) {
    const g = gameById.get(r.gameId);
    const name = g?.name || 'Event';
    const fee = g?.entryFeePaise ?? r.amountPaise;
    selectedNames.push(name);
    if (fee === 0) {
      freeNames.push(name);
    } else {
      paidNames.push(`${name} (INR ${(fee / 100).toFixed(0)})`);
    }
    totalPaise += fee;
  }

  const status =
    payment?.status === 'PAID'
      ? 'PAID'
      : regs.length > 0
        ? 'PENDING PAYMENT'
        : 'REGISTERED (NO GAMES SELECTED)';

  const rowRecord: Record<string, unknown> = {
    uniqueId: student.id,
    name: student.name,
    email: student.email,
    phone: student.phone || '',
    college: student.college || '',
    department: student.department || '',
    year: student.year || '',
    selectedGames: selectedNames.length > 0 ? selectedNames.join(', ') : 'None yet',
    selectedCount: String(selectedNames.length),
    freeGames: freeNames.length > 0 ? freeNames.join(', ') : 'None',
    paidGames: paidNames.length > 0 ? paidNames.join(', ') : 'None',
    totalINR: ((payment?.status === 'PAID' ? payment.amountPaise : totalPaise) / 100).toFixed(2),
    paymentStatus: status,
    paymentMethod: payment?.method || '',
    receiptNo: payment?.receiptNo || '',
    updatedAt: new Date().toISOString(),
  };

  await mutateCsvTable('student_summary', STUDENT_SUMMARY_HEADERS, (rows) => {
    const others = rows.filter((r) => r.uniqueId !== student.id);
    return {
      rows: [...others, rowRecord],
      result: undefined,
    };
  });
}
