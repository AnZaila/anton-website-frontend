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
  w: number; // width in cells (1, 2, or 3)
  h: number; // height in cells (1, 2, or 3)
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
  walls: [number, number][]; // Immovable steel bumper obstacles ('X' in mask)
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
 * Checks along tile's forward ray whether any other active tile or steel wall blocks it.
 * Returns { blocker, distCells } where distCells is the gap in grid cells before impact,
 * or null if the path all the way to the board boundary is completely clear!
 */
export function findBlockingTile(
  tile: ArrowTile,
  allTiles: ArrowTile[],
  rows: number,
  cols: number,
  walls: [number, number][] = [],
): { blocker: ArrowTile | null; distCells: number } | null {
  const { dr, dc } = DIR_VEC[tile.dir];
  const cellMap = new Map<string, ArrowTile>();
  for (const other of allTiles) {
    if (other.id === tile.id) continue;
    if (other.state === 'cleared' || other.state === 'flying') continue;
    for (const [r, c] of tileCells(other)) {
      cellMap.set(`${r},${c}`, other);
    }
  }
  const wallSet = new Set(walls.map(([r, c]) => `${r},${c}`));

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
      const key = `${nr},${nc}`;
      if (wallSet.has(key)) {
        return { blocker: null, distCells: step - 1 };
      }
      const hit = cellMap.get(key);
      if (hit) {
        return { blocker: hit, distCells: step - 1 };
      }
    }
    if (!anyInBounds) break;
  }
  return null;
}

export function canTileEscape(
  tile: ArrowTile,
  allTiles: ArrowTile[],
  rows: number,
  cols: number,
  walls: [number, number][] = [],
): boolean {
  if (tile.state !== 'idle' && tile.state !== 'bumping') return false;
  return findBlockingTile(tile, allTiles, rows, cols, walls) === null;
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
  capsuleRatio: number; // fraction of cells paired into 1x2 / 2x1 capsules
  bar3Ratio: number; // fraction of cells grouped into 1x3 / 3x1 long arrow bars
  mask: string[]; // '#' = arrow cell, 'X' = steel wall obstacle, '.' = empty
};

