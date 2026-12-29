import { useCallback, useEffect, useRef, useState } from 'react';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import KeyboardArrowLeftRoundedIcon from '@mui/icons-material/KeyboardArrowLeftRounded';
import KeyboardArrowRightRoundedIcon from '@mui/icons-material/KeyboardArrowRightRounded';
import KeyboardArrowUpRoundedIcon from '@mui/icons-material/KeyboardArrowUpRounded';
import PauseRoundedIcon from '@mui/icons-material/PauseRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import { useI18n } from '../../../i18n';
import { useArcadeStore } from '../../../store/arcade';
import { playArcadeSound } from '../../../utils/arcadeAudio';
import { fireCelebration } from '../../../utils/confetti';
import { GameStage } from '../GameStage';

type Point = { x: number; y: number };
type Dir = 'up' | 'down' | 'left' | 'right';
type WallMode = 'classic' | 'zen';
type Spark = { x: number; y: number; vx: number; vy: number; life: number };

const CELLS = 20;
const BOARD_PX = 400;
const CELL_PX = BOARD_PX / CELLS;

const VEC: Record<Dir, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Dir, Dir> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

function spawnFood(snake: Point[]): Point {
  const occupied = new Set(snake.map((p) => `${p.x},${p.y}`));
  const free: Point[] = [];
  for (let x = 0; x < CELLS; x += 1) {
    for (let y = 0; y < CELLS; y += 1) {
      if (!occupied.has(`${x},${y}`)) free.push({ x, y });
    }
  }
  if (free.length === 0) return { x: 0, y: 0 };
  return free[Math.floor(Math.random() * free.length)];
}

