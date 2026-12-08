import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');
  if (!token) {
    return NextResponse.json({ error: 'Missing token' }, { status: 400 });
  }

  const user = await csvDb.users.findByVerifyToken(token);
  if (!user) {
    return NextResponse.json({ error: 'Invalid or expired verification token' }, { status: 400 });
  }

  await csvDb.users.update(user.id, {
    emailVerified: new Date().toISOString(),
    emailVerifyToken: null,
  });

  return NextResponse.redirect(new URL('/student/login?verified=1', request.url));
}
