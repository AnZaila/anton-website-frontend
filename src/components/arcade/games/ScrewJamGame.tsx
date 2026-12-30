import { useCallback, useEffect, useRef, useState } from 'react';
import AddCircleOutlineRoundedIcon from '@mui/icons-material/AddCircleOutlineRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import HardwareOutlinedIcon from '@mui/icons-material/HardwareOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, useColorScheme } from '@mui/material/styles';

import { useI18n } from '../../../i18n';
import { useArcadeStore } from '../../../store/arcade';
import { playArcadeSound } from '../../../utils/arcadeAudio';
import { fireCelebration } from '../../../utils/confetti';
import { GameStage } from '../GameStage';
import {
  BOARD_HEIGHT,
  BOARD_LEFT,
  BOARD_TOP,
  BOARD_WIDTH,
  COLOR_ORDER,
  CURATED_LEVELS,
  CURATED_LEVEL_COUNT,
  SCREW_COLORS,
  generateScrewLevel,
  getLocalPolygon,
  isScrewBlocked,
  pointInPlate,
  type ScrewColorId,
  type ScrewPin,
  type ScrewPlate,
} from './screwJamLevels';

const CANVAS_W = 500;
const CANVAS_H = 520;
const SCREW_R = 13.5;
const HIT_R = 22;

type ActiveBox = {
  id: string;
  color: ScrewColorId;
  slots: (ScrewColorId | null)[];
  closingAt: number | null;
  enterAt: number;
};

type FlyingScrew = {
  id: string;
  color: ScrewColorId;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  startAt: number;
  duration: number;
  onArrive: () => void;
};

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  r: number;
  life: number;
  maxLife: number;
};

type Shard = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  fill: string;
  stroke: string;
  life: number;
};

function boxRect(slotIndex: number): { x: number; y: number; w: number; h: number } {
  const w = 136;
  const h = 64;
  const gap = 20;
  const totalW = w * 2 + gap;
  const startX = (CANVAS_W - totalW) / 2 - 22;
  return {
    x: startX + slotIndex * (w + gap),
    y: 16,
    w,
    h,
  };
}

function boxSocketPos(slotIndex: number, holeIndex: number): { x: number; y: number } {
  const rect = boxRect(slotIndex);
  const startX = rect.x + 28;
  const step = 40;
  return { x: startX + holeIndex * step, y: rect.y + 39 };
}

function bufferHolePos(index: number, total: number): { x: number; y: number } {
  const gap = total >= 7 ? 46 : 52;
  const totalW = (total - 1) * gap;
  const startX = CANVAS_W / 2 - totalW / 2;
  return { x: startX + index * gap, y: 122 };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function traceRoundedPolygon(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  cornerRadius: number,
) {
  if (pts.length < 3) return;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 1) {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    const r = Math.min(cornerRadius, len1 * 0.35, len2 * 0.35);
    const p1x = curr[0] + (v1x / (len1 || 1)) * r;
    const p1y = curr[1] + (v1y / (len1 || 1)) * r;
    const p2x = curr[0] + (v2x / (len2 || 1)) * r;
    const p2y = curr[1] + (v2y / (len2 || 1)) * r;
    if (i === 0) {
      ctx.moveTo(p1x, p1y);
    } else {
      ctx.lineTo(p1x, p1y);
    }
    ctx.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
  }
  ctx.closePath();
}

function tracePlatePath(ctx: CanvasRenderingContext2D, p: ScrewPlate) {
  if (p.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(p.w, p.h) / 2, 0, Math.PI * 2);
    return;
  }
  if (p.shape === 'rect' || p.shape === 'pill') {
    const rad = p.shape === 'pill' ? Math.min(p.w, p.h) / 2 : 14;
    drawRoundedRect(ctx, -p.w / 2, -p.h / 2, p.w, p.h, rad);
    return;
  }
  const poly = getLocalPolygon(p.shape, p.w, p.h, 0);
  if (poly) {
    const cornerR = p.shape === 'heart' || p.shape === 'arch' ? 4 : p.shape === 'star' ? 6 : 12;
    traceRoundedPolygon(ctx, poly, cornerR);
  }
}

function drawScrewHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  colorId: ScrewColorId,
  opts: { blocked?: boolean; hovered?: boolean; spin?: number; scale?: number; iceCount?: number } = {},
) {
  const spec = SCREW_COLORS[colorId];
  const scale = opts.scale ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (opts.blocked) {
    ctx.globalAlpha = 0.45;
  }

  // Hover highlight halo
  if (opts.hovered && !opts.blocked) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fill();
  }

  // Recessed socket shadow
  ctx.beginPath();
  ctx.arc(0, 1.5, r + 1.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fill();

  // Outer metallic bevel
  const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.35, r * 0.12, 0, 0, r);
  grad.addColorStop(0, spec.light);
  grad.addColorStop(0.55, spec.fill);
  grad.addColorStop(1, spec.dark);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Specular rim
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.stroke();

  // Rotating Phillips cross slot (+)
  ctx.rotate(opts.spin ?? 0.35);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.62)';
  ctx.lineWidth = Math.max(2, r * 0.2);
  ctx.lineCap = 'round';
  const arm = r * 0.48;
  ctx.beginPath();
  ctx.moveTo(-arm, 0);
  ctx.lineTo(arm, 0);
  ctx.moveTo(0, -arm);
  ctx.lineTo(0, arm);
  ctx.stroke();

  // Tiny glint dot
  ctx.rotate(-(opts.spin ?? 0.35));
  ctx.beginPath();
  ctx.arc(-r * 0.34, -r * 0.34, r * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();

  // Ice crystal seal overlay (for frozen screws on Lv.4+)
  if ((opts.iceCount ?? 0) > 0) {
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const ir = r + 3.2;
      if (i === 0) ctx.moveTo(Math.cos(a) * ir, Math.sin(a) * ir);
      else ctx.lineTo(Math.cos(a) * ir, Math.sin(a) * ir);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(103, 232, 249, 0.42)';
    ctx.fill();
    ctx.strokeStyle = '#CFFAFE';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Diagonal ice gleam
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.25);
    ctx.lineTo(-r * 0.1, -r * 0.7);
    ctx.stroke();

    // Numeric crack countdown badge
    ctx.beginPath();
    ctx.arc(r * 0.78, -r * 0.72, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#0891B2';
    ctx.fill();
    ctx.strokeStyle = '#ECFEFF';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 9px var(--font-mono), monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(opts.iceCount), r * 0.78, -r * 0.7);
  }

  ctx.restore();
}

