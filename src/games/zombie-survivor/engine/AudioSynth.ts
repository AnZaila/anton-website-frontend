import { useArcadeStore } from '../../../store/arcade';
import type { WeaponId } from '../data/config';
import type { ZombieKind } from '../models/ZombieBuilder';

let audioCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
const lastPlayed = new Map<string, number>();

function getRawCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getCtx(): AudioContext | null {
  if (!useArcadeStore.getState().soundEnabled) return null;
  return getRawCtx();
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.floor(ctx.sampleRate * 0.65);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

function throttled(key: string, minGapMs: number): boolean {
  const now = performance.now();
  const prev = lastPlayed.get(key) ?? 0;
  if (now - prev < minGapMs) return true;
  lastPlayed.set(key, now);
  return false;
}

/** Layered punchy gunshots with primer snap, body punch & mechanical bolt click. */
export function playWeaponShot(weapon: WeaponId, volumeScale = 1) {
  const gap = weapon === 'minigun' || weapon === 'dual_smg' ? 52 : weapon === 'flamethrower' ? 85 : weapon === 'rifle' ? 68 : 100;
  if (throttled(`shot-${weapon}-${volumeScale < 0.8 ? 'ally' : 'self'}`, gap)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const v = Math.max(0.15, Math.min(1, volumeScale));

  if (weapon === 'flamethrower') {
    // True continuous roaring pressurized flame jet (smooth fade-in + long overlapping tail = zero choppy gun-shot pulse!)
    const roar = ctx.createBufferSource();
    roar.buffer = getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240 + Math.random() * 80, now);
    lp.frequency.linearRampToValueAtTime(420, now + 0.08);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.34);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.001, now);
    rg.gain.linearRampToValueAtTime(0.24 * v, now + 0.045);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    roar.connect(lp).connect(rg).connect(ctx.destination);
    roar.start(now, Math.random() * 0.25);
    roar.stop(now + 0.36);

    // Mid billowing propane flame whoosh
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(560 + Math.random() * 140, now);
    bp.frequency.exponentialRampToValueAtTime(320, now + 0.3);
    bp.Q.value = 0.72;
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.001, now);
    wg.gain.linearRampToValueAtTime(0.16 * v, now + 0.04);
    wg.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    whoosh.connect(bp).connect(wg).connect(ctx.destination);
    whoosh.start(now, Math.random() * 0.22);
    whoosh.stop(now + 0.33);

    // High pressurized nozzle hiss & ember crackle
    const hiss = ctx.createBufferSource();
    hiss.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.001, now);
    hg.gain.linearRampToValueAtTime(0.042 * v, now + 0.03);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    hiss.connect(hp).connect(hg).connect(ctx.destination);
    hiss.start(now, Math.random() * 0.3);
    hiss.stop(now + 0.24);
    return;
  }

  if (weapon === 'rifle' || weapon === 'minigun' || weapon === 'dual_smg') {
    // Crisp gunshot crack + mechanical bolt click
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(weapon === 'minigun' ? 1680 : 1380, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.07);
    bp.Q.value = 1.15;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime((weapon === 'minigun' ? 0.17 : 0.23) * v, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    noise.connect(bp).connect(ng).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.09);

    // Sub-punch kick for rifle weight
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(weapon === 'minigun' ? 240 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.065);
    const og = ctx.createGain();
    og.gain.setValueAtTime((weapon === 'minigun' ? 0.18 : 0.24) * v, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(og).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);

    // High mechanical metallic click
    const clk = ctx.createOscillator();
    clk.type = 'square';
    clk.frequency.setValueAtTime(3200, now);
    clk.frequency.exponentialRampToValueAtTime(1100, now + 0.018);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.055 * v, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
    clk.connect(cg).connect(ctx.destination);
    clk.start(now);
    clk.stop(now + 0.024);
  } else if (weapon === 'shotgun') {
    // Thunderous twin-barrel boom + gritty buckshot crack
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, now);
    lp.frequency.exponentialRampToValueAtTime(190, now + 0.25);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.38 * v, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    noise.connect(lp).connect(ng).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.28);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(165, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.21);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.42 * v, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    sub.connect(sg).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.24);
  } else if (weapon === 'railgun') {
    // High-energy electromagnetic crack + sub boom
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.23);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.26 * v, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(bp).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.19);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.32 * v, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    sub.connect(sg).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.22);
  } else if (weapon === 'arc_chainsaw') {
    // High-voltage Tesla arc crackle + crisp electric zap
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1400, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22 * v, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(hp).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  } else if (weapon === 'swarm_missile') {
    // Punchy micro-missile salvo whoosh
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + 0.16);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.24 * v, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    noise.connect(bp).connect(ng).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.23);
  } else if (weapon === 'singularity') {
    // Deep gravity-well resonance bass pulse
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.34);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.36 * v, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.37);
  } else {
    // Plasma Launcher deep sci-fi thump + plasma whine
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.24);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32 * v, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }
}

