import { useArcadeStore } from '../store/arcade';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!useArcadeStore.getState().soundEnabled) return null;
  const Ctor =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function beep(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0,
) {
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export type SoundKind = 'click' | 'move' | 'merge' | 'eat' | 'flag' | 'drop' | 'win' | 'lose';

export function playArcadeSound(kind: SoundKind, tier = 0) {
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (kind) {
    case 'click':
      beep(ctx, 520, 0.055, 'triangle', 0.055);
      break;
    case 'move':
      beep(ctx, 320, 0.04, 'sine', 0.04);
      break;
    case 'flag':
      beep(ctx, 640, 0.06, 'triangle', 0.06);
      break;
    case 'drop':
      beep(ctx, 260, 0.065, 'sine', 0.05);
      break;
    case 'eat':
      beep(ctx, 523.25, 0.07, 'triangle', 0.07, 0);
      beep(ctx, 659.25, 0.09, 'triangle', 0.07, 0.055);
      break;
    case 'merge': {
      const clamped = Math.min(10, Math.max(0, tier));
      const base = 293.66 * 2 ** (clamped / 10);
      beep(ctx, base, 0.11, 'triangle', 0.08, 0);
      beep(ctx, base * 1.25, 0.12, 'sine', 0.06, 0.04);
      break;
    }
    case 'win':
      beep(ctx, 523.25, 0.12, 'triangle', 0.08, 0);
      beep(ctx, 659.25, 0.12, 'triangle', 0.08, 0.08);
      beep(ctx, 783.99, 0.14, 'triangle', 0.08, 0.16);
      beep(ctx, 1046.5, 0.28, 'sine', 0.09, 0.24);
      break;
    case 'lose':
      beep(ctx, 260, 0.14, 'sawtooth', 0.045, 0);
      beep(ctx, 185, 0.24, 'triangle', 0.06, 0.11);
      break;
  }
}