export default function ScrewJamGame() {
  const { locale, t } = useI18n();
  const isEn = locale === 'en';
  const { mode, systemMode } = useColorScheme();
  const dark = (mode === 'system' ? systemMode : mode) === 'dark';

  const bestLevel = useArcadeStore((s) => s.screwBestLevel);
  const recordScrewLevel = useArcadeStore((s) => s.recordScrewLevel);
  const recordPlaySession = useArcadeStore((s) => s.recordPlaySession);
  const markPlayed = useArcadeStore((s) => s.markPlayed);

  const [level, setLevel] = useState<number>(() => Math.max(1, bestLevel + 1));
  const [levelTitle, setLevelTitle] = useState('');
  const [boxesLeft, setBoxesLeft] = useState(0);
  const [screwsLeft, setScrewsLeft] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [smashMode, setSmashMode] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Boosters per level
  const [extraHoleLeft, setExtraHoleLeft] = useState(2);
  const [magnetLeft, setMagnetLeft] = useState(1);
  const [hammerLeft, setHammerLeft] = useState(1);
  const [bufferCapacity, setBufferCapacity] = useState(5);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverPosRef = useRef<{ x: number; y: number } | null>(null);
  const darkRef = useRef(dark);
  const smashModeRef = useRef(smashMode);
  const runLoggedRef = useRef(false);

  darkRef.current = dark;
  smashModeRef.current = smashMode;

  const gameRef = useRef<{
    level: number;
    plates: ScrewPlate[];
    screws: ScrewPin[];
    boxes: (ActiveBox | null)[];
    queue: ScrewColorId[];
    buffer: (ScrewColorId | null)[];
    reservedBuffer: boolean[];
    reservedBoxSlots: boolean[][];
    flights: FlyingScrew[];
    sparks: Spark[];
    shards: Shard[];
    status: 'playing' | 'won' | 'lost';
    boxSeq: number;
  }>({
    level: 1,
    plates: [],
    screws: [],
    boxes: [null, null],
    queue: [],
    buffer: Array(5).fill(null),
    reservedBuffer: Array(5).fill(false),
    reservedBoxSlots: [
      [false, false, false],
      [false, false, false],
    ],
    flights: [],
    sparks: [],
    shards: [],
    status: 'playing',
    boxSeq: 1,
  });

  useEffect(() => {
    markPlayed('screw-jam');
  }, [markPlayed]);

  const spawnSparks = useCallback((x: number, y: number, color: string, count = 12) => {
    const g = gameRef.current;
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 1.4 + Math.random() * 3.4;
      g.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2,
        color,
        r: 2.2 + Math.random() * 2.4,
        life: 0,
        maxLife: 24 + Math.random() * 14,
      });
    }
  }, []);

  const syncHudCounts = useCallback(() => {
    const g = gameRef.current;
    const remScrews = g.screws.filter((s) => !s.removed).length;
    const activeBoxes = g.boxes.filter((b) => b && !b.closingAt).length;
    setScrewsLeft(remScrews);
    setBoxesLeft(activeBoxes + g.queue.length);
  }, []);

  const checkWinOrLose = useCallback(() => {
    const g = gameRef.current;
    if (g.status !== 'playing') return;
    if (g.flights.length > 0) return;
    if (g.boxes.some((b) => b && b.closingAt !== null)) return;

    const remainingScrews = g.screws.filter((s) => !s.removed).length;
    const remainingBuffer = g.buffer.filter(Boolean).length;
    const remainingBoxes = g.boxes.filter(Boolean).length + g.queue.length;

    if (remainingScrews === 0 && remainingBuffer === 0 && remainingBoxes === 0) {
      g.status = 'won';
      setStatus('won');
      playArcadeSound('win');
      void fireCelebration();
      if (!runLoggedRef.current) {
        runLoggedRef.current = true;
        recordScrewLevel(g.level);
      }
      return;
    }

    // Lose check: all buffer holes occupied and no active box can accept anything from buffer
    const openBuffer = g.buffer.findIndex((c, idx) => c === null && !g.reservedBuffer[idx]);
    if (openBuffer === -1) {
      // Check if ANY accessible screw on the board matches an open slot in an active box
      const activeColors = new Set<ScrewColorId>();
      g.boxes.forEach((box, bi) => {
        if (!box || box.closingAt) return;
        const hasOpen = box.slots.some((s, si) => s === null && !g.reservedBoxSlots[bi][si]);
        if (hasOpen) activeColors.add(box.color);
      });
      const canPlayFromBoard = g.screws.some(
        (s) => !s.removed && s.iceCount <= 0 && activeColors.has(s.color) && !isScrewBlocked(s, g.plates),
      );
      if (!canPlayFromBoard) {
        g.status = 'lost';
        setStatus('lost');
        playArcadeSound('lose');
        if (!runLoggedRef.current) {
          runLoggedRef.current = true;
          recordPlaySession('screw-jam', `第 ${g.level} 关挑战失败`, `剩 ${remainingScrews} 颗螺丝`);
        }
      }
    }
  }, [recordPlaySession, recordScrewLevel]);

  const tryCloseBox = useCallback(
    (boxIdx: number) => {
      const g = gameRef.current;
      const box = g.boxes[boxIdx];
      if (!box || box.closingAt !== null) return;
      if (!box.slots.every((s) => s !== null)) return;

      box.closingAt = performance.now();
      const rect = boxRect(boxIdx);
      spawnSparks(rect.x + rect.w / 2, rect.y + rect.h / 2, SCREW_COLORS[box.color].light, 18);
      playArcadeSound('merge', 4);
    },
    [spawnSparks],
  );

  // Pull matching screws from buffer holes into active boxes automatically
  const drainBufferToBoxes = useCallback(() => {
    const g = gameRef.current;
    if (g.status !== 'playing') return;
    let delay = 0;

    for (let bi = 0; bi < g.boxes.length; bi += 1) {
      const box = g.boxes[bi];
      if (!box || box.closingAt !== null) continue;

      for (let hi = 0; hi < g.buffer.length; hi += 1) {
        if (g.buffer[hi] !== box.color) continue;
        const openSlot = box.slots.findIndex((s, si) => s === null && !g.reservedBoxSlots[bi][si]);
        if (openSlot === -1) break;

        const color = g.buffer[hi] as ScrewColorId;
        g.buffer[hi] = null;
        g.reservedBoxSlots[bi][openSlot] = true;

        const startPos = bufferHolePos(hi, g.buffer.length);
        const endPos = boxSocketPos(bi, openSlot);
        const capturedBi = bi;
        const capturedSlot = openSlot;

        g.flights.push({
          id: `buf-${Date.now()}-${Math.random()}`,
          color,
          sx: startPos.x,
          sy: startPos.y,
          tx: endPos.x,
          ty: endPos.y,
          startAt: performance.now() + delay,
          duration: 240,
          onArrive: () => {
            const targetBox = g.boxes[capturedBi];
            g.reservedBoxSlots[capturedBi][capturedSlot] = false;
            if (targetBox && targetBox.color === color) {
              targetBox.slots[capturedSlot] = color;
              playArcadeSound('eat');
              tryCloseBox(capturedBi);
            }
            syncHudCounts();
            checkWinOrLose();
          },
        });
        delay += 65;
      }
    }
  }, [checkWinOrLose, syncHudCounts, tryCloseBox]);

  const initLevel = useCallback(
    (lvl: number) => {
      const data = generateScrewLevel(lvl);
      const q = [...data.boxQueue];
      const b0 = q.shift() ?? null;
      const b1 = q.shift() ?? null;
      const now = performance.now();

      const startBuf = lvl >= 3 ? 4 : 5;
      const startExtra = lvl >= 2 ? 1 : 2;
      gameRef.current = {
        level: lvl,
        plates: data.plates,
        screws: data.screws,
        boxes: [
          b0 ? { id: 'box-1', color: b0, slots: [null, null, null], closingAt: null, enterAt: now } : null,
          b1 ? { id: 'box-2', color: b1, slots: [null, null, null], closingAt: null, enterAt: now } : null,
        ],
        queue: q,
        buffer: Array(startBuf).fill(null),
        reservedBuffer: Array(startBuf).fill(false),
        reservedBoxSlots: [
          [false, false, false],
          [false, false, false],
        ],
        flights: [],
        sparks: [],
        shards: [],
        status: 'playing',
        boxSeq: 3,
      };
      runLoggedRef.current = false;
      setLevel(lvl);
      setLevelTitle(isEn ? data.titleEn : data.titleZh);
      setStatus('playing');
      setSmashMode(false);
      setExtraHoleLeft(startExtra);
      setMagnetLeft(1);
      setHammerLeft(1);
      setBufferCapacity(startBuf);
      syncHudCounts();
    },
    [isEn, syncHudCounts],
  );

  useEffect(() => {
    initLevel(level);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updatePlateAfterUnscrew = useCallback(
    (plateId: string | null) => {
      if (!plateId) return;
      const g = gameRef.current;
      const plate = g.plates.find((p) => p.id === plateId);
      if (!plate || plate.state !== 'attached') return;

      const remaining = plate.screwIds
        .map((id) => g.screws.find((s) => s.id === id))
        .filter((s): s is ScrewPin => Boolean(s && !s.removed));

      if (remaining.length === 0) {
        // Plate is completely free! Launch gravity tumble!
        plate.state = 'falling';
        plate.vx = (Math.random() - 0.5) * 2.8;
        plate.vy = -1.6;
        plate.vr = (Math.random() - 0.5) * 0.085;
        playArcadeSound('click');
      } else if (remaining.length === 1 && plate.shape !== 'circle') {
        // Hanging by 1 screw -> subtle realistic droop toward heavy side!
        const pivot = remaining[0];
        const dir = pivot.x < plate.cx ? 0.09 : -0.09;
        plate.tiltTarget = plate.angle + dir;
      }
    },
    [],
  );

  const crackAllIce = useCallback(() => {
    const g = gameRef.current;
    for (const s of g.screws) {
      if (!s.removed && s.iceCount > 0) {
        s.iceCount -= 1;
        if (s.iceCount === 0) {
          spawnSparks(s.x, s.y, '#67E8F9', 10);
        }
      }
    }
  }, [spawnSparks]);

  const unscrewPin = useCallback(
    (screw: ScrewPin) => {
      const g = gameRef.current;
      if (g.status !== 'playing' || screw.removed || screw.iceCount > 0) return;

      // 1. Check active boxes first
      let targetBoxIdx = -1;
      let targetSlotIdx = -1;
      for (let bi = 0; bi < g.boxes.length; bi += 1) {
        const box = g.boxes[bi];
        if (!box || box.closingAt !== null || box.color !== screw.color) continue;
        const open = box.slots.findIndex((s, si) => s === null && !g.reservedBoxSlots[bi][si]);
        if (open !== -1) {
          targetBoxIdx = bi;
          targetSlotIdx = open;
          break;
        }
      }

      if (targetBoxIdx !== -1) {
        screw.removed = true;
        g.reservedBoxSlots[targetBoxIdx][targetSlotIdx] = true;
        updatePlateAfterUnscrew(screw.plateId);
        crackAllIce();
        playArcadeSound('move');
        spawnSparks(screw.x, screw.y, SCREW_COLORS[screw.color].light, 7);

        const dest = boxSocketPos(targetBoxIdx, targetSlotIdx);
        const bi = targetBoxIdx;
        const si = targetSlotIdx;
        g.flights.push({
          id: `fly-${screw.id}`,
          color: screw.color,
          sx: screw.x,
          sy: screw.y,
          tx: dest.x,
          ty: dest.y,
          startAt: performance.now(),
          duration: 280,
          onArrive: () => {
            g.reservedBoxSlots[bi][si] = false;
            const box = g.boxes[bi];
            if (box && box.color === screw.color) {
              box.slots[si] = screw.color;
              playArcadeSound('eat');
              tryCloseBox(bi);
            }
            syncHudCounts();
            checkWinOrLose();
          },
        });
        syncHudCounts();
        return;
      }

      // 2. Otherwise send to first free temporary buffer hole
      const freeHole = g.buffer.findIndex((c, idx) => c === null && !g.reservedBuffer[idx]);
      if (freeHole === -1) {
        screw.shakeAt = performance.now();
        playArcadeSound('lose');
        checkWinOrLose();
        return;
      }

      screw.removed = true;
      g.reservedBuffer[freeHole] = true;
      updatePlateAfterUnscrew(screw.plateId);
      crackAllIce();
      playArcadeSound('move');
      spawnSparks(screw.x, screw.y, '#CBD5E1', 5);

      const dest = bufferHolePos(freeHole, g.buffer.length);
      const hi = freeHole;
      g.flights.push({
        id: `fly-buf-${screw.id}`,
        color: screw.color,
        sx: screw.x,
        sy: screw.y,
        tx: dest.x,
        ty: dest.y,
        startAt: performance.now(),
        duration: 260,
        onArrive: () => {
          g.reservedBuffer[hi] = false;
          g.buffer[hi] = screw.color;
          syncHudCounts();
          drainBufferToBoxes();
          checkWinOrLose();
        },
      });
      syncHudCounts();
    },
    [checkWinOrLose, crackAllIce, drainBufferToBoxes, spawnSparks, syncHudCounts, tryCloseBox, updatePlateAfterUnscrew],
  );

  // Booster 1: Extra Buffer Hole (+1)
  const useExtraHole = () => {
    const g = gameRef.current;
    if (g.status !== 'playing' || extraHoleLeft <= 0 || g.buffer.length >= 7) return;
    g.buffer.push(null);
    g.reservedBuffer.push(false);
    setExtraHoleLeft((v) => v - 1);
    setBufferCapacity(g.buffer.length);
    playArcadeSound('click');
  };

  // Booster 2: Magnet (instantly fill the first open active toolbox!)
  const useMagnet = () => {
    const g = gameRef.current;
    if (g.status !== 'playing' || magnetLeft <= 0) return;

    const bi = g.boxes.findIndex(
      (b, idx) =>
        b !== null &&
        b.closingAt === null &&
        b.slots.some((s, si) => s === null && !g.reservedBoxSlots[idx][si]),
    );
    if (bi === -1) return;
    const box = g.boxes[bi]!;

    const openSlots: number[] = [];
    box.slots.forEach((s, si) => {
      if (s === null && !g.reservedBoxSlots[bi][si]) openSlots.push(si);
    });
    if (openSlots.length === 0) return;

    // Collect matching screws from buffer first, then accessible board screws, then any board screws
    let pulled = 0;
    let delay = 0;

    for (let hi = 0; hi < g.buffer.length && pulled < openSlots.length; hi += 1) {
      if (g.buffer[hi] !== box.color) continue;
      const si = openSlots[pulled++];
      g.buffer[hi] = null;
      g.reservedBoxSlots[bi][si] = true;
      const startPos = bufferHolePos(hi, g.buffer.length);
      const endPos = boxSocketPos(bi, si);
      g.flights.push({
        id: `mag-b-${Date.now()}-${pulled}`,
        color: box.color,
        sx: startPos.x,
        sy: startPos.y,
        tx: endPos.x,
        ty: endPos.y,
        startAt: performance.now() + delay,
        duration: 280,
        onArrive: () => {
          g.reservedBoxSlots[bi][si] = false;
          const b = g.boxes[bi];
          if (b && b.color === box.color) {
            b.slots[si] = box.color;
            playArcadeSound('eat');
            tryCloseBox(bi);
          }
          syncHudCounts();
          checkWinOrLose();
        },
      });
      delay += 75;
    }

    const candidates = [
      ...g.screws.filter((s) => !s.removed && s.color === box.color && !isScrewBlocked(s, g.plates)),
      ...g.screws.filter((s) => !s.removed && s.color === box.color && isScrewBlocked(s, g.plates)),
    ];

    for (const screw of candidates) {
      if (pulled >= openSlots.length) break;
      const si = openSlots[pulled++];
      screw.removed = true;
      screw.iceCount = 0;
      g.reservedBoxSlots[bi][si] = true;
      updatePlateAfterUnscrew(screw.plateId);
      crackAllIce();
      spawnSparks(screw.x, screw.y, SCREW_COLORS[box.color].light, 10);
      const endPos = boxSocketPos(bi, si);
      g.flights.push({
        id: `mag-s-${screw.id}`,
        color: screw.color,
        sx: screw.x,
        sy: screw.y,
        tx: endPos.x,
        ty: endPos.y,
        startAt: performance.now() + delay,
        duration: 320,
        onArrive: () => {
          g.reservedBoxSlots[bi][si] = false;
          const b = g.boxes[bi];
          if (b && b.color === screw.color) {
            b.slots[si] = screw.color;
            playArcadeSound('eat');
            tryCloseBox(bi);
          }
          syncHudCounts();
          checkWinOrLose();
        },
      });
      delay += 80;
    }

    if (pulled > 0) {
      setMagnetLeft((v) => v - 1);
      playArcadeSound('merge', 2);
      syncHudCounts();
    }
  };

  // Booster 3: Hammer (smash one glass plate into shards!)
  const smashPlate = useCallback(
    (plate: ScrewPlate) => {
      const g = gameRef.current;
      plate.state = 'removed';
      // Release screws that belonged to this plate so they stay exposed on the pegboard
      for (const s of g.screws) {
        if (s.plateId === plate.id) {
          s.plateId = null;
          s.iceCount = 0;
        }
      }
      // Create crisp glass shards
      for (let i = 0; i < 16; i += 1) {
        g.shards.push({
          x: plate.x + (Math.random() - 0.5) * plate.w * 0.7,
          y: plate.y + (Math.random() - 0.5) * plate.h * 0.7,
          vx: (Math.random() - 0.5) * 6,
          vy: -2 - Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.25,
          size: 8 + Math.random() * 14,
          fill: plate.tint.fill,
          stroke: plate.tint.stroke,
          life: 40 + Math.random() * 18,
        });
      }
      playArcadeSound('merge', 5);
      setHammerLeft((v) => Math.max(0, v - 1));
      setSmashMode(false);
    },
    [],
  );

  // Canvas pointer interaction
  const toCanvasCoords = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    hoverPosRef.current = toCanvasCoords(event);
  };

  const handlePointerLeave = () => {
    hoverPosRef.current = null;
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gameRef.current;
    if (g.status !== 'playing') return;
    const { x, y } = toCanvasCoords(event);

    // Hammer smash mode: smash the topmost plate under cursor
    if (smashModeRef.current) {
      const topFirst = [...g.plates]
        .filter((p) => p.state === 'attached')
        .sort((a, b) => b.zIndex - a.zIndex);
      const hitPlate = topFirst.find((p) => pointInPlate(x, y, p, -4));
      if (hitPlate) {
        smashPlate(hitPlate);
      }
      return;
    }

    // Find topmost clickable screw near (x, y)
    const candidates = g.screws
      .filter((s) => !s.removed && Math.hypot(s.x - x, s.y - y) <= HIT_R)
      .sort((a, b) => b.zIndex - a.zIndex || Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));

    if (candidates.length === 0) return;

    // Prefer an unblocked, unfrozen screw if two are close
    const unblocked = candidates.find((s) => s.iceCount <= 0 && !isScrewBlocked(s, g.plates));
    if (unblocked) {
      unscrewPin(unblocked);
    } else {
      // Blocked screw feedback (tiny wobble + dull click)
      candidates[0].shakeAt = performance.now();
      playArcadeSound('click');
    }
  };

  // Main 60fps Canvas Render & Animation Loop
  useEffect(() => {
    let raf = 0;

    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        raf = window.requestAnimationFrame(render);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== CANVAS_W * dpr || canvas.height !== CANVAS_H * dpr) {
        canvas.width = CANVAS_W * dpr;
        canvas.height = CANVAS_H * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      const g = gameRef.current;
      const isDark = darkRef.current;

      // 1. Update closing toolboxes -> slide in next queued box!
      for (let bi = 0; bi < g.boxes.length; bi += 1) {
        const box = g.boxes[bi];
        if (box && box.closingAt !== null && now - box.closingAt >= 320) {
          const nextColor = g.queue.shift() ?? null;
          g.boxes[bi] = nextColor
            ? {
                id: `box-${g.boxSeq++}`,
                color: nextColor,
                slots: [null, null, null],
                closingAt: null,
                enterAt: now,
              }
            : null;
          g.reservedBoxSlots[bi] = [false, false, false];
          syncHudCounts();
          if (nextColor) {
            drainBufferToBoxes();
          } else {
            checkWinOrLose();
          }
        }
      }

      // 2. Update flying screws
      const remainingFlights: FlyingScrew[] = [];
      for (const f of g.flights) {
        const elapsed = now - f.startAt;
        if (elapsed >= f.duration) {
          f.onArrive();
        } else {
          remainingFlights.push(f);
        }
      }
      g.flights = remainingFlights;

      // 3. Update plate physics (droop tilt + gravity fall)
      for (const p of g.plates) {
        if (p.state === 'attached') {
          p.rot += (p.tiltTarget - p.rot) * 0.14;
        } else if (p.state === 'falling') {
          p.vy += 0.52;
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vr;
          if (p.y > CANVAS_H + 180) {
            p.state = 'removed';
          }
        }
      }

      // 4. Update sparks & shards
      g.sparks = g.sparks.filter((sp) => {
        sp.life += 1;
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.14;
        return sp.life < sp.maxLife;
      });
      g.shards = g.shards.filter((sh) => {
        sh.life -= 1;
        sh.vy += 0.35;
        sh.x += sh.vx;
        sh.y += sh.vy;
        sh.rot += sh.vr;
        return sh.life > 0;
      });

      // --- DRAWING ---

      // Background surface
      ctx.fillStyle = isDark ? '#0f131a' : '#f1f5f9';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Pegboard recessed stage
      drawRoundedRect(ctx, BOARD_LEFT - 14, BOARD_TOP - 14, BOARD_WIDTH + 28, BOARD_HEIGHT + 28, 18);
      ctx.fillStyle = isDark ? '#171c26' : '#e2e8f0';
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.1)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Subtle pegboard dot grid
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.06)';
      for (let gx = BOARD_LEFT + 12; gx <= BOARD_LEFT + BOARD_WIDTH - 12; gx += 28) {
        for (let gy = BOARD_TOP + 12; gy <= BOARD_TOP + BOARD_HEIGHT - 12; gy += 28) {
          ctx.beginPath();
          ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Top Active Colored Toolboxes
      g.boxes.forEach((box, bi) => {
        const rect = boxRect(bi);
        if (!box) {
          drawRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
          ctx.fillStyle = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)';
          ctx.fill();
          ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
          return;
        }

        const spec = SCREW_COLORS[box.color];
        const enterT = Math.min(1, (now - box.enterAt) / 220);
        const closeT = box.closingAt ? Math.min(1, (now - box.closingAt) / 320) : 0;
        const offsetY = (1 - enterT) * -28 - closeT * 26;
        const alphaVal = enterT * (1 - closeT);

        ctx.save();
        ctx.globalAlpha = alphaVal;
        ctx.translate(0, offsetY);

        // Box shadow
        drawRoundedRect(ctx, rect.x, rect.y + 3, rect.w, rect.h, 12);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fill();

        // Box body
        drawRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
        ctx.fillStyle = spec.boxBg;
        ctx.fill();
        ctx.strokeStyle = spec.light;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Top lid lip
        drawRoundedRect(ctx, rect.x + 6, rect.y + 5, rect.w - 12, 13, 6);
        ctx.fillStyle = 'rgba(255,255,255,0.24)';
        ctx.fill();

        // 3 screw sockets
        for (let si = 0; si < 3; si += 1) {
          const pos = boxSocketPos(bi, si);
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 13, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,0,0,0.34)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1;
          ctx.stroke();

          const filledColor = box.slots[si];
          if (filledColor) {
            drawScrewHead(ctx, pos.x, pos.y, 11.5, filledColor);
          }
        }
        ctx.restore();
      });

      // Next-in-queue preview badge (right of toolboxes)
      const qx = CANVAS_W - 64;
      const qy = 22;
      drawRoundedRect(ctx, qx, qy, 48, 52, 10);
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
      ctx.fill();
      ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isEn ? 'NEXT' : '下个', qx + 24, qy + 15);
      if (g.queue.length > 0) {
        const nextSpec = SCREW_COLORS[g.queue[0]];
        drawRoundedRect(ctx, qx + 11, qy + 22, 26, 18, 5);
        ctx.fillStyle = nextSpec.boxBg;
        ctx.fill();
        ctx.strokeStyle = nextSpec.light;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
        ctx.font = '700 9px var(--font-mono), monospace';
        ctx.fillText(`+${g.queue.length}`, qx + 24, qy + 49);
      } else {
        ctx.fillStyle = isDark ? '#64748b' : '#94a3b8';
        ctx.font = '700 11px monospace';
        ctx.fillText('—', qx + 24, qy + 38);
      }

      // Temporary Buffer Holes Rail
      const usedBuffer = g.buffer.filter(Boolean).length;
      const nearFull = usedBuffer >= g.buffer.length - 1;
      const railW = Math.min(CANVAS_W - 36, g.buffer.length * 54 + 28);
      drawRoundedRect(ctx, CANVAS_W / 2 - railW / 2, 98, railW, 48, 24);
      ctx.fillStyle = nearFull
        ? 'rgba(239, 68, 68, 0.14)'
        : isDark
          ? 'rgba(255,255,255,0.05)'
          : 'rgba(15,23,42,0.06)';
      ctx.fill();
      ctx.strokeStyle = nearFull
        ? 'rgba(239, 68, 68, 0.55)'
        : isDark
          ? 'rgba(255,255,255,0.1)'
          : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      for (let hi = 0; hi < g.buffer.length; hi += 1) {
        const pos = bufferHolePos(hi, g.buffer.length);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 15, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? '#0b0e14' : '#cbd5e1';
        ctx.fill();
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.18)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        const bColor = g.buffer[hi];
        if (bColor) {
          drawScrewHead(ctx, pos.x, pos.y, 12.5, bColor);
        }
      }

      // Draw Layered Plates + Their Screws in strict zIndex Painter's Order
      // so visual overlap matches physical isScrewBlocked() 100%!
      const hover = hoverPosRef.current;
      const orderedPlates = [...g.plates]
        .filter((p) => p.state !== 'removed')
        .sort((a, b) => a.zIndex - b.zIndex);
      const orphanedScrews = g.screws
        .filter((s) => !s.removed && s.plateId === null)
        .sort((a, b) => a.zIndex - b.zIndex);
      let orphanIdx = 0;

      const drawOrphansUpTo = (limitZ: number) => {
        while (orphanIdx < orphanedScrews.length && orphanedScrews[orphanIdx].zIndex <= limitZ) {
          const s = orphanedScrews[orphanIdx++];
          const blocked = isScrewBlocked(s, g.plates);
          const hovered =
            !smashModeRef.current &&
            !blocked &&
            s.iceCount <= 0 &&
            hover !== null &&
            Math.hypot(s.x - hover.x, s.y - hover.y) <= HIT_R;
          const shakeX = s.shakeAt && now - s.shakeAt < 260 ? Math.sin((now - s.shakeAt) * 0.08) * 3.5 : 0;
          drawScrewHead(ctx, s.x + shakeX, s.y, SCREW_R, s.color, { blocked, hovered, iceCount: s.iceCount });
        }
      };

      for (const p of orderedPlates) {
        drawOrphansUpTo(p.zIndex);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);

        // Drop shadow scales with layer height
        ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
        ctx.shadowBlur = 8 + p.layer * 3;
        ctx.shadowOffsetY = 3 + p.layer * 1.4;

        const isSmashHover =
          smashModeRef.current &&
          p.state === 'attached' &&
          hover !== null &&
          pointInPlate(hover.x, hover.y, p, -4);

        tracePlatePath(ctx, p);

        ctx.fillStyle = isSmashHover ? 'rgba(239, 68, 68, 0.52)' : p.tint.fill;
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.lineWidth = isSmashHover ? 2.6 : 1.8;
        ctx.strokeStyle = isSmashHover ? '#FCA5A5' : p.tint.stroke;
        ctx.stroke();

        // Glossy acrylic reflection streak across top edge
        ctx.save();
        ctx.clip();
        const grad = ctx.createLinearGradient(0, -p.h / 2, 0, -p.h / 2 + Math.min(28, p.h * 0.34));
        grad.addColorStop(0, p.tint.highlight);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, Math.min(28, p.h * 0.34));
        ctx.restore();

        // Draw empty pin holes on the plate for screws already removed
        for (const sid of p.screwIds) {
          const screw = g.screws.find((item) => item.id === sid);
          if (!screw || !screw.removed) continue;
          const dx = screw.x - p.cx;
          const dy = screw.y - p.cy;
          const cos = Math.cos(-p.angle);
          const sin = Math.sin(-p.angle);
          const lx = dx * cos - dy * sin;
          const ly = dx * sin + dy * cos;
          ctx.beginPath();
          ctx.arc(lx, ly, 7.5, 0, Math.PI * 2);
          ctx.fillStyle = isDark ? 'rgba(15, 19, 26, 0.72)' : 'rgba(148, 163, 184, 0.65)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        ctx.restore();

        // Immediately draw screws belonging to this plate so any higher-zIndex plate renders OVER them
        for (const sid of p.screwIds) {
          const s = g.screws.find((item) => item.id === sid);
          if (!s || s.removed || s.plateId !== p.id) continue;
          const blocked = isScrewBlocked(s, g.plates);
          const hovered =
            !smashModeRef.current &&
            !blocked &&
            s.iceCount <= 0 &&
            hover !== null &&
            Math.hypot(s.x - hover.x, s.y - hover.y) <= HIT_R;
          const shakeX = s.shakeAt && now - s.shakeAt < 260 ? Math.sin((now - s.shakeAt) * 0.08) * 3.5 : 0;
          drawScrewHead(ctx, s.x + shakeX, s.y, SCREW_R, s.color, { blocked, hovered, iceCount: s.iceCount });
        }
      }
      drawOrphansUpTo(Number.POSITIVE_INFINITY);

      // Draw Glass Shards (from Hammer)
      for (const sh of g.shards) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, sh.life / 25);
        ctx.translate(sh.x, sh.y);
        ctx.rotate(sh.rot);
        ctx.beginPath();
        ctx.moveTo(0, -sh.size / 2);
        ctx.lineTo(sh.size * 0.55, sh.size * 0.4);
        ctx.lineTo(-sh.size * 0.45, sh.size * 0.35);
        ctx.closePath();
        ctx.fillStyle = sh.fill;
        ctx.fill();
        ctx.strokeStyle = sh.stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // Draw Flying Screws with Spinning Unscrew Arc
      for (const f of g.flights) {
        const rawT = (now - f.startAt) / f.duration;
        if (rawT < 0) continue;
        const tNorm = Math.min(1, rawT);
        const ease = 1 - (1 - tNorm) ** 3;
        const arcHeight = -46 * Math.sin(tNorm * Math.PI);
        const x = f.sx + (f.tx - f.sx) * ease;
        const y = f.sy + (f.ty - f.sy) * ease + arcHeight;
        const spin = tNorm * Math.PI * 3.2;
        const scale = 1 + 0.28 * Math.sin(tNorm * Math.PI);
        drawScrewHead(ctx, x, y, SCREW_R, f.color, { spin, scale });
      }

      // Draw Sparks
      for (const sp of g.sparks) {
        ctx.save();
        ctx.globalAlpha = 1 - sp.life / sp.maxLife;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fillStyle = sp.color;
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [checkWinOrLose, drainBufferToBoxes, isEn, syncHudCounts]);

  const stageStats = [
    { label: isEn ? 'Level' : '关卡', value: `#${level}`, highlight: true },
    { label: isEn ? 'Boxes Left' : '剩余盒子', value: `${boxesLeft}` },
    { label: isEn ? 'Screws' : '剩余螺丝', value: `${screwsLeft}` },
    {
      label: isEn ? 'Best' : '最高通关',
      value: bestLevel > 0 ? (isEn ? `Lv.${bestLevel}` : `第 ${bestLevel} 关`) : '--',
    },
  ];

  return (
    <GameStage
      title={t.arcadeScrewJamTitle}
      tag={t.arcadeGenrePuzzle}
      stats={stageStats}
      hint={t.arcadeScrewJamHint}
      maxWidth={680}
      onRestart={() => initLevel(level)}
      controls={
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
          <Tooltip title={isEn ? 'Previous level' : '上一关'}>
            <span>
              <IconButton
                size="small"
                disabled={level <= 1}
                onClick={() => initLevel(level - 1)}
              >
                <ChevronLeftRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={isEn ? 'Choose level' : '点击打开选关抽屉'}>
            <Chip
              size="small"
              variant="outlined"
              clickable
              icon={<GridViewRoundedIcon sx={{ fontSize: '15px !important' }} />}
              label={`${isEn ? 'Lv.' : '第 '}${level}${isEn ? '' : ' 关'} · ${levelTitle}`}
              onClick={() => setDrawerOpen(true)}
              sx={{ fontWeight: 600 }}
            />
          </Tooltip>
          <Tooltip title={isEn ? 'Next level' : '下一关'}>
            <span>
              <IconButton
                size="small"
                disabled={level >= Math.max(CURATED_LEVEL_COUNT, bestLevel + 1)}
                onClick={() => initLevel(level + 1)}
              >
                <ChevronRightRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Button
            size="small"
            variant="outlined"
            startIcon={<GridViewRoundedIcon sx={{ fontSize: '15px !important' }} />}
            onClick={() => setDrawerOpen(true)}
            sx={{ ml: 0.5, borderRadius: 999, px: 1.4, minWidth: 0 }}
          >
            {isEn ? 'Levels' : '选关'}
          </Button>
        </Stack>
      }
    >
      <Stack spacing={2} sx={{ alignItems: 'center' }}>
        {/* Canvas Stage + Win/Lose Overlay */}
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            maxWidth: 500,
            aspectRatio: `${CANVAS_W} / ${CANVAS_H}`,
            borderRadius: 3,
            overflow: 'hidden',
            border: '1px solid',
            borderColor: smashMode ? 'error.main' : 'divider',
            boxShadow: smashMode ? '0 0 0 3px rgba(239, 68, 68, 0.25)' : 'none',
            transition: 'border-color 180ms ease, box-shadow 180ms ease',
          }}
        >
          <Box
            component="canvas"
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            onPointerDown={handlePointerDown}
            sx={{
              display: 'block',
              width: '100%',
              height: '100%',
              touchAction: 'none',
              cursor: smashMode ? 'crosshair' : 'pointer',
            }}
          />

          {smashMode && status === 'playing' ? (
            <Chip
              size="small"
              color="error"
              label={isEn ? 'Tap any glass plate to smash it!' : '点击任意一块压板将其击碎（再点按钮取消）'}
              sx={{
                position: 'absolute',
                bottom: 12,
                left: '50%',
                transform: 'translateX(-50%)',
                fontWeight: 700,
                boxShadow: 3,
              }}
            />
          ) : null}

          {status !== 'playing' ? (
            <Box
              sx={(th) => ({
                position: 'absolute',
                inset: 0,
                display: 'grid',
                placeItems: 'center',
                p: 3,
                bgcolor: alpha(th.palette.background.paper, 0.88),
                backdropFilter: 'blur(8px)',
              })}
            >
              <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', maxWidth: 320 }}>
                <Typography variant="h5" sx={{ fontWeight: 800 }}>
                  {status === 'won'
                    ? isEn
                      ? `Level ${level} Cleared!`
                      : `第 ${level} 关 通关！`
                    : isEn
                      ? 'Buffer Holes Full!'
                      : '暂存孔位已满！'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {status === 'won'
                    ? isEn
                      ? 'Every screw sorted and every plate dismantled cleanly.'
                      : '所有压板与螺丝全部拆解收纳完毕，准备挑战下一关！'
                    : isEn
                      ? 'No matching screws left. Try using Extra Hole, Magnet, or Hammer next run!'
                      : '当前已无匹配可拧的螺丝，善用「扩孔 / 磁铁 / 砸板」道具轻松破局！'}
                </Typography>
                <Stack direction="row" spacing={1.25}>
                  {status === 'won' ? (
                    <Button
                      variant="contained"
                      size="large"
                      startIcon={<PlayArrowRoundedIcon />}
                      onClick={() => initLevel(level + 1)}
                    >
                      {isEn ? `Next Level (#${level + 1})` : `进入第 ${level + 1} 关`}
                    </Button>
                  ) : null}
                  <Button
                    variant={status === 'won' ? 'outlined' : 'contained'}
                    size="large"
                    startIcon={<ReplayRoundedIcon />}
                    onClick={() => initLevel(level)}
                  >
                    {isEn ? 'Retry Level' : '重玩本关'}
                  </Button>
                </Stack>
              </Stack>
            </Box>
          ) : null}
        </Box>

        {/* Classic WeChat Boosters Bar */}
        <Stack
          direction="row"
          spacing={1.25}
          useFlexGap
          sx={{ width: '100%', maxWidth: 500, justifyContent: 'center', flexWrap: 'wrap' }}
        >
          <Button
            size="small"
            variant="outlined"
            startIcon={<AddCircleOutlineRoundedIcon fontSize="small" />}
            disabled={status !== 'playing' || extraHoleLeft <= 0 || bufferCapacity >= 7}
            onClick={useExtraHole}
            sx={{ borderRadius: 999, px: 1.75 }}
          >
            {isEn ? `Extra Hole (${extraHoleLeft})` : `扩孔 +1 (${extraHoleLeft})`}
          </Button>
          <Button
            size="small"
            variant="outlined"
            color="secondary"
            startIcon={<AutoAwesomeRoundedIcon fontSize="small" />}
            disabled={status !== 'playing' || magnetLeft <= 0}
            onClick={useMagnet}
            sx={{ borderRadius: 999, px: 1.75 }}
          >
            {isEn ? `Magnet (${magnetLeft})` : `磁铁吸满 (${magnetLeft})`}
          </Button>
          <Button
            size="small"
            variant={smashMode ? 'contained' : 'outlined'}
            color="error"
            startIcon={<HardwareOutlinedIcon fontSize="small" />}
            disabled={status !== 'playing' || hammerLeft <= 0}
            onClick={() => setSmashMode((v) => !v)}
            sx={{ borderRadius: 999, px: 1.75 }}
          >
            {isEn ? `Smash Plate (${hammerLeft})` : `砸碎压板 (${hammerLeft})`}
          </Button>
        </Stack>
      </Stack>

      {/* Level Selector Drawer */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: { xs: '100vw', sm: 390 },
              maxWidth: '100vw',
              p: 2.5,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            },
          },
        }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Stack spacing={0.25}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {isEn ? 'Select Level' : '关卡选择'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {isEn
                ? `${CURATED_LEVEL_COUNT} themed figurine stages + endless Master vaults`
                : `10 关异形主题造型关 + 11 关起无限大师挑战`}
            </Typography>
          </Stack>
          <IconButton size="small" onClick={() => setDrawerOpen(false)} aria-label="close">
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </Stack>

        <Divider />

        <Stack spacing={2.5} sx={{ flex: 1, overflowY: 'auto', pr: 0.5 }}>
          <Stack spacing={1.25}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                {isEn ? 'Themed Figurine Stages (Lv.1–10)' : '异形主题造型关（第 1–10 关）'}
              </Typography>
              <Chip
                size="small"
                variant="outlined"
                color={bestLevel >= CURATED_LEVEL_COUNT ? 'success' : 'default'}
                label={
                  isEn
                    ? `${Math.min(bestLevel, CURATED_LEVEL_COUNT)}/${CURATED_LEVEL_COUNT}`
                    : `已通 ${Math.min(bestLevel, CURATED_LEVEL_COUNT)}/${CURATED_LEVEL_COUNT}`
                }
                sx={{ height: 22, fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}
              />
            </Stack>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 1.25,
              }}
            >
              {CURATED_LEVELS.map((item) => {
                const isCurrent = item.level === level;
                const isCleared = item.level <= bestLevel;
                return (
                  <Box
                    key={item.level}
                    component="button"
                    type="button"
                    onClick={() => {
                      initLevel(item.level);
                      setDrawerOpen(false);
                    }}
                    sx={(theme) => ({
                      textAlign: 'left',
                      cursor: 'pointer',
                      p: 1.5,
                      borderRadius: 2.25,
                      border: '1.5px solid',
                      borderColor: isCurrent
                        ? 'primary.main'
                        : isCleared
                          ? alpha(theme.palette.success.main, 0.45)
                          : 'divider',
                      bgcolor: isCurrent
                        ? alpha(theme.palette.primary.main, 0.1)
                        : 'background.paper',
                      transition: 'transform 140ms ease, border-color 140ms ease, background-color 140ms ease',
                      '&:hover': {
                        borderColor: item.accent,
                        transform: 'translateY(-1px)',
                      },
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.75,
                    })}
                  >
                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
                        <Typography
                          variant="caption"
                          sx={{
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 800,
                            color: item.accent,
                          }}
                        >
                          #{item.level}
                        </Typography>
                        <Chip
                          size="small"
                          label={isEn ? item.themeTagEn : item.themeTagZh}
                          sx={{
                            height: 18,
                            fontSize: '0.66rem',
                            bgcolor: alpha(item.accent, 0.14),
                            color: item.accent,
                            fontWeight: 700,
                            '& .MuiChip-label': { px: 0.75 },
                          }}
                        />
                      </Stack>
                      {isCleared ? (
                        <CheckCircleRoundedIcon sx={{ fontSize: 16, color: 'success.main' }} />
                      ) : null}
                    </Stack>

                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                      {isEn ? item.titleEn : item.titleZh}
                    </Typography>

                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                        {isEn ? `${item.screwCount} bolts` : `${item.screwCount} 颗螺丝`}
                      </Typography>
                      <Stack direction="row" spacing={0.35}>
                        {COLOR_ORDER.slice(0, item.colorCount).map((cid) => (
                          <Box
                            key={cid}
                            sx={{
                              width: 7,
                              height: 7,
                              borderRadius: '50%',
                              bgcolor: SCREW_COLORS[cid].fill,
                            }}
                          />
                        ))}
                      </Stack>
                    </Stack>
                  </Box>
                );
              })}
            </Box>
          </Stack>

          <Divider />

          <Stack spacing={1.25}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {isEn ? 'Endless Master Vaults (Lv.11+)' : '无限大师挑战（第 11 关起）'}
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 1,
              }}
            >
              {Array.from(
                { length: Math.max(8, bestLevel - CURATED_LEVEL_COUNT + 4) },
                (_, idx) => CURATED_LEVEL_COUNT + 1 + idx,
              ).map((mLevel) => {
                const unlocked = mLevel <= Math.max(CURATED_LEVEL_COUNT, bestLevel + 1);
                const isCurrent = mLevel === level;
                const isCleared = mLevel <= bestLevel;
                return (
                  <Button
                    key={mLevel}
                    size="small"
                    variant={isCurrent ? 'contained' : 'outlined'}
                    color={isCleared ? 'success' : 'primary'}
                    disabled={!unlocked}
                    onClick={() => {
                      initLevel(mLevel);
                      setDrawerOpen(false);
                    }}
                    startIcon={
                      !unlocked ? (
                        <LockOutlinedIcon sx={{ fontSize: '13px !important' }} />
                      ) : isCleared ? (
                        <CheckCircleRoundedIcon sx={{ fontSize: '13px !important' }} />
                      ) : undefined
                    }
                    sx={{
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      minWidth: 0,
                      px: 0.75,
                    }}
                  >
                    {mLevel}
                  </Button>
                );
              })}
            </Box>
            {bestLevel < CURATED_LEVEL_COUNT ? (
              <Typography variant="caption" color="text.secondary">
                {isEn
                  ? 'Clear Level 10 (Star Cruiser) to unlock endless procedural Master stages!'
                  : '通关第 10 关「银河星舰」即可解锁 11 关起的无限大师挑战！'}
              </Typography>
            ) : null}
          </Stack>
        </Stack>
      </Drawer>
    </GameStage>
  );
}