/** Crisp visceral bullet impact & headshot/crit crunch + hitmarker tick! */
export function playHitImpact(isCrit: boolean, heavy = false) {
  if (throttled(isCrit ? 'hit-crit' : 'hit-norm', isCrit ? 48 : 38)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // 1. Meaty low-mid body impact thud
  const thud = ctx.createOscillator();
  thud.type = 'triangle';
  thud.frequency.setValueAtTime(heavy ? 165 : 210, now);
  thud.frequency.exponentialRampToValueAtTime(52, now + 0.048);
  const tg = ctx.createGain();
  tg.gain.setValueAtTime(isCrit ? 0.24 : heavy ? 0.2 : 0.14, now);
  tg.gain.exponentialRampToValueAtTime(0.001, now + 0.052);
  thud.connect(tg).connect(ctx.destination);
  thud.start(now);
  thud.stop(now + 0.056);

  // 2. Subtle tactical hitmarker tick (softened high-freq so rapid-fire mid-late combat never pierces ears)
  const tick = ctx.createOscillator();
  tick.type = 'triangle';
  tick.frequency.setValueAtTime(isCrit ? 1580 : 1850, now);
  tick.frequency.exponentialRampToValueAtTime(isCrit ? 2150 : 1100, now + (isCrit ? 0.036 : 0.018));
  const kg = ctx.createGain();
  kg.gain.setValueAtTime(isCrit ? 0.08 : 0.042, now);
  kg.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.044 : 0.022));
  tick.connect(kg).connect(ctx.destination);
  tick.start(now);
  tick.stop(now + 0.048);

  // 3. Bone-crunch noise snap on critical hits
  if (isCrit) {
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1900, now);
    bp.Q.value = 1.8;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.2, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    noise.connect(bp).connect(ng).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.07);
  }
}

/** Metallic tearing cleave sound when spinning sawblades slice through zombies. */
export function playSawCleave() {
  if (throttled('saw-cleave', 82)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(150, now + 0.08);
  const hp = ctx.createBiquadFilter();
  hp.type = 'bandpass';
  hp.frequency.setValueAtTime(1400, now);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.14, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.connect(hp).connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.095);
}

