import { create } from 'zustand';

import { api, getJson } from '../api/client';
import {
  makeDefaultZombieProgress,
  sanitizeZombieProgress,
  type WeaponId,
  type ZombieBuildSnapshot,
  type ZombieMetaProgress,
  type ZombieRunHistoryItem,
} from '../games/zombie-survivor/data/config';
import { getToken } from '../store/auth';
import { formatLapTime } from '../utils/dawnBay';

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
  | 'draw-guess'
  | 'screw-jam'
  | 'arrow-clear'
  | 'zombie-survivor';

export type ScoreGameId = '2048' | 'snake' | 'suika' | 'tetris' | 'breakout' | 'flappy' | 'invaders';
export type MinesweeperLevel = 'easy' | 'medium' | 'hard';
export type MemoryLevel = '4x4' | '6x4';
export type GomokuDifficulty = 'easy' | 'medium' | 'hard';

export type ArcadePlayEntry = {
  id: string;
  game: ArcadeGameId;
  metric: string;
  detail?: string;
  playedAt: string;
};

export type ArcadeData = {
  bestScores: Record<ScoreGameId, number>;
  bestTimes: Partial<Record<MinesweeperLevel, number>>;
  bestMemoryMoves: Partial<Record<MemoryLevel, number>>;
  bestReactionMs: number | null;
  gomokuWins: number;
  drawGuessWins: number;
  sokobanCleared: number[];
  screwBestLevel: number;
  arrowBestLevel: number;
  zombieProgress: ZombieMetaProgress;
  dawnBayBestLap: number | null;
  playCounts: Partial<Record<ArcadeGameId, number>>;
  recentPlays: ArcadePlayEntry[];
  soundEnabled: boolean;
  lastPlayed: ArcadeGameId | null;
};

const LEGACY_STORAGE_KEY = 'anton-arcade';
const GUEST_STORAGE_KEY = 'anton-arcade:guest';

function userStorageKey(userId: string) {
  return `anton-arcade:user:${userId}`;
}

const DEFAULT_SCORES: Record<ScoreGameId, number> = {
  '2048': 0,
  snake: 0,
  suika: 0,
  tetris: 0,
  breakout: 0,
  flappy: 0,
  invaders: 0,
};

function makeEmptyData(soundEnabled = true): ArcadeData {
  return {
    bestScores: { ...DEFAULT_SCORES },
    bestTimes: {},
    bestMemoryMoves: {},
    bestReactionMs: null,
    gomokuWins: 0,
    drawGuessWins: 0,
    sokobanCleared: [],
    screwBestLevel: 0,
    arrowBestLevel: 0,
    zombieProgress: makeDefaultZombieProgress(),
    dawnBayBestLap: null,
    playCounts: {},
    recentPlays: [],
    soundEnabled,
    lastPlayed: null,
  };
}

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
  'screw-jam',
  'arrow-clear',
  'zombie-survivor',
]);

function readNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function parseArcadeRaw(raw: Record<string, unknown> | null, fallbackSound = true): ArcadeData {
  if (!raw || typeof raw !== 'object') {
    return makeEmptyData(fallbackSound);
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
  const countsRaw = (raw.playCounts && typeof raw.playCounts === 'object'
    ? raw.playCounts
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

  const dawnBayBestLap =
    typeof raw.dawnBayBestLap === 'number' && Number.isFinite(raw.dawnBayBestLap) && raw.dawnBayBestLap > 0
      ? raw.dawnBayBestLap
      : null;

  const sokobanCleared = Array.isArray(raw.sokobanCleared)
    ? [...new Set(raw.sokobanCleared.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0))]
    : [];

  const playCounts: Partial<Record<ArcadeGameId, number>> = {};
  for (const [k, v] of Object.entries(countsRaw)) {
    if (VALID_GAMES.has(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
      playCounts[k as ArcadeGameId] = Math.floor(v);
    }
  }

  const recentPlays: ArcadePlayEntry[] = Array.isArray(raw.recentPlays)
    ? raw.recentPlays
        .filter(
          (item): item is ArcadePlayEntry =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof (item as ArcadePlayEntry).id === 'string' &&
            typeof (item as ArcadePlayEntry).game === 'string' &&
            VALID_GAMES.has((item as ArcadePlayEntry).game) &&
            typeof (item as ArcadePlayEntry).metric === 'string' &&
            typeof (item as ArcadePlayEntry).playedAt === 'string',
        )
        .slice(0, 40)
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
    screwBestLevel: Math.floor(readNumber(raw.screwBestLevel)),
    arrowBestLevel: Math.floor(readNumber(raw.arrowBestLevel)),
    zombieProgress: sanitizeZombieProgress(raw.zombieProgress),
    dawnBayBestLap,
    playCounts,
    recentPlays,
    soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : fallbackSound,
    lastPlayed:
      typeof raw.lastPlayed === 'string' && VALID_GAMES.has(raw.lastPlayed)
        ? (raw.lastPlayed as ArcadeGameId)
        : null,
  };
}

function loadFromStorage(key: string): ArcadeData {
  try {
    let rawStr = localStorage.getItem(key);
    // One-time migration from legacy key for guest mode
    if (!rawStr && key === GUEST_STORAGE_KEY) {
      rawStr = localStorage.getItem(LEGACY_STORAGE_KEY);
    }
    const raw = JSON.parse(rawStr || 'null') as Record<string, unknown> | null;
    return parseArcadeRaw(raw);
  } catch {
    return makeEmptyData();
  }
}

let activeUserId: string | null = null;
let syncTimer: number | null = null;
const sessionCountedGames = new Set<string>();

function currentStorageKey() {
  return activeUserId ? userStorageKey(activeUserId) : GUEST_STORAGE_KEY;
}

function saveLocal(data: ArcadeData) {
  try {
    localStorage.setItem(currentStorageKey(), JSON.stringify(data));
  } catch {
    /* ignore storage quota or privacy mode errors */
  }
}

function toCloudPayload(data: ArcadeData) {
  return {
    bestScores: data.bestScores,
    bestTimes: data.bestTimes,
    bestMemoryMoves: data.bestMemoryMoves,
    bestReactionMs: data.bestReactionMs,
    gomokuWins: data.gomokuWins,
    drawGuessWins: data.drawGuessWins,
    sokobanCleared: data.sokobanCleared,
    screwBestLevel: data.screwBestLevel,
    arrowBestLevel: data.arrowBestLevel,
    zombieProgress: data.zombieProgress,
    dawnBayBestLap: data.dawnBayBestLap,
    playCounts: data.playCounts,
    recentPlays: data.recentPlays,
    lastPlayed: data.lastPlayed,
  };
}

function flushCloudSync() {
  if (!activeUserId || !getToken()) return;
  if (syncTimer !== null) {
    window.clearTimeout(syncTimer);
    syncTimer = null;
  }
  const state = useArcadeStore.getState();
  void api
    .put('/arcade/records', toCloudPayload(state))
    .then(() => {
      useArcadeStore.setState({ cloudSynced: true });
    })
    .catch(() => {
      /* non-blocking */
    });
}

function scheduleCloudSync(immediate = false) {
  if (!activeUserId || !getToken()) return;
  if (immediate) {
    flushCloudSync();
    return;
  }
  if (syncTimer !== null) window.clearTimeout(syncTimer);
  syncTimer = window.setTimeout(() => {
    syncTimer = null;
    flushCloudSync();
  }, 450);
}

function addPlayLog(
  prev: ArcadePlayEntry[],
  game: ArcadeGameId,
  metric: string,
  detail?: string,
): ArcadePlayEntry[] {
  const entry: ArcadePlayEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    game,
    metric,
    ...(detail ? { detail } : {}),
    playedAt: new Date().toISOString(),
  };
  return [entry, ...prev].slice(0, 40);
}

function bumpPlayCount(
  prev: Partial<Record<ArcadeGameId, number>>,
  game: ArcadeGameId,
): Partial<Record<ArcadeGameId, number>> {
  return { ...prev, [game]: (prev[game] ?? 0) + 1 };
}

