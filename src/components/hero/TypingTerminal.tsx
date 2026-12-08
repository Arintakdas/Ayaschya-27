'use client';

import React, { useEffect, useState } from 'react';

const LINES = [
  '> INIT // GCETTS_BUNKER_OS v27.0',
  '> SECTOR: 12 WILLIAM CAREY ROAD, SERAMPORE',
  '> PROTOCOL: TEXAVISION 2K27 // AVENGERS: DOOMSDAY',
  '> STATUS: 19 ARENAS ARMED // AWAITING CONTENDERS_',
];

export function TypingTerminal() {
  const [displayedCount, setDisplayedCount] = useState(0);
  const fullText = LINES.join('\n');

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplayedCount(fullText.length);
      return;
    }

    const timer = setInterval(() => {
      setDisplayedCount((prev) => {
        if (prev >= fullText.length) {
          clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, 22);

    return () => clearInterval(timer);
  }, [fullText]);

  return (
    <div className="rounded-lg border border-border bg-card/90 p-4 font-mono text-xs leading-relaxed text-silver-green shadow-[0_0_24px_rgba(57,255,136,0.08)] sm:text-sm">
      <div className="mb-2 flex items-center gap-2 border-b border-border pb-2 text-[11px] uppercase tracking-widest text-muted">
        <span className="inline-block h-2 w-2 rounded-full bg-glow" />
        <span>BUNKER-TERMINAL // AYASCHYA-27</span>
      </div>
      <pre className="whitespace-pre-wrap break-words text-ink">
        {fullText.slice(0, displayedCount)}
        <span className="inline-block h-3.5 w-2 animate-pulse bg-glow align-middle" aria-hidden="true" />
      </pre>
    </div>
  );
}
