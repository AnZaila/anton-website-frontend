export type ScrewColorId = 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'cyan';

export type ScrewColorSpec = {
  id: ScrewColorId;
  nameZh: string;
  nameEn: string;
  fill: string;
  light: string;
  dark: string;
  boxBg: string;
};

export const SCREW_COLORS: Record<ScrewColorId, ScrewColorSpec> = {
  red: {
    id: 'red',
    nameZh: '红',
    nameEn: 'Red',
    fill: '#EF4444',
    light: '#FCA5A5',
    dark: '#991B1B',
    boxBg: '#DC2626',
  },
  blue: {
    id: 'blue',
    nameZh: '蓝',
    nameEn: 'Blue',
    fill: '#3B82F6',
    light: '#93C5FD',
    dark: '#1E40AF',
    boxBg: '#2563EB',
  },
  yellow: {
    id: 'yellow',
    nameZh: '黄',
    nameEn: 'Yellow',
    fill: '#F59E0B',
    light: '#FDE68A',
    dark: '#92400E',
    boxBg: '#D97706',
  },
  green: {
    id: 'green',
    nameZh: '绿',
    nameEn: 'Green',
    fill: '#10B981',
    light: '#6EE7B7',
    dark: '#065F46',
    boxBg: '#059669',
  },
  purple: {
    id: 'purple',
    nameZh: '紫',
    nameEn: 'Purple',
    fill: '#8B5CF6',
    light: '#C4B5FD',
    dark: '#5B21B6',
    boxBg: '#7C3AED',
  },
  cyan: {
    id: 'cyan',
    nameZh: '青',
    nameEn: 'Cyan',
    fill: '#06B6D4',
    light: '#A5F3FC',
    dark: '#155E75',
    boxBg: '#0891B2',
  },
};

export const COLOR_ORDER: ScrewColorId[] = ['red', 'blue', 'yellow', 'green', 'purple', 'cyan'];

export type PlateShape =
  | 'rect'
  | 'circle'
  | 'pill'
  | 'triangle'
  | 'diamond'
  | 'hexagon'
  | 'star'
  | 'heart'
  | 'arch';

export type PlateTint = {
  fill: string;
  stroke: string;
  highlight: string;
};

export const TINT_PRESETS = {
  slate: { fill: 'rgba(148, 163, 184, 0.56)', stroke: 'rgba(203, 213, 225, 0.88)', highlight: 'rgba(255, 255, 255, 0.36)' },
  sky: { fill: 'rgba(56, 189, 248, 0.46)', stroke: 'rgba(125, 211, 252, 0.90)', highlight: 'rgba(255, 255, 255, 0.42)' },
  amber: { fill: 'rgba(251, 146, 60, 0.48)', stroke: 'rgba(253, 186, 116, 0.90)', highlight: 'rgba(255, 255, 255, 0.42)' },
  gold: { fill: 'rgba(250, 204, 21, 0.48)', stroke: 'rgba(254, 240, 138, 0.92)', highlight: 'rgba(255, 255, 255, 0.46)' },
  violet: { fill: 'rgba(167, 139, 250, 0.48)', stroke: 'rgba(221, 214, 254, 0.90)', highlight: 'rgba(255, 255, 255, 0.44)' },
  emerald: { fill: 'rgba(52, 211, 153, 0.46)', stroke: 'rgba(167, 243, 208, 0.90)', highlight: 'rgba(255, 255, 255, 0.44)' },
  pink: { fill: 'rgba(244, 114, 182, 0.48)', stroke: 'rgba(251, 207, 232, 0.92)', highlight: 'rgba(255, 255, 255, 0.45)' },
  rose: { fill: 'rgba(248, 113, 113, 0.50)', stroke: 'rgba(254, 202, 202, 0.92)', highlight: 'rgba(255, 255, 255, 0.44)' },
  brown: { fill: 'rgba(180, 115, 68, 0.54)', stroke: 'rgba(231, 185, 144, 0.90)', highlight: 'rgba(255, 255, 255, 0.36)' },
  cream: { fill: 'rgba(254, 243, 199, 0.56)', stroke: 'rgba(253, 230, 138, 0.92)', highlight: 'rgba(255, 255, 255, 0.48)' },
  indigo: { fill: 'rgba(99, 102, 241, 0.48)', stroke: 'rgba(199, 210, 254, 0.90)', highlight: 'rgba(255, 255, 255, 0.42)' },
} as const satisfies Record<string, PlateTint>;

const LAYER_TINTS: PlateTint[] = [
  TINT_PRESETS.slate,
  TINT_PRESETS.sky,
  TINT_PRESETS.amber,
  TINT_PRESETS.violet,
  TINT_PRESETS.emerald,
  TINT_PRESETS.pink,
];

export type ScrewPlate = {
  id: string;
  layer: number;
  zIndex: number;
  shape: PlateShape;
  cx: number;
  cy: number;
  w: number;
  h: number;
  angle: number; // radians
  tint: PlateTint;
  screwIds: string[];
  // Dynamic physics state
  state: 'attached' | 'falling' | 'removed';
  x: number;
  y: number;
  vx: number;
  vy: number;
  vr: number;
  rot: number;
  tiltTarget: number;
  opacity: number;
};

export type ScrewPin = {
  id: string;
  color: ScrewColorId;
  x: number;
  y: number;
  plateId: string | null;
  layer: number;
  zIndex: number;
  iceCount: number; // 0 = normal, >0 = frozen in ice (cracks by 1 on each normal unscrew)
  removed: boolean;
  shakeAt: number;
};

export type ScrewLevelData = {
  level: number;
  titleZh: string;
  titleEn: string;
  themeTagZh: string;
  themeTagEn: string;
  plates: ScrewPlate[];
  screws: ScrewPin[];
  boxQueue: ScrewColorId[];
};

export type CuratedLevelSummary = {
  level: number;
  titleZh: string;
  titleEn: string;
  themeTagZh: string;
  themeTagEn: string;
  accent: string;
  plateCount: number;
  screwCount: number;
  colorCount: number;
};

// Board playfield coordinate space (inside the 500x520 canvas)
export const BOARD_LEFT = 42;
export const BOARD_TOP = 166;
export const BOARD_WIDTH = 416;
export const BOARD_HEIGHT = 330;
export const BOARD_CX = BOARD_LEFT + BOARD_WIDTH / 2;
export const BOARD_CY = BOARD_TOP + BOARD_HEIGHT / 2;

export const CURATED_LEVEL_COUNT = 10;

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

