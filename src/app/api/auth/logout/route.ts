import { NextResponse } from 'next/server';
import { Role } from '@/lib/types';
import { destroyPortalSession } from '@/lib/security/session';

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const portal = searchParams.get('portal')?.toUpperCase();
  const role =
    portal === 'ADMIN'
      ? Role.ADMIN
      : portal === 'MASTER'
        ? Role.MASTER
        : Role.STUDENT;

  await destroyPortalSession(role);
  return NextResponse.json({ ok: true });
}
