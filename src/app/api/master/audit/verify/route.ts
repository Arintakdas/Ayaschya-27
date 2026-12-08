import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyAuditChainEntries } from '@/lib/security/audit';

export async function GET() {
  const session = await getPortalSession(Role.MASTER);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const entries = await csvDb.auditLog.listOrdered();
  const result = verifyAuditChainEntries(entries);
  return NextResponse.json(result);
}
