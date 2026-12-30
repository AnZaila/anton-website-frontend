export type ArrowDir = 'up' | 'down' | 'left' | 'right';

export type ArrowColorId = 'coral' | 'sky' | 'amber' | 'mint' | 'violet' | 'cyan';

export type ArrowColorSpec = {
  id: ArrowColorId;
  fill: string;
  light: string;
  dark: string;
  shadow: string;
};

export const ARROW_COLORS: Record<ArrowColorId, ArrowColorSpec> = {
  coral: {
    id: 'coral',
    fill: '#F43F5E',
    light: '#FDA4AF',
    dark: '#BE123C',
    shadow: 'rgba(244, 63, 94, 0.32)',
  },
  sky: {
    id: 'sky',
    fill: '#3B82F6',
    light: '#93C5FD',
    dark: '#1D4ED8',
    shadow: 'rgba(59, 130, 246, 0.32)',
  },
  amber: {
    id: 'amber',
    fill: '#F59E0B',
    light: '#FDE68A',
    dark: '#B45309',
    shadow: 'rgba(245, 158, 11, 0.32)',
  },
  mint: {
    id: 'mint',
    fill: '#10B981',
    light: '#6EE7B7',
    dark: '#047857',
    shadow: 'rgba(16, 185, 129, 0.32)',
  },
  violet: {
    id: 'violet',
    fill: '#8B5CF6',
    light: '#C4B5FD',
    dark: '#6D28D9',
    shadow: 'rgba(139, 92, 246, 0.32)',
  },
  cyan: {
    id: 'cyan',
    fill: '#06B6D4',
    light: '#A5F3FC',
    dark: '#0E7490',
    shadow: 'rgba(6, 182, 212, 0.32)',
  },
};

export const ARROW_COLOR_LIST: ArrowColorId[] = ['coral', 'sky', 'amber', 'mint', 'violet', 'cyan'];

export type ArrowTile = {
  id: string;
  r: number; // top-left grid row
  c: number; // top-left grid col
  w: number; // width in cells (1 or 2)
  h: number; // height in cells (1 or 2)
  dir: ArrowDir;
  color: ArrowColorId;
  state: 'idle' | 'flying' | 'bumping' | 'cleared';
  // Live animation state in canvas pixel offsets
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  bumpStartAt: number;
  bumpDist: number;
  shakeAt: number;
  opacity: number;
};

export type ArrowLevelData = {
  level: number;
  titleZh: string;
  titleEn: string;
  themeTagZh: string;
  themeTagEn: string;
  accent: string;
  rows: number;
  cols: number;
  tiles: ArrowTile[];
};

export type ArrowCuratedSummary = {
  level: number;
  titleZh: string;
  titleEn: string;
  themeTagZh: string;
  themeTagEn: string;
  accent: string;
  tileCount: number;
  gridLabel: string;
};

export const ARROW_CURATED_COUNT = 10;

