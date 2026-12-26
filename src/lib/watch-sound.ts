'use client';

type Listener = (state: { nowMs: number; soundOn: boolean }) => void;

const listeners = new Set<Listener>();
let soundEnabled = true;
let audioCtx: AudioContext | null = null;
let tickFlip = false;
let loopTimer: number | null = null;
let unlockAttached = false;
let stopAudioAfterIntro = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

function attachUnlockListeners() {
  if (unlockAttached || typeof window === 'undefined') return;
  unlockAttached = true;

  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx && ctx.state === 'running') {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
      window.removeEventListener('touchstart', unlock, true);
    }
  };

  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  window.addEventListener('keydown', unlock, { capture: true, passive: true });
  window.addEventListener('touchstart', unlock, { capture: true, passive: true });
}

function playMechanicalTick() {
  if (!soundEnabled || stopAudioAfterIntro || typeof document === 'undefined' || document.hidden) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
    return;
  }

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  tickFlip = !tickFlip;
  osc.frequency.setValueAtTime(tickFlip ? 1920 : 1460, now);
  osc.frequency.exponentialRampToValueAtTime(tickFlip ? 510 : 390, now + 0.025);
  gain.gain.setValueAtTime(0.085, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.036);
}

function notifyAll(nowMs: number) {
  for (const fn of listeners) {
    fn({ nowMs, soundOn: soundEnabled });
  }
}

function scheduleNextSecond() {
  if (loopTimer !== null || listeners.size === 0 || typeof window === 'undefined') return;
  const now = Date.now();
  const delay = Math.max(15, 1000 - (now % 1000));
  loopTimer = window.setTimeout(() => {
    loopTimer = null;
    const exactNow = Date.now();
    playMechanicalTick();
    notifyAll(exactNow);
    scheduleNextSecond();
  }, delay);
}

export function subscribeWatchClock(listener: Listener): () => void {
  listeners.add(listener);
  attachUnlockListeners();
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  listener({ nowMs: Date.now(), soundOn: soundEnabled });
  scheduleNextSecond();

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && loopTimer !== null) {
      window.clearTimeout(loopTimer);
      loopTimer = null;
    }
  };
}

export function setWatchSoundEnabled(next: boolean) {
  soundEnabled = next;
  stopAudioAfterIntro = !next;
  if (next) {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }
  notifyAll(Date.now());
}

export function getWatchSoundEnabled(): boolean {
  return soundEnabled;
}
