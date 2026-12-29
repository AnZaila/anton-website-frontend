import { create } from 'zustand';

export type ArcadeGameId =
  | '2048'
  | 'snake'
  | 'minesweeper'
  | 'suika'
  | 'tetris'
  | 'breakout'
  | 'memory'
  | 'reaction'
  | 'gomoku'
  | 'flappy'
  | 'sokoban'
  | 'invaders'
  | 'dawn-bay'
  | 'draw-guess';

export type ScoreGameId = '2048' | 'snake' | 'suika' | 'tetris' | 'breakout' | 'flappy' | 'invaders';
export type MinesweeperLevel = 'easy' | 'medium' | 'hard';
export type MemoryLevel = '4x4' | '6x4';
export type GomokuDifficulty = 'easy' | 'medium' | 'hard';

type ArcadeData = {
  bestScores: Record<ScoreGameId, number>;
  bestTimes: Partial<Record<MinesweeperLevel, number>>;
  bestMemoryMoves: Partial<Record<MemoryLevel, number>>;
  bestReactionMs: number | null;
  gomokuWins: number;
  drawGuessWins: number;
  sokobanCleared: number[];
  soundEnabled: boolean;
  lastPlayed: ArcadeGameId | null;
};

const STORAGE_KEY = 'anton-arcade';

const DEFAULT_SCORES: Record<ScoreGameId, number> = {
  '2048': 0,
  snake: 0,
  suika: 0,
  tetris: 0,
  breakout: 0,
  flappy: 0,
  invaders: 0,
};

const DEFAULT_DATA: ArcadeData = {
  bestScores: { ...DEFAULT_SCORES },
  bestTimes: {},
  bestMemoryMoves: {},
  bestReactionMs: null,
  gomokuWins: 0,
  drawGuessWins: 0,
  sokobanCleared: [],
  soundEnabled: true,
  lastPlayed: null,
};

const VALID_GAMES: ReadonlySet<string> = new Set<ArcadeGameId>([
  '2048',
  'snake',
  'minesweeper',
  'suika',
  'tetris',
  'breakout',
  'memory',
  'reaction',
  'gomoku',
  'flappy',
  'sokoban',
  'invaders',
  'dawn-bay',
  'draw-guess',
]);

function readNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function loadArcade(): ArcadeData {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object') {
      return {
        ...DEFAULT_DATA,
        bestScores: { ...DEFAULT_SCORES },
        bestTimes: {},
        bestMemoryMoves: {},
        sokobanCleared: [],
      };
    }
    const scores = (raw.bestScores && typeof raw.bestScores === 'object'
      ? raw.bestScores
      : {}) as Record<string, unknown>;
    const times = (raw.bestTimes && typeof raw.bestTimes === 'object'
      ? raw.bestTimes
      : {}) as Record<string, unknown>;
    const moves = (raw.bestMemoryMoves && typeof raw.bestMemoryMoves === 'object'
      ? raw.bestMemoryMoves
      : {}) as Record<string, unknown>;

    const bestTimes: Partial<Record<MinesweeperLevel, number>> = {};
    for (const level of ['easy', 'medium', 'hard'] as const) {
      if (typeof times[level] === 'number' && Number.isFinite(times[level]) && (times[level] as number) > 0) {
        bestTimes[level] = times[level] as number;
      }
    }

    const bestMemoryMoves: Partial<Record<MemoryLevel, number>> = {};
    for (const level of ['4x4', '6x4'] as const) {
      if (typeof moves[level] === 'number' && Number.isFinite(moves[level]) && (moves[level] as number) > 0) {
        bestMemoryMoves[level] = moves[level] as number;
      }
    }

    const bestReactionMs =
      typeof raw.bestReactionMs === 'number' && Number.isFinite(raw.bestReactionMs) && raw.bestReactionMs > 0
        ? raw.bestReactionMs
        : null;

    const sokobanCleared = Array.isArray(raw.sokobanCleared)
      ? [...new Set(raw.sokobanCleared.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0))]
      : [];

    return {
      bestScores: {
        '2048': readNumber(scores['2048']),
        snake: readNumber(scores.snake),
        suika: readNumber(scores.suika),
        tetris: readNumber(scores.tetris),
        breakout: readNumber(scores.breakout),
        flappy: readNumber(scores.flappy),
        invaders: readNumber(scores.invaders),
      },
      bestTimes,
      bestMemoryMoves,
      bestReactionMs,
      gomokuWins: readNumber(raw.gomokuWins),
      drawGuessWins: readNumber(raw.drawGuessWins),
      sokobanCleared,
      soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : true,
      lastPlayed:
        typeof raw.lastPlayed === 'string' && VALID_GAMES.has(raw.lastPlayed)
          ? (raw.lastPlayed as ArcadeGameId)
          : null,
    };
  } catch {
    return {
      ...DEFAULT_DATA,
      bestScores: { ...DEFAULT_SCORES },
      bestTimes: {},
      bestMemoryMoves: {},
      sokobanCleared: [],
    };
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
  recordScore: (game: ScoreGameId, score: number) => boolean;
  recordTime: (level: MinesweeperLevel, seconds: number) => boolean;
  recordMemoryMoves: (level: MemoryLevel, moves: number) => boolean;
  recordReactionMs: (ms: number) => boolean;
  recordGomokuWin: () => number;
  recordDrawGuessWin: () => number;
  recordSokobanClear: (levelIndex: number) => boolean;
  markPlayed: (game: ArcadeGameId) => void;
  setSoundEnabled: (enabled: boolean) => void;
};