/** Procedural vocal-formant zombie groans, runner screeches, brute growls & boss roars! */
export function playZombieGroan(kind: ZombieKind) {
  const minGap = kind === 'boss' ? 1200 : kind === 'brute' ? 1800 : 1400;
  if (throttled(`z-groan-${kind}`, minGap)) return;
  if (throttled('z-groan-any', 950)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const isBoss = kind === 'boss';
  const isBrute = kind === 'brute';
  const isRunner = kind === 'runner';
  const isBloater = kind === 'bloater';

  const dur = isBoss ? 0.78 : isBrute ? 0.56 : isRunner ? 0.3 : 0.48;
  const basePitch = isBoss
    ? 52 + Math.random() * 14
    : isBrute
      ? 68 + Math.random() * 16
      : isRunner
        ? 220 + Math.random() * 85
        : isBloater
          ? 105 + Math.random() * 22
          : 92 + Math.random() * 34;

  // Dual detuned sawtooth vocal cords for organic guttural throat rasp
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = 'sawtooth';
  osc2.type = 'sawtooth';
  osc1.frequency.setValueAtTime(basePitch * 1.12, now);
  osc1.frequency.exponentialRampToValueAtTime(basePitch * 0.72, now + dur);
  osc2.frequency.setValueAtTime(basePitch * 1.12 * 1.035, now);
  osc2.frequency.exponentialRampToValueAtTime(basePitch * 0.72 * 0.96, now + dur);

  // Subtle throat vibrato / gurgle LFO
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = isBloater ? 26 : isRunner ? 19 : 11;
  lfoGain.gain.value = isBloater ? 24 : 9;
  lfo.connect(lfoGain).connect(osc1.frequency);

  // Two parallel vocal formant bandpass filters (F1 chest + F2 mouth snarl)
  const f1 = ctx.createBiquadFilter();
  f1.type = 'bandpass';
  f1.frequency.setValueAtTime(isBoss ? 260 : isRunner ? 720 : 410, now);
  f1.frequency.exponentialRampToValueAtTime(isBoss ? 150 : 240, now + dur);
  f1.Q.value = 3.2;

  const f2 = ctx.createBiquadFilter();
  f2.type = 'bandpass';
  f2.frequency.setValueAtTime(isRunner ? 1650 : 1050, now);
  f2.frequency.exponentialRampToValueAtTime(isRunner ? 980 : 620, now + dur);
  f2.Q.value = 4.0;

  const master = ctx.createGain();
  const peak = isBoss ? 0.28 : isBrute ? 0.2 : isRunner ? 0.12 : 0.14;
  master.gain.setValueAtTime(0.001, now);
  master.gain.linearRampToValueAtTime(peak, now + 0.06);
  master.gain.exponentialRampToValueAtTime(0.001, now + dur);

  // Breathy throat hiss mixed in
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const nf = ctx.createBiquadFilter();
  nf.type = 'bandpass';
  nf.frequency.value = isRunner ? 1800 : 860;
  nf.Q.value = 2.0;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(peak * 0.45, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.9);
  noise.connect(nf).connect(ng).connect(ctx.destination);

  osc1.connect(f1).connect(master);
  osc2.connect(f2).connect(master);
  master.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  lfo.start(now);
  noise.start(now);
  osc1.stop(now + dur + 0.03);
  osc2.stop(now + dur + 0.03);
  lfo.stop(now + dur + 0.03);
  noise.stop(now + dur);
}

/** Chunky wet splatter + guttural death rattle when a zombie is eliminated! */
export function playZombieDeath(kind: ZombieKind) {
  if (throttled('z-death', kind === 'boss' ? 40 : 68)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const heavy = kind === 'boss' || kind === 'brute' || kind === 'bloater';

  // 1. Satisfying sub kill-confirmation pop
  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(heavy ? 120 : 155, now);
  sub.frequency.exponentialRampToValueAtTime(heavy ? 28 : 42, now + (heavy ? 0.19 : 0.1));
  const sg = ctx.createGain();
  sg.gain.setValueAtTime(heavy ? 0.34 : 0.2, now);
  sg.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.21 : 0.11));
  sub.connect(sg).connect(ctx.destination);
  sub.start(now);
  sub.stop(now + 0.22);

  // 2. Wet splatter / crunch noise burst
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(kind === 'bloater' ? 1100 : 840, now);
  bp.frequency.exponentialRampToValueAtTime(210, now + 0.14);
  bp.Q.value = 1.6;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(heavy ? 0.28 : 0.16, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  noise.connect(bp).connect(ng).connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.16);

  // 3. Quick descending guttural death exhale
  const vox = ctx.createOscillator();
  vox.type = 'sawtooth';
  const startF = kind === 'boss' ? 92 : kind === 'brute' ? 105 : kind === 'runner' ? 280 : 175;
  const endF = kind === 'boss' ? 28 : kind === 'brute' ? 38 : 56;
  const vDur = kind === 'boss' ? 0.48 : heavy ? 0.26 : 0.17;
  vox.frequency.setValueAtTime(startF, now);
  vox.frequency.exponentialRampToValueAtTime(endF, now + vDur);

  const vf = ctx.createBiquadFilter();
  vf.type = 'bandpass';
  vf.frequency.setValueAtTime(kind === 'runner' ? 960 : 520, now);
  vf.Q.value = 2.6;
  const vg = ctx.createGain();
  vg.gain.setValueAtTime(kind === 'boss' ? 0.26 : 0.12, now);
  vg.gain.exponentialRampToValueAtTime(0.001, now + vDur);
  vox.connect(vf).connect(vg).connect(ctx.destination);
  vox.start(now);
  vox.stop(now + vDur + 0.02);
}

export function playExplosionSound() {
  if (throttled('explosion', 85)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // 1. Sharp detonation transient crack
  const crack = ctx.createBufferSource();
  crack.buffer = getNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1600, now);
  bp.frequency.exponentialRampToValueAtTime(280, now + 0.11);
  bp.Q.value = 0.9;
  const cg = ctx.createGain();
  cg.gain.setValueAtTime(0.36, now);
  cg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  crack.connect(bp).connect(cg).connect(ctx.destination);
  crack.start(now);
  crack.stop(now + 0.14);

  // 2. Lingering roaring fireball & debris rumble
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(920, now);
  lp.frequency.exponentialRampToValueAtTime(58, now + 0.56);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.44, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
  noise.connect(lp).connect(ng).connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.6);

  // 3. Deep seismic sub-bass punch
  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(140, now);
  sub.frequency.exponentialRampToValueAtTime(24, now + 0.44);
  const sg = ctx.createGain();
  sg.gain.setValueAtTime(0.48, now);
  sg.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
  sub.connect(sg).connect(ctx.destination);
  sub.start(now);
  sub.stop(now + 0.48);
}

