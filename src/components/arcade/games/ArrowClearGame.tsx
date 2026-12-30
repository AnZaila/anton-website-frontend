import { useCallback, useEffect, useRef, useState } from 'react';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import ShuffleRoundedIcon from '@mui/icons-material/ShuffleRounded';
import TipsAndUpdatesRoundedIcon from '@mui/icons-material/TipsAndUpdatesRounded';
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
  ARROW_COLORS,
  ARROW_CURATED_COUNT,
  ARROW_CURATED_LEVELS,
  DIR_VEC,
  canTileEscape,
  findBlockingTile,
  generateArrowLevel,
  reshuffleRemainingTiles,
  tileCells,
  type ArrowDir,
  type ArrowTile,
} from './arrowClearLevels';

const CANVAS_SIZE = 500;
const BOARD_PAD = 28;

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

type FloatTag = {
  x: number;
  y: number;
  text: string;
  color: string;
  startAt: number;
  duration: number;
};

type Trail = {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  alpha: number;
};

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

function drawArrowGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  dir: ArrowDir,
  elongated: boolean,
) {
  ctx.save();
  ctx.translate(cx, cy);
  const angle =
    dir === 'right' ? 0 : dir === 'down' ? Math.PI / 2 : dir === 'left' ? Math.PI : -Math.PI / 2;
  ctx.rotate(angle);

  const shaftLen = elongated ? size * 0.72 : size * 0.34;
  const headLen = size * 0.32;
  const headHalfW = size * 0.28;
  const strokeW = Math.max(2.6, size * 0.14);

  ctx.strokeStyle = '#FFFFFF';
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = strokeW;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Subtle dark drop behind glyph for crisp contrast
  ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 1;

  // Stem
  ctx.beginPath();
  ctx.moveTo(-shaftLen * 0.65, 0);
  ctx.lineTo(shaftLen * 0.42, 0);
  ctx.stroke();

  // Chevron head
  ctx.beginPath();
  ctx.moveTo(shaftLen * 0.42 - headLen * 0.45, -headHalfW);
  ctx.lineTo(shaftLen * 0.42 + headLen * 0.52, 0);
  ctx.lineTo(shaftLen * 0.42 - headLen * 0.45, headHalfW);
  ctx.stroke();

  ctx.restore();
}

function computeBoardMetrics(rows: number, cols: number) {
  const usable = CANVAS_SIZE - BOARD_PAD * 2;
  const cell = Math.min(usable / cols, usable / rows, 68);
  const gridW = cell * cols;
  const gridH = cell * rows;
  const offsetX = (CANVAS_SIZE - gridW) / 2;
  const offsetY = (CANVAS_SIZE - gridH) / 2;
  return { cell, gridW, gridH, offsetX, offsetY };
}