/** Returns polygon vertices in local coordinates centered at (0, 0) for polygon-based shapes. */
export function getLocalPolygon(shape: PlateShape, w: number, h: number, inset = 0): [number, number][] | null {
  const hw = Math.max(8, w / 2 - inset);
  const hh = Math.max(8, h / 2 - inset);

  if (shape === 'triangle') {
    return [
      [0, -hh],
      [hw, hh],
      [-hw, hh],
    ];
  }

  if (shape === 'diamond') {
    return [
      [0, -hh],
      [hw, 0],
      [0, hh],
      [-hw, 0],
    ];
  }

  if (shape === 'hexagon') {
    const pts: [number, number][] = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      pts.push([Math.cos(a) * hw, Math.sin(a) * hh]);
    }
    return pts;
  }

  if (shape === 'star') {
    const pts: [number, number][] = [];
    const innerRatio = 0.46;
    for (let i = 0; i < 10; i += 1) {
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const rScale = i % 2 === 0 ? 1 : innerRatio;
      pts.push([Math.cos(a) * hw * rScale, Math.sin(a) * hh * rScale]);
    }
    return pts;
  }

  if (shape === 'heart') {
    // Classic smooth parametric heart sampled cleanly into 24 points
    const pts: [number, number][] = [];
    const steps = 24;
    for (let i = 0; i < steps; i += 1) {
      const t = (Math.PI * 2 * i) / steps;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      pts.push([(hx / 16.5) * hw, ((hy - 1.5) / 15.5) * hh]);
    }
    return pts;
  }

  if (shape === 'arch') {
    // Rounded dome top + flat bottom (great for car cabin, cat body, castle gate, bridge)
    const pts: [number, number][] = [];
    const domeSteps = 12;
    const domeBaseY = hh * 0.12;
    const domeRy = hh + domeBaseY;
    for (let i = 0; i <= domeSteps; i += 1) {
      const a = Math.PI + (Math.PI * i) / domeSteps;
      pts.push([Math.cos(a) * hw, domeBaseY + Math.sin(a) * domeRy]);
    }
    pts.push([hw, hh]);
    pts.push([-hw, hh]);
    return pts;
  }

  return null;
}

function pointInPolygon(px: number, py: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Tests whether point (px, py) lies inside a plate (accounting for current position & rotation). */
export function pointInPlate(px: number, py: number, plate: ScrewPlate, margin = 4): boolean {
  if (plate.state !== 'attached') return false;
  const dx = px - plate.x;
  const dy = py - plate.y;
  const cos = Math.cos(-plate.rot);
  const sin = Math.sin(-plate.rot);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;

  if (plate.shape === 'circle') {
    const r = Math.min(plate.w, plate.h) / 2 - margin;
    return lx * lx + ly * ly <= r * r;
  }

  if (plate.shape === 'pill') {
    const r = Math.max(4, plate.h / 2 - margin);
    const halfSeg = Math.max(0, plate.w / 2 - plate.h / 2);
    const clampedX = Math.max(-halfSeg, Math.min(halfSeg, lx));
    return (lx - clampedX) * (lx - clampedX) + ly * ly <= r * r;
  }

  if (plate.shape === 'rect') {
    const hw = plate.w / 2 - margin;
    const hh = plate.h / 2 - margin;
    return Math.abs(lx) <= hw && Math.abs(ly) <= hh;
  }

  const poly = getLocalPolygon(plate.shape, plate.w, plate.h, margin);
  return poly ? pointInPolygon(lx, ly, poly) : false;
}

const OCCLUSION_SAMPLE_OFFSETS: [number, number][] = (() => {
  const pts: [number, number][] = [[0, 0]];
  const outerR = 13; // Screw visual radius is 13.5px -> any visible overlap on the screw head blocks it!
  for (let i = 0; i < 12; i += 1) {
    const a = (Math.PI * 2 * i) / 12;
    pts.push([Math.cos(a) * outerR, Math.sin(a) * outerR]);
  }
  const midR = 6.2;
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI * 2 * i) / 6 + Math.PI / 6;
    pts.push([Math.cos(a) * midR, Math.sin(a) * midR]);
  }
  return pts;
})();

/** Tests whether an attached plate overlaps any part of a screw head disc. */
export function plateCoversScrewDisc(sx: number, sy: number, plate: ScrewPlate): boolean {
  if (plate.state !== 'attached') return false;
  const maxReach = Math.hypot(plate.w, plate.h) * 0.52 + 13;
  if (Math.hypot(sx - plate.x, sy - plate.y) > maxReach) return false;
  for (const [ox, oy] of OCCLUSION_SAMPLE_OFFSETS) {
    if (pointInPlate(sx + ox, sy + oy, plate, 0)) {
      return true;
    }
  }
  return false;
}

/** Checks if a screw is occluded by any higher-zIndex attached plate (matches visual painter's order 1:1). */
export function isScrewBlocked(screw: ScrewPin, plates: ScrewPlate[]): boolean {
  if (screw.removed) return true;
  for (const plate of plates) {
    if (plate.state !== 'attached') continue;
    if (plate.id === screw.plateId) continue;
    if (plate.zIndex > screw.zIndex && plateCoversScrewDisc(screw.x, screw.y, plate)) {
      return true;
    }
  }
  return false;
}

type PlateBlueprint = {
  layer: number;
  shape: PlateShape;
  cx: number;
  cy: number;
  w: number;
  h: number;
  angle?: number;
  tint?: PlateTint;
  screwOffsets: [number, number][]; // local coordinates relative to plate center
};

type LevelTemplate = {
  titleZh: string;
  titleEn: string;
  themeTagZh: string;
  themeTagEn: string;
  accent: string;
  colorCount: number;
  blueprints: PlateBlueprint[];
};

function makePlateFromBlueprint(
  bp: PlateBlueprint,
  plateIndex: number,
  screwStartIndex: number,
): { plate: ScrewPlate; rawScrews: { id: string; x: number; y: number; plateId: string; layer: number; zIndex: number }[] } {
  const plateId = `p-${plateIndex}`;
  const zIndex = bp.layer * 100 + plateIndex;
  const angle = bp.angle ?? 0;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const rawScrews: { id: string; x: number; y: number; plateId: string; layer: number; zIndex: number }[] = [];
  const screwIds: string[] = [];

  bp.screwOffsets.forEach(([ox, oy], idx) => {
    const sid = `s-${screwStartIndex + idx}`;
    const wx = bp.cx + ox * cos - oy * sin;
    const wy = bp.cy + ox * sin + oy * cos;
    screwIds.push(sid);
    rawScrews.push({ id: sid, x: wx, y: wy, plateId, layer: bp.layer, zIndex });
  });

  const tint = bp.tint ?? LAYER_TINTS[(bp.layer + plateIndex) % LAYER_TINTS.length];
  const plate: ScrewPlate = {
    id: plateId,
    layer: bp.layer,
    zIndex,
    shape: bp.shape,
    cx: bp.cx,
    cy: bp.cy,
    w: bp.w,
    h: bp.h,
    angle,
    tint,
    screwIds,
    state: 'attached',
    x: bp.cx,
    y: bp.cy,
    vx: 0,
    vy: 0,
    vr: 0,
    rot: angle,
    tiltTarget: angle,
    opacity: 1,
  };
  return { plate, rawScrews };
}