export function playTeslaSound() {
  if (throttled('tesla', 220)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Crisp electric arc crackle (bandpass noise snap + low-passed buzz, no harsh 8-bit beep-boop)
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2200, now);
  bp.frequency.exponentialRampToValueAtTime(750, now + 0.11);
  bp.Q.value = 1.6;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.11, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  noise.connect(bp).connect(ng).connect(ctx.destination);
  noise.start(now, Math.random() * 0.25);
  noise.stop(now + 0.13);

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.1);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 980;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.065, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(lp).connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

export function playPickupSound(kind: 'xp' | 'gold' | 'medkit' | 'magnet' | 'chest') {
  if (throttled(`pk-${kind}`, kind === 'xp' ? 45 : 80)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = kind === 'gold' ? 'triangle' : 'sine';
  const freq = kind === 'xp' ? 680 + Math.random() * 140 : kind === 'gold' ? 1040 : 560;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.38, now + 0.09);
  const g = ctx.createGain();
  g.gain.setValueAtTime(kind === 'xp' ? 0.055 : 0.12, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

export function playLevelUpFanfare() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const start = now + idx * 0.065;
    osc.frequency.setValueAtTime(f, start);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.26);
    osc.connect(g).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.28);
  });
}

/** Tactile Brawl-style bouncy UI button pop. */
export function playBrawlUiPop(pitch = 1) {
  if (throttled('brawl-pop', 40)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(420 * pitch, now);
  osc.frequency.exponentialRampToValueAtTime(760 * pitch, now + 0.055);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.11, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
  osc.connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.075);
}

/** Juicy rising charge tension right before a Chip Gacha / Starr Drop burst! */
export function playGachaCharge() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const ticks = [330, 415, 523, 660];
  ticks.forEach((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const t0 = now + i * 0.095;
    osc.frequency.setValueAtTime(f, t0);
    osc.frequency.exponentialRampToValueAtTime(f * 1.18, t0 + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12 + i * 0.025, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.095);
  });
}

/** Celebratory Starr-Drop style burst chord scaled by rarity! */
export function playGachaReveal(rarity: 'common' | 'rare' | 'epic' | 'legendary') {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const chord =
    rarity === 'legendary'
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
      : rarity === 'epic'
        ? [493.88, 622.25, 739.99, 987.77, 1244.5]
        : rarity === 'rare'
          ? [440, 554.37, 659.25, 880]
          : [392, 493.88, 587.33];

  // Crisp punchy impact boom on reveal
  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(rarity === 'legendary' ? 190 : 145, now);
  sub.frequency.exponentialRampToValueAtTime(42, now + 0.28);
  const sg = ctx.createGain();
  sg.gain.setValueAtTime(rarity === 'legendary' ? 0.28 : 0.18, now);
  sg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  sub.connect(sg).connect(ctx.destination);
  sub.start(now);
  sub.stop(now + 0.31);

  chord.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = rarity === 'legendary' ? 'sawtooth' : 'triangle';
    const t0 = now + idx * 0.048;
    osc.frequency.setValueAtTime(f, t0);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = rarity === 'legendary' ? 3600 : 2400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(rarity === 'legendary' ? 0.13 : 0.11, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + (rarity === 'legendary' ? 0.52 : 0.32));
    osc.connect(lp).connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.55);
  });
}

/** Heroic upgrade / star-up / unlock fanfare! */
export function playUpgradeFanfare(isMajor = false) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = isMajor ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [493.88, 659.25, 783.99];
  notes.forEach((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const t0 = now + i * 0.055;
    osc.frequency.setValueAtTime(f, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(isMajor ? 0.16 : 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + (isMajor ? 0.38 : 0.2));
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.4);
  });
}

export function playReviveSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [440, 554.37, 659.25, 880].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const t0 = now + idx * 0.07;
    osc.frequency.setValueAtTime(f, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.13, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.26);
  });
}

export function playBossSiren() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (let i = 0; i < 2; i += 1) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const t0 = now + i * 0.35;
    osc.frequency.setValueAtTime(175, t0);
    osc.frequency.linearRampToValueAtTime(240, t0 + 0.16);
    osc.frequency.linearRampToValueAtTime(140, t0 + 0.32);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 540;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.33);
    osc.connect(lp).connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.34);
  }
  // Follow siren with Boss roar!
  window.setTimeout(() => playZombieGroan('boss'), 260);
}

export function playHurtSound() {
  if (throttled('hurt', 160)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.exponentialRampToValueAtTime(44, now + 0.17);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.22, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
  osc.connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.2);
}

/** Crisp air-cut whoosh when triggering tactical Dash! */
export function playDashSound() {
  if (throttled('dash', 150)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1850, now);
  bp.frequency.exponentialRampToValueAtTime(420, now + 0.15);
  bp.Q.value = 1.4;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.22, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  noise.connect(bp).connect(ng).connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.17);
}