export default function ArrowClearGame() {
  const { locale, t } = useI18n();
  const isEn = locale === 'en';
  const { mode, systemMode } = useColorScheme();
  const dark = (mode === 'system' ? systemMode : mode) === 'dark';

  const bestLevel = useArcadeStore((s) => s.arrowBestLevel);
  const recordArrowLevel = useArcadeStore((s) => s.recordArrowLevel);
  const recordPlaySession = useArcadeStore((s) => s.recordPlaySession);
  const markPlayed = useArcadeStore((s) => s.markPlayed);

  const [level, setLevel] = useState<number>(() => Math.max(1, bestLevel + 1));
  const [levelTitle, setLevelTitle] = useState('');
  const [tilesLeft, setTilesLeft] = useState(0);
  const [maxHearts, setMaxHearts] = useState(4);
  const [hearts, setHearts] = useState(4);
  const [combo, setCombo] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [bombMode, setBombMode] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Boosters per level
  const [hintLeft, setHintLeft] = useState(2);
  const [shuffleLeft, setShuffleLeft] = useState(1);
  const [bombLeft, setBombLeft] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverTileIdRef = useRef<string | null>(null);
  const darkRef = useRef(dark);
  const bombModeRef = useRef(bombMode);
  const runLoggedRef = useRef(false);

  darkRef.current = dark;
  bombModeRef.current = bombMode;

  const gameRef = useRef<{
    level: number;
    rows: number;
    cols: number;
    walls: [number, number][];
    maskCells: [number, number][];
    tiles: ArrowTile[];
    sparks: Spark[];
    trails: Trail[];
    floatTags: FloatTag[];
    hintTileId: string | null;
    hintUntil: number;
    hearts: number;
    combo: number;
    lastClearAt: number;
    status: 'playing' | 'won' | 'lost';
  }>({
    level: 1,
    rows: 5,
    cols: 5,
    walls: [],
    maskCells: [],
    tiles: [],
    sparks: [],
    trails: [],
    floatTags: [],
    hintTileId: null,
    hintUntil: 0,
    hearts: 4,
    combo: 0,
    lastClearAt: 0,
    status: 'playing',
  });

  useEffect(() => {
    markPlayed('arrow-clear');
  }, [markPlayed]);

  const spawnSparks = useCallback((x: number, y: number, color: string, count = 14) => {
    const g = gameRef.current;
    for (let i = 0; i < count; i += 1) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 1.6 + Math.random() * 4.2;
      g.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        r: 2.2 + Math.random() * 2.8,
        life: 0,
        maxLife: 22 + Math.random() * 14,
      });
    }
  }, []);

  const syncCounts = useCallback(() => {
    const g = gameRef.current;
    const rem = g.tiles.filter((tile) => tile.state === 'idle' || tile.state === 'bumping').length;
    setTilesLeft(rem);
    if (rem === 0 && g.status === 'playing') {
      g.status = 'won';
      setStatus('won');
      playArcadeSound('win');
      void fireCelebration();
      if (!runLoggedRef.current) {
        runLoggedRef.current = true;
        recordArrowLevel(g.level);
      }
    }
  }, [recordArrowLevel]);

  const initLevel = useCallback(
    (targetLevel: number) => {
      const lv = Math.max(1, Math.floor(targetLevel));
      const data = generateArrowLevel(lv);
      const maskSet = new Map<string, [number, number]>();
      for (const tile of data.tiles) {
        for (const [r, c] of tileCells(tile)) {
          maskSet.set(`${r},${c}`, [r, c]);
        }
      }

      const startHearts = lv === 1 ? 4 : 3;
      const startHints = lv <= 2 ? 2 : 1;

      gameRef.current = {
        level: lv,
        rows: data.rows,
        cols: data.cols,
        walls: data.walls,
        maskCells: [...maskSet.values()],
        tiles: data.tiles,
        sparks: [],
        trails: [],
        floatTags: [],
        hintTileId: null,
        hintUntil: 0,
        hearts: startHearts,
        combo: 0,
        lastClearAt: 0,
        status: 'playing',
      };
      runLoggedRef.current = false;

      setLevel(lv);
      setLevelTitle(isEn ? data.titleEn : data.titleZh);
      setTilesLeft(data.tiles.length);
      setMaxHearts(startHearts);
      setHearts(startHearts);
      setCombo(0);
      setStatus('playing');
      setBombMode(false);
      setHintLeft(startHints);
      setShuffleLeft(1);
      setBombLeft(1);
    },
    [isEn],
  );

  useEffect(() => {
    initLevel(level);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const data = generateArrowLevel(level);
    setLevelTitle(isEn ? data.titleEn : data.titleZh);
  }, [isEn, level]);

  // Booster 1: Hint (find an escapable arrow and highlight its exit lane)
  const useHint = () => {
    const g = gameRef.current;
    if (g.status !== 'playing' || hintLeft <= 0) return;
    const freeTiles = g.tiles.filter((tile) => canTileEscape(tile, g.tiles, g.rows, g.cols, g.walls));
    if (freeTiles.length === 0) return;
    // Prefer a tile that wasn't already highlighted
    const pick = freeTiles.find((tile) => tile.id !== g.hintTileId) ?? freeTiles[0];
    g.hintTileId = pick.id;
    g.hintUntil = performance.now() + 4500;
    setHintLeft((v) => v - 1);
    playArcadeSound('click');
  };

  // Booster 2: Shuffle Directions (guaranteed solvable in-place reassignment)
  const useShuffle = () => {
    const g = gameRef.current;
    if (g.status !== 'playing' || shuffleLeft <= 0) return;
    const aliveCount = g.tiles.filter((tile) => tile.state === 'idle' || tile.state === 'bumping').length;
    if (aliveCount === 0) return;
    g.tiles = reshuffleRemainingTiles(g.tiles, g.rows, g.cols, g.walls);
    g.hintTileId = null;
    spawnSparks(CANVAS_SIZE / 2, CANVAS_SIZE / 2, '#60A5FA', 24);
    setShuffleLeft((v) => v - 1);
    setBombMode(false);
    playArcadeSound('merge', 2);
  };

  const toCanvasCoords = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_SIZE,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_SIZE,
    };
  };

  const hitTestTile = (x: number, y: number): ArrowTile | null => {
    const g = gameRef.current;
    const { cell, offsetX, offsetY } = computeBoardMetrics(g.rows, g.cols);
    const pad = Math.max(2, cell * 0.06);
    for (const tile of g.tiles) {
      if (tile.state !== 'idle' && tile.state !== 'bumping') continue;
      const tx = offsetX + tile.c * cell + pad + tile.ox;
      const ty = offsetY + tile.r * cell + pad + tile.oy;
      const tw = tile.w * cell - pad * 2;
      const th = tile.h * cell - pad * 2;
      if (x >= tx && x <= tx + tw && y >= ty && y <= ty + th) {
        return tile;
      }
    }
    return null;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toCanvasCoords(event);
    const hit = hitTestTile(x, y);
    hoverTileIdRef.current = hit ? hit.id : null;
  };

  const handlePointerLeave = () => {
    hoverTileIdRef.current = null;
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gameRef.current;
    if (g.status !== 'playing') return;
    const { x, y } = toCanvasCoords(event);
    const tile = hitTestTile(x, y);
    if (!tile) return;

    const { cell, offsetX, offsetY } = computeBoardMetrics(g.rows, g.cols);
    const cx = offsetX + (tile.c + tile.w / 2) * cell;
    const cy = offsetY + (tile.r + tile.h / 2) * cell;
    const spec = ARROW_COLORS[tile.color];

    // Bomb booster mode: blast ANY tile immediately!
    if (bombModeRef.current) {
      tile.state = 'cleared';
      spawnSparks(cx, cy, spec.light, 22);
      g.floatTags.push({
        x: cx,
        y: cy - 8,
        text: isEn ? 'BOOM!' : '炸碎!',
        color: '#F87171',
        startAt: performance.now(),
        duration: 650,
      });
      if (g.hintTileId === tile.id) g.hintTileId = null;
      setBombLeft((v) => Math.max(0, v - 1));
      setBombMode(false);
      playArcadeSound('merge', 5);
      syncCounts();
      return;
    }

    const block = findBlockingTile(tile, g.tiles, g.rows, g.cols, g.walls);
    const now = performance.now();

    if (!block) {
      // Path is completely clear -> launch arrow off screen!
      const { dr, dc } = DIR_VEC[tile.dir];
      tile.state = 'flying';
      tile.vx = dc * 13.5;
      tile.vy = dr * 13.5;
      if (g.hintTileId === tile.id) g.hintTileId = null;

      // Combo logic
      const nextCombo = now - g.lastClearAt <= 2400 ? g.combo + 1 : 1;
      g.combo = nextCombo;
      g.lastClearAt = now;
      setCombo(nextCombo);

      spawnSparks(cx, cy, spec.light, 12);
      if (nextCombo >= 2) {
        g.floatTags.push({
          x: cx,
          y: cy - 10,
          text: `×${nextCombo}`,
          color: spec.light,
          startAt: now,
          duration: 680,
        });
        playArcadeSound('merge', Math.min(6, nextCombo));
      } else {
        playArcadeSound('eat');
      }
      syncCounts();
    } else {
      // Blocked! Lunge forward into blocker/wall, shake blocker, bounce back, lose 1 heart
      tile.state = 'bumping';
      tile.bumpStartAt = now;
      tile.bumpDist = Math.max(cell * 0.28, block.distCells * cell + cell * 0.22);
      if (block.blocker) {
        block.blocker.shakeAt = now + 95;
      }

      g.combo = 0;
      setCombo(0);
      g.hearts = Math.max(0, g.hearts - 1);
      setHearts(g.hearts);
      playArcadeSound('lose');

      if (g.hearts <= 0) {
        g.status = 'lost';
        setStatus('lost');
        if (!runLoggedRef.current) {
          runLoggedRef.current = true;
          const rem = g.tiles.filter((it) => it.state === 'idle' || it.state === 'bumping').length;
          recordPlaySession('arrow-clear', `第 ${g.level} 关挑战失败`, `剩 ${rem} 个箭头`);
        }
      }
    }
  };

  // Main 60fps Canvas Render & Physics Loop
  useEffect(() => {
    let raf = 0;

    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        raf = window.requestAnimationFrame(render);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== CANVAS_SIZE * dpr || canvas.height !== CANVAS_SIZE * dpr) {
        canvas.width = CANVAS_SIZE * dpr;
        canvas.height = CANVAS_SIZE * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      const g = gameRef.current;
      const isDark = darkRef.current;
      const { cell, offsetX, offsetY } = computeBoardMetrics(g.rows, g.cols);
      const pad = Math.max(2.5, cell * 0.065);

      // 1. Update flying & bumping tiles
      for (const tile of g.tiles) {
        if (tile.state === 'flying') {
          const { dr, dc } = DIR_VEC[tile.dir];
          tile.vx += dc * 1.45;
          tile.vy += dr * 1.45;
          tile.ox += tile.vx;
          tile.oy += tile.vy;

          const tx = offsetX + tile.c * cell + pad + tile.ox;
          const ty = offsetY + tile.r * cell + pad + tile.oy;
          const tw = tile.w * cell - pad * 2;
          const th = tile.h * cell - pad * 2;

          // Speed trail
          g.trails.push({
            x: tx,
            y: ty,
            w: tw,
            h: th,
            color: ARROW_COLORS[tile.color].fill,
            alpha: 0.28,
          });

          if (tx + tw < -40 || tx > CANVAS_SIZE + 40 || ty + th < -40 || ty > CANVAS_SIZE + 40) {
            tile.state = 'cleared';
          }
        } else if (tile.state === 'bumping') {
          const elapsed = now - tile.bumpStartAt;
          const dur = 240;
          if (elapsed >= dur) {
            tile.state = 'idle';
            tile.ox = 0;
            tile.oy = 0;
          } else {
            // Fast lunge out (0..0.42), spring bounce back (0.42..1)
            const tNorm = elapsed / dur;
            const curve =
              tNorm < 0.42
                ? Math.sin((tNorm / 0.42) * (Math.PI / 2))
                : Math.cos(((tNorm - 0.42) / 0.58) * (Math.PI / 2));
            const { dr, dc } = DIR_VEC[tile.dir];
            tile.ox = dc * tile.bumpDist * curve;
            tile.oy = dr * tile.bumpDist * curve;
          }
        }
      }

      // 2. Update trails & sparks
      g.trails = g.trails.filter((tr) => {
        tr.alpha -= 0.045;
        return tr.alpha > 0.01;
      });

      g.sparks = g.sparks.filter((sp) => {
        sp.life += 1;
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
        return sp.life < sp.maxLife;
      });

      g.floatTags = g.floatTags.filter((ft) => now - ft.startAt < ft.duration);

      // --- DRAWING ---
      ctx.fillStyle = isDark ? '#0f131a' : '#f1f5f9';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // Subtle silhouette cell recesses
      for (const [r, c] of g.maskCells) {
        const cx = offsetX + c * cell + pad;
        const cy = offsetY + r * cell + pad;
        const cw = cell - pad * 2;
        drawRoundedRect(ctx, cx, cy, cw, cw, Math.max(6, cell * 0.2));
        ctx.fillStyle = isDark ? 'rgba(255,255,255,0.045)' : 'rgba(15,23,42,0.055)';
        ctx.fill();
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.06)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Draw Immovable Steel Bumper Walls ('X' obstacles on Lv.5+)
      for (const [wr, wc] of g.walls) {
        const wx = offsetX + wc * cell + pad;
        const wy = offsetY + wr * cell + pad;
        const ww = cell - pad * 2;
        const wrad = Math.max(6, ww * 0.22);
        const depth = Math.max(3, Math.min(5, cell * 0.085));

        ctx.save();
        drawRoundedRect(ctx, wx, wy + depth, ww, ww, wrad);
        ctx.fillStyle = isDark ? '#0f172a' : '#475569';
        ctx.fill();

        drawRoundedRect(ctx, wx, wy, ww, ww, wrad);
        const wg = ctx.createLinearGradient(wx, wy, wx + ww, wy + ww);
        wg.addColorStop(0, isDark ? '#475569' : '#94a3b8');
        wg.addColorStop(1, isDark ? '#1e293b' : '#64748b');
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.28)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Subtle metallic X rivets
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        const m = ww * 0.28;
        ctx.beginPath();
        ctx.moveTo(wx + m, wy + m);
        ctx.lineTo(wx + ww - m, wy + ww - m);
        ctx.moveTo(wx + ww - m, wy + m);
        ctx.lineTo(wx + m, wy + ww - m);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Hint escape trajectory ray behind active tiles
      if (g.hintTileId && now < g.hintUntil) {
        const hintTile = g.tiles.find(
          (tile) => tile.id === g.hintTileId && (tile.state === 'idle' || tile.state === 'bumping'),
        );
        if (hintTile) {
          const hx = offsetX + (hintTile.c + hintTile.w / 2) * cell;
          const hy = offsetY + (hintTile.r + hintTile.h / 2) * cell;
          const { dr, dc } = DIR_VEC[hintTile.dir];
          ctx.save();
          ctx.strokeStyle = '#FBBF24';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = -(now * 0.05);
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(hx + dc * CANVAS_SIZE, hy + dr * CANVAS_SIZE);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw Motion Trails
      for (const tr of g.trails) {
        ctx.save();
        ctx.globalAlpha = tr.alpha;
        drawRoundedRect(ctx, tr.x, tr.y, tr.w, tr.h, Math.max(8, cell * 0.22));
        ctx.fillStyle = tr.color;
        ctx.fill();
        ctx.restore();
      }

      // Draw Arrow Tiles (idle/bumping first, then flying on top)
      const orderedTiles = [...g.tiles]
        .filter((tile) => tile.state !== 'cleared')
        .sort((a, b) => (a.state === 'flying' ? 1 : 0) - (b.state === 'flying' ? 1 : 0));

      for (const tile of orderedTiles) {
        const spec = ARROW_COLORS[tile.color];
        const isHovered = hoverTileIdRef.current === tile.id && tile.state === 'idle';
        const isHint = g.hintTileId === tile.id && now < g.hintUntil && tile.state === 'idle';
        const isShaking = tile.shakeAt > 0 && now >= tile.shakeAt && now - tile.shakeAt < 260;
        const shakeX = isShaking ? Math.sin((now - tile.shakeAt) * 0.1) * 3.8 : 0;

        const lift = isHovered ? -2 : 0;
        const tx = offsetX + tile.c * cell + pad + tile.ox + shakeX;
        const ty = offsetY + tile.r * cell + pad + tile.oy + lift;
        const tw = tile.w * cell - pad * 2;
        const th = tile.h * cell - pad * 2;
        const rad = Math.max(8, Math.min(tw, th) * 0.26);
        const depth = Math.max(3, Math.min(5, cell * 0.085));

        ctx.save();

        // Hint pulsing halo
        if (isHint) {
          const pulse = 0.5 + 0.5 * Math.sin(now * 0.01);
          drawRoundedRect(ctx, tx - 4, ty - 4, tw + 8, th + 8 + depth, rad + 4);
          ctx.strokeStyle = `rgba(251, 191, 36, ${0.55 + pulse * 0.45})`;
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // 3D Bottom Extrusion / Base Shadow
        drawRoundedRect(ctx, tx, ty + depth, tw, th, rad);
        ctx.fillStyle = isShaking ? '#991B1B' : spec.dark;
        ctx.fill();

        // Main Tile Body
        drawRoundedRect(ctx, tx, ty, tw, th, rad);
        const bodyGrad = ctx.createLinearGradient(tx, ty, tx, ty + th);
        if (bombModeRef.current && isHovered) {
          bodyGrad.addColorStop(0, '#FB7185');
          bodyGrad.addColorStop(1, '#DC2626');
        } else if (isShaking) {
          bodyGrad.addColorStop(0, '#F87171');
          bodyGrad.addColorStop(1, '#DC2626');
        } else {
          bodyGrad.addColorStop(0, spec.light);
          bodyGrad.addColorStop(0.22, spec.fill);
          bodyGrad.addColorStop(1, spec.fill);
        }
        ctx.fillStyle = bodyGrad;
        ctx.fill();

        // Crisp inner bevel border
        ctx.strokeStyle = isHovered
          ? 'rgba(255, 255, 255, 0.75)'
          : 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = isHovered ? 2 : 1.1;
        ctx.stroke();

        // Top gloss highlight strip
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fillRect(tx, ty, tw, Math.min(14, th * 0.28));
        ctx.restore();

        // Directional Arrow Glyph
        const glyphSize = Math.min(cell * 0.64, Math.min(tw, th) * 0.76);
        drawArrowGlyph(ctx, tx + tw / 2, ty + th / 2, glyphSize, tile.dir, tile.w > 1 || tile.h > 1);

        ctx.restore();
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

      // Draw Floating Combo / Bomb Tags
      for (const ft of g.floatTags) {
        const p = (now - ft.startAt) / ft.duration;
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.font = '800 18px var(--font-mono), sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = ft.color;
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 4;
        ctx.fillText(ft.text, ft.x, ft.y - p * 34);
        ctx.restore();
      }

      ctx.restore();
      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const stageStats = [
    { label: isEn ? 'Level' : '关卡', value: `#${level}`, highlight: true },
    { label: isEn ? 'Remaining' : '剩余箭头', value: `${tilesLeft}` },
    { label: isEn ? 'Combo' : '连击', value: combo > 1 ? `×${combo}` : '--' },
    {
      label: isEn ? 'Best' : '最高通关',
      value: bestLevel > 0 ? (isEn ? `Lv.${bestLevel}` : `第 ${bestLevel} 关`) : '--',
    },
  ];

  return (
    <GameStage
      title={t.arcadeArrowClearTitle}
      tag={t.arcadeGenreLogic}
      stats={stageStats}
      hint={t.arcadeArrowClearHint}
      maxWidth={680}
      onRestart={() => initLevel(level)}
      controls={
        <Stack direction="row" spacing={0.5} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Tooltip title={isEn ? 'Previous level' : '上一关'}>
            <span>
              <IconButton size="small" disabled={level <= 1} onClick={() => initLevel(level - 1)}>
                <ChevronLeftRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={isEn ? 'Open level selector' : '点击打开选关抽屉'}>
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
                disabled={level >= Math.max(ARROW_CURATED_COUNT, bestLevel + 1)}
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
      <Stack spacing={1.75} sx={{ alignItems: 'center' }}>
        {/* Hearts Bar */}
        <Stack
          direction="row"
          spacing={0.5}
          sx={{
            alignItems: 'center',
            justifyContent: 'center',
            px: 1.75,
            py: 0.5,
            borderRadius: 999,
            border: '1px solid',
            borderColor: hearts <= 1 ? 'error.main' : 'divider',
            bgcolor: hearts <= 1 ? 'rgba(239, 68, 68, 0.08)' : 'transparent',
          }}
        >
          {Array.from({ length: maxHearts }, (_, idx) =>
            idx < hearts ? (
              <FavoriteRoundedIcon key={idx} sx={{ fontSize: 18, color: '#F43F5E' }} />
            ) : (
              <FavoriteBorderRoundedIcon key={idx} sx={{ fontSize: 18, color: 'text.disabled' }} />
            ),
          )}
        </Stack>

        {/* Canvas + Overlay */}
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            maxWidth: 500,
            aspectRatio: '1 / 1',
            borderRadius: 3,
            overflow: 'hidden',
            border: '1px solid',
            borderColor: bombMode ? 'error.main' : 'divider',
            boxShadow: bombMode ? '0 0 0 3px rgba(239, 68, 68, 0.25)' : 'none',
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
              cursor: bombMode ? 'crosshair' : 'pointer',
            }}
          />

          {bombMode && status === 'playing' ? (
            <Chip
              size="small"
              color="error"
              label={isEn ? 'Tap any arrow to blast it away!' : '点击任意箭头方块直接炸碎（再点按钮取消）'}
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
                      ? 'Out of Hearts!'
                      : '爱心用完啦！'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {status === 'won'
                    ? isEn
                      ? 'All arrows escaped cleanly! Ready for the next pattern?'
                      : '所有箭头全部顺利飞出消除，准备挑战下一关造型！'
                    : isEn
                      ? 'Too many blocked collisions. Try using Hint, Shuffle, or Bomb next run!'
                      : '撞到太多阻挡方块了，善用「提示 / 换向洗牌 / 消除炸弹」轻松破局！'}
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

        {/* Boosters Bar */}
        <Stack
          direction="row"
          spacing={1.25}
          useFlexGap
          sx={{ width: '100%', maxWidth: 500, justifyContent: 'center', flexWrap: 'wrap' }}
        >
          <Button
            size="small"
            variant="outlined"
            color="warning"
            startIcon={<TipsAndUpdatesRoundedIcon fontSize="small" />}
            disabled={status !== 'playing' || hintLeft <= 0}
            onClick={useHint}
            sx={{ borderRadius: 999, px: 1.75 }}
          >
            {isEn ? `Hint (${hintLeft})` : `提示 (${hintLeft})`}
          </Button>
          <Button
            size="small"
            variant="outlined"
            color="primary"
            startIcon={<ShuffleRoundedIcon fontSize="small" />}
            disabled={status !== 'playing' || shuffleLeft <= 0}
            onClick={useShuffle}
            sx={{ borderRadius: 999, px: 1.75 }}
          >
            {isEn ? `Shuffle (${shuffleLeft})` : `换向洗牌 (${shuffleLeft})`}
          </Button>
          <Button
            size="small"
            variant={bombMode ? 'contained' : 'outlined'}
            color="error"
            startIcon={<LocalFireDepartmentRoundedIcon fontSize="small" />}
            disabled={status !== 'playing' || bombLeft <= 0}
            onClick={() => setBombMode((v) => !v)}
            sx={{ borderRadius: 999, px: 1.75 }}
          >
            {isEn ? `Bomb (${bombLeft})` : `消除炸弹 (${bombLeft})`}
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
                ? `${ARROW_CURATED_COUNT} themed arrow patterns + endless Master grids`
                : '10 关主题图案造型 + 11 关起无限大师迷阵'}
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
                {isEn ? 'Themed Pattern Stages (Lv.1–10)' : '主题图案关卡（第 1–10 关）'}
              </Typography>
              <Chip
                size="small"
                variant="outlined"
                color={bestLevel >= ARROW_CURATED_COUNT ? 'success' : 'default'}
                label={
                  isEn
                    ? `${Math.min(bestLevel, ARROW_CURATED_COUNT)}/${ARROW_CURATED_COUNT}`
                    : `已通 ${Math.min(bestLevel, ARROW_CURATED_COUNT)}/${ARROW_CURATED_COUNT}`
                }
                sx={{ height: 22, fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}
              />
            </Stack>

            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 1.25 }}>
              {ARROW_CURATED_LEVELS.map((item) => {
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
                      bgcolor: isCurrent ? alpha(theme.palette.primary.main, 0.1) : 'background.paper',
                      transition: 'transform 140ms ease, border-color 140ms ease',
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
                          sx={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: item.accent }}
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
                      {isCleared ? <CheckCircleRoundedIcon sx={{ fontSize: 16, color: 'success.main' }} /> : null}
                    </Stack>

                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                      {isEn ? item.titleEn : item.titleZh}
                    </Typography>

                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                        {isEn ? `${item.tileCount} arrows` : `${item.tileCount} 个箭头`}
                      </Typography>
                      <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem' }}>
                        {item.gridLabel}
                      </Typography>
                    </Stack>
                  </Box>
                );
              })}
            </Box>
          </Stack>

          <Divider />

          <Stack spacing={1.25}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {isEn ? 'Endless Master Grids (Lv.11+)' : '无限大师迷阵（第 11 关起）'}
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1 }}>
              {Array.from(
                { length: Math.max(8, bestLevel - ARROW_CURATED_COUNT + 4) },
                (_, idx) => ARROW_CURATED_COUNT + 1 + idx,
              ).map((mLevel) => {
                const unlocked = mLevel <= Math.max(ARROW_CURATED_COUNT, bestLevel + 1);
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
                    sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700, minWidth: 0, px: 0.75 }}
                  >
                    {mLevel}
                  </Button>
                );
              })}
            </Box>
            {bestLevel < ARROW_CURATED_COUNT ? (
              <Typography variant="caption" color="text.secondary">
                {isEn
                  ? 'Clear Level 10 (Grand Castle) to unlock endless procedural Master grids!'
                  : '通关第 10 关「城堡要塞」即可解锁 11 关起的无限大师迷阵！'}
              </Typography>
            ) : null}
          </Stack>
        </Stack>
      </Drawer>
    </GameStage>
  );
}