type ArcadeStore = ArcadeData & {
  cloudSynced: boolean;
  recordScore: (game: ScoreGameId, score: number) => boolean;
  recordPlaySession: (game: ArcadeGameId, metric: string, detail?: string) => void;
  recordTime: (level: MinesweeperLevel, seconds: number) => boolean;
  recordMemoryMoves: (level: MemoryLevel, moves: number) => boolean;
  recordReactionMs: (ms: number) => boolean;
  recordGomokuWin: () => number;
  recordDrawGuessWin: () => number;
  recordSokobanClear: (levelIndex: number) => boolean;
  recordScrewLevel: (level: number) => boolean;
  recordArrowLevel: (level: number) => boolean;
  saveZombieProgress: (nextProgress: ZombieMetaProgress) => void;
  recordZombieRun: (
    elapsedSec: number,
    kills: number,
    wave: number,
    goldGain: number,
    tag?: string,
    extra?: {
      bestiaryKills?: Partial<Record<string, number>>;
      bossRushClearSec?: number;
      dailyChallenge?: { dateKey: string; score: number; kills: number; timeSec: number; cleared: boolean };
      weaponKills?: Partial<Record<WeaponId, number>>;
      seasonXpGain?: number;
      buildSnapshot?: ZombieBuildSnapshot;
      historyEntry?: ZombieRunHistoryItem;
      defenseCleared?: boolean;
    },
  ) => boolean;
  recordDawnBayLap: (seconds: number) => boolean;
  markPlayed: (game: ArcadeGameId) => void;
  setSoundEnabled: (enabled: boolean) => void;
};

const initial = loadFromStorage(GUEST_STORAGE_KEY);

function snapshot(state: ArcadeStore, patch: Partial<ArcadeData>): ArcadeData {
  return {
    bestScores: patch.bestScores ?? state.bestScores,
    bestTimes: patch.bestTimes ?? state.bestTimes,
    bestMemoryMoves: patch.bestMemoryMoves ?? state.bestMemoryMoves,
    bestReactionMs: patch.bestReactionMs !== undefined ? patch.bestReactionMs : state.bestReactionMs,
    gomokuWins: patch.gomokuWins ?? state.gomokuWins,
    drawGuessWins: patch.drawGuessWins ?? state.drawGuessWins,
    sokobanCleared: patch.sokobanCleared ?? state.sokobanCleared,
    screwBestLevel: patch.screwBestLevel ?? state.screwBestLevel,
    arrowBestLevel: patch.arrowBestLevel ?? state.arrowBestLevel,
    zombieProgress: patch.zombieProgress ?? state.zombieProgress,
    dawnBayBestLap: patch.dawnBayBestLap !== undefined ? patch.dawnBayBestLap : state.dawnBayBestLap,
    playCounts: patch.playCounts ?? state.playCounts,
    recentPlays: patch.recentPlays ?? state.recentPlays,
    soundEnabled: patch.soundEnabled ?? state.soundEnabled,
    lastPlayed: patch.lastPlayed !== undefined ? patch.lastPlayed : state.lastPlayed,
  };
}

