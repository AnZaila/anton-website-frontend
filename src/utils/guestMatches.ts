import type { ArcadeMatchDetail } from '../api/types';
import type { RoomPlayer } from './arcadeRoom';

const GUEST_MATCHES_KEY = 'anton-arcade:guest-matches';
const MAX_GUEST_MATCHES = 30;

export function loadGuestMatches(): ArcadeMatchDetail[] {
  try {
    const raw = JSON.parse(localStorage.getItem(GUEST_MATCHES_KEY) || '[]') as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (item): item is ArcadeMatchDetail =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as ArcadeMatchDetail).id === 'string' &&
        typeof (item as ArcadeMatchDetail).game === 'string',
    );
  } catch {
    return [];
  }
}

export function saveGuestMatch(
  payload: Omit<ArcadeMatchDetail, 'id' | 'canDelete'>,
): ArcadeMatchDetail {
  const entry: ArcadeMatchDetail = {
    ...payload,
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    canDelete: true,
  };
  try {
    const prev = loadGuestMatches();
    const next = [entry, ...prev].slice(0, MAX_GUEST_MATCHES);
    localStorage.setItem(GUEST_MATCHES_KEY, JSON.stringify(next));
  } catch {
    /* ignore storage quota errors */
  }
  return entry;
}

export function deleteGuestMatch(id: string): ArcadeMatchDetail[] {
  const next = loadGuestMatches().filter((item) => item.id !== id);
  try {
    localStorage.setItem(GUEST_MATCHES_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}

/**
 * Ensures each finished match with at least one logged-in user is submitted
 * to the backend exactly once (by the lowest-slot logged-in player).
 * Pure-guest rooms never upload to the server.
 */
export function shouldSubmitCloudMatch(
  players: RoomPlayer[],
  selfId: string,
  isSignedIn: boolean,
): boolean {
  if (!isSignedIn) return false;
  const signedInPlayers = [...players]
    .filter((pl) => typeof pl.meta?.username === 'string' && pl.meta.username.trim().length > 0)
    .sort((a, b) => a.slot - b.slot);
  if (signedInPlayers.length === 0) return true;
  return signedInPlayers[0].id === selfId;
}
