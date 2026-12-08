'use client';

import React, { useEffect, useRef, useState } from 'react';

export function DoomsdayClock() {
  const [reducedMotion, setReducedMotion] = useState(true);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  if (reducedMotion) {
    return (
      <div className="flex w-full flex-col items-center">
        <img
          src="/asset/doomsday-hero.png"
          alt="Ayaschya 27 Doomsday Sentinel"
          width={440}
          height={420}
          className="h-80 w-auto max-w-full object-contain drop-shadow-[0_18px_38px_rgba(57,255,136,0.28)] sm:h-[420px]"
        />
      </div>
    );
  }

  return (
    <div
      className="relative flex h-80 w-full max-w-[440px] items-center justify-center sm:h-[420px]"
      style={{ perspective: '900px' }}
      onPointerMove={(e) => {
        if (!imgRef.current) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        imgRef.current.style.transform = `rotateX(${(-y * 14).toFixed(2)}deg) rotateY(${(x * 18).toFixed(2)}deg)`;
      }}
      onPointerLeave={() => {
        if (imgRef.current) {
          imgRef.current.style.transform = 'rotateX(0deg) rotateY(0deg)';
        }
      }}
    >
      <img
        ref={imgRef}
        src="/asset/doomsday-hero.png"
        alt="Ayaschya 27 Doomsday Sentinel"
        width={440}
        height={420}
        style={{ transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        className="h-full w-auto max-w-full select-none object-contain will-change-transform drop-shadow-[0_18px_38px_rgba(57,255,136,0.28)]"
      />
    </div>
  );
}
