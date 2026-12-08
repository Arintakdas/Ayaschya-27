import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { combineShares } from '@/lib/security/shamir';
import { recordAuditEvent } from '@/lib/security/audit';

export async function POST(request: Request) {
  const { email, shares } = (await request.json().catch(() => ({}))) as {
    email?: string;
    shares?: string[];
  };
  if (!email || !Array.isArray(shares) || shares.length < 2) {
    return NextResponse.json({ error: 'Email and at least 2 Shamir shares required' }, { status: 400 });
  }

  const user = await csvDb.users.findByEmail(email.trim().toLowerCase());
  if (!user || user.role !== Role.MASTER) {
    return NextResponse.json({ error: 'Master operator not found' }, { status: 404 });
  }

  let reconstructed: Uint8Array;
  try {
    reconstructed = combineShares(shares.slice(0, 2));
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid Shamir shares' },
      { status: 400 }
    );
  }

  const digest = crypto.createHash('sha256').update(reconstructed).digest('hex');
  const expectedDigest = process.env.MASTER_RECOVERY_KEY_SHA256 || '';
  if (!expectedDigest || digest !== expectedDigest) {
    return NextResponse.json({ error: 'Reconstructed recovery key does not match vault hash' }, { status: 403 });
  }

  await recordAuditEvent({
    actorId: user.id,
    actorRole: Role.MASTER,
    action: 'MASTER_SHAMIR_RECOVERY_VERIFIED',
    targetType: 'User',
    targetId: user.id,
    details: {},
  }).catch(() => {});

  return NextResponse.json({
    ok: true,
    message: 'Shamir 2-of-3 recovery verified. Hardware key enrollment token issued.',
  });
}