/** Ominous rising Boss Laser charge-up warning! */
export function playLaserCharge() {
  if (throttled('laser-charge', 500)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(180, now);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.72);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1600, now);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.01, now);
  g.gain.linearRampToValueAtTime(0.16, now + 0.65);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
  osc.connect(lp).connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.8);
}

/** Heavy sizzling Boss Sweeping Laser beam hum! */
export function playLaserFire() {
  if (throttled('laser-fire', 400)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(110, now);
  osc.frequency.linearRampToValueAtTime(86, now + 0.9);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.22, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
  osc.connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.98);
}

/** Deep hollow mortar tube launch thump! */
export function playMortarLaunch() {
  if (throttled('mortar', 140)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(210, now);
  osc.frequency.exponentialRampToValueAtTime(55, now + 0.19);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.24, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
  osc.connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.22);
}

/** Crystalline freeze burst for Cryo Grenade! */
export function playCryoShatter() {
  if (throttled('cryo', 180)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [1480, 2220, 2960].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.025);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, now + idx * 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g).connect(ctx.destination);
    osc.start(now + idx * 0.025);
    osc.stop(now + 0.25);
  });
}

/** Thunderous sky-to-ground Orbital Laser Strike! */
export function playOrbitalStrike() {
  if (throttled('orbital', 220)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(1180, now);
  osc.frequency.exponentialRampToValueAtTime(48, now + 0.42);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.26, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
  osc.connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.46);
}

/** Glassy resonant Energy Shield block/shatter! */
export function playShieldBreak() {
  if (throttled('shield', 220)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(980, now);
  osc.frequency.exponentialRampToValueAtTime(260, now + 0.25);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.2, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
  osc.connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.28);
}

/** Rewarding tactical Supply Drop capture chime! */
export function playSupplyOpen() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [440, 659.25, 880, 1174.66].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const t0 = now + idx * 0.06;
    osc.frequency.setValueAtTime(f, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.25);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.27);
  });
}

/* ============================================================================
   DYNAMIC PROCEDURAL BGM ENGINE (Dark Wasteland Lobby + Tactical Combat Synth)
============================================================================ */
export type BgmMode = 'off' | 'lobby' | 'combat';

let bgmTimer: number | null = null;
let bgmMasterGain: GainNode | null = null;
let bgmMode: BgmMode = 'off';
let bgmEnabledFlag = false;
let bgmBossFlag = false;
let bgmStep = 0;

