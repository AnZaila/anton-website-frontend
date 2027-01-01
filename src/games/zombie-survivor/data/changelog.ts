export type PatchTag = 'feature' | 'combat' | 'content' | 'ui' | 'coop' | 'balance';

export type PatchItem = {
  tag: PatchTag;
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
};

export type PatchNoteEntry = {
  id?: string;
  version: string;
  date: string;
  headlineZh: string;
  headlineEn: string;
  summaryZh?: string;
  summaryEn?: string;
  badgeZh?: string;
  badgeEn?: string;
  pinned?: boolean;
  items: PatchItem[];
};

export const PATCH_TAG_META: Record<PatchTag, { zh: string; en: string; color: string; bg: string }> = {
  combat: { zh: '战斗手感', en: 'COMBAT', color: '#FACC15', bg: 'rgba(250, 204, 21, 0.18)' },
  content: { zh: '新增内容', en: 'CONTENT', color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.18)' },
  feature: { zh: '全新系统', en: 'SYSTEM', color: '#C084FC', bg: 'rgba(192, 132, 252, 0.18)' },
  ui: { zh: '美术UI', en: 'UI / FX', color: '#FB923C', bg: 'rgba(251, 146, 60, 0.18)' },
  coop: { zh: '多人联机', en: 'CO-OP', color: '#4ADE80', bg: 'rgba(74, 222, 128, 0.18)' },
  balance: { zh: '体验优化', en: 'POLISH', color: '#F472B6', bg: 'rgba(244, 114, 182, 0.18)' },
};

const PATCH_SEEN_KEY = 'anton-zombie-patch-seen-v1';

export function loadLastSeenPatch(): string {
  try {
    return localStorage.getItem(PATCH_SEEN_KEY) ?? '';
  } catch {
    return '';
  }
}

export function markPatchSeen(version: string) {
  if (!version) return;
  try {
    localStorage.setItem(PATCH_SEEN_KEY, version);
  } catch {
    /* ignore */
  }
}
