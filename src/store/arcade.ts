import { create } from 'zustand';

export type ArcadeGameId = '2048' | 'snake' | 'minesweeper' | 'suika';
export type MinesweeperLevel = 'easy' | 'medium' | 'hard';

type ArcadeData = {
  bestScores: Record<'2048' | 'snake' | 'suika', number>;
  bestTimes: Partial<Record<MinesweeperLevel, number>>;
  soundEnabled: boolean;
  lastPlayed: ArcadeGameId | null;
};

const STORAGE_KEY = 'anton-arcade';

const DEFAULT_DATA: ArcadeData = {
  bestScores: { '2048': 0, snake: 0, suika: 0 },
  bestTimes: {},
  soundEnabled: true,
  lastPlayed: null,
};

const VALID_GAMES: ReadonlySet<string> = new Set<ArcadeGameId>(['2048', 'snake', 'minesweeper', 'suika']);

function readNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function loadArcade(): ArcadeData {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_DATA, bestScores: { ...DEFAULT_DATA.bestScores }, bestTimes: {} };
    const scores = (raw.bestScores && typeof raw.bestScores === 'object'
      ? raw.bestScores
      : {}) as Record<string, unknown>;
    const times = (raw.bestTimes && typeof raw.bestTimes === 'object'
      ? raw.bestTimes
      : {}) as Record<string, unknown>;
    const bestTimes: Partial<Record<MinesweeperLevel, number>> = {};
    for (const level of ['easy', 'medium', 'hard'] as const) {
      if (typeof times[level] === 'number' && Number.isFinite(times[level]) && (times[level] as number) > 0) {
        bestTimes[level] = times[level] as number;
      }
    }
    return {
      bestScores: {
        '2048': readNumber(scores['2048']),
        snake: readNumber(scores.snake),
        suika: readNumber(scores.suika),
      },
      bestTimes,
      soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : true,
      lastPlayed:
        typeof raw.lastPlayed === 'string' && VALID_GAMES.has(raw.lastPlayed)
          ? (raw.lastPlayed as ArcadeGameId)
          : null,
    };
  } catch {
    return { ...DEFAULT_DATA, bestScores: { ...DEFAULT_DATA.bestScores }, bestTimes: {} };
  }
}

function saveArcade(data: ArcadeData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore storage quota or privacy mode errors */
  }
}

type ArcadeStore = ArcadeData & {
  recordScore: (game: '2048' | 'snake' | 'suika', score: number) => boolean;
  recordTime: (level: MinesweeperLevel, seconds: number) => boolean;
  markPlayed: (game: ArcadeGameId) => void;
  setSoundEnabled: (enabled: boolean) => void;
};

const initial = loadArcade();

export const useArcadeStore = create<ArcadeStore>((set, get) => ({
  ...initial,
  recordScore: (game, score) => {
    const prev = get().bestScores[game];
    if (score <= prev) return false;
    const next: ArcadeData = {
      bestScores: { ...get().bestScores, [game]: score },
      bestTimes: get().bestTimes,
      soundEnabled: get().soundEnabled,
      lastPlayed: game,
    };
    saveArcade(next);
    set(next);
    return true;
  },
  recordTime: (level, seconds) => {
    const prev = get().bestTimes[level];
    if (prev != null && seconds >= prev) return false;
    const next: ArcadeData = {
      bestScores: get().bestScores,
      bestTimes: { ...get().bestTimes, [level]: seconds },
      soundEnabled: get().soundEnabled,
      lastPlayed: 'minesweeper',
    };
    saveArcade(next);
    set(next);
    return true;
  },
  markPlayed: (game) => {
    if (get().lastPlayed === game) return;
    const next: ArcadeData = {
      bestScores: get().bestScores,
      bestTimes: get().bestTimes,
      soundEnabled: get().soundEnabled,
      lastPlayed: game,
    };
    saveArcade(next);
    set({ lastPlayed: game });
  },
  setSoundEnabled: (soundEnabled) => {
    const next: ArcadeData = {
      bestScores: get().bestScores,
      bestTimes: get().bestTimes,
      soundEnabled,
      lastPlayed: get().lastPlayed,
    };
    saveArcade(next);
    set({ soundEnabled });
  },
}));

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    useArcadeStore.setState(loadArcade());
  });
}
