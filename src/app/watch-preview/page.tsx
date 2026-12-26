import type { Metadata } from 'next';
import { DoomsdayPendulumWatch } from '@/components/artwork/DoomsdayPendulumWatch';

export const metadata: Metadata = {
  title: 'Pendulum Stopwatch Preview',
  robots: { index: false, follow: false },
};

export default function WatchPreviewPage() {
  return (
    <main
      className="relative flex min-h-screen flex-col items-center justify-start overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 22% 38%, rgba(114, 134, 62, 0.55) 0%, rgba(34, 68, 42, 0.85) 42%, rgba(9, 24, 17, 1) 100%)',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-45"
        style={{
          backgroundImage: 'url(/asset/storm-bg.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          mixBlendMode: 'overlay',
        }}
      />
      <div className="relative z-10 flex w-full flex-col items-center">
        <DoomsdayPendulumWatch />
      </div>
    </main>
  );
}