const initial = loadArcade();

function snapshot(state: ArcadeStore, patch: Partial<ArcadeData>): ArcadeData {
  return {
    bestScores: patch.bestScores ?? state.bestScores,
    bestTimes: patch.bestTimes ?? state.bestTimes,
    bestMemoryMoves: patch.bestMemoryMoves ?? state.bestMemoryMoves,
    bestReactionMs: patch.bestReactionMs !== undefined ? patch.bestReactionMs : state.bestReactionMs,
    gomokuWins: patch.gomokuWins ?? state.gomokuWins,
    drawGuessWins: patch.drawGuessWins ?? state.drawGuessWins,
    sokobanCleared: patch.sokobanCleared ?? state.sokobanCleared,
    soundEnabled: patch.soundEnabled ?? state.soundEnabled,
    lastPlayed: patch.lastPlayed !== undefined ? patch.lastPlayed : state.lastPlayed,
  };
}

export const useArcadeStore = create<ArcadeStore>((set, get) => ({
  ...initial,
  recordScore: (game, score) => {
    const prev = get().bestScores[game];
    if (score <= prev) return false;
    const next = snapshot(get(), {
      bestScores: { ...get().bestScores, [game]: score },
      lastPlayed: game,
    });
    saveArcade(next);
    set(next);
    return true;
  },
  recordTime: (level, seconds) => {
    const prev = get().bestTimes[level];
    if (prev != null && seconds >= prev) return false;
    const next = snapshot(get(), {
      bestTimes: { ...get().bestTimes, [level]: seconds },
      lastPlayed: 'minesweeper',
    });
    saveArcade(next);
    set(next);
    return true;
  },
  recordMemoryMoves: (level, moves) => {
    const prev = get().bestMemoryMoves[level];
    if (prev != null && moves >= prev) return false;
    const next = snapshot(get(), {
      bestMemoryMoves: { ...get().bestMemoryMoves, [level]: moves },
      lastPlayed: 'memory',
    });
    saveArcade(next);
    set(next);
    return true;
  },
  recordReactionMs: (ms) => {
    const prev = get().bestReactionMs;
    if (prev != null && ms >= prev) return false;
    const next = snapshot(get(), {
      bestReactionMs: ms,
      lastPlayed: 'reaction',
    });
    saveArcade(next);
    set(next);
    return true;
  },
  recordGomokuWin: () => {
    const nextWins = get().gomokuWins + 1;
    const next = snapshot(get(), {
      gomokuWins: nextWins,
      lastPlayed: 'gomoku',
    });
    saveArcade(next);
    set(next);
    return nextWins;
  },
  recordDrawGuessWin: () => {
    const nextWins = get().drawGuessWins + 1;
    const next = snapshot(get(), {
      drawGuessWins: nextWins,
      lastPlayed: 'draw-guess',
    });
    saveArcade(next);
    set(next);
    return nextWins;
  },
  recordSokobanClear: (levelIndex) => {
    if (get().sokobanCleared.includes(levelIndex)) return false;
    const nextCleared = [...get().sokobanCleared, levelIndex].sort((a, b) => a - b);
    const next = snapshot(get(), {
      sokobanCleared: nextCleared,
      lastPlayed: 'sokoban',
    });
    saveArcade(next);
    set(next);
    return true;
  },
  markPlayed: (game) => {
    if (get().lastPlayed === game) return;
    const next = snapshot(get(), { lastPlayed: game });
    saveArcade(next);
    set({ lastPlayed: game });
  },
  setSoundEnabled: (soundEnabled) => {
    const next = snapshot(get(), { soundEnabled });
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
