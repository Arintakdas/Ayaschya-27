import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { LoginShell } from '@/components/auth/LoginShell';
import { StudentAuthForm } from '@/components/auth/StudentAuthForm';
import { getActiveGames } from '@/lib/site-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Student Login',
  robots: { index: false, follow: false },
};

export default async function StudentLoginPage() {
  const games = await getActiveGames();
  return (
    <LoginShell games={games} portalLabel="PORTAL 01 // STUDENT ACCESS">
      <Suspense fallback={<p className="font-mono text-xs text-[#98ABA2]">Loading portal...</p>}>
        <StudentAuthForm />
      </Suspense>
    </LoginShell>
  );
}