const CURATED_BLUEPRINTS: CuratedBlueprint[] = [
  // Lv.1 — 初来乍到 (5x5, tight starter)
  {
    titleZh: '初来乍到',
    titleEn: 'First Arrow',
    themeTagZh: '入门',
    themeTagEn: 'Warm-up',
    accent: '#3B82F6',
    capsuleRatio: 0.34,
    bar3Ratio: 0,
    mask: [
      '#####',
      '#####',
      '#####',
      '#####',
      '#####',
    ],
  },
  // Lv.2 — 心动信号 (7x8 Fuller Heart)
  {
    titleZh: '心动信号',
    titleEn: 'Sweet Heart',
    themeTagZh: '浪漫',
    themeTagEn: 'Heart',
    accent: '#F43F5E',
    capsuleRatio: 0.38,
    bar3Ratio: 0.12,
    mask: [
      '.##..##.',
      '########',
      '########',
      '########',
      '.######.',
      '..####..',
      '...##...',
    ],
  },
  // Lv.3 — 钻石切面 (9x9 Large Diamond + 3-bars)
  {
    titleZh: '钻石切面',
    titleEn: 'Crystal Gem',
    themeTagZh: '宝石',
    themeTagEn: 'Gem',
    accent: '#06B6D4',
    capsuleRatio: 0.36,
    bar3Ratio: 0.2,
    mask: [
      '....#....',
      '...###...',
      '..#####..',
      '.#######.',
      '#########',
      '.#######.',
      '..#####..',
      '...###...',
      '....#....',
    ],
  },
  // Lv.4 — 蝴蝶展翅 (8x9 Butterfly)
  {
    titleZh: '蝴蝶展翅',
    titleEn: 'Butterfly',
    themeTagZh: '自然',
    themeTagEn: 'Nature',
    accent: '#8B5CF6',
    capsuleRatio: 0.38,
    bar3Ratio: 0.22,
    mask: [
      '###...###',
      '####.####',
      '#########',
      '.#######.',
      '.#######.',
      '#########',
      '####.####',
      '###...###',
    ],
  },
  // Lv.5 — 萌猫头像 (8x9 Cute Cat + Steel Eyes!)
  {
    titleZh: '萌猫头像',
    titleEn: 'Cute Cat',
    themeTagZh: '萌宠',
    themeTagEn: 'Cat',
    accent: '#F59E0B',
    capsuleRatio: 0.38,
    bar3Ratio: 0.22,
    mask: [
      '##.....##',
      '###...###',
      '#########',
      '##X###X##',
      '#########',
      '#########',
      '.#######.',
      '..#####..',
    ],
  },
  // Lv.6 — 沙漏迷局 (9x9 Hourglass + Steel Pinch)
  {
    titleZh: '沙漏迷局',
    titleEn: 'Hourglass',
    themeTagZh: '时光',
    themeTagEn: 'Time',
    accent: '#10B981',
    capsuleRatio: 0.4,
    bar3Ratio: 0.24,
    mask: [
      '#########',
      '#########',
      '.#######.',
      '..##X##..',
      '...###...',
      '..##X##..',
      '.#######.',
      '#########',
      '#########',
    ],
  },
  // Lv.7 — 冲天火箭 (10x9 Rocket + Steel Porthole)
  {
    titleZh: '冲天火箭',
    titleEn: 'Rocket',
    themeTagZh: '航天',
    themeTagEn: 'Space',
    accent: '#EF4444',
    capsuleRatio: 0.4,
    bar3Ratio: 0.26,
    mask: [
      '....#....',
      '...###...',
      '..#####..',
      '..##X##..',
      '.#######.',
      '.#######.',
      '#########',
      '#########',
      '###.#.###',
      '##..#..##',
    ],
  },
  // Lv.8 — 皇家皇冠 (8x10 Crown + Steel Jewels)
  {
    titleZh: '皇家皇冠',
    titleEn: 'Royal Crown',
    themeTagZh: '华丽',
    themeTagEn: 'Crown',
    accent: '#EAB308',
    capsuleRatio: 0.42,
    bar3Ratio: 0.26,
    mask: [
      '#...##...#',
      '##.####.##',
      '##########',
      '###X##X###',
      '##########',
      '.########.',
      '.########.',
      '.########.',
    ],
  },
  // Lv.9 — 幸运四叶 (10x10 Clover + Steel Core)
  {
    titleZh: '幸运四叶',
    titleEn: 'Four-Leaf',
    themeTagZh: '幸运',
    themeTagEn: 'Lucky',
    accent: '#059669',
    capsuleRatio: 0.42,
    bar3Ratio: 0.28,
    mask: [
      '.###..###.',
      '####..####',
      '##########',
      '##########',
      '.###XX###.',
      '.###XX###.',
      '##########',
      '##########',
      '####..####',
      '.###..###.',
    ],
  },
  // Lv.10 — 城堡要塞 (10x10 Grand Fortress + Steel Pillars)
  {
    titleZh: '城堡要塞',
    titleEn: 'Grand Castle',
    themeTagZh: '终极',
    themeTagEn: 'Castle',
    accent: '#6366F1',
    capsuleRatio: 0.44,
    bar3Ratio: 0.28,
    mask: [
      '##.#..#.##',
      '##########',
      '.########.',
      '##X####X##',
      '##########',
      '##########',
      '###X##X###',
      '####..####',
      '####..####',
      '##########',
    ],
  },
];

