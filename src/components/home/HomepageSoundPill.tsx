'use client';

import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { setWatchSoundEnabled, subscribeWatchClock } from '@/lib/watch-sound';

export function HomepageSoundPill() {
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    return subscribeWatchClock(({ soundOn: active }) => {
      setSoundOn(active);
    });
  }, []);

  return (
    <button
      type="button"
      onClick={() => setWatchSoundEnabled(!soundOn)}
      aria-label={soundOn ? 'Turn ticking sound off' : 'Turn ticking sound on'}
      className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-[rgba(34,240,140,0.35)] bg-[#050A08]/88 px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F2F7F4] shadow-[0_6px_24px_rgba(0,0,0,0.55)] backdrop-blur-md transition-colors hover:border-[#22F08C] hover:text-[#22F08C]"
    >
      {soundOn ? (
        <>
          <Volume2 className="h-3.5 w-3.5 text-[#22F08C]" aria-hidden="true" />
          <span>Sound: ON</span>
        </>
      ) : (
        <>
          <VolumeX className="h-3.5 w-3.5 text-[#98ABA2]" aria-hidden="true" />
          <span>Sound: OFF</span>
        </>
      )}
    </button>
  );
}