function ensureBgmGain(ctx: AudioContext): GainNode {
  if (!bgmMasterGain || bgmMasterGain.context !== ctx) {
    bgmMasterGain = ctx.createGain();
    bgmMasterGain.gain.value = 0.0001;
    bgmMasterGain.connect(ctx.destination);
  }
  return bgmMasterGain;
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function scheduleBgmTick() {
  if (!bgmEnabledFlag || bgmMode === 'off') return;
  const ctx = getRawCtx();
  if (!ctx || ctx.state !== 'running') return;
  const dest = ensureBgmGain(ctx);
  const now = ctx.currentTime;
  const step = bgmStep++;

  if (bgmMode === 'lobby') {
    // 92 BPM dark wasteland ambient pulse (8th notes ≈ 326ms)
    const bar = Math.floor(step / 8) % 4;
    const pos = step % 8;
    const rootMidi = [38, 33, 34, 36][bar]; // D2, A1, Bb1, C2

    // Warm dark sub pad every bar start
    if (pos === 0) {
      const pad = ctx.createOscillator();
      pad.type = 'sawtooth';
      pad.frequency.setValueAtTime(midiToHz(rootMidi), now);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(280, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.55);
      pad.connect(lp).connect(g).connect(dest);
      pad.start(now);
      pad.stop(now + 2.6);
    }

    // Muted moody D-minor arpeggio pluck
    const arpOffsets = [0, 7, 3, 10, 7, 3, 2, 7];
    const noteMidi = rootMidi + 12 + arpOffsets[pos];
    const pluck = ctx.createOscillator();
    pluck.type = 'triangle';
    pluck.frequency.setValueAtTime(midiToHz(noteMidi), now);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(920, now);
    lp.frequency.exponentialRampToValueAtTime(240, now + 0.26);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(pos % 2 === 0 ? 0.13 : 0.08, now);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    pluck.connect(lp).connect(pg).connect(dest);
    pluck.start(now);
    pluck.stop(now + 0.3);

    // Subtle heartbeat kick on beats 1 & 3
    if (pos === 0 || pos === 4) {
      const kick = ctx.createOscillator();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(92, now);
      kick.frequency.exponentialRampToValueAtTime(34, now + 0.14);
      const kg = ctx.createGain();
      kg.gain.setValueAtTime(pos === 0 ? 0.18 : 0.11, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      kick.connect(kg).connect(dest);
      kick.start(now);
      kick.stop(now + 0.18);
    }
    return;
  }

  // COMBAT MODE: 128 BPM driving dark tactical synth-rock (16th notes ≈ 117ms)
  const bar = Math.floor(step / 16) % 4;
  const pos = step % 16;
  const roots = bgmBossFlag ? [38, 39, 36, 37] : [38, 38, 34, 36]; // D2/Eb2 boss Phrygian tension vs D2/Bb1/C2
  const rootMidi = roots[bar];

  // 1. Punchy Kick (beats 1, 3 + syncopated drive)
  if (pos === 0 || pos === 6 || pos === 8 || (bgmBossFlag && pos === 14)) {
    const kick = ctx.createOscillator();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(124, now);
    kick.frequency.exponentialRampToValueAtTime(38, now + 0.1);
    const kg = ctx.createGain();
    kg.gain.setValueAtTime(0.28, now);
    kg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    kick.connect(kg).connect(dest);
    kick.start(now);
    kick.stop(now + 0.13);
  }

  // 2. Tight Snare on beats 2 & 4
  if (pos === 4 || pos === 12) {
    const sn = ctx.createBufferSource();
    sn.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, now);
    bp.Q.value = 0.9;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.15, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    sn.connect(bp).connect(sg).connect(dest);
    sn.start(now);
    sn.stop(now + 0.11);
  }

  // 3. Crisp 8th-note closed Hi-Hat
  if (pos % 2 === 1) {
    const hh = ctx.createBufferSource();
    hh.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6200, now);
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.045, now);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    hh.connect(hp).connect(hg).connect(dest);
    hh.start(now);
    hh.stop(now + 0.038);
  }

  // 4. Driving 8th-note Sawtooth Synth Bass
  if (pos % 2 === 0) {
    const bassOct = pos === 10 || pos === 14 ? 12 : 0;
    const bass = ctx.createOscillator();
    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(midiToHz(rootMidi + bassOct), now);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(bgmBossFlag ? 760 : 580, now);
    lp.frequency.exponentialRampToValueAtTime(190, now + 0.15);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.17, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    bass.connect(lp).connect(bg).connect(dest);
    bass.start(now);
    bass.stop(now + 0.19);
  }

  // 5. Urgent Tactical Synth Lead Motif (bars 2 & 4, or continuous during Boss!)
  if (bgmBossFlag || bar === 1 || bar === 3) {
    const riff: (number | null)[] = bgmBossFlag
      ? [0, null, 1, null, 3, null, 7, 6, 3, null, 1, null, 0, null, -2, null]
      : [0, null, 3, null, 7, null, 5, null, 3, null, 2, null, 0, null, null, null];
    const semi = riff[pos];
    if (semi !== null) {
      const lead = ctx.createOscillator();
      lead.type = 'triangle';
      lead.frequency.setValueAtTime(midiToHz(rootMidi + 24 + semi), now);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1450, now);
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0.095, now);
      lg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      lead.connect(lp).connect(lg).connect(dest);
      lead.start(now);
      lead.stop(now + 0.21);
    }
  }
}

function restartBgmInterval() {
  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
  if (!bgmEnabledFlag || bgmMode === 'off') return;
  const intervalMs = bgmMode === 'combat' ? 117 : 326;
  bgmStep = 0;
  scheduleBgmTick();
  bgmTimer = window.setInterval(scheduleBgmTick, intervalMs);
}

/** Syncs Lobby/Combat/Boss procedural BGM playback with smooth gain fade. */
export function syncZombieBgm(mode: BgmMode, enabled: boolean, bossActive = false) {
  const modeChanged = bgmMode !== mode;
  const enabledChanged = bgmEnabledFlag !== enabled;
  bgmMode = mode;
  bgmEnabledFlag = enabled;
  bgmBossFlag = bossActive;

  if (!enabled || mode === 'off') {
    if (bgmTimer !== null) {
      window.clearInterval(bgmTimer);
      bgmTimer = null;
    }
    if (audioCtx && bgmMasterGain) {
      const now = audioCtx.currentTime;
      bgmMasterGain.gain.cancelScheduledValues(now);
      bgmMasterGain.gain.setValueAtTime(Math.max(0.0001, bgmMasterGain.gain.value), now);
      bgmMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.15);
    }
    return;
  }

  const ctx = getRawCtx();
  if (!ctx) return;
  const gain = ensureBgmGain(ctx);
  const targetVol = mode === 'combat' ? 0.24 : 0.2;
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
  gain.gain.linearRampToValueAtTime(targetVol, now + 0.22);

  if (modeChanged || enabledChanged || bgmTimer === null) {
    restartBgmInterval();
  }
}