function initialSnake(): Point[] {
  return [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
}

export default function SnakeGame() {
  const { t } = useI18n();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const best = useArcadeStore((state) => state.bestScores.snake);
  const recordScore = useArcadeStore((state) => state.recordScore);
  const recordPlaySession = useArcadeStore((state) => state.recordPlaySession);
  const markPlayed = useArcadeStore((state) => state.markPlayed);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [wallMode, setWallMode] = useState<WallMode>('classic');
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused' | 'over'>('idle');
  const [isNewBest, setIsNewBest] = useState(false);

  const gameRef = useRef({
    snake: initialSnake(),
    dir: 'right' as Dir,
    queue: [] as Dir[],
    food: spawnFood(initialSnake()),
    sparks: [] as Spark[],
    score: 0,
    status: 'idle' as 'idle' | 'playing' | 'paused' | 'over',
    wallMode: 'classic' as WallMode,
    dark,
    lastStep: 0,
    celebratedBest: false,
  });

  const swipeRef = useRef<{ x: number; y: number } | null>(null);
  const runLoggedRef = useRef(false);

  useEffect(() => {
    gameRef.current.dark = dark;
  }, [dark]);

  useEffect(() => {
    gameRef.current.wallMode = wallMode;
  }, [wallMode]);

  useEffect(() => {
    markPlayed('snake');
  }, [markPlayed]);

  useEffect(() => {
    if (status === 'over' && !runLoggedRef.current) {
      runLoggedRef.current = true;
      recordPlaySession('snake', `${score} 分`, isNewBest ? '新纪录' : undefined);
    } else if (status === 'playing' || status === 'idle') {
      runLoggedRef.current = false;
    }
  }, [isNewBest, recordPlaySession, score, status]);

  const restart = useCallback((autoStart = true) => {
    playArcadeSound('click');
    const snake = initialSnake();
    gameRef.current.snake = snake;
    gameRef.current.dir = 'right';
    gameRef.current.queue = [];
    gameRef.current.food = spawnFood(snake);
    gameRef.current.sparks = [];
    gameRef.current.score = 0;
    gameRef.current.status = autoStart ? 'playing' : 'idle';
    gameRef.current.lastStep = performance.now();
    gameRef.current.celebratedBest = false;
    setScore(0);
    setIsNewBest(false);
    setStatus(autoStart ? 'playing' : 'idle');
  }, []);

  const queueDir = useCallback((next: Dir) => {
    const g = gameRef.current;
    if (g.status === 'over') return;
    if (g.status === 'idle') {
      g.status = 'playing';
      g.lastStep = performance.now();
      setStatus('playing');
    }
    if (g.status !== 'playing') return;
    const reference = g.queue.length > 0 ? g.queue[g.queue.length - 1] : g.dir;
    if (next === reference || next === OPPOSITE[reference]) return;
    if (g.queue.length < 2) g.queue.push(next);
  }, []);

  const togglePause = useCallback(() => {
    const g = gameRef.current;
    if (g.status === 'playing') {
      g.status = 'paused';
      setStatus('paused');
    } else if (g.status === 'paused' || g.status === 'idle') {
      g.status = 'playing';
      g.lastStep = performance.now();
      setStatus('playing');
    }
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === ' ') {
        event.preventDefault();
        if (gameRef.current.status === 'over') restart(true);
        else togglePause();
        return;
      }
      const map: Record<string, Dir | undefined> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        w: 'up',
        W: 'up',
        s: 'down',
        S: 'down',
        a: 'left',
        A: 'left',
        d: 'right',
        D: 'right',
      };
      const dir = map[event.key];
      if (!dir) return;
      event.preventDefault();
      queueDir(dir);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [queueDir, restart, togglePause]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = BOARD_PX * dpr;
    canvas.height = BOARD_PX * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;

    function tick(now: number) {
      if (!ctx) return;
      const g = gameRef.current;

      // Logic step
      if (g.status === 'playing') {
        const interval = Math.max(68, 138 - Math.floor(g.score / 25) * 6);
        if (now - g.lastStep >= interval) {
          g.lastStep = now;
          if (g.queue.length > 0) {
            const next = g.queue.shift();
            if (next) g.dir = next;
          }
          const vec = VEC[g.dir];
          let nx = g.snake[0].x + vec.x;
          let ny = g.snake[0].y + vec.y;

          const hitWall = nx < 0 || nx >= CELLS || ny < 0 || ny >= CELLS;
          if (hitWall) {
            if (g.wallMode === 'zen') {
              nx = (nx + CELLS) % CELLS;
              ny = (ny + CELLS) % CELLS;
            } else {
              g.status = 'over';
              setStatus('over');
              playArcadeSound('lose');
            }
          }

          if (g.status === 'playing') {
            const eating = nx === g.food.x && ny === g.food.y;
            const bodyToCheck = eating ? g.snake : g.snake.slice(0, -1);
            const hitSelf = bodyToCheck.some((seg) => seg.x === nx && seg.y === ny);
            if (hitSelf) {
              g.status = 'over';
              setStatus('over');
              playArcadeSound('lose');
            } else {
              g.snake.unshift({ x: nx, y: ny });
              if (eating) {
                g.score += 10;
                setScore(g.score);
                playArcadeSound('eat');
                const fx = (g.food.x + 0.5) * CELL_PX;
                const fy = (g.food.y + 0.5) * CELL_PX;
                for (let i = 0; i < 10; i += 1) {
                  const angle = (Math.PI * 2 * i) / 10 + Math.random() * 0.3;
                  const speed = 1 + Math.random() * 2;
                  g.sparks.push({ x: fx, y: fy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1 });
                }
                g.food = spawnFood(g.snake);
                if (recordScore('snake', g.score)) {
                  setIsNewBest(true);
                  if (!g.celebratedBest && g.score >= 50) {
                    g.celebratedBest = true;
                    void fireCelebration();
                  }
                }
              } else {
                g.snake.pop();
              }
            }
          }
        }
      }

      // Draw frame
      ctx.clearRect(0, 0, BOARD_PX, BOARD_PX);
      ctx.fillStyle = g.dark ? '#0D1016' : '#F3F4F6';
      ctx.fillRect(0, 0, BOARD_PX, BOARD_PX);

      // Subtle architectural grid dots
      ctx.fillStyle = g.dark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(24, 24, 27, 0.07)';
      for (let x = 0; x < CELLS; x += 1) {
        for (let y = 0; y < CELLS; y += 1) {
          ctx.beginPath();
          ctx.arc((x + 0.5) * CELL_PX, (y + 0.5) * CELL_PX, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Pulsing glowing food orb
      const pulse = 0.85 + 0.15 * Math.sin(now * 0.007);
      const fx = (g.food.x + 0.5) * CELL_PX;
      const fy = (g.food.y + 0.5) * CELL_PX;
      const halo = ctx.createRadialGradient(fx, fy, 1, fx, fy, CELL_PX * 0.95 * pulse);
      halo.addColorStop(0, 'rgba(245, 158, 11, 0.65)');
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(fx, fy, CELL_PX * 0.95 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(fx, fy, CELL_PX * 0.32 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Eat sparks
      for (let i = g.sparks.length - 1; i >= 0; i -= 1) {
        const s = g.sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.94;
        s.vy *= 0.94;
        s.life -= 0.045;
        if (s.life <= 0) {
          g.sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(245, 158, 11, ${s.life.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.2 * s.life, 0, Math.PI * 2);
        ctx.fill();
      }

      // Snake body (tail to head with cobalt -> indigo gradient)
      const len = g.snake.length;
      for (let i = len - 1; i >= 0; i -= 1) {
        const seg = g.snake[i];
        const ratio = len > 1 ? i / (len - 1) : 0;
        const inset = i === 0 ? 1.5 : 2.2 + ratio * 1.6;
        const size = CELL_PX - inset * 2;
        const sx = seg.x * CELL_PX + inset;
        const sy = seg.y * CELL_PX + inset;
        const radius = i === 0 ? 6 : 5;

        const r = Math.round(37 + ratio * 62);
        const gr = Math.round(99 + (g.dark ? 66 : 3) * (1 - ratio));
        const b = Math.round(235 + ratio * 6);
        const alpha = 1 - ratio * 0.42;
        ctx.fillStyle = `rgba(${r}, ${gr}, ${b}, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.roundRect(sx, sy, size, size, radius);
        ctx.fill();

        // Cute subtle eyes on head
        if (i === 0) {
          ctx.fillStyle = '#FFFFFF';
          const cx = seg.x * CELL_PX + CELL_PX / 2;
          const cy = seg.y * CELL_PX + CELL_PX / 2;
          const v = VEC[g.dir];
          const px = -v.y;
          const py = v.x;
          const e1x = cx + v.x * 3.5 + px * 3.2;
          const e1y = cy + v.y * 3.5 + py * 3.2;
          const e2x = cx + v.x * 3.5 - px * 3.2;
          const e2y = cy + v.y * 3.5 - py * 3.2;
          ctx.beginPath();
          ctx.arc(e1x, e1y, 2, 0, Math.PI * 2);
          ctx.arc(e2x, e2y, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      raf = window.requestAnimationFrame(tick);
    }

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [recordScore]);

  return (
    <GameStage
      title={t.arcadeSnakeTitle}
      tag={t.arcadeGenreArcade}
      stats={[
        { label: t.arcadeScore, value: score, highlight: isNewBest },
        { label: t.arcadeBest, value: Math.max(best, score) },
      ]}
      hint={t.arcadeSnakeHint}
      onRestart={() => restart(true)}
      controls={
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={wallMode}
            onChange={(_event, next: WallMode | null) => {
              if (next) setWallMode(next);
            }}
          >
            <ToggleButton value="classic">{t.arcadeSnakeClassic}</ToggleButton>
            <ToggleButton value="zen">{t.arcadeSnakeZen}</ToggleButton>
          </ToggleButtonGroup>
          <Button
            size="small"
            variant="outlined"
            startIcon={status === 'playing' ? <PauseRoundedIcon /> : <PlayArrowRoundedIcon />}
            disabled={status === 'over'}
            onClick={togglePause}
          >
            {status === 'playing' ? t.arcadePause : t.arcadeResume}
          </Button>
        </Stack>
      }
    >
      <Stack spacing={2} sx={{ alignItems: 'center', width: '100%' }}>
        <Box
          onTouchStart={(event) => {
            const touch = event.touches[0];
            if (touch) swipeRef.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchEnd={(event) => {
            const start = swipeRef.current;
            swipeRef.current = null;
            const touch = event.changedTouches[0];
            if (!start || !touch) return;
            const dx = touch.clientX - start.x;
            const dy = touch.clientY - start.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
            if (Math.abs(dx) > Math.abs(dy)) queueDir(dx > 0 ? 'right' : 'left');
            else queueDir(dy > 0 ? 'down' : 'up');
          }}
          sx={{
            position: 'relative',
            width: 'min(400px, 100%)',
            aspectRatio: '1 / 1',
            borderRadius: 3,
            overflow: 'hidden',
            border: 1,
            borderColor: 'divider',
            touchAction: 'none',
          }}
        >
          <Box component="canvas" ref={canvasRef} sx={{ display: 'block', width: '100%', height: '100%' }} />
          {status === 'idle' || status === 'paused' || status === 'over' ? (
            <Stack
              spacing={1.5}
              sx={{
                position: 'absolute',
                inset: 0,
                bgcolor: dark ? 'rgba(11, 12, 15, 0.72)' : 'rgba(255, 255, 255, 0.78)',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {status === 'over'
                  ? t.arcadeGameOver
                  : status === 'paused'
                    ? t.arcadePause
                    : t.arcadeSnakeTitle}
              </Typography>
              {status === 'over' && isNewBest ? (
                <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                  {t.arcadeNewBest}
                </Typography>
              ) : null}
              <Button
                variant="contained"
                onClick={() => (status === 'over' ? restart(true) : togglePause())}
              >
                {status === 'over'
                  ? t.arcadeRestart
                  : status === 'paused'
                    ? t.arcadeResume
                    : t.arcadeStart}
              </Button>
            </Stack>
          ) : null}
        </Box>

        {/* Compact touch D-pad on narrow screens */}
        <Box
          sx={{
            display: { xs: 'grid', sm: 'none' },
            gridTemplateColumns: 'repeat(3, 44px)',
            gridTemplateRows: 'repeat(2, 44px)',
            gap: 0.75,
            justifyItems: 'center',
            alignItems: 'center',
          }}
        >
          <Box />
          <IconButton aria-label="Up" onClick={() => queueDir('up')} sx={{ border: 1, borderColor: 'divider' }}>
            <KeyboardArrowUpRoundedIcon />
          </IconButton>
          <Box />
          <IconButton aria-label="Left" onClick={() => queueDir('left')} sx={{ border: 1, borderColor: 'divider' }}>
            <KeyboardArrowLeftRoundedIcon />
          </IconButton>
          <IconButton aria-label="Down" onClick={() => queueDir('down')} sx={{ border: 1, borderColor: 'divider' }}>
            <KeyboardArrowDownRoundedIcon />
          </IconButton>
          <IconButton aria-label="Right" onClick={() => queueDir('right')} sx={{ border: 1, borderColor: 'divider' }}>
            <KeyboardArrowRightRoundedIcon />
          </IconButton>
        </Box>
      </Stack>
    </GameStage>
  );
}
