let cachedVoice: SpeechSynthesisVoice | null = null;
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function pickMandarinVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return cachedVoice;

  // Prefer natural Microsoft/Google/Apple zh-CN voices
  const zhCN = voices.filter((v) => /zh[-_]CN/i.test(v.lang));
  const preferred =
    zhCN.find((v) => /Xiaoxiao|Xiaoyi|Yunjian|Yunxi|Ting-?Ting|Google 普通话|Microsoft/i.test(v.name)) ||
    zhCN[0] ||
    voices.find((v) => /^zh/i.test(v.lang)) ||
    null;

  if (preferred) cachedVoice = preferred;
  return cachedVoice;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    pickMandarinVoice();
  };
}

export function speakMandarin(text: string, options?: boolean | { rate?: number }): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    const voice = pickMandarinVoice();
    if (voice) utter.voice = voice;
    const rate =
      typeof options === 'boolean' ? (options ? 0.68 : 0.92) : (options?.rate ?? 0.92);
    utter.rate = rate;
    utter.pitch = 1.0;
    utter.volume = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors in headless environments
  }
}

/** Plays a crisp pitch glide matching tones 1-4 so learners hear the exact contour */
export function playToneContour(tone: 1 | 2 | 3 | 4 | 5): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';

  const dur = tone === 5 ? 0.14 : 0.36;
  if (tone === 1) {
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.linearRampToValueAtTime(380, now + dur);
  } else if (tone === 2) {
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(390, now + dur);
  } else if (tone === 3) {
    osc.frequency.setValueAtTime(230, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + dur * 0.55);
    osc.frequency.exponentialRampToValueAtTime(295, now + dur);
  } else if (tone === 4) {
    osc.frequency.setValueAtTime(410, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + dur);
  } else {
    osc.frequency.setValueAtTime(270, now);
  }

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.14, now + 0.025);
  gain.gain.setValueAtTime(0.12, now + dur - 0.06);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.03);
}

export function playFeedbackChime(kind: 'ok' | 'wrong' | 'complete'): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes =
    kind === 'ok' ? [523.25, 659.25] : kind === 'complete' ? [523.25, 659.25, 783.99, 1046.5] : [220, 185];
  notes.forEach((freq, i) => {
    const start = now + i * 0.075;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'wrong' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(kind === 'wrong' ? 0.14 : 0.13, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.25);
  });
}