/** Resumes suspended AudioContext on the first user gesture so BGM begins smoothly. */
export function unlockZombieBgm() {
  if (!bgmEnabledFlag || bgmMode === 'off') return;
  const ctx = getRawCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().then(() => {
      if (bgmEnabledFlag && bgmMode !== 'off' && bgmTimer === null) {
        restartBgmInterval();
      }
    }).catch(() => {});
  } else if (bgmTimer === null) {
    restartBgmInterval();
  }
}

export function stopZombieBgm() {
  syncZombieBgm('off', false, false);
}

/** Dramatic power-surge bass drop + harmonic chord when activating an Ultimate ability! */
export function playUltimateSound(kind: 'orbital' | 'cryo' | 'overdrive' | 'slash' | 'aegis' | 'carpet' = 'orbital') {
  if (throttled('ult', 220)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Sub-bass impact boom
  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(kind === 'cryo' ? 190 : 140, now);
  sub.frequency.exponentialRampToValueAtTime(32, now + 0.55);
  const sg = ctx.createGain();
  sg.gain.setValueAtTime(0.36, now);
  sg.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
  sub.connect(sg).connect(ctx.destination);
  sub.start(now);
  sub.stop(now + 0.6);

  // Signature harmonic fanfare / power sweep
  const notes =
    kind === 'cryo'
      ? [659, 987, 1318]
      : kind === 'slash'
        ? [523, 784, 1568]
        : kind === 'overdrive'
          ? [330, 494, 659]
          : kind === 'aegis'
            ? [262, 392, 523]
            : [294, 440, 880];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    osc.type = kind === 'slash' || kind === 'overdrive' ? 'sawtooth' : 'triangle';
    const t0 = now + idx * 0.055;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(freq * (kind === 'carpet' ? 0.82 : 1.15), t0 + 0.36);
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 2400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(0.13, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.42);
    osc.connect(flt).connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.44);
  });
}

/** Crisp slow-mo time-warp whoosh + golden crystalline harmonic chime for Perfect Dodge! */
export function playPerfectDodgeSound() {
  if (throttled('perfect-dodge', 180)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const sweep = ctx.createOscillator();
  sweep.type = 'sine';
  sweep.frequency.setValueAtTime(320, now);
  sweep.frequency.exponentialRampToValueAtTime(1480, now + 0.14);
  const sg = ctx.createGain();
  sg.gain.setValueAtTime(0.18, now);
  sg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  sweep.connect(sg).connect(ctx.destination);
  sweep.start(now);
  sweep.stop(now + 0.26);

  [880, 1318.5, 1760].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const t0 = now + i * 0.032;
    osc.frequency.setValueAtTime(freq, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.28);
  });
}

/** Visceral low-HP double-thump heartbeat warning cue. */
export function playHeartbeatSound() {
  if (throttled('heartbeat', 820)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [0, 0.18].forEach((off, idx) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(idx === 0 ? 68 : 56, now + off);
    osc.frequency.exponentialRampToValueAtTime(28, now + off + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(idx === 0 ? 0.26 : 0.18, now + off);
    g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.14);
    osc.connect(g).connect(ctx.destination);
    osc.start(now + off);
    osc.stop(now + off + 0.16);
  });
}

/** Energetic ascending synth sting when crossing Kill-Streak Combo milestones (20 / 50 / 100 / 200+). */
export function playComboMilestoneSound(tier: number) {
  if (throttled('combo-mile', 260)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = 440 + Math.min(4, tier) * 75;
  [base, base * 1.25, base * 1.5].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const t0 = now + idx * 0.04;
    osc.frequency.setValueAtTime(f, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.24);
  });
}

/** Dramatic Boss Phase 2 enrage cut-in mechanical roar + sub-drop! */
export function playBossPhase2Roar() {
  if (throttled('boss-p2', 600)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const sub = ctx.createOscillator();
  sub.type = 'sawtooth';
  sub.frequency.setValueAtTime(110, now);
  sub.frequency.exponentialRampToValueAtTime(32, now + 0.72);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(640, now);
  lp.frequency.exponentialRampToValueAtTime(180, now + 0.7);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.32, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.76);
  sub.connect(lp).connect(g).connect(ctx.destination);
  sub.start(now);
  sub.stop(now + 0.78);

  const siren = ctx.createOscillator();
  siren.type = 'square';
  siren.frequency.setValueAtTime(520, now);
  siren.frequency.linearRampToValueAtTime(880, now + 0.26);
  siren.frequency.exponentialRampToValueAtTime(310, now + 0.62);
  const sg = ctx.createGain();
  sg.gain.setValueAtTime(0.1, now);
  sg.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
  siren.connect(sg).connect(ctx.destination);
  siren.start(now);
  siren.stop(now + 0.67);
}