function getLevelTemplate(level: number): LevelTemplate {
  const cx = BOARD_CX;
  const cy = BOARD_CY;

  // Lv.1 — Crisp warm-up (6 plates, 18 screws, 4 colors)
  if (level === 1) {
    return {
      titleZh: '初试身手',
      titleEn: 'First Unscrew',
      themeTagZh: '入门',
      themeTagEn: 'Warm-up',
      accent: '#3B82F6',
      colorCount: 4,
      blueprints: [
        { layer: 0, shape: 'rect', cx: cx - 86, cy: cy - 40, w: 158, h: 112, tint: TINT_PRESETS.slate, screwOffsets: [[-48, -28], [48, -28], [-48, 28]] },
        { layer: 0, shape: 'rect', cx: cx + 86, cy: cy - 40, w: 158, h: 112, tint: TINT_PRESETS.sky, screwOffsets: [[-48, -28], [48, -28], [48, 28]] },
        { layer: 0, shape: 'pill', cx, cy: cy + 78, w: 280, h: 72, tint: TINT_PRESETS.amber, screwOffsets: [[-98, 0], [0, 0], [98, 0]] },
        { layer: 1, shape: 'rect', cx: cx - 4, cy: cy - 42, w: 196, h: 86, tint: TINT_PRESETS.emerald, screwOffsets: [[-64, 0], [64, 0], [0, -18]] },
        { layer: 1, shape: 'circle', cx, cy: cy + 44, w: 116, h: 116, tint: TINT_PRESETS.pink, screwOffsets: [[-26, -16], [26, -16], [0, 26]] },
        { layer: 2, shape: 'diamond', cx, cy: cy - 6, w: 112, h: 86, tint: TINT_PRESETS.violet, screwOffsets: [[-28, 0], [28, 0], [0, -16]] },
      ],
    };
  }

  // Lv.2 — 呆萌小熊 Teddy Bear (9 plates, 27 screws, 5 colors)
  if (level === 2) {
    return {
      titleZh: '呆萌小熊',
      titleEn: 'Teddy Bear',
      themeTagZh: '萌宠',
      themeTagEn: 'Cute',
      accent: '#D97706',
      colorCount: 5,
      blueprints: [
        // Layer 0: Ears + Bear torso arch
        { layer: 0, shape: 'circle', cx: cx - 78, cy: cy - 94, w: 86, h: 86, tint: TINT_PRESETS.brown, screwOffsets: [[-16, -14], [18, -14], [-8, 18]] },
        { layer: 0, shape: 'circle', cx: cx + 78, cy: cy - 94, w: 86, h: 86, tint: TINT_PRESETS.brown, screwOffsets: [[-18, -14], [16, -14], [8, 18]] },
        { layer: 0, shape: 'arch', cx, cy: cy + 76, w: 214, h: 136, tint: TINT_PRESETS.amber, screwOffsets: [[-68, 32], [0, 38], [68, 32]] },
        // Layer 1: Round head + twin paws + belly heart
        { layer: 1, shape: 'circle', cx, cy: cy - 38, w: 176, h: 168, tint: TINT_PRESETS.brown, screwOffsets: [[-44, -28], [44, -28], [0, -52]] },
        { layer: 1, shape: 'circle', cx: cx - 98, cy: cy + 74, w: 78, h: 78, tint: TINT_PRESETS.cream, screwOffsets: [[-14, -12], [14, -12], [0, 16]] },
        { layer: 1, shape: 'circle', cx: cx + 98, cy: cy + 74, w: 78, h: 78, tint: TINT_PRESETS.cream, screwOffsets: [[-14, -12], [14, -12], [0, 16]] },
        { layer: 1, shape: 'heart', cx, cy: cy + 92, w: 98, h: 90, tint: TINT_PRESETS.pink, screwOffsets: [[-22, -14], [22, -14], [0, 22]] },
        // Layer 2: Cute cream snout + bow tie
        { layer: 2, shape: 'pill', cx, cy: cy - 12, w: 112, h: 66, tint: TINT_PRESETS.cream, screwOffsets: [[-30, 2], [0, -10], [30, 2]] },
        { layer: 2, shape: 'diamond', cx, cy: cy + 44, w: 118, h: 58, tint: TINT_PRESETS.rose, screwOffsets: [[-32, 0], [0, 0], [32, 0]] },
      ],
    };
  }

  // Lv.3 — 冲天火箭 Space Rocket (10 plates, 30 screws, 5 colors)
  if (level === 3) {
    return {
      titleZh: '冲天火箭',
      titleEn: 'Space Rocket',
      themeTagZh: '航天',
      themeTagEn: 'Space',
      accent: '#EF4444',
      colorCount: 5,
      blueprints: [
        // Layer 0: Left & right booster wings + exhaust flame
        { layer: 0, shape: 'triangle', cx: cx - 86, cy: cy + 56, w: 110, h: 120, angle: -0.25, tint: TINT_PRESETS.rose, screwOffsets: [[-14, 24], [24, 24], [8, -22]] },
        { layer: 0, shape: 'triangle', cx: cx + 86, cy: cy + 56, w: 110, h: 120, angle: 0.25, tint: TINT_PRESETS.rose, screwOffsets: [[-24, 24], [14, 24], [-8, -22]] },
        { layer: 0, shape: 'star', cx, cy: cy + 114, w: 108, h: 88, tint: TINT_PRESETS.gold, screwOffsets: [[-22, 6], [22, 6], [0, -18]] },
        // Layer 1: Main fuselage + nosecone + lower thruster ring
        { layer: 1, shape: 'rect', cx, cy: cy + 6, w: 126, h: 174, tint: TINT_PRESETS.slate, screwOffsets: [[-38, -56], [38, -56], [0, 58]] },
        { layer: 1, shape: 'triangle', cx, cy: cy - 102, w: 132, h: 92, tint: TINT_PRESETS.rose, screwOffsets: [[0, -16], [-32, 24], [32, 24]] },
        { layer: 1, shape: 'pill', cx, cy: cy + 84, w: 156, h: 52, tint: TINT_PRESETS.indigo, screwOffsets: [[-48, 0], [0, 0], [48, 0]] },
        // Layer 2: Circular cabin window + twin armor stripes + nose star lock
        { layer: 2, shape: 'circle', cx, cy: cy - 22, w: 94, h: 94, tint: TINT_PRESETS.sky, screwOffsets: [[-22, -12], [22, -12], [0, 22]] },
        { layer: 2, shape: 'pill', cx: cx - 54, cy: cy + 32, w: 72, h: 40, angle: Math.PI / 2, tint: TINT_PRESETS.amber, screwOffsets: [[-18, 0], [0, 0], [18, 0]] },
        { layer: 2, shape: 'pill', cx: cx + 54, cy: cy + 32, w: 72, h: 40, angle: Math.PI / 2, tint: TINT_PRESETS.amber, screwOffsets: [[-18, 0], [0, 0], [18, 0]] },
        { layer: 3, shape: 'diamond', cx, cy: cy + 28, w: 92, h: 74, tint: TINT_PRESETS.violet, screwOffsets: [[-22, 0], [22, 0], [0, -16]] },
      ],
    };
  }

  // Lv.4 — 疾风跑车 Turbo Car (10 plates, 30 screws, 6 colors + ice)
  if (level === 4) {
    return {
      titleZh: '疾风跑车',
      titleEn: 'Turbo Car',
      themeTagZh: '竞速',
      themeTagEn: 'Racer',
      accent: '#0EA5E9',
      colorCount: 6,
      blueprints: [
        // Layer 0: Roof dome + spoiler + underbody frame
        { layer: 0, shape: 'arch', cx: cx - 10, cy: cy - 52, w: 204, h: 108, tint: TINT_PRESETS.sky, screwOffsets: [[-62, 10], [0, -24], [62, 10]] },
        { layer: 0, shape: 'pill', cx: cx - 134, cy: cy - 36, w: 92, h: 42, angle: -0.22, tint: TINT_PRESETS.rose, screwOffsets: [[-24, 0], [0, 0], [24, 0]] },
        { layer: 0, shape: 'rect', cx, cy: cy + 48, w: 310, h: 74, tint: TINT_PRESETS.slate, screwOffsets: [[-110, 0], [0, 0], [110, 0]] },
        // Layer 1: Main streamlined chassis + racing windshield
        { layer: 1, shape: 'pill', cx, cy: cy + 16, w: 344, h: 92, tint: TINT_PRESETS.rose, screwOffsets: [[-126, -12], [0, -14], [126, -12]] },
        { layer: 1, shape: 'diamond', cx: cx + 22, cy: cy - 42, w: 120, h: 68, tint: TINT_PRESETS.cream, screwOffsets: [[-28, 0], [0, -12], [28, 0]] },
        // Layer 2: Front & rear wheels + side skirt + nose badge
        { layer: 2, shape: 'circle', cx: cx - 100, cy: cy + 66, w: 102, h: 102, tint: TINT_PRESETS.indigo, screwOffsets: [[-22, -14], [22, -14], [0, 24]] },
        { layer: 2, shape: 'circle', cx: cx + 100, cy: cy + 66, w: 102, h: 102, tint: TINT_PRESETS.indigo, screwOffsets: [[-22, -14], [22, -14], [0, 24]] },
        { layer: 2, shape: 'pill', cx, cy: cy + 28, w: 136, h: 46, tint: TINT_PRESETS.gold, screwOffsets: [[-42, 0], [0, 0], [42, 0]] },
        { layer: 3, shape: 'hexagon', cx: cx + 128, cy: cy + 10, w: 74, h: 68, tint: TINT_PRESETS.amber, screwOffsets: [[-16, -10], [16, -10], [0, 16]] },
      ],
    };
  }

  // Lv.5 — 机甲战神 Mecha Bot (10 plates, 30 screws, 6 colors)
  if (level === 5) {
    return {
      titleZh: '机甲战神',
      titleEn: 'Mecha Bot',
      themeTagZh: '科幻',
      themeTagEn: 'Sci-Fi',
      accent: '#6366F1',
      colorCount: 6,
      blueprints: [
        // Layer 0: Twin legs + wide shoulders
        { layer: 0, shape: 'rect', cx: cx - 58, cy: cy + 92, w: 86, h: 108, tint: TINT_PRESETS.slate, screwOffsets: [[-18, -24], [18, -24], [0, 28]] },
        { layer: 0, shape: 'rect', cx: cx + 58, cy: cy + 92, w: 86, h: 108, tint: TINT_PRESETS.slate, screwOffsets: [[-18, -24], [18, -24], [0, 28]] },
        { layer: 0, shape: 'diamond', cx: cx - 122, cy: cy - 16, w: 104, h: 112, tint: TINT_PRESETS.indigo, screwOffsets: [[-20, 0], [18, -22], [18, 22]] },
        { layer: 0, shape: 'diamond', cx: cx + 122, cy: cy - 16, w: 104, h: 112, tint: TINT_PRESETS.indigo, screwOffsets: [[20, 0], [-18, -22], [-18, 22]] },
        // Layer 1: Head + Hexagonal Torso + Belt
        { layer: 1, shape: 'rect', cx, cy: cy - 98, w: 124, h: 86, tint: TINT_PRESETS.sky, screwOffsets: [[-36, -16], [36, -16], [0, 20]] },
        { layer: 1, shape: 'hexagon', cx, cy: cy + 4, w: 196, h: 158, tint: TINT_PRESETS.indigo, screwOffsets: [[-54, -36], [54, -36], [0, 52]] },
        { layer: 1, shape: 'pill', cx, cy: cy + 72, w: 184, h: 48, tint: TINT_PRESETS.amber, screwOffsets: [[-62, 0], [0, 0], [62, 0]] },
        // Layer 2: Visor + Twin Forearms + Arc Reactor Core
        { layer: 2, shape: 'pill', cx, cy: cy - 102, w: 104, h: 42, tint: TINT_PRESETS.gold, screwOffsets: [[-30, 0], [0, 0], [30, 0]] },
        { layer: 2, shape: 'circle', cx, cy: cy - 2, w: 96, h: 96, tint: TINT_PRESETS.emerald, screwOffsets: [[-22, -14], [22, -14], [0, 22]] },
        { layer: 3, shape: 'star', cx, cy: cy - 2, w: 72, h: 72, tint: TINT_PRESETS.rose, screwOffsets: [[0, -16], [-16, 12], [16, 12]] },
      ],
    };
  }

  // Lv.6 — 甜蜜爱心 Crystal Heart (10 plates, 30 screws, 6 colors)
  if (level === 6) {
    return {
      titleZh: '甜蜜爱心',
      titleEn: 'Crystal Heart',
      themeTagZh: '浪漫',
      themeTagEn: 'Heart',
      accent: '#EC4899',
      colorCount: 6,
      blueprints: [
        // Layer 0: Outer wide heart + twin wings
        { layer: 0, shape: 'heart', cx, cy: cy + 6, w: 286, h: 258, tint: TINT_PRESETS.rose, screwOffsets: [[-82, -52], [82, -52], [0, 88]] },
        { layer: 0, shape: 'triangle', cx: cx - 134, cy: cy - 24, w: 98, h: 106, angle: -0.65, tint: TINT_PRESETS.pink, screwOffsets: [[-10, 18], [22, 18], [4, -22]] },
        { layer: 0, shape: 'triangle', cx: cx + 134, cy: cy - 24, w: 98, h: 106, angle: 0.65, tint: TINT_PRESETS.pink, screwOffsets: [[-22, 18], [10, 18], [-4, -22]] },
        // Layer 1: Diagonal Cupid arrow + inner heart
        { layer: 1, shape: 'pill', cx, cy: cy - 6, w: 300, h: 52, angle: -0.42, tint: TINT_PRESETS.gold, screwOffsets: [[-108, 0], [0, 0], [108, 0]] },
        { layer: 1, shape: 'pill', cx, cy: cy + 4, w: 268, h: 50, angle: 0.42, tint: TINT_PRESETS.violet, screwOffsets: [[-94, 0], [0, 0], [94, 0]] },
        { layer: 1, shape: 'heart', cx, cy: cy + 2, w: 204, h: 186, tint: TINT_PRESETS.pink, screwOffsets: [[-54, -36], [54, -36], [0, 56]] },
        // Layer 2: Side crystal diamonds + center heart + star gem
        { layer: 2, shape: 'diamond', cx: cx - 86, cy: cy + 64, w: 86, h: 86, tint: TINT_PRESETS.sky, screwOffsets: [[-18, 0], [18, 0], [0, -18]] },
        { layer: 2, shape: 'diamond', cx: cx + 86, cy: cy + 64, w: 86, h: 86, tint: TINT_PRESETS.sky, screwOffsets: [[-18, 0], [18, 0], [0, -18]] },
        { layer: 2, shape: 'circle', cx, cy: cy - 8, w: 112, h: 112, tint: TINT_PRESETS.cream, screwOffsets: [[-26, -16], [26, -16], [0, 26]] },
        { layer: 3, shape: 'star', cx, cy: cy - 8, w: 84, h: 84, tint: TINT_PRESETS.gold, screwOffsets: [[0, -18], [-18, 14], [18, 14]] },
      ],
    };
  }

  // Lv.7 — 招财猫咪 Lucky Cat (11 plates, 33 screws, 6 colors)
  if (level === 7) {
    return {
      titleZh: '招财猫咪',
      titleEn: 'Lucky Cat',
      themeTagZh: '萌宠',
      themeTagEn: 'Neko',
      accent: '#F59E0B',
      colorCount: 6,
      blueprints: [
        // Layer 0: Pointy cat ears + plump arch body
        { layer: 0, shape: 'triangle', cx: cx - 76, cy: cy - 100, w: 94, h: 98, angle: -0.22, tint: TINT_PRESETS.amber, screwOffsets: [[0, -18], [-22, 22], [22, 22]] },
        { layer: 0, shape: 'triangle', cx: cx + 76, cy: cy - 100, w: 94, h: 98, angle: 0.22, tint: TINT_PRESETS.amber, screwOffsets: [[0, -18], [-22, 22], [22, 22]] },
        { layer: 0, shape: 'arch', cx, cy: cy + 74, w: 234, h: 142, tint: TINT_PRESETS.cream, screwOffsets: [[-74, 34], [0, 38], [74, 34]] },
        // Layer 1: Cat head + raised lucky paw + side paw
        { layer: 1, shape: 'circle', cx, cy: cy - 36, w: 186, h: 164, tint: TINT_PRESETS.cream, screwOffsets: [[-54, -26], [54, -26], [0, -56]] },
        { layer: 1, shape: 'pill', cx: cx - 122, cy: cy - 2, w: 66, h: 118, angle: -0.28, tint: TINT_PRESETS.amber, screwOffsets: [[0, -34], [0, 0], [0, 34]] },
        { layer: 1, shape: 'circle', cx: cx + 104, cy: cy + 72, w: 86, h: 86, tint: TINT_PRESETS.pink, screwOffsets: [[-16, -12], [16, -12], [0, 18]] },
        // Layer 2: Cheek whiskers + red collar + lucky gold coin tablet
        { layer: 2, shape: 'pill', cx: cx - 78, cy: cy - 22, w: 86, h: 36, angle: 0.14, tint: TINT_PRESETS.pink, screwOffsets: [[-24, 0], [0, 0], [24, 0]] },
        { layer: 2, shape: 'pill', cx: cx + 78, cy: cy - 22, w: 86, h: 36, angle: -0.14, tint: TINT_PRESETS.pink, screwOffsets: [[-24, 0], [0, 0], [24, 0]] },
        { layer: 2, shape: 'pill', cx, cy: cy + 32, w: 172, h: 46, tint: TINT_PRESETS.rose, screwOffsets: [[-56, 0], [0, 0], [56, 0]] },
        { layer: 2, shape: 'rect', cx: cx - 6, cy: cy + 92, w: 108, h: 74, tint: TINT_PRESETS.gold, screwOffsets: [[-28, -14], [28, -14], [0, 18]] },
        // Layer 3: Golden bell on collar
        { layer: 3, shape: 'circle', cx, cy: cy + 36, w: 68, h: 68, tint: TINT_PRESETS.gold, screwOffsets: [[-14, -10], [14, -10], [0, 14]] },
      ],
    };
  }

  // Lv.8 — 皇家皇冠 Royal Crown (12 plates, 36 screws, 6 colors)
  if (level === 8) {
    return {
      titleZh: '皇家皇冠',
      titleEn: 'Royal Crown',
      themeTagZh: '华丽',
      themeTagEn: 'Royal',
      accent: '#EAB308',
      colorCount: 6,
      blueprints: [
        // Layer 0: Shield backdrop + three crown peaks
        { layer: 0, shape: 'hexagon', cx, cy: cy + 16, w: 264, h: 224, tint: TINT_PRESETS.indigo, screwOffsets: [[-86, -42], [86, -42], [0, 78]] },
        { layer: 0, shape: 'triangle', cx: cx - 108, cy: cy - 70, w: 104, h: 120, angle: -0.22, tint: TINT_PRESETS.gold, screwOffsets: [[0, -24], [-24, 28], [24, 28]] },
        { layer: 0, shape: 'triangle', cx, cy: cy - 86, w: 124, h: 136, tint: TINT_PRESETS.gold, screwOffsets: [[0, -30], [-30, 30], [30, 30]] },
        { layer: 0, shape: 'triangle', cx: cx + 108, cy: cy - 70, w: 104, h: 120, angle: 0.22, tint: TINT_PRESETS.gold, screwOffsets: [[0, -24], [-24, 28], [24, 28]] },
        // Layer 1: Crown body arch + velvet band + lower crest
        { layer: 1, shape: 'arch', cx, cy: cy + 4, w: 256, h: 136, tint: TINT_PRESETS.amber, screwOffsets: [[-82, 18], [0, -28], [82, 18]] },
        { layer: 1, shape: 'pill', cx, cy: cy + 84, w: 286, h: 66, tint: TINT_PRESETS.rose, screwOffsets: [[-102, 0], [0, 0], [102, 0]] },
        // Layer 2: Side emerald/sky gems + crossed golden bars
        { layer: 2, shape: 'diamond', cx: cx - 96, cy: cy + 20, w: 86, h: 92, tint: TINT_PRESETS.emerald, screwOffsets: [[-18, 0], [18, 0], [0, -20]] },
        { layer: 2, shape: 'diamond', cx: cx + 96, cy: cy + 20, w: 86, h: 92, tint: TINT_PRESETS.sky, screwOffsets: [[-18, 0], [18, 0], [0, -20]] },
        { layer: 2, shape: 'pill', cx: cx - 52, cy: cy - 30, w: 112, h: 42, angle: 0.52, tint: TINT_PRESETS.violet, screwOffsets: [[-32, 0], [0, 0], [32, 0]] },
        { layer: 2, shape: 'pill', cx: cx + 52, cy: cy - 30, w: 112, h: 42, angle: -0.52, tint: TINT_PRESETS.violet, screwOffsets: [[-32, 0], [0, 0], [32, 0]] },
        // Layer 3: Central star jewel + top orb
        { layer: 3, shape: 'circle', cx, cy: cy - 102, w: 68, h: 68, tint: TINT_PRESETS.cream, screwOffsets: [[-14, -10], [14, -10], [0, 14]] },
        { layer: 3, shape: 'star', cx, cy: cy + 24, w: 102, h: 102, tint: TINT_PRESETS.gold, screwOffsets: [[0, -22], [-22, 16], [22, 16]] },
      ],
    };
  }

  // Lv.9 — 机械时钟 Clockwork (13 plates, 39 screws, 6 colors)
  if (level === 9) {
    return {
      titleZh: '机械时钟',
      titleEn: 'Clockwork',
      themeTagZh: '齿轮',
      themeTagEn: 'Gear',
      accent: '#10B981',
      colorCount: 6,
      blueprints: [
        // Layer 0: Four corner gears (hexagons)
        { layer: 0, shape: 'hexagon', cx: cx - 108, cy: cy - 76, w: 122, h: 116, tint: TINT_PRESETS.slate, screwOffsets: [[-30, -22], [30, -22], [-24, 28]] },
        { layer: 0, shape: 'hexagon', cx: cx + 108, cy: cy - 76, w: 122, h: 116, tint: TINT_PRESETS.slate, screwOffsets: [[-30, -22], [30, -22], [24, 28]] },
        { layer: 0, shape: 'hexagon', cx: cx - 108, cy: cy + 76, w: 122, h: 116, tint: TINT_PRESETS.amber, screwOffsets: [[-30, 22], [30, 22], [-24, -28]] },
        { layer: 0, shape: 'hexagon', cx: cx + 108, cy: cy + 76, w: 122, h: 116, tint: TINT_PRESETS.amber, screwOffsets: [[-30, 22], [30, 22], [24, -28]] },
        // Layer 1: Big outer clock dial + pendulum diamond + top bell
        { layer: 1, shape: 'circle', cx, cy, w: 232, h: 232, tint: TINT_PRESETS.sky, screwOffsets: [[-74, -52], [74, -52], [0, 82]] },
        { layer: 1, shape: 'diamond', cx: cx - 116, cy, w: 92, h: 108, tint: TINT_PRESETS.emerald, screwOffsets: [[-18, 0], [16, -24], [16, 24]] },
        { layer: 1, shape: 'diamond', cx: cx + 116, cy, w: 92, h: 108, tint: TINT_PRESETS.emerald, screwOffsets: [[18, 0], [-16, -24], [-16, 24]] },
        // Layer 2: Inner hexagon + crossed gear spokes
        { layer: 2, shape: 'hexagon', cx, cy, w: 168, h: 160, tint: TINT_PRESETS.violet, screwOffsets: [[-48, -28], [48, -28], [0, 52]] },
        { layer: 2, shape: 'pill', cx, cy: cy - 88, w: 158, h: 46, tint: TINT_PRESETS.gold, screwOffsets: [[-50, 0], [0, 0], [50, 0]] },
        { layer: 2, shape: 'pill', cx, cy: cy + 88, w: 158, h: 46, tint: TINT_PRESETS.gold, screwOffsets: [[-50, 0], [0, 0], [50, 0]] },
        // Layer 3: Hour hand + Minute hand + Center Star Pinion
        { layer: 3, shape: 'pill', cx: cx - 34, cy: cy - 18, w: 128, h: 40, angle: 0.48, tint: TINT_PRESETS.rose, screwOffsets: [[-38, 0], [0, 0], [38, 0]] },
        { layer: 3, shape: 'pill', cx: cx + 38, cy: cy - 22, w: 144, h: 38, angle: -0.62, tint: TINT_PRESETS.cream, screwOffsets: [[-44, 0], [0, 0], [44, 0]] },
        { layer: 4, shape: 'star', cx, cy, w: 86, h: 86, tint: TINT_PRESETS.gold, screwOffsets: [[0, -18], [-18, 14], [18, 14]] },
      ],
    };
  }

  // Lv.10 — 银河星舰 Star Cruiser (14 plates, 42 screws, 6 colors)
  if (level === 10) {
    return {
      titleZh: '银河星舰',
      titleEn: 'Star Cruiser',
      themeTagZh: '终极',
      themeTagEn: 'Epic',
      accent: '#8B5CF6',
      colorCount: 6,
      blueprints: [
        // Layer 0: Wide swept delta wings + rear plasma thrusters
        { layer: 0, shape: 'triangle', cx: cx - 118, cy: cy + 28, w: 144, h: 162, angle: -0.35, tint: TINT_PRESETS.indigo, screwOffsets: [[-24, 34], [26, 36], [12, -32]] },
        { layer: 0, shape: 'triangle', cx: cx + 118, cy: cy + 28, w: 144, h: 162, angle: 0.35, tint: TINT_PRESETS.indigo, screwOffsets: [[-26, 36], [24, 34], [-12, -32]] },
        { layer: 0, shape: 'circle', cx: cx - 74, cy: cy + 104, w: 82, h: 82, tint: TINT_PRESETS.amber, screwOffsets: [[-16, -12], [16, -12], [0, 18]] },
        { layer: 0, shape: 'circle', cx: cx + 74, cy: cy + 104, w: 82, h: 82, tint: TINT_PRESETS.amber, screwOffsets: [[-16, -12], [16, -12], [0, 18]] },
        // Layer 1: Central armored hull + bow spire + wing pods
        { layer: 1, shape: 'hexagon', cx, cy: cy + 14, w: 192, h: 176, tint: TINT_PRESETS.slate, screwOffsets: [[-56, -42], [56, -42], [0, 62]] },
        { layer: 1, shape: 'triangle', cx, cy: cy - 102, w: 118, h: 102, tint: TINT_PRESETS.sky, screwOffsets: [[0, -20], [-28, 26], [28, 26]] },
        { layer: 1, shape: 'pill', cx: cx - 102, cy: cy - 26, w: 104, h: 46, angle: -0.58, tint: TINT_PRESETS.emerald, screwOffsets: [[-30, 0], [0, 0], [30, 0]] },
        { layer: 1, shape: 'pill', cx: cx + 102, cy: cy - 26, w: 104, h: 46, angle: 0.58, tint: TINT_PRESETS.emerald, screwOffsets: [[-30, 0], [0, 0], [30, 0]] },
        // Layer 2: Command bridge arch + side shields + aft bar
        { layer: 2, shape: 'arch', cx, cy: cy - 30, w: 146, h: 98, tint: TINT_PRESETS.violet, screwOffsets: [[-44, 14], [0, -22], [44, 14]] },
        { layer: 2, shape: 'diamond', cx: cx - 72, cy: cy + 36, w: 88, h: 96, tint: TINT_PRESETS.pink, screwOffsets: [[-18, 0], [18, 0], [0, 20]] },
        { layer: 2, shape: 'diamond', cx: cx + 72, cy: cy + 36, w: 88, h: 96, tint: TINT_PRESETS.pink, screwOffsets: [[-18, 0], [18, 0], [0, 20]] },
        { layer: 2, shape: 'pill', cx, cy: cy + 88, w: 158, h: 48, tint: TINT_PRESETS.rose, screwOffsets: [[-50, 0], [0, 0], [50, 0]] },
        // Layer 3: Reactor ring + Warp Star Core
        { layer: 3, shape: 'circle', cx, cy: cy + 16, w: 104, h: 104, tint: TINT_PRESETS.sky, screwOffsets: [[-24, -14], [24, -14], [0, 24]] },
        { layer: 4, shape: 'star', cx, cy: cy + 16, w: 84, h: 84, tint: TINT_PRESETS.gold, screwOffsets: [[0, -18], [-18, 14], [18, 14]] },
      ],
    };
  }

  // Level 11+ Procedural Solvable Multi-Layer Master Vaults (45 -> 60 screws, 6 colors, 5-6 layers!)
  const rng = mulberry32(level * 9781 + 1337);
  const colorCount = 6;
  const plateCount = Math.min(20, 15 + Math.floor((level - 10) / 2));
  const maxLayer = level >= 13 ? 5 : 4;
  const blueprints: PlateBlueprint[] = [];
  const exoticPool: PlateShape[] = ['rect', 'circle', 'pill', 'triangle', 'diamond', 'hexagon', 'star', 'arch'];

  for (let i = 0; i < plateCount; i += 1) {
    const layer = Math.min(maxLayer, Math.floor((i / plateCount) * (maxLayer + 1)));
    const shape = exoticPool[Math.floor(rng() * exoticPool.length)];
    let w = 152;
    let h = 92;
    let angle = 0;
    let screwOffsets: [number, number][] = [];

    if (shape === 'circle') {
      const d = 104 + Math.round(rng() * 24);
      w = d;
      h = d;
      screwOffsets = [[-22, -16], [22, -16], [0, 24]];
    } else if (shape === 'pill') {
      w = 186 + Math.round(rng() * 56);
      h = 54 + Math.round(rng() * 14);
      angle = (rng() - 0.5) * 0.9;
      const span = Math.round(w * 0.34);
      screwOffsets = [[-span, 0], [0, 0], [span, 0]];
    } else if (shape === 'triangle') {
      w = 114 + Math.round(rng() * 28);
      h = 108 + Math.round(rng() * 24);
      angle = (rng() - 0.5) * 0.8;
      screwOffsets = [[0, -Math.round(h * 0.22)], [-Math.round(w * 0.24), Math.round(h * 0.24)], [Math.round(w * 0.24), Math.round(h * 0.24)]];
    } else if (shape === 'diamond') {
      w = 102 + Math.round(rng() * 28);
      h = 104 + Math.round(rng() * 26);
      screwOffsets = [[-Math.round(w * 0.22), 0], [Math.round(w * 0.22), 0], [0, -Math.round(h * 0.22)]];
    } else if (shape === 'hexagon') {
      w = 132 + Math.round(rng() * 34);
      h = 122 + Math.round(rng() * 30);
      screwOffsets = [[-Math.round(w * 0.24), -Math.round(h * 0.16)], [Math.round(w * 0.24), -Math.round(h * 0.16)], [0, Math.round(h * 0.24)]];
    } else if (shape === 'star') {
      const d = 96 + Math.round(rng() * 22);
      w = d;
      h = d;
      screwOffsets = [[0, -20], [-19, 14], [19, 14]];
    } else if (shape === 'arch') {
      w = 158 + Math.round(rng() * 38);
      h = 104 + Math.round(rng() * 24);
      screwOffsets = [[-Math.round(w * 0.28), Math.round(h * 0.18)], [0, -Math.round(h * 0.22)], [Math.round(w * 0.28), Math.round(h * 0.18)]];
    } else {
      const vertical = rng() < 0.45;
      w = vertical ? 94 + Math.round(rng() * 24) : 148 + Math.round(rng() * 38);
      h = vertical ? 148 + Math.round(rng() * 34) : 92 + Math.round(rng() * 24);
      const sx = Math.round(w * 0.3);
      const sy = Math.round(h * 0.27);
      screwOffsets = vertical
        ? [[0, -sy], [-sx * 0.4, 0], [0, sy]]
        : [[-sx, -sy * 0.5], [sx, -sy * 0.5], [0, sy * 0.55]];
    }

    const px = BOARD_LEFT + 76 + rng() * (BOARD_WIDTH - 152);
    const py = BOARD_TOP + 62 + rng() * (BOARD_HEIGHT - 124);
    blueprints.push({ layer, shape, cx: px, cy: py, w, h, angle, screwOffsets });
  }

  return {
    titleZh: `大师挑战 #${level}`,
    titleEn: `Master #${level}`,
    themeTagZh: '大师',
    themeTagEn: 'Master',
    accent: '#F59E0B',
    colorCount,
    blueprints,
  };
}