export const DIR_VEC: Record<ArrowDir, { dr: number; dc: number }> = {
  up: { dr: -1, dc: 0 },
  down: { dr: 1, dc: 0 },
  left: { dr: 0, dc: -1 },
  right: { dr: 0, dc: 1 },
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Returns all grid cells occupied by a tile. */
export function tileCells(t: { r: number; c: number; w: number; h: number }): [number, number][] {
  const out: [number, number][] = [];
  for (let dr = 0; dr < t.h; dr += 1) {
    for (let dc = 0; dc < t.w; dc += 1) {
      out.push([t.r + dr, t.c + dc]);
    }
  }
  return out;
}

/**
 * Checks along tile's forward ray whether any other active tile blocks it.
 * Returns { blocker, distCells } where distCells is the gap in grid cells before impact,
 * or null if the path all the way to the board boundary is completely clear!
 */
export function findBlockingTile(
  tile: ArrowTile,
  allTiles: ArrowTile[],
  rows: number,
  cols: number,
): { blocker: ArrowTile; distCells: number } | null {
  const { dr, dc } = DIR_VEC[tile.dir];
  const cellMap = new Map<string, ArrowTile>();
  for (const other of allTiles) {
    if (other.id === tile.id) continue;
    if (other.state === 'cleared' || other.state === 'flying') continue;
    for (const [r, c] of tileCells(other)) {
      cellMap.set(`${r},${c}`, other);
    }
  }

  // Front edge cells of this tile facing `dir`
  const frontCells: [number, number][] = [];
  if (tile.dir === 'up') {
    for (let dc0 = 0; dc0 < tile.w; dc0 += 1) frontCells.push([tile.r, tile.c + dc0]);
  } else if (tile.dir === 'down') {
    for (let dc0 = 0; dc0 < tile.w; dc0 += 1) frontCells.push([tile.r + tile.h - 1, tile.c + dc0]);
  } else if (tile.dir === 'left') {
    for (let dr0 = 0; dr0 < tile.h; dr0 += 1) frontCells.push([tile.r + dr0, tile.c]);
  } else {
    for (let dr0 = 0; dr0 < tile.h; dr0 += 1) frontCells.push([tile.r + dr0, tile.c + tile.w - 1]);
  }

  const maxSteps = Math.max(rows, cols) + 1;
  for (let step = 1; step <= maxSteps; step += 1) {
    let anyInBounds = false;
    for (const [fr, fc] of frontCells) {
      const nr = fr + dr * step;
      const nc = fc + dc * step;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      anyInBounds = true;
      const hit = cellMap.get(`${nr},${nc}`);
      if (hit) {
        return { blocker: hit, distCells: step - 1 };
      }
    }
    if (!anyInBounds) break;
  }
  return null;
}

export function canTileEscape(tile: ArrowTile, allTiles: ArrowTile[], rows: number, cols: number): boolean {
  if (tile.state !== 'idle' && tile.state !== 'bumping') return false;
  return findBlockingTile(tile, allTiles, rows, cols) === null;
}

type RawShapeBox = {
  id: string;
  r: number;
  c: number;
  w: number;
  h: number;
};

type CuratedBlueprint = {
  titleZh: string;
  titleEn: string;
  themeTagZh: string;
  themeTagEn: string;
  accent: string;
  capsuleRatio: number; // fraction of cells paired into 1x2 / 2x1 arrow capsules
  mask: string[]; // '#' = occupied cell, '.' = empty space
};

const CURATED_BLUEPRINTS: CuratedBlueprint[] = [
  // Lv.1 — 初来乍到 (4x4, 16 cells)
  {
    titleZh: '初来乍到',
    titleEn: 'First Arrow',
    themeTagZh: '入门',
    themeTagEn: 'Warm-up',
    accent: '#3B82F6',
    capsuleRatio: 0.25,
    mask: [
      '####',
      '####',
      '####',
      '####',
    ],
  },
  // Lv.2 — 心动信号 (7x7 Heart)
  {
    titleZh: '心动信号',
    titleEn: 'Sweet Heart',
    themeTagZh: '浪漫',
    themeTagEn: 'Heart',
    accent: '#F43F5E',
    capsuleRatio: 0.28,
    mask: [
      '.##.##.',
      '#######',
      '#######',
      '.#####.',
      '..###..',
      '...#...',
    ],
  },
  // Lv.3 — 钻石切面 (7x7 Diamond)
  {
    titleZh: '钻石切面',
    titleEn: 'Crystal Gem',
    themeTagZh: '宝石',
    themeTagEn: 'Gem',
    accent: '#06B6D4',
    capsuleRatio: 0.32,
    mask: [
      '...#...',
      '..###..',
      '.#####.',
      '#######',
      '.#####.',
      '..###..',
      '...#...',
    ],
  },
  // Lv.4 — 蝴蝶展翅 (7x8 Butterfly)
  {
    titleZh: '蝴蝶展翅',
    titleEn: 'Butterfly',
    themeTagZh: '自然',
    themeTagEn: 'Nature',
    accent: '#8B5CF6',
    capsuleRatio: 0.34,
    mask: [
      '##....##',
      '###..###',
      '########',
      '.######.',
      '########',
      '###..###',
      '##....##',
    ],
  },
  // Lv.5 — 萌猫头像 (7x7 Cute Cat)
  {
    titleZh: '萌猫头像',
    titleEn: 'Cute Cat',
    themeTagZh: '萌宠',
    themeTagEn: 'Cat',
    accent: '#F59E0B',
    capsuleRatio: 0.34,
    mask: [
      '#.....#',
      '##...##',
      '#######',
      '#######',
      '#######',
      '.#####.',
      '..###..',
    ],
  },
  // Lv.6 — 沙漏迷局 (8x7 Hourglass)
  {
    titleZh: '沙漏迷局',
    titleEn: 'Hourglass',
    themeTagZh: '时光',
    themeTagEn: 'Time',
    accent: '#10B981',
    capsuleRatio: 0.38,
    mask: [
      '#######',
      '.#####.',
      '..###..',
      '...#...',
      '...#...',
      '..###..',
      '.#####.',
      '#######',
    ],
  },
  // Lv.7 — 冲天火箭 (8x7 Rocket)
  {
    titleZh: '冲天火箭',
    titleEn: 'Rocket',
    themeTagZh: '航天',
    themeTagEn: 'Space',
    accent: '#EF4444',
    capsuleRatio: 0.38,
    mask: [
      '...#...',
      '..###..',
      '..###..',
      '.#####.',
      '.#####.',
      '#######',
      '##.#.##',
      '#..#..#',
    ],
  },
  // Lv.8 — 皇家皇冠 (7x9 Royal Crown)
  {
    titleZh: '皇家皇冠',
    titleEn: 'Royal Crown',
    themeTagZh: '华丽',
    themeTagEn: 'Crown',
    accent: '#EAB308',
    capsuleRatio: 0.4,
    mask: [
      '#...#...#',
      '##.###.##',
      '#########',
      '#########',
      '.#######.',
      '.#######.',
      '.#######.',
    ],
  },
  // Lv.9 — 幸运四叶 (8x8 Clover)
  {
    titleZh: '幸运四叶',
    titleEn: 'Four-Leaf',
    themeTagZh: '幸运',
    themeTagEn: 'Lucky',
    accent: '#059669',
    capsuleRatio: 0.42,
    mask: [
      '.##..##.',
      '####.###',
      '########',
      '.######.',
      '.######.',
      '########',
      '###.####',
      '.##..##.',
    ],
  },
  // Lv.10 — 城堡要塞 (9x9 Grand Castle)
  {
    titleZh: '城堡要塞',
    titleEn: 'Grand Castle',
    themeTagZh: '终极',
    themeTagEn: 'Castle',
    accent: '#6366F1',
    capsuleRatio: 0.44,
    mask: [
      '#.#.#.#.#',
      '#########',
      '.#######.',
      '#########',
      '####.####',
      '#########',
      '###...###',
      '###...###',
      '#########',
    ],
  },
];

function buildProceduralMask(level: number, rng: () => number): string[] {
  const size = Math.min(10, 8 + Math.floor((level - 11) / 3));
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(true));
  // Symmetric cutouts so every procedural master level looks crisp and designed!
  const holePairs = Math.min(10, 4 + Math.floor((level - 10) % 6));
  for (let h = 0; h < holePairs; h += 1) {
    const r = Math.floor(rng() * size);
    const c = Math.floor(rng() * Math.ceil(size / 2));
    grid[r][c] = false;
    grid[r][size - 1 - c] = false;
    if (rng() < 0.45) {
      grid[size - 1 - r][c] = false;
      grid[size - 1 - r][size - 1 - c] = false;
    }
  }
  return grid.map((row) => row.map((v) => (v ? '#' : '.')).join(''));
}