/** Eerie mystic chime when Blood Shaman channels a zombie heal pulse. */
export function playShamanHealSound() {
  if (throttled('shaman-heal', 450)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(390, now);
  osc.frequency.exponentialRampToValueAtTime(660, now + 0.22);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.12, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
  osc.connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.27);
}

/** Subtle mechanical scope-focus click for Cyber Sniper zombies (heavily throttled, zero countdown-beep spam!). */
export function playSniperLockSound() {
  if (throttled('sniper-lock', 2200)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(860, now + 0.055);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1100;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.045, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
  osc.connect(lp).connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

/** Playful comic pop for Co-op Tactical Pins & Lobby Hero Emotes! */
export function playPinPopSound() {
  if (throttled('pin-pop', 120)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(1040, now + 0.09);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.18, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  osc.connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.13);
}

/** Bubbling corrosive acid hiss & sizzle when acid pools form or corrode. */
export function playAcidSizzle() {
  if (throttled('acid-sizzle', 220)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2400, now);
  bp.frequency.exponentialRampToValueAtTime(980, now + 0.28);
  bp.Q.value = 2.6;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.15, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  noise.connect(bp).connect(ng).connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.32);

  // Bubbling pop undertone
  const pop = ctx.createOscillator();
  pop.type = 'sine';
  pop.frequency.setValueAtTime(340, now + 0.03);
  pop.frequency.exponentialRampToValueAtTime(760, now + 0.12);
  const pg = ctx.createGain();
  pg.gain.setValueAtTime(0.11, now + 0.03);
  pg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  pop.connect(pg).connect(ctx.destination);
  pop.start(now + 0.03);
  pop.stop(now + 0.15);
}

/** Eerie phase-warp whoosh when Phantom Stalker teleports! */
export function playShadowBlink() {
  if (throttled('shadow-blink', 200)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(860, now);
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.18);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1100, now);
  bp.Q.value = 2.2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.16, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  osc.connect(bp).connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.22);
}

/** Crisp layered Elemental Reaction chime + impact burst (Melt / Superconduct / Overload)! */
export function playElementalReaction(kind: 'melt' | 'superconduct' | 'overload') {
  if (throttled(`elem-${kind}`, 130)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const chord =
    kind === 'melt'
      ? [587.33, 880, 1318.5]
      : kind === 'superconduct'
        ? [659.25, 987.77, 1567.98]
        : [220, 440, 659.25];
  chord.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = kind === 'overload' ? 'sawtooth' : 'triangle';
    const t0 = now + idx * 0.025;
    osc.frequency.setValueAtTime(f, t0);
    osc.frequency.exponentialRampToValueAtTime(kind === 'overload' ? f * 0.52 : f * 1.18, t0 + 0.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.24);
  });

  if (kind === 'overload') {
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(150, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.28, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    sub.connect(sg).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.28);
  }
}

/** Crisp metallic slide-rack clack when hot-swapping Primary <-> Secondary weapon! */
export function playWeaponSwapSound() {
  if (throttled('swap', 120)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [440, 740].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const t0 = now + idx * 0.045;
    osc.frequency.setValueAtTime(f, t0);
    osc.frequency.exponentialRampToValueAtTime(f * 1.35, t0 + 0.055);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.065);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.07);
  });
}

/** Subway train twin-tone warning horn! */
export function playTrainHorn() {
  if (throttled('train-horn', 1200)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [277.18, 349.23].forEach((f) => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, now);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.08);
    g.gain.setValueAtTime(0.14, now + 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    osc.connect(lp).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.75);
  });
}

/** High-voltage electric grid activation buzz! */
export function playElectricGridSound() {
  if (throttled('egrid', 250)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(120, now);
  osc.frequency.linearRampToValueAtTime(240, now + 0.25);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1200, now);
  bp.Q.value = 1.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.2, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
  osc.connect(bp).connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.36);
}

/** Distant rolling thunderstorm lightning crack! */
export function playThunderCrack() {
  if (throttled('thunder', 1500)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1400, now);
  lp.frequency.exponentialRampToValueAtTime(90, now + 0.9);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.26, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
  noise.connect(lp).connect(g).connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.98);
}

/** Heavy metallic armor crunch when breaking a Boss weapon part! */
export function playPartBreakSound() {
  if (throttled('part-break', 250)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 392, 261.63, 783.99].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    const t0 = now + idx * 0.04;
    osc.frequency.setValueAtTime(f, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.24);
  });
}

/** Power-grid shutdown droop when Blackout Night event triggers! */
export function playBlackoutPowerDown() {
  if (throttled('blackout', 1000)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.65);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(700, now);
  lp.frequency.exponentialRampToValueAtTime(110, now + 0.65);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.22, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
  osc.connect(lp).connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.72);
}