function buildProceduralMask(level: number, rng: () => number): string[] {
  const size = Math.min(11, 9 + Math.floor((level - 11) / 3));
  const grid: string[][] = Array.from({ length: size }, () => Array(size).fill('#'));
  // Symmetric cutouts
  const holePairs = Math.min(8, 3 + ((level - 10) % 5));
  for (let h = 0; h < holePairs; h += 1) {
    const r = Math.floor(rng() * size);
    const c = Math.floor(rng() * Math.ceil(size / 2));
    grid[r][c] = '.';
    grid[r][size - 1 - c] = '.';
  }
  // Place 2–4 symmetric interior steel walls (never on the very outer ring so arrows always have escape routes)
  const wallPairs = level >= 13 ? 2 : 1;
  for (let w = 0; w < wallPairs; w += 1) {
    const r = 2 + Math.floor(rng() * Math.max(1, size - 4));
    const c = 2 + Math.floor(rng() * Math.max(1, Math.floor(size / 2) - 2));
    grid[r][c] = 'X';
    grid[r][size - 1 - c] = 'X';
  }
  return grid.map((row) => row.join(''));
}

/** Packs adjacent cells into sleek 1x3/3x1 bars + 1x2/2x1 capsules + 1x1 arrows. */
function packBoxesFromMask(
  mask: string[],
  capsuleRatio: number,
  bar3Ratio: number,
  rng: () => number,
): RawShapeBox[] {
  const rows = mask.length;
  const cols = mask[0].length;
  const used = new Set<string>();
  const coords: [number, number][] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (mask[r][c] === '#') coords.push([r, c]);
    }
  }

  for (let i = coords.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [coords[i], coords[j]] = [coords[j], coords[i]];
  }

  const boxes: RawShapeBox[] = [];
  let seq = 1;
  let bar3Cells = 0;
  let capCells = 0;
  const targetBar3 = Math.floor(coords.length * bar3Ratio);
  const targetCap = Math.floor(coords.length * capsuleRatio);

  // Pass 1: 3-cell long arrow bars
  if (targetBar3 > 0) {
    for (const [r, c] of coords) {
      if (bar3Cells >= targetBar3) break;
      const key = `${r},${c}`;
      if (used.has(key)) continue;
      const opts: { w: number; h: number; cells: [number, number][] }[] = [];
      if (
        c + 2 < cols &&
        mask[r][c + 1] === '#' &&
        mask[r][c + 2] === '#' &&
        !used.has(`${r},${c + 1}`) &&
        !used.has(`${r},${c + 2}`)
      ) {
        opts.push({ w: 3, h: 1, cells: [[r, c], [r, c + 1], [r, c + 2]] });
      }
      if (
        r + 2 < rows &&
        mask[r + 1][c] === '#' &&
        mask[r + 2][c] === '#' &&
        !used.has(`${r + 1},${c}`) &&
        !used.has(`${r + 2},${c}`)
      ) {
        opts.push({ w: 1, h: 3, cells: [[r, c], [r + 1, c], [r + 2, c]] });
      }
      if (opts.length > 0) {
        const pick = opts[Math.floor(rng() * opts.length)];
        pick.cells.forEach(([cr, cc]) => used.add(`${cr},${cc}`));
        boxes.push({ id: `t-${seq++}`, r, c, w: pick.w, h: pick.h });
        bar3Cells += 3;
      }
    }
  }

  // Pass 2: 2-cell capsules + remaining 1x1 tiles
  for (const [r, c] of coords) {
    const key = `${r},${c}`;
    if (used.has(key)) continue;

    let madeCapsule = false;
    if (capCells < targetCap) {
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
        capCells += 2;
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
 * Deep-Interlocking Guaranteed-Solvable Reverse-Peel Solver:
 * Assigns directions so every tile has a 100% valid escape chain (ZERO deadlocks & never points into walls),
 * while heavily prioritizing the deepest `crossesPeeled` inward-pointing directions so only a few key arrows
 * are initially free and unlocking them sets off huge domino chains!
 */
function assignSolvableDirections(
  initialBoxes: RawShapeBox[],
  rows: number,
  cols: number,
  walls: [number, number][],
  rng: () => number,
  deepBias = 0.92,
): { box: RawShapeBox; dir: ArrowDir }[] {
  const remaining: RawShapeBox[] = initialBoxes.map((b) => ({ ...b }));
  const wallSet = new Set(walls.map(([r, c]) => `${r},${c}`));
  const peeledCells = new Set<string>();
  const assigned: { box: RawShapeBox; dir: ArrowDir }[] = [];
  let splitSeq = 2000;

  const allowedDirs = (b: RawShapeBox): ArrowDir[] => {
    if (b.w > 1) return ['left', 'right'];
    if (b.h > 1) return ['up', 'down'];
    return ['up', 'down', 'left', 'right'];
  };

  while (remaining.length > 0) {
    const occ = new Map<string, string>();
    for (const b of remaining) {
      for (const [r, c] of tileCells(b)) {
        occ.set(`${r},${c}`, b.id);
      }
    }

    type Candidate = { idx: number; dir: ArrowDir; crossesPeeled: number; lengthBonus: number };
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
            if (wallSet.has(k)) {
              blocked = true;
              break;
            }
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
          candidates.push({ idx: i, dir, crossesPeeled, lengthBonus: Math.max(b.w, b.h) });
        }
      }
    }

    if (candidates.length === 0) {
      // Split a multi-cell capsule/bar into 1x1 pieces to break axis-pinning around walls
      const multiIdx = remaining.findIndex((b) => b.w > 1 || b.h > 1);
      if (multiIdx !== -1) {
        const cap = remaining.splice(multiIdx, 1)[0];
        for (const [r, c] of tileCells(cap)) {
          remaining.push({ id: `s-${splitSeq++}`, r, c, w: 1, h: 1 });
        }
        continue;
      }
      // Edge case: a 1x1 tile completely enclosed on all 4 sides by steel walls -> drop it safely
      break;
    }

    // Prioritize the HIGHEST crossesPeeled candidates to maximize inward interlocking depth!
    const interlocking = candidates.filter((c) => c.crossesPeeled > 0);
    let chosen: Candidate;
    if (interlocking.length > 0 && rng() < deepBias) {
      interlocking.sort((a, b) => b.crossesPeeled - a.crossesPeeled || b.lengthBonus - a.lengthBonus);
      const topSlice = Math.max(1, Math.ceil(interlocking.length * 0.28));
      chosen = interlocking[Math.floor(rng() * topSlice)];
    } else {
      chosen = candidates[Math.floor(rng() * candidates.length)];
    }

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
  walls: [number, number][] = [],
): ArrowTile[] {
  const rng = mulberry32(Date.now() ^ 0x5f3759df);
  const alive = tiles.filter((t) => t.state === 'idle' || t.state === 'bumping');
  const cleared = tiles.filter((t) => t.state === 'cleared' || t.state === 'flying');
  const rawBoxes: RawShapeBox[] = alive.map((t) => ({ id: t.id, r: t.r, c: t.c, w: t.w, h: t.h }));
  const solved = assignSolvableDirections(rawBoxes, rows, cols, walls, rng, 0.85);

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
  const capsuleRatio = bp ? bp.capsuleRatio : 0.44;
  const bar3Ratio = bp ? bp.bar3Ratio : 0.28;

  const walls: [number, number][] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (mask[r][c] === 'X') walls.push([r, c]);
    }
  }

  const rawBoxes = packBoxesFromMask(mask, capsuleRatio, bar3Ratio, rng);
  const deepBias = level === 1 ? 0.82 : level <= 3 ? 0.92 : 0.96;
  const solved = assignSolvableDirections(rawBoxes, rows, cols, walls, rng, deepBias);

  const paletteSize = level === 1 ? 5 : 6;
  const tiles: ArrowTile[] = solved.map(({ box, dir }, idx) => {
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
    walls,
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