export const CURATED_LEVELS: CuratedLevelSummary[] = Array.from({ length: CURATED_LEVEL_COUNT }, (_, idx) => {
  const level = idx + 1;
  const tpl = getLevelTemplate(level);
  const screwCount = tpl.blueprints.reduce((sum, bp) => sum + bp.screwOffsets.length, 0);
  return {
    level,
    titleZh: tpl.titleZh,
    titleEn: tpl.titleEn,
    themeTagZh: tpl.themeTagZh,
    themeTagEn: tpl.themeTagEn,
    accent: tpl.accent,
    plateCount: tpl.blueprints.length,
    screwCount,
    colorCount: tpl.colorCount,
  };
});

export function generateScrewLevel(level: number): ScrewLevelData {
  const rng = mulberry32(level * 4099 + 77);
  const template = getLevelTemplate(level);
  const plates: ScrewPlate[] = [];
  const rawScrews: { id: string; x: number; y: number; plateId: string; layer: number; zIndex: number }[] = [];

  template.blueprints.forEach((bp, idx) => {
    const built = makePlateFromBlueprint(bp, idx, rawScrews.length);
    plates.push(built.plate);
    rawScrews.push(...built.rawScrews);
  });

  // Gentle spacing relaxation so no two screw heads overlap awkwardly
  for (let pass = 0; pass < 6; pass += 1) {
    for (let i = 0; i < rawScrews.length; i += 1) {
      for (let j = i + 1; j < rawScrews.length; j += 1) {
        const a = rawScrews[i];
        const b = rawScrews[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = 33;
        if (dist < minDist) {
          const push = (minDist - dist) / 2 + 1;
          const ang = dist > 0.01 ? Math.atan2(dy, dx) : rng() * Math.PI * 2;
          a.x = Math.max(BOARD_LEFT + 22, Math.min(BOARD_LEFT + BOARD_WIDTH - 22, a.x - Math.cos(ang) * push));
          a.y = Math.max(BOARD_TOP + 22, Math.min(BOARD_TOP + BOARD_HEIGHT - 22, a.y - Math.sin(ang) * push));
          b.x = Math.max(BOARD_LEFT + 22, Math.min(BOARD_LEFT + BOARD_WIDTH - 22, b.x + Math.cos(ang) * push));
          b.y = Math.max(BOARD_TOP + 22, Math.min(BOARD_TOP + BOARD_HEIGHT - 22, b.y + Math.sin(ang) * push));
        }
      }
    }
  }

  // Ensure total screws is an exact multiple of 3 (each blueprint has 3 screws)
  const totalBoxes = Math.floor(rawScrews.length / 3);
  const usableScrews = rawScrews.slice(0, totalBoxes * 3);

  // Build balanced color triplets for the boxes
  const palette = COLOR_ORDER.slice(0, template.colorCount);
  const boxColors: ScrewColorId[] = [];
  for (let b = 0; b < totalBoxes; b += 1) {
    boxColors.push(palette[b % palette.length]);
  }
  for (let i = boxColors.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [boxColors[i], boxColors[j]] = [boxColors[j], boxColors[i]];
  }

  // Sort screws by accessibility (higher zIndex / fewer covering upper plates first)
  // so earlier boxes strongly correlate with reachable screws -> fair & solvable!
  const withDepth = usableScrews.map((s) => {
    let coverCount = 0;
    for (const p of plates) {
      if (p.id !== s.plateId && p.zIndex > s.zIndex && plateCoversScrewDisc(s.x, s.y, p)) {
        coverCount += 1;
      }
    }
    return {
      ...s,
      score: coverCount * 10 - s.layer * 2 + rng() * 1.4,
    };
  });
  withDepth.sort((a, b) => a.score - b.score);

  // Build flat triplet color pool matching boxQueue order, with deep strategic burial swaps
  // so players must peel covering plates and manage buffer holes tactically!
  const flatColors: ScrewColorId[] = [];
  for (const c of boxColors) {
    flatColors.push(c, c, c);
  }
  const windowSize = level === 1 ? 6 : level === 2 ? 10 : level <= 4 ? 14 : level <= 7 ? 18 : 24;
  for (let pass = 0; pass < (level >= 4 ? 2 : 1); pass += 1) {
    for (let i = 0; i < flatColors.length; i += 1) {
      const swapIdx = Math.min(flatColors.length - 1, i + Math.floor(rng() * windowSize));
      [flatColors[i], flatColors[swapIdx]] = [flatColors[swapIdx], flatColors[i]];
    }
  }

  // Deliberately bury 1 screw of early boxes slightly deeper (from Lv.2+) to create real puzzle tension
  if (level >= 2 && flatColors.length >= 12) {
    const buryCount = Math.min(4, Math.floor(level / 2) + 1);
    for (let b = 0; b < buryCount; b += 1) {
      const srcIdx = Math.min(flatColors.length - 1, b * 2);
      const dstIdx = Math.min(
        flatColors.length - 1,
        Math.floor(flatColors.length * 0.42) + Math.floor(rng() * Math.floor(flatColors.length * 0.35)),
      );
      [flatColors[srcIdx], flatColors[dstIdx]] = [flatColors[dstIdx], flatColors[srcIdx]];
    }
  }

  // Freeze selected screws with Ice Crystals starting from Lv.4+ (cracks by 1 on each normal unscrew)
  const iceTargetCount =
    level < 4 ? 0 : level <= 5 ? 3 : level <= 7 ? 5 : level <= 10 ? 7 : Math.min(10, 7 + Math.floor((level - 9) / 2));

  const screws: ScrewPin[] = withDepth.map((s, idx) => ({
    id: s.id,
    color: flatColors[idx],
    x: s.x,
    y: s.y,
    plateId: s.plateId,
    layer: s.layer,
    zIndex: s.zIndex,
    iceCount: 0,
    removed: false,
    shakeAt: 0,
  }));

  if (iceTargetCount > 0) {
    // Freeze a mix of mid/top screws while ALWAYS keeping at least 6 unblocked non-frozen screws open at start!
    const unblocked = screws.filter((s) => !isScrewBlocked(s, plates));
    const safeFreezeLimit = Math.max(0, unblocked.length - 6);
    const pool = [...unblocked].sort(() => rng() - 0.5);
    let frozen = 0;
    for (const s of pool) {
      if (frozen >= iceTargetCount || frozen >= safeFreezeLimit) break;
      s.iceCount = level >= 8 ? 2 + (frozen % 2) : 2;
      frozen += 1;
    }
    // Fill remaining ice quota on occluded screws (they crack too as you unscrew)
    if (frozen < iceTargetCount) {
      const blockedPool = screws.filter((s) => s.iceCount === 0 && isScrewBlocked(s, plates));
      for (const s of blockedPool) {
        if (frozen >= iceTargetCount) break;
        s.iceCount = level >= 7 ? 3 : 2;
        frozen += 1;
      }
    }
  }

  return {
    level,
    titleZh: template.titleZh,
    titleEn: template.titleEn,
    themeTagZh: template.themeTagZh,
    themeTagEn: template.themeTagEn,
    plates,
    screws,
    boxQueue: boxColors,
  };
}
