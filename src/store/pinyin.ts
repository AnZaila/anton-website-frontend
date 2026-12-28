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

type PinyinStoreState = PinyinProgressData & {
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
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
  applyRemote: (data: PinyinProgressData, updatedAt?: string) => void;
  setSyncStatus: (status: SyncStatus, updatedAt?: string | null) => void;
};

const STORAGE_KEY = 'anton-pinyin-progress-v1';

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

function loadLocal(): PinyinProgressData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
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

function saveLocal(data: PinyinProgressData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota failures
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

function scheduleCloudPush() {
  if (!getToken()) {
    usePinyinStore.getState().setSyncStatus('local');
    return;
  }
  if (pushTimer !== null) window.clearTimeout(pushTimer);
  usePinyinStore.getState().setSyncStatus('syncing');
  pushTimer = window.setTimeout(() => {
    pushTimer = null;
    if (!getToken()) {
      usePinyinStore.getState().setSyncStatus('local');
      return;
    }
    const payload = extractData(usePinyinStore.getState());
    void api
      .put<PinyinProgressData & { updatedAt?: string }>('/pinyin/progress', payload)
      .then(({ data }) => {
        usePinyinStore.getState().setSyncStatus('synced', data.updatedAt ?? new Date().toISOString());
      })
      .catch(() => {
        usePinyinStore.getState().setSyncStatus('error');
      });
  }, 600);
}

export async function syncPinyinWithCloud(): Promise<void> {
  if (!getToken()) {
    usePinyinStore.getState().setSyncStatus('local');
    return;
  }
  usePinyinStore.getState().setSyncStatus('syncing');
  try {
    const payload = extractData(usePinyinStore.getState());
    const { data } = await api.post<PinyinProgressData & { updatedAt?: string }>(
      '/pinyin/progress/sync',
      payload,
    );
    const { updatedAt, ...rest } = data;
    usePinyinStore.getState().applyRemote(rest, updatedAt);
  } catch {
    usePinyinStore.getState().setSyncStatus('error');
  }
}

const initial = loadLocal();

export const usePinyinStore = create<PinyinStoreState>((set, get) => ({
  ...initial,
  syncStatus: getToken() ? 'syncing' : 'local',
  lastSyncedAt: null,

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
    saveLocal(extractData(get()));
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
    saveLocal(extractData(get()));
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
        // Clear mistake after 2 consecutive correct answers
        mistakes =
          nextCorrectStreak >= 2
            ? prev.mistakes.filter((m) => m.key !== key)
            : prev.mistakes.map((m) =>
                m.key === key ? { ...m, correctStreak: nextCorrectStreak, updatedAt: now } : m,
              );
      }
    } else {
      if (existing) {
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
    }

    const streak = nextStreak(prev.lastStudyDate, prev.streakDays);
    set({
      listenTotal: prev.listenTotal + 1,
      listenCorrect: prev.listenCorrect + (correct ? 1 : 0),
      mistakes,
      xp: prev.xp + (correct ? 8 : 2),
      ...streak,
    });
    saveLocal(extractData(get()));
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
    saveLocal(extractData(get()));
    scheduleCloudPush();
  },

  removeMistake: (key) => {
    const prev = get();
    set({ mistakes: prev.mistakes.filter((m) => m.key !== key) });
    saveLocal(extractData(get()));
    scheduleCloudPush();
  },

  applyRemote: (data, updatedAt) => {
    set({
      ...data,
      syncStatus: 'synced',
      lastSyncedAt: updatedAt ?? new Date().toISOString(),
    });
    saveLocal(data);
  },

  setSyncStatus: (syncStatus, updatedAt) => {
    set((prev) => ({
      syncStatus,
      lastSyncedAt: updatedAt === undefined ? prev.lastSyncedAt : updatedAt,
    }));
  },
}));
