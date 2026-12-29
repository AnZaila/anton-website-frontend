import { create } from 'zustand';

import { api } from '../api/client';
import { getToken } from './auth';

export type LessonRecord = {
  lessonId: string;
  stars: 1 | 2 | 3;
  bestScore: number;
  completedAt: string;
};

export type MistakeRecord = {
  key: string;
  expected: string;
  hanzi: string;
  lastInput: string;
  category: string;
  wrongCount: number;
  correctStreak: number;
  updatedAt: string;
};

export type PinyinProgressData = {
  completedLessons: LessonRecord[];
  masteredSymbols: string[];
  mistakes: MistakeRecord[];
  typingBestWpm: number;
  typingBestAcc: number;
  typingSessions: number;
  listenTotal: number;
  listenCorrect: number;
  xp: number;
  streakDays: number;
  lastStudyDate: string;
};

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

export type GuestProgressSummary = {
  lessons: number;
  xp: number;
};

type PinyinStoreState = PinyinProgressData & {
  ownerUserId: string | null;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  hasGuestProgressToImport: boolean;
  guestSummary: GuestProgressSummary | null;
  importingGuest: boolean;
  completeLesson: (lessonId: string, score: number, xpEarned: number, symbolIds?: string[]) => void;
  toggleMasteredSymbol: (symbolId: string) => void;
  recordListenResult: (params: {
    key: string;
    expected: string;
    hanzi: string;
    input: string;
    correct: boolean;
    category: string;
  }) => void;
  recordTypingSession: (wpm: number, acc: number, xpEarned?: number) => void;
  removeMistake: (key: string) => void;
  setSyncStatus: (status: SyncStatus, updatedAt?: string | null) => void;
};

const GUEST_STORAGE_KEY = 'anton-pinyin-progress-guest';
const LEGACY_STORAGE_KEY = 'anton-pinyin-progress-v1';

function userStorageKey(userId: string): string {
  return `anton-pinyin-progress-user:${userId}`;
}

function emptyData(): PinyinProgressData {
  return {
    completedLessons: [],
    masteredSymbols: [],
    mistakes: [],
    typingBestWpm: 0,
    typingBestAcc: 0,
    typingSessions: 0,
    listenTotal: 0,
    listenCorrect: 0,
    xp: 0,
    streakDays: 0,
    lastStudyDate: '',
  };
}

function parseProgress(raw: string | null): PinyinProgressData {
  if (!raw) return emptyData();
  try {
    const parsed = JSON.parse(raw) as Partial<PinyinProgressData>;
    return {
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      masteredSymbols: Array.isArray(parsed.masteredSymbols) ? parsed.masteredSymbols : [],
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      typingBestWpm: typeof parsed.typingBestWpm === 'number' ? parsed.typingBestWpm : 0,
      typingBestAcc: typeof parsed.typingBestAcc === 'number' ? parsed.typingBestAcc : 0,
      typingSessions: typeof parsed.typingSessions === 'number' ? parsed.typingSessions : 0,
      listenTotal: typeof parsed.listenTotal === 'number' ? parsed.listenTotal : 0,
      listenCorrect: typeof parsed.listenCorrect === 'number' ? parsed.listenCorrect : 0,
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 0,
      lastStudyDate: typeof parsed.lastStudyDate === 'string' ? parsed.lastStudyDate : '',
    };
  } catch {
    return emptyData();
  }
}

function hasMeaningfulProgress(data: PinyinProgressData): boolean {
  return (
    data.xp > 0 ||
    data.completedLessons.length > 0 ||
    data.masteredSymbols.length > 0 ||
    data.listenTotal > 0 ||
    data.typingSessions > 0 ||
    data.mistakes.length > 0
  );
}

function readGuestStorage(): PinyinProgressData {
  try {
    const guestRaw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (guestRaw) return parseProgress(guestRaw);
    // Clean up legacy shared key: only migrate if user is currently signed out
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      if (!getToken()) {
        localStorage.setItem(GUEST_STORAGE_KEY, legacyRaw);
        return parseProgress(legacyRaw);
      }
    }
    return emptyData();
  } catch {
    return emptyData();
  }
}

