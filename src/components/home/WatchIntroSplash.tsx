'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LazyDoomsdayWatch } from '@/components/artwork/LazyDoomsdayWatch';
import { setWatchSoundEnabled } from '@/lib/watch-sound';

let introPlayedThisLoad = false;
const HOLD_BEFORE_DROP_MS = 29000;
const FADE_AFTER_DROP_MS = 450;
const UNMOUNT_AFTER_DROP_MS = 1000;
const FALLBACK_MAX_WAIT_MS = 4000;

export function WatchIntroSplash() {
  const [mounted, setMounted] = useState(true);
  const [exiting, setExiting] = useState(false);
  const [fading, setFading] = useState(false);
  const sequenceStartedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const startThirtySecondExitSequence = useCallback(() => {
    if (sequenceStartedRef.current) return;
    sequenceStartedRef.current = true;
    clearAllTimers();

    const dropOutTimer = window.setTimeout(() => {
      setExiting(true);
    }, HOLD_BEFORE_DROP_MS);

    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, HOLD_BEFORE_DROP_MS + FADE_AFTER_DROP_MS);

    const hideTimer = window.setTimeout(() => {
      introPlayedThisLoad = true;
      setMounted(false);
    }, HOLD_BEFORE_DROP_MS + UNMOUNT_AFTER_DROP_MS);

    timersRef.current.push(dropOutTimer, fadeTimer, hideTimer);
  }, [clearAllTimers]);

  useEffect(() => {
    if (window.location.hash || introPlayedThisLoad) {
      setMounted(false);
      return;
    }

    // Sound starts mandatory on site load while watch drops from top & swings
    setWatchSoundEnabled(true);

    // Fallback in case the dynamic WebGL chunk stalls briefly on slow connections
    const fallbackTimer = window.setTimeout(() => {
      startThirtySecondExitSequence();
    }, FALLBACK_MAX_WAIT_MS);
    timersRef.current.push(fallbackTimer);

    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers, startThirtySecondExitSequence]);

  if (!mounted) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ayaschya 27 Countdown Intro"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-2 py-4 transition-opacity duration-500 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        backgroundColor: '#050a08',
        backgroundImage:
          "radial-gradient(ellipse at center, rgba(5, 10, 8, 0.25) 0%, rgba(5, 10, 8, 0.88) 100%), linear-gradient(to bottom, rgba(5, 10, 8, 0.45), rgba(5, 10, 8, 0.78)), url('/asset/storm-bg.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center">
        <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.24em] text-[#22F08C]/90 sm:text-xs">
          GCETTS // TEXAVISION 2K27
        </p>
        <LazyDoomsdayWatch
          compact
          showSoundToggle={false}
          introDropPhysics
          exiting={exiting}
          onReady={startThirtySecondExitSequence}
        />
      </div>
    </div>
  );
}
