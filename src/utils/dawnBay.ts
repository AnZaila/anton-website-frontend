const DAWN_BAY_BEST_PREFIX = 'dawn_port_racing_best_v1';

export function readDawnBayBestLap(): number | null {
  try {
    let best = Infinity;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(DAWN_BAY_BEST_PREFIX)) continue;
      const value = Number(localStorage.getItem(key));
      if (Number.isFinite(value) && value > 0 && value < best) {
        best = value;
      }
    }
    return Number.isFinite(best) ? best : null;
  } catch {
    return null;
  }
}

export function formatLapTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--:--.-';
  const tenths = Math.round(seconds * 10);
  const mins = Math.floor(tenths / 600);
  const secs = Math.floor((tenths % 600) / 10);
  const dec = tenths % 10;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${dec}`;
}
