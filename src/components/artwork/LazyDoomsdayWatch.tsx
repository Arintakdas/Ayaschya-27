'use client';

import dynamic from 'next/dynamic';

export const LazyDoomsdayWatch = dynamic(
  () => import('./DoomsdayPendulumWatch').then((m) => m.DoomsdayPendulumWatch),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[360px] w-full items-center justify-center sm:h-[460px]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-24 w-24 animate-pulse rounded-full border-2 border-[#cbc6ac]/40 bg-[#10291e]/60" />
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#98ABA2]">
            Calibrating Chrono Pendulum...
          </p>
        </div>
      </div>
    ),
  }
);
