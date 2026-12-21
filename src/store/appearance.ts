import { create } from 'zustand';

export type BackgroundEffect = 'weather' | 'none' | 'constellation' | 'dots' | 'aurora' | 'fireflies';

export type AppearancePrefs = {
  background: BackgroundEffect;
  autoDayNight: boolean;
  cursorGlow: boolean;
  cardGlass: boolean;
  reducedMotion: boolean;
};

export const APPEARANCE_STORAGE_KEY = 'anton-appearance';

export const DEFAULT_APPEARANCE: AppearancePrefs = {
  background: 'constellation',
  autoDayNight: true,
  cursorGlow: false,
  cardGlass: true,
  reducedMotion: false,
};

const VALID_BACKGROUNDS: ReadonlySet<string> = new Set<BackgroundEffect>([
  'weather',
  'none',
  'constellation',
  'dots',
  'aurora',
  'fireflies',
]);

function normalizePrefs(raw: unknown): AppearancePrefs {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_APPEARANCE };
  const record = raw as Record<string, unknown>;
  return {
    background:
      typeof record.background === 'string' && VALID_BACKGROUNDS.has(record.background)
        ? (record.background as BackgroundEffect)
        : DEFAULT_APPEARANCE.background,
    autoDayNight:
      typeof record.autoDayNight === 'boolean' ? record.autoDayNight : DEFAULT_APPEARANCE.autoDayNight,
    cursorGlow: typeof record.cursorGlow === 'boolean' ? record.cursorGlow : DEFAULT_APPEARANCE.cursorGlow,
    cardGlass: typeof record.cardGlass === 'boolean' ? record.cardGlass : DEFAULT_APPEARANCE.cardGlass,
    reducedMotion:
      typeof record.reducedMotion === 'boolean' ? record.reducedMotion : DEFAULT_APPEARANCE.reducedMotion,
  };
}

function loadPrefs(): AppearancePrefs {
  try {
    const text = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!text) return { ...DEFAULT_APPEARANCE };
    return normalizePrefs(JSON.parse(text));
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

function savePrefs(prefs: AppearancePrefs) {
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* ignore storage quota or privacy mode errors */
  }
}

export function applyAppearanceToDom(prefs: AppearancePrefs) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.cursorGlow = prefs.cursorGlow ? 'on' : 'off';
  root.dataset.cardGlass = prefs.cardGlass ? 'on' : 'off';
  root.dataset.motion = prefs.reducedMotion ? 'reduced' : 'normal';
}

export function isReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    useAppearanceStore.getState().reducedMotion ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

type AppearanceStore = AppearancePrefs & {
  setBackground: (background: BackgroundEffect) => void;
  setAutoDayNight: (autoDayNight: boolean) => void;
  setCursorGlow: (cursorGlow: boolean) => void;
  setCardGlass: (cardGlass: boolean) => void;
  setReducedMotion: (reducedMotion: boolean) => void;
  reset: () => void;
};

const initial = loadPrefs();
applyAppearanceToDom(initial);

function commit(next: AppearancePrefs) {
  applyAppearanceToDom(next);
  savePrefs(next);
}

function readPrefs(state: AppearanceStore, patch: Partial<AppearancePrefs>): AppearancePrefs {
  return {
    background: patch.background ?? state.background,
    autoDayNight: patch.autoDayNight ?? state.autoDayNight,
    cursorGlow: patch.cursorGlow ?? state.cursorGlow,
    cardGlass: patch.cardGlass ?? state.cardGlass,
    reducedMotion: patch.reducedMotion ?? state.reducedMotion,
  };
}

export const useAppearanceStore = create<AppearanceStore>((set, get) => ({
  ...initial,
  setBackground: (background) => {
    const next = readPrefs(get(), { background });
    commit(next);
    set({ background });
  },
  setAutoDayNight: (autoDayNight) => {
    const next = readPrefs(get(), { autoDayNight });
    commit(next);
    set({ autoDayNight });
  },
  setCursorGlow: (cursorGlow) => {
    const next = readPrefs(get(), { cursorGlow });
    commit(next);
    set({ cursorGlow });
  },
  setCardGlass: (cardGlass) => {
    const next = readPrefs(get(), { cardGlass });
    commit(next);
    set({ cardGlass });
  },
  setReducedMotion: (reducedMotion) => {
    const next = readPrefs(get(), { reducedMotion });
    commit(next);
    set({ reducedMotion });
  },
  reset: () => {
    const next = { ...DEFAULT_APPEARANCE };
    commit(next);
    set(next);
  },
}));

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== APPEARANCE_STORAGE_KEY) return;
    const synced = loadPrefs();
    applyAppearanceToDom(synced);
    useAppearanceStore.setState(synced);
  });
}