/** Pairs a subset of adjacent cells into sleek 1x2 / 2x1 arrow capsules; rest stay 1x1. */
function packBoxesFromMask(mask: string[], capsuleRatio: number, rng: () => number): RawShapeBox[] {
  const rows = mask.length;
  const cols = mask[0].length;
  const used = new Set<string>();
  const coords: [number, number][] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (mask[r][c] === '#') coords.push([r, c]);
    }
  }

  // Shuffle coords to create varied organic pairings
  for (let i = coords.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [coords[i], coords[j]] = [coords[j], coords[i]];
  }

  const boxes: RawShapeBox[] = [];
  let seq = 1;
  let pairedCells = 0;
  const targetPaired = Math.floor(coords.length * capsuleRatio);

  for (const [r, c] of coords) {
    const key = `${r},${c}`;
    if (used.has(key)) continue;

    let madeCapsule = false;
    if (pairedCells < targetPaired) {
      const neighbors: { w: number; h: number; nr: number; nc: number }[] = [];
      if (c + 1 < cols && mask[r][c + 1] === '#' && !used.has(`${r},${c + 1}`)) {
        neighbors.push({ w: 2, h: 1, nr: r, nc: c + 1 });
      }
      if (r + 1 < rows && mask[r + 1][c] === '#' && !used.has(`${r + 1},${c}`)) {
        neighbors.push({ w: 1, h: 2, nr: r + 1, nc: c });
      }
      if (neighbors.length > 0) {
        const pick = neighbors[Math.floor(rng() * neighbors.length)];
        used.add(key);
        used.add(`${pick.nr},${pick.nc}`);
        boxes.push({ id: `t-${seq++}`, r, c, w: pick.w, h: pick.h });
        pairedCells += 2;
        madeCapsule = true;
      }
    }

    if (!madeCapsule) {
      used.add(key);
      boxes.push({ id: `t-${seq++}`, r, c, w: 1, h: 1 });
    }
  }

  return boxes;
}

