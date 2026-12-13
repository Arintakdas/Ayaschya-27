import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginShell } from '@/components/auth/LoginShell';
import { StudentAuthForm } from '@/components/auth/StudentAuthForm';
import { getActiveGames } from '@/lib/site-data';
import { getPortalSession } from '@/lib/security/session';
import { Role } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Student Login',
  robots: { index: false, follow: false },
};

export default async function StudentLoginPage() {
  const existingSession = await getPortalSession(Role.STUDENT);
  if (existingSession) {
    redirect('/student');
  }

  const games = await getActiveGames();
  return (
    <LoginShell games={games} portalLabel="PORTAL 01 // STUDENT ACCESS">
      <Suspense fallback={<p className="font-mono text-xs text-[#98ABA2]">Loading portal...</p>}>
        <StudentAuthForm />
      </Suspense>
    </LoginShell>
  );
}