function writeStorage(key: string, data: PinyinProgressData) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function clearGuestStorage() {
  try {
    localStorage.removeItem(GUEST_STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function readUserStorage(userId: string): PinyinProgressData {
  try {
    return parseProgress(localStorage.getItem(userStorageKey(userId)));
  } catch {
    return emptyData();
  }
}

function extractData(state: PinyinStoreState): PinyinProgressData {
  return {
    completedLessons: state.completedLessons,
    masteredSymbols: state.masteredSymbols,
    mistakes: state.mistakes,
    typingBestWpm: state.typingBestWpm,
    typingBestAcc: state.typingBestAcc,
    typingSessions: state.typingSessions,
    listenTotal: state.listenTotal,
    listenCorrect: state.listenCorrect,
    xp: state.xp,
    streakDays: state.streakDays,
    lastStudyDate: state.lastStudyDate,
  };
}

function persistForCurrentOwner(state: PinyinStoreState) {
  const data = extractData(state);
  if (state.ownerUserId) {
    writeStorage(userStorageKey(state.ownerUserId), data);
  } else {
    writeStorage(GUEST_STORAGE_KEY, data);
  }
}

function todayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function nextStreak(prevDate: string, prevStreak: number): { lastStudyDate: string; streakDays: number } {
  const today = todayKey();
  if (prevDate === today) return { lastStudyDate: today, streakDays: Math.max(1, prevStreak) };
  if (prevDate) {
    const prev = new Date(`${prevDate}T00:00:00`);
    const cur = new Date(`${today}T00:00:00`);
    const diffDays = Math.round((cur.getTime() - prev.getTime()) / 86_400_000);
    if (diffDays === 1) return { lastStudyDate: today, streakDays: prevStreak + 1 };
  }
  return { lastStudyDate: today, streakDays: 1 };
}

let pushTimer: number | null = null;
let loadSeq = 0;

function cancelPendingPush() {
  if (pushTimer !== null) {
    window.clearTimeout(pushTimer);
    pushTimer = null;
  }
}

function scheduleCloudPush() {
  const { ownerUserId } = usePinyinStore.getState();
  if (!ownerUserId || !getToken()) {
    usePinyinStore.getState().setSyncStatus('local');
    return;
  }
  cancelPendingPush();
  usePinyinStore.getState().setSyncStatus('syncing');
  const targetOwner = ownerUserId;
  pushTimer = window.setTimeout(() => {
    pushTimer = null;
    const cur = usePinyinStore.getState();
    // Guard against account switch or logout while debounce timer was pending
    if (cur.ownerUserId !== targetOwner || !getToken()) return;
    const payload = extractData(cur);
    void api
      .put<PinyinProgressData & { updatedAt?: string }>('/pinyin/progress', payload)
      .then(({ data }) => {
        if (usePinyinStore.getState().ownerUserId !== targetOwner) return;
        usePinyinStore.getState().setSyncStatus('synced', data.updatedAt ?? new Date().toISOString());
      })
      .catch(() => {
        if (usePinyinStore.getState().ownerUserId !== targetOwner) return;
        usePinyinStore.getState().setSyncStatus('error');
      });
  }, 600);
}

/**
 * Switch store back to isolated guest mode (called on logout or when unauthenticated).
 * Never retains any previously logged-in user's data.
 */
export function enterGuestMode(): void {
  cancelPendingPush();
  loadSeq += 1;
  const guestData = readGuestStorage();
  usePinyinStore.setState({
    ...guestData,
    ownerUserId: null,
    syncStatus: 'local',
    lastSyncedAt: null,
    hasGuestProgressToImport: false,
    guestSummary: null,
    importingGuest: false,
  });
}

/**
 * Pull ONLY the logged-in user's own cloud progress (GET /api/pinyin/progress).
 * NEVER auto-pushes local guest data into the account; instead flags an opt-in import prompt
 * if isolated guest storage has unsaved local progress.
 */
export async function loadPinyinForUser(userId: string): Promise<void> {
  if (!userId || !getToken()) {
    enterGuestMode();
    return;
  }
  cancelPendingPush();
  const seq = ++loadSeq;
  const cachedUserData = readUserStorage(userId);
  const guestData = readGuestStorage();
  const guestHasData = hasMeaningfulProgress(guestData);

  usePinyinStore.setState({
    ...cachedUserData,
    ownerUserId: userId,
    syncStatus: 'syncing',
    hasGuestProgressToImport: guestHasData,
    guestSummary: guestHasData
      ? { lessons: guestData.completedLessons.length, xp: guestData.xp }
      : null,
    importingGuest: false,
  });

  try {
    const { data } = await api.get<PinyinProgressData & { updatedAt?: string }>('/pinyin/progress');
    if (seq !== loadSeq || usePinyinStore.getState().ownerUserId !== userId) return;
    const { updatedAt, ...rest } = data;
    writeStorage(userStorageKey(userId), rest);
    usePinyinStore.setState({
      ...rest,
      ownerUserId: userId,
      syncStatus: 'synced',
      lastSyncedAt: updatedAt ?? new Date().toISOString(),
    });
  } catch {
    if (seq !== loadSeq || usePinyinStore.getState().ownerUserId !== userId) return;
    usePinyinStore.getState().setSyncStatus('error');
  }
}

/**
 * Explicitly opt-in: merge the isolated guest localStorage snapshot into the CURRENT user's cloud account,
 * then immediately clear guest storage so it can never be imported into another account.
 */
export async function importGuestProgressToAccount(): Promise<boolean> {
  const { ownerUserId } = usePinyinStore.getState();
  if (!ownerUserId || !getToken()) return false;
  const guestData = readGuestStorage();
  if (!hasMeaningfulProgress(guestData)) {
    clearGuestStorage();
    usePinyinStore.setState({ hasGuestProgressToImport: false, guestSummary: null });
    return false;
  }

  usePinyinStore.setState({ importingGuest: true, syncStatus: 'syncing' });
  try {
    const { data } = await api.post<PinyinProgressData & { updatedAt?: string }>(
      '/pinyin/progress/sync',
      guestData,
    );
    if (usePinyinStore.getState().ownerUserId !== ownerUserId) return false;
    const { updatedAt, ...rest } = data;
    clearGuestStorage();
    writeStorage(userStorageKey(ownerUserId), rest);
    usePinyinStore.setState({
      ...rest,
      ownerUserId,
      syncStatus: 'synced',
      lastSyncedAt: updatedAt ?? new Date().toISOString(),
      hasGuestProgressToImport: false,
      guestSummary: null,
      importingGuest: false,
    });
    return true;
  } catch {
    usePinyinStore.setState({ importingGuest: false, syncStatus: 'error' });
    return false;
  }
}

/** Dismisses & clears guest local progress without touching the logged-in user's cloud account */
export function dismissGuestProgress(): void {
  clearGuestStorage();
  usePinyinStore.setState({
    hasGuestProgressToImport: false,
    guestSummary: null,
    importingGuest: false,
  });
}

// Initial hydration: if signed out, load isolated guest storage; if token exists, start empty until session resolves ownerUserId
const initialData = getToken() ? emptyData() : readGuestStorage();

export const usePinyinStore = create<PinyinStoreState>((set, get) => ({
  ...initialData,
  ownerUserId: null,
  syncStatus: getToken() ? 'syncing' : 'local',
  lastSyncedAt: null,
  hasGuestProgressToImport: false,
  guestSummary: null,
  importingGuest: false,

  completeLesson: (lessonId, score, xpEarned, symbolIds = []) => {
    const prev = get();
    const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
    const stars: 1 | 2 | 3 = clampedScore >= 95 ? 3 : clampedScore >= 75 ? 2 : 1;
    const now = new Date().toISOString();
    const existing = prev.completedLessons.find((l) => l.lessonId === lessonId);
    const completedLessons = existing
      ? prev.completedLessons.map((l) =>
          l.lessonId === lessonId
            ? {
                lessonId,
                stars: Math.max(l.stars, stars) as 1 | 2 | 3,
                bestScore: Math.max(l.bestScore, clampedScore),
                completedAt: now,
              }
            : l,
        )
      : [...prev.completedLessons, { lessonId, stars, bestScore: clampedScore, completedAt: now }];

    const masteredSymbols = [...new Set([...prev.masteredSymbols, ...symbolIds])].slice(0, 200);
    const streak = nextStreak(prev.lastStudyDate, prev.streakDays);

    set({
      completedLessons,
      masteredSymbols,
      xp: prev.xp + Math.max(0, Math.round(xpEarned)),
      ...streak,
    });
    persistForCurrentOwner(get());
    scheduleCloudPush();
  },

  toggleMasteredSymbol: (symbolId) => {
    const prev = get();
    const exists = prev.masteredSymbols.includes(symbolId);
    const masteredSymbols = exists
      ? prev.masteredSymbols.filter((s) => s !== symbolId)
      : [...prev.masteredSymbols, symbolId].slice(0, 200);
    const streak = nextStreak(prev.lastStudyDate, prev.streakDays);
    set({
      masteredSymbols,
      xp: exists ? prev.xp : prev.xp + 2,
      ...streak,
    });
    persistForCurrentOwner(get());
    scheduleCloudPush();
  },

  recordListenResult: ({ key, expected, hanzi, input, correct, category }) => {
    const prev = get();
    const now = new Date().toISOString();
    const existing = prev.mistakes.find((m) => m.key === key);
    let mistakes = prev.mistakes;

    if (correct) {
      if (existing) {
        const nextCorrectStreak = existing.correctStreak + 1;
        mistakes =
          nextCorrectStreak >= 2
            ? prev.mistakes.filter((m) => m.key !== key)
            : prev.mistakes.map((m) =>
                m.key === key ? { ...m, correctStreak: nextCorrectStreak, updatedAt: now } : m,
              );
      }
    } else if (existing) {
      mistakes = prev.mistakes.map((m) =>
        m.key === key
          ? {
              ...m,
              lastInput: input.slice(0, 60),
              category,
              wrongCount: Math.min(999, m.wrongCount + 1),
              correctStreak: 0,
              updatedAt: now,
            }
          : m,
      );
    } else {
      mistakes = [
        {
          key,
          expected,
          hanzi,
          lastInput: input.slice(0, 60),
          category,
          wrongCount: 1,
          correctStreak: 0,
          updatedAt: now,
        },
        ...prev.mistakes,
      ].slice(0, 300);
    }

    const streak = nextStreak(prev.lastStudyDate, prev.streakDays);
    set({
      listenTotal: prev.listenTotal + 1,
      listenCorrect: prev.listenCorrect + (correct ? 1 : 0),
      mistakes,
      xp: prev.xp + (correct ? 8 : 2),
      ...streak,
    });
    persistForCurrentOwner(get());
    scheduleCloudPush();
  },

  recordTypingSession: (wpm, acc, xpEarned = 25) => {
    const prev = get();
    const cleanWpm = Math.max(0, Math.min(400, Math.round(wpm)));
    const cleanAcc = Math.max(0, Math.min(100, Math.round(acc)));
    const streak = nextStreak(prev.lastStudyDate, prev.streakDays);
    set({
      typingBestWpm: Math.max(prev.typingBestWpm, cleanWpm),
      typingBestAcc: Math.max(prev.typingBestAcc, cleanAcc),
      typingSessions: prev.typingSessions + 1,
      xp: prev.xp + Math.max(0, Math.round(xpEarned)),
      ...streak,
    });
    persistForCurrentOwner(get());
    scheduleCloudPush();
  },

  removeMistake: (key) => {
    const prev = get();
    set({ mistakes: prev.mistakes.filter((m) => m.key !== key) });
    persistForCurrentOwner(get());
    scheduleCloudPush();
  },

  setSyncStatus: (syncStatus, updatedAt) => {
    set((prev) => ({
      syncStatus,
      lastSyncedAt: updatedAt === undefined ? prev.lastSyncedAt : updatedAt,
    }));
  },
}));
