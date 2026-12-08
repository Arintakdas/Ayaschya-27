'use client';

import React, { useEffect, useState } from 'react';

const TERMINAL_LINES = [
  '$ boot --host gcetts-serampore --fest ayaschya-27',
  '> ORG: GCETTS Students\' Activity & Welfare Committee 2K26-27',
  '> CAMPUS: 12 William Carey Road, Hooghly 712201',
  '> EVENTS: 19 competitions across Technical, Gaming & Creative',
  '> VENUE/DATE: TBA — STANDBY FOR DISPATCH',
];

export function TypingTerminal() {
  const fullText = TERMINAL_LINES.join('\n');
  const [count, setCount] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setCount(fullText.length);
      return;
    }

    const interval = setInterval(() => {
      setCount((prev) => {
        if (prev >= fullText.length) {
          clearInterval(interval);
          return prev;
        }
        return prev + 2;
      });
    }, 18);

    return () => clearInterval(interval);
  }, [fullText]);

  return (
    <div className="overflow-hidden rounded-[14px] border border-[rgba(34,240,140,0.18)] bg-[#050A08]/75 backdrop-blur-md">
      {/* Window Header with 3 dots */}
      <div className="flex items-center justify-between border-b border-[rgba(34,240,140,0.14)] px-4 py-2.5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]/80" />
        </div>
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#98ABA2]">
          BUNKER-TERMINAL // v27.0
        </span>
      </div>

      <div className="p-4 font-mono text-xs leading-relaxed text-[#C2D4CA] sm:text-[13px]">
        <pre className="whitespace-pre-wrap break-words">
          {fullText.slice(0, count)}
          <span
            className="ml-0.5 inline-block h-3.5 w-2 animate-pulse bg-[#22F08C] align-middle"
            aria-hidden="true"
          />
        </pre>
      </div>
    </div>
  );
}