/**
 * Guaranteed-solvable Reverse-Peel Direction Solver:
 * Assigns a direction to every box so there exists a complete escape sequence from
 * the initial state down to 0 tiles (ZERO circular deadlocks EVER!), while favoring
 * directions that cross previously peeled tiles for deep interlocking puzzles.
 */
function assignSolvableDirections(
  initialBoxes: RawShapeBox[],
  rows: number,
  cols: number,
  rng: () => number,
): { box: RawShapeBox; dir: ArrowDir }[] {
  const remaining: RawShapeBox[] = initialBoxes.map((b) => ({ ...b }));
  const peeledCells = new Set<string>();
  const assigned: { box: RawShapeBox; dir: ArrowDir }[] = [];
  let splitSeq = 1000;

  const allowedDirs = (b: RawShapeBox): ArrowDir[] => {
    if (b.w > 1) return ['left', 'right'];
    if (b.h > 1) return ['up', 'down'];
    return ['up', 'down', 'left', 'right'];
  };

  while (remaining.length > 0) {
    // Build occupancy map of remaining boxes
    const occ = new Map<string, string>();
    for (const b of remaining) {
      for (const [r, c] of tileCells(b)) {
        occ.set(`${r},${c}`, b.id);
      }
    }

    type Candidate = { idx: number; dir: ArrowDir; crossesPeeled: number };
    const candidates: Candidate[] = [];

    for (let i = 0; i < remaining.length; i += 1) {
      const b = remaining[i];
      for (const dir of allowedDirs(b)) {
        const { dr, dc } = DIR_VEC[dir];
        const fronts: [number, number][] = [];
        if (dir === 'up') {
          for (let x = 0; x < b.w; x += 1) fronts.push([b.r, b.c + x]);
        } else if (dir === 'down') {
          for (let x = 0; x < b.w; x += 1) fronts.push([b.r + b.h - 1, b.c + x]);
        } else if (dir === 'left') {
          for (let y = 0; y < b.h; y += 1) fronts.push([b.r + y, b.c]);
        } else {
          for (let y = 0; y < b.h; y += 1) fronts.push([b.r + y, b.c + b.w - 1]);
        }

        let blocked = false;
        let crossesPeeled = 0;
        const maxSteps = Math.max(rows, cols) + 1;
        for (let step = 1; step <= maxSteps; step += 1) {
          let anyIn = false;
          for (const [fr, fc] of fronts) {
            const nr = fr + dr * step;
            const nc = fc + dc * step;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
            anyIn = true;
            const k = `${nr},${nc}`;
            const hit = occ.get(k);
            if (hit && hit !== b.id) {
              blocked = true;
              break;
            }
            if (peeledCells.has(k)) {
              crossesPeeled += 1;
            }
          }
          if (blocked || !anyIn) break;
        }

        if (!blocked) {
          candidates.push({ idx: i, dir, crossesPeeled });
        }
      }
    }

    if (candidates.length === 0) {
      // Only possible if all remaining boundary pieces are 1x2 capsules pinned along their long axis:
      // split one capsule into two 1x1 boxes (1x1 boundary cells ALWAYS have a clear escape ray!)
      const capIdx = remaining.findIndex((b) => b.w > 1 || b.h > 1);
      if (capIdx === -1) break; // mathematically unreachable for finite non-empty grid
      const cap = remaining.splice(capIdx, 1)[0];
      for (const [r, c] of tileCells(cap)) {
        remaining.push({ id: `s-${splitSeq++}`, r, c, w: 1, h: 1 });
      }
      continue;
    }

    // Strongly prefer interlocking candidates (directions pointing through already-peeled cells)
    // so inner arrows unlock in exciting chains as outer blockers are cleared!
    const interlocking = candidates.filter((c) => c.crossesPeeled > 0);
    const pool = interlocking.length > 0 && rng() < 0.72 ? interlocking : candidates;
    const chosen = pool[Math.floor(rng() * pool.length)];

    const pickedBox = remaining.splice(chosen.idx, 1)[0];
    for (const [r, c] of tileCells(pickedBox)) {
      peeledCells.add(`${r},${c}`);
    }
    assigned.push({ box: pickedBox, dir: chosen.dir });
  }

  return assigned;
}