export const useArcadeStore = create<ArcadeStore>((set, get) => ({
  ...initial,
  cloudSynced: false,
  // Live high-score updater during gameplay: only persists bestScores when broken,
  // never spams playCounts or recentPlays on every move/tick.
  recordScore: (game, score) => {
    if (!Number.isFinite(score) || score <= 0) return false;
    const state = get();
    const prev = state.bestScores[game];
    if (score <= prev) return false;
    const next = snapshot(state, {
      bestScores: { ...state.bestScores, [game]: score },
      lastPlayed: game,
    });
    saveLocal(next);
    set(next);
    scheduleCloudSync();
    return true;
  },
  // Called once when a game run completes (Game Over / Win)
  recordPlaySession: (game, metric, detail) => {
    const state = get();
    const next = snapshot(state, {
      playCounts: bumpPlayCount(state.playCounts, game),
      recentPlays: addPlayLog(state.recentPlays, game, metric, detail),
      lastPlayed: game,
    });
    saveLocal(next);
    set(next);
    scheduleCloudSync();
  },
  recordTime: (level, seconds) => {
    if (!Number.isFinite(seconds) || seconds <= 0) return false;
    const state = get();
    const prev = state.bestTimes[level];
    const isRecord = prev == null || seconds < prev;
    const next = snapshot(state, {
      bestTimes: isRecord ? { ...state.bestTimes, [level]: seconds } : state.bestTimes,
      playCounts: bumpPlayCount(state.playCounts, 'minesweeper'),
      recentPlays: addPlayLog(
        state.recentPlays,
        'minesweeper',
        `${seconds}s`,
        `${level.toUpperCase()}${isRecord ? ' · 新纪录' : ''}`,
      ),
      lastPlayed: 'minesweeper',
    });
    saveLocal(next);
    set(next);
    scheduleCloudSync(true);
    return isRecord;
  },
  recordMemoryMoves: (level, moves) => {
    if (!Number.isFinite(moves) || moves <= 0) return false;
    const state = get();
    const prev = state.bestMemoryMoves[level];
    const isRecord = prev == null || moves < prev;
    const next = snapshot(state, {
      bestMemoryMoves: isRecord ? { ...state.bestMemoryMoves, [level]: moves } : state.bestMemoryMoves,
      playCounts: bumpPlayCount(state.playCounts, 'memory'),
      recentPlays: addPlayLog(
        state.recentPlays,
        'memory',
        `${moves} 步`,
        `${level}${isRecord ? ' · 新纪录' : ''}`,
      ),
      lastPlayed: 'memory',
    });
    saveLocal(next);
    set(next);
    scheduleCloudSync(true);
    return isRecord;
  },
  recordReactionMs: (ms) => {
    if (!Number.isFinite(ms) || ms <= 0) return false;
    const state = get();
    const prev = state.bestReactionMs;
    const isRecord = prev == null || ms < prev;
    const next = snapshot(state, {
      bestReactionMs: isRecord ? ms : prev,
      playCounts: bumpPlayCount(state.playCounts, 'reaction'),
      recentPlays: addPlayLog(state.recentPlays, 'reaction', `${ms}ms`, isRecord ? '新纪录' : undefined),
      lastPlayed: 'reaction',
    });
    saveLocal(next);
    set(next);
    scheduleCloudSync(true);
    return isRecord;
  },
  recordGomokuWin: () => {
    const state = get();
    const nextWins = state.gomokuWins + 1;
    const next = snapshot(state, {
      gomokuWins: nextWins,
      playCounts: bumpPlayCount(state.playCounts, 'gomoku'),
      recentPlays: addPlayLog(state.recentPlays, 'gomoku', `获胜（累计 ${nextWins} 胜）`),
      lastPlayed: 'gomoku',
    });
    saveLocal(next);
    set(next);
    scheduleCloudSync();
    return nextWins;
  },
  recordDrawGuessWin: () => {
    const state = get();
    const nextWins = state.drawGuessWins + 1;
    const next = snapshot(state, {
      drawGuessWins: nextWins,
      playCounts: bumpPlayCount(state.playCounts, 'draw-guess'),
      recentPlays: addPlayLog(state.recentPlays, 'draw-guess', `夺冠（累计 ${nextWins} 胜）`),
      lastPlayed: 'draw-guess',
    });
    saveLocal(next);
    set(next);
    scheduleCloudSync();
    return nextWins;
  },
  recordSokobanClear: (levelIndex) => {
    const state = get();
    const isNew = !state.sokobanCleared.includes(levelIndex);
    const nextCleared = isNew
      ? [...state.sokobanCleared, levelIndex].sort((a, b) => a - b)
      : state.sokobanCleared;
    const next = snapshot(state, {
      sokobanCleared: nextCleared,
      playCounts: bumpPlayCount(state.playCounts, 'sokoban'),
      recentPlays: addPlayLog(
        state.recentPlays,
        'sokoban',
        `通关第 ${levelIndex + 1} 关`,
        isNew ? '首次通关' : undefined,
      ),
      lastPlayed: 'sokoban',
    });
    saveLocal(next);
    set(next);
    scheduleCloudSync();
    return isNew;
  },
  recordScrewLevel: (level) => {
    if (!Number.isFinite(level) || level <= 0) return false;
    const lvl = Math.floor(level);
    const state = get();
    const isRecord = lvl > state.screwBestLevel;
    const next = snapshot(state, {
      screwBestLevel: Math.max(state.screwBestLevel, lvl),
      playCounts: bumpPlayCount(state.playCounts, 'screw-jam'),
      recentPlays: addPlayLog(
        state.recentPlays,
        'screw-jam',
        `第 ${lvl} 关通关`,
        isRecord ? '新纪录' : undefined,
      ),
      lastPlayed: 'screw-jam',
    });
    saveLocal(next);
    set(next);
    scheduleCloudSync(true);
    return isRecord;
  },
  recordArrowLevel: (level) => {
    if (!Number.isFinite(level) || level <= 0) return false;
    const lvl = Math.floor(level);
    const state = get();
    const isRecord = lvl > state.arrowBestLevel;
    const next = snapshot(state, {
      arrowBestLevel: Math.max(state.arrowBestLevel, lvl),
      playCounts: bumpPlayCount(state.playCounts, 'arrow-clear'),
      recentPlays: addPlayLog(
        state.recentPlays,
        'arrow-clear',
        `第 ${lvl} 关通关`,
        isRecord ? '新纪录' : undefined,
      ),
      lastPlayed: 'arrow-clear',
    });
    saveLocal(next);
    set(next);
    scheduleCloudSync(true);
    return isRecord;
  },
  saveZombieProgress: (nextProgress) => {
    const state = get();
    const cleaned = sanitizeZombieProgress(nextProgress);
    const next = snapshot(state, {
      zombieProgress: cleaned,
      lastPlayed: 'zombie-survivor',
    });
    saveLocal(next);
    set(next);
    scheduleCloudSync(true);
  },
  recordZombieRun: (elapsedSec, kills, wave, goldGain, tag, extra) => {
    const state = get();
    const prev = state.zombieProgress;
    const sec = Math.max(0, Math.floor(elapsedSec));
    const k = Math.max(0, Math.floor(kills));
    const w = Math.max(1, Math.floor(wave));
    const g = Math.max(0, Math.floor(goldGain));
    const isRecord = sec > prev.bestTimeSec || k > prev.bestKills;
    const nextBestiary = { ...(prev.bestiaryKills ?? {}) };
    if (extra?.bestiaryKills) {
      for (const [zk, cnt] of Object.entries(extra.bestiaryKills)) {
        if (typeof cnt === 'number' && cnt > 0) {
          nextBestiary[zk] = (nextBestiary[zk] ?? 0) + Math.floor(cnt);
        }
      }
    }
    let nextBossRushBest = prev.bossRushBestSec ?? 0;
    let nextBossRushClears = prev.bossRushClears ?? 0;
    if (typeof extra?.bossRushClearSec === 'number' && extra.bossRushClearSec > 0) {
      const brSec = Math.floor(extra.bossRushClearSec);
      nextBossRushClears += 1;
      if (nextBossRushBest === 0 || brSec < nextBossRushBest) {
        nextBossRushBest = brSec;
      }
    }
    const nextDaily = { ...(prev.dailyChallengeBest ?? {}) };
    if (extra?.dailyChallenge) {
      const dc = extra.dailyChallenge;
      const old = nextDaily[dc.dateKey];
      if (
        !old ||
        (dc.cleared && !old.cleared) ||
        (dc.cleared === old.cleared && dc.score > old.score)
      ) {
        nextDaily[dc.dateKey] = dc;
      }
    }
    const nextWeaponKills: Partial<Record<WeaponId, number>> = { ...(prev.weaponKills ?? {}) };
    if (extra?.weaponKills) {
      for (const [wk, cnt] of Object.entries(extra.weaponKills) as [WeaponId, number][]) {
        if (typeof cnt === 'number' && cnt > 0) {
          nextWeaponKills[wk] = (nextWeaponKills[wk] ?? 0) + Math.floor(cnt);
        }
      }
    }
    const nextSeasonXp = (prev.seasonXp ?? 0) + Math.max(0, Math.floor(extra?.seasonXpGain ?? 0));
    const prevSnap = prev.bestBuildSnapshot;
    const nextBuildSnapshot =
      extra?.buildSnapshot &&
      (!prevSnap ||
        extra.buildSnapshot.kills >= prevSnap.kills ||
        extra.buildSnapshot.timeSec >= prevSnap.timeSec)
        ? extra.buildSnapshot
        : prevSnap;
    const nextRunHistory = extra?.historyEntry
      ? [extra.historyEntry, ...(prev.runHistory ?? [])].slice(0, 20)
      : prev.runHistory ?? [];
    const nextDefenseClears = (prev.defenseClears ?? 0) + (extra?.defenseCleared ? 1 : 0);

    const nextProg: ZombieMetaProgress = {
      ...prev,
      gold: prev.gold + g,
      bestTimeSec: Math.max(prev.bestTimeSec, sec),
      bestKills: Math.max(prev.bestKills, k),
      bestWave: Math.max(prev.bestWave, w),
      bestiaryKills: nextBestiary,
      bossRushBestSec: nextBossRushBest,
      bossRushClears: nextBossRushClears,
      dailyChallengeBest: nextDaily,
      weaponKills: nextWeaponKills,
      seasonXp: nextSeasonXp,
      ...(nextBuildSnapshot ? { bestBuildSnapshot: nextBuildSnapshot } : {}),
      runHistory: nextRunHistory,
      defenseClears: nextDefenseClears,
    };
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    const next = snapshot(state, {
      zombieProgress: nextProg,
      playCounts: bumpPlayCount(state.playCounts, 'zombie-survivor'),
      recentPlays: addPlayLog(
        state.recentPlays,
        'zombie-survivor',
        `${tag ? `${tag} · ` : ''}存活 ${mm}:${ss} · ${k} 击杀`,
        `第 ${w} 波 · +${g}G${isRecord ? ' · 新纪录' : ''}`,
      ),
      lastPlayed: 'zombie-survivor',
    });
    saveLocal(next);
    set(next);
    scheduleCloudSync(true);
    return isRecord;
  },
  recordDawnBayLap: (seconds) => {
    if (!Number.isFinite(seconds) || seconds <= 0) return false;
    const state = get();
    const prev = state.dawnBayBestLap;
    const isRecord = prev == null || seconds < prev;
    if (!isRecord) return false;
    const sessionKey = `${activeUserId ?? 'guest'}:dawn-bay`;
    const alreadyCounted = sessionCountedGames.has(sessionKey);
    if (!alreadyCounted) sessionCountedGames.add(sessionKey);
    const next = snapshot(state, {
      dawnBayBestLap: seconds,
      playCounts: alreadyCounted ? state.playCounts : bumpPlayCount(state.playCounts, 'dawn-bay'),
      recentPlays: addPlayLog(state.recentPlays, 'dawn-bay', `圈速 ${formatLapTime(seconds)}`, '新纪录'),
      lastPlayed: 'dawn-bay',
    });
    saveLocal(next);
    set(next);
    scheduleCloudSync();
    return true;
  },
  markPlayed: (game) => {
    const state = get();
    // Only iframe-hosted Dawn Bay counts once per visit via markPlayed;
    // all native games record exactly once when a round finishes.
    const isDawnBay = game === 'dawn-bay';
    const sessionKey = `${activeUserId ?? 'guest'}:${game}`;
    const shouldBump = isDawnBay && !sessionCountedGames.has(sessionKey);
    if (!shouldBump && state.lastPlayed === game) return;
    if (shouldBump) sessionCountedGames.add(sessionKey);
    const next = snapshot(state, {
      lastPlayed: game,
      playCounts: shouldBump ? bumpPlayCount(state.playCounts, game) : state.playCounts,
    });
    saveLocal(next);
    set(next);
    if (shouldBump) scheduleCloudSync();
  },
  setSoundEnabled: (soundEnabled) => {
    const next = snapshot(get(), { soundEnabled });
    saveLocal(next);
    set({ soundEnabled });
  },
}));

export async function loadArcadeForUser(userId: string) {
  activeUserId = userId;
  sessionCountedGames.clear();
  const cached = loadFromStorage(userStorageKey(userId));
  useArcadeStore.setState({ ...cached, cloudSynced: false });

  if (!getToken()) return;
  try {
    const res = await getJson<{ records: Record<string, unknown> | null }>('/arcade/records');
    if (activeUserId !== userId) return;
    if (res.records) {
      const parsed = parseArcadeRaw(res.records, useArcadeStore.getState().soundEnabled);
      saveLocal(parsed);
      useArcadeStore.setState({ ...parsed, cloudSynced: true });
    } else {
      useArcadeStore.setState({ cloudSynced: true });
    }
  } catch {
    /* keep cached local data */
  }
}

export function enterArcadeGuestMode() {
  if (syncTimer !== null) {
    window.clearTimeout(syncTimer);
    syncTimer = null;
  }
  activeUserId = null;
  sessionCountedGames.clear();
  const guest = loadFromStorage(GUEST_STORAGE_KEY);
  useArcadeStore.setState({ ...guest, cloudSynced: false });
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== currentStorageKey()) return;
    useArcadeStore.setState(loadFromStorage(currentStorageKey()));
  });
}
