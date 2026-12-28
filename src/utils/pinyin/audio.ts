import { create } from 'zustand';

export type PinyinVoiceId = 'xiaoxiao' | 'yunxi';

const VOICE_STORAGE_KEY = 'anton-pinyin-voice';
const API_ORIGIN = import.meta.env.VITE_API_ORIGIN ?? '';

function loadVoice(): PinyinVoiceId {
  try {
    const saved = localStorage.getItem(VOICE_STORAGE_KEY);
    return saved === 'yunxi' ? 'yunxi' : 'xiaoxiao';
  } catch {
    return 'xiaoxiao';
  }
}

export const usePinyinVoiceStore = create<{
  voice: PinyinVoiceId;
  setVoice: (voice: PinyinVoiceId) => void;
}>((set) => ({
  voice: loadVoice(),
  setVoice: (voice) => {
    try {
      localStorage.setItem(VOICE_STORAGE_KEY, voice);
    } catch {
      // ignore storage quota errors
    }
    set({ voice });
  },
}));

export function getPinyinVoice(): PinyinVoiceId {
  return usePinyinVoiceStore.getState().voice;
}

let cachedSpeechVoice: SpeechSynthesisVoice | null = null;
let audioCtx: AudioContext | null = null;
let activeAudio: HTMLAudioElement | null = null;
let playSeq = 0;

const blobUrlCache = new Map<string, string>();
const fetchInflight = new Map<string, Promise<string | null>>();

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

function pickMandarinSpeechVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return cachedSpeechVoice;

  const zhCN = voices.filter((v) => /zh[-_]CN/i.test(v.lang));
  const preferred =
    zhCN.find((v) => /Xiaoxiao|Xiaoyi|Yunjian|Yunxi|Ting-?Ting|Google 普通话|Microsoft/i.test(v.name)) ||
    zhCN[0] ||
    voices.find((v) => /^zh/i.test(v.lang)) ||
    null;

  if (preferred) cachedSpeechVoice = preferred;
  return cachedSpeechVoice;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    pickMandarinSpeechVoice();
  };
}

function fallbackSpeechSynthesis(text: string, slow: boolean): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    const voice = pickMandarinSpeechVoice();
    if (voice) utter.voice = voice;
    utter.rate = slow ? 0.68 : 0.92;
    utter.pitch = 1.0;
    utter.volume = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors in headless environments
  }
}

function stopCurrentPlayback() {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function buildTtsUrl(text: string, voice: PinyinVoiceId, slow: boolean): string {
  const base = API_ORIGIN ? `${API_ORIGIN}/api/pinyin/tts` : '/api/pinyin/tts';
  const q = new URLSearchParams({
    text,
    voice,
    slow: slow ? '1' : '0',
  });
  return `${base}?${q.toString()}`;
}

async function fetchVoicePackBlobUrl(
  text: string,
  voice: PinyinVoiceId,
  slow: boolean,
): Promise<string | null> {
  const key = `${voice}|${slow ? '1' : '0'}|${text}`;
  const hit = blobUrlCache.get(key);
  if (hit) return hit;

  let pending = fetchInflight.get(key);
  if (!pending) {
    pending = (async () => {
      try {
        const res = await fetch(buildTtsUrl(text, voice, slow));
        if (!res.ok) return null;
        const ctype = res.headers.get('content-type') || '';
        if (!ctype.includes('audio')) return null;
        const blob = await res.blob();
        if (blob.size < 128) return null;
        const url = URL.createObjectURL(blob);
        // Keep cache bounded
        if (blobUrlCache.size > 300) {
          const oldest = blobUrlCache.keys().next().value;
          if (oldest) {
            const oldUrl = blobUrlCache.get(oldest);
            if (oldUrl) URL.revokeObjectURL(oldUrl);
            blobUrlCache.delete(oldest);
          }
        }
        blobUrlCache.set(key, url);
        return url;
      } catch {
        return null;
      } finally {
        fetchInflight.delete(key);
      }
    })();
    fetchInflight.set(key, pending);
  }
  return pending;
}

/**
 * Plays standard Mandarin audio via the server-cached Neural Voice Pack (/api/pinyin/tts),
 * with instant in-memory Blob caching and graceful Web Speech API fallback when offline.
 */
export function speakMandarin(
  text: string,
  options?: boolean | { rate?: number; slow?: boolean; voice?: PinyinVoiceId },
): void {
  const clean = text.trim();
  if (typeof window === 'undefined' || !clean) return;

  const slow =
    typeof options === 'boolean'
      ? options
      : Boolean(options?.slow || (options?.rate != null && options.rate < 0.8));
  const voice = (typeof options === 'object' && options?.voice) || getPinyinVoice();

  stopCurrentPlayback();
  const seq = ++playSeq;

  void fetchVoicePackBlobUrl(clean, voice, slow).then((blobUrl) => {
    if (seq !== playSeq) return; // superseded by newer playback call
    if (!blobUrl) {
      fallbackSpeechSynthesis(clean, slow);
      return;
    }
    const audio = new Audio(blobUrl);
    activeAudio = audio;
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      if (seq === playSeq) fallbackSpeechSynthesis(clean, slow);
    };
    void audio.play().catch(() => {
      if (seq === playSeq) fallbackSpeechSynthesis(clean, slow);
    });
  });
}

/** Silently preloads upcoming audio clips into browser memory cache */
export function preloadMandarin(texts: string[], slow = false): void {
  if (typeof window === 'undefined') return;
  const voice = getPinyinVoice();
  for (const raw of texts.slice(0, 6)) {
    const clean = raw.trim();
    if (clean) void fetchVoicePackBlobUrl(clean, voice, slow);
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
    kind === 'ok'
      ? [523.25, 659.25]
      : kind === 'complete'
        ? [523.25, 659.25, 783.99, 1046.5]
        : [220, 185];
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
