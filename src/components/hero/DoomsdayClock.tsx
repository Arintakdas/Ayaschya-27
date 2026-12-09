'use client';

import React, { useEffect, useRef, useState } from 'react';

export function DoomsdayClock() {
  const [reducedMotion, setReducedMotion] = useState(true);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    const handleMove = (e: PointerEvent) => {
      if (!imgRef.current) return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      // Subtle 8-12px parallax with zero 3D box tilt
      const tx = (nx * 18).toFixed(1);
      const ty = (ny * 14).toFixed(1);
      imgRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [reducedMotion]);

  return (
    <div className="relative flex w-full max-w-[480px] items-start justify-center lg:justify-end">
      {/* Faint emerald rim aura behind silhouette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 bottom-10 top-6 -z-10 rounded-full bg-[radial-gradient(circle,rgba(34,240,140,0.16)_0%,transparent_68%)] blur-2xl"
      />
      <img
        ref={imgRef}
        src="/asset/doomsday-hero.png"
        alt="Ayaschya 27 Doomsday Sentinel"
        width={480}
        height={460}
        style={{ transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        className="doom-mask-fade h-60 w-auto max-w-full select-none object-contain will-change-transform drop-shadow-[0_0_24px_rgba(34,240,140,0.18)] sm:h-80 md:h-[440px] lg:h-[480px]"
      />
    </div>
  );
}