/**
 * Booster: Reshuffle directions of all currently remaining tiles in-place
 * while strictly guaranteeing 100% solvability!
 */
export function reshuffleRemainingTiles(
  tiles: ArrowTile[],
  rows: number,
  cols: number,
): ArrowTile[] {
  const rng = mulberry32(Date.now() ^ 0x5f3759df);
  const alive = tiles.filter((t) => t.state === 'idle' || t.state === 'bumping');
  const cleared = tiles.filter((t) => t.state === 'cleared' || t.state === 'flying');
  const rawBoxes: RawShapeBox[] = alive.map((t) => ({ id: t.id, r: t.r, c: t.c, w: t.w, h: t.h }));
  const solved = assignSolvableDirections(rawBoxes, rows, cols, rng);

  const colorMap = new Map(alive.map((t) => [t.id, t.color]));
  const updatedAlive: ArrowTile[] = solved.map(({ box, dir }, idx) => ({
    id: box.id,
    r: box.r,
    c: box.c,
    w: box.w,
    h: box.h,
    dir,
    color: colorMap.get(box.id) ?? ARROW_COLOR_LIST[idx % ARROW_COLOR_LIST.length],
    state: 'idle',
    ox: 0,
    oy: 0,
    vx: 0,
    vy: 0,
    bumpStartAt: 0,
    bumpDist: 0,
    shakeAt: 0,
    opacity: 1,
  }));

  return [...cleared, ...updatedAlive];
}

export function generateArrowLevel(level: number): ArrowLevelData {
  const rng = mulberry32(level * 6271 + 919);
  const isCurated = level >= 1 && level <= ARROW_CURATED_COUNT;
  const bp = isCurated ? CURATED_BLUEPRINTS[level - 1] : null;
  const mask = bp ? bp.mask : buildProceduralMask(level, rng);
  const rows = mask.length;
  const cols = mask[0].length;
  const capsuleRatio = bp ? bp.capsuleRatio : 0.42;

  const rawBoxes = packBoxesFromMask(mask, capsuleRatio, rng);
  const solved = assignSolvableDirections(rawBoxes, rows, cols, rng);

  const paletteSize = level === 1 ? 4 : level <= 4 ? 5 : 6;
  const tiles: ArrowTile[] = solved.map(({ box, dir }, idx) => {
    // Color nicely varied by direction + position for instant visual readability
    const dirOffset = dir === 'up' ? 0 : dir === 'right' ? 1 : dir === 'down' ? 2 : 3;
    const colorIdx = (dirOffset + box.r + box.c + (idx % 2)) % paletteSize;
    return {
      id: box.id,
      r: box.r,
      c: box.c,
      w: box.w,
      h: box.h,
      dir,
      color: ARROW_COLOR_LIST[colorIdx],
      state: 'idle',
      ox: 0,
      oy: 0,
      vx: 0,
      vy: 0,
      bumpStartAt: 0,
      bumpDist: 0,
      shakeAt: 0,
      opacity: 1,
    };
  });

  return {
    level,
    titleZh: bp ? bp.titleZh : `大师迷阵 #${level}`,
    titleEn: bp ? bp.titleEn : `Master #${level}`,
    themeTagZh: bp ? bp.themeTagZh : '大师',
    themeTagEn: bp ? bp.themeTagEn : 'Master',
    accent: bp ? bp.accent : '#F59E0B',
    rows,
    cols,
    tiles,
  };
}

export const ARROW_CURATED_LEVELS: ArrowCuratedSummary[] = Array.from(
  { length: ARROW_CURATED_COUNT },
  (_, idx) => {
    const lv = idx + 1;
    const data = generateArrowLevel(lv);
    return {
      level: lv,
      titleZh: data.titleZh,
      titleEn: data.titleEn,
      themeTagZh: data.themeTagZh,
      themeTagEn: data.themeTagEn,
      accent: data.accent,
      tileCount: data.tiles.length,
      gridLabel: `${data.cols}×${data.rows}`,
    };
  },
);
