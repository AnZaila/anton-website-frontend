import { useCallback, useEffect, useRef, useState } from 'react';
import PauseRoundedIcon from '@mui/icons-material/PauseRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import { useI18n } from '../../../i18n';
import { useArcadeStore } from '../../../store/arcade';
import { playArcadeSound } from '../../../utils/arcadeAudio';
import { fireCelebration } from '../../../utils/confetti';
import { GameStage } from '../GameStage';

type Alien = {
  x: number;
  y: number;
  w: number;
  h: number;
  tier: 0 | 1 | 2;
  alive: boolean;
};

type Bullet = { x: number; y: number; vy: number; fromPlayer: boolean };
type ShieldCell = { x: number; y: number; size: number; hp: number };
type Spark = { x: number; y: number; vx: number; vy: number; color: string; life: number };

const W = 440;
const H = 500;
const SHIP_W = 34;
const SHIP_H = 16;
const SHIP_Y = H - 36;

const TIER_COLORS = ['#06B6D4', '#818CF8', '#3B82F6'] as const;
const TIER_POINTS = [30, 20, 10] as const;

// Minimal 5x4 retro pixel matrices for 3 alien tiers
const SPRITES: readonly number[][][] = [
  [
    [0, 1, 1, 1, 0],
    [1, 1, 0, 1, 1],
    [1, 1, 1, 1, 1],
    [0, 1, 0, 1, 0],
  ],
  [
    [1, 0, 1, 0, 1],
    [1, 1, 1, 1, 1],
    [0, 1, 0, 1, 0],
    [1, 0, 0, 0, 1],
  ],
  [
    [0, 1, 1, 1, 0],
    [1, 0, 1, 0, 1],
    [1, 1, 1, 1, 1],
    [1, 0, 1, 0, 1],
  ],
];

function createWave(wave: number): Alien[] {
  const rows = 5;
  const cols = 8;
  const w = 26;
  const h = 20;
  const gapX = 16;
  const gapY = 16;
  const startX = (W - (cols * w + (cols - 1) * gapX)) / 2;
  const startY = Math.min(82, 48 + (wave - 1) * 8);
  const aliens: Alien[] = [];

  for (let r = 0; r < rows; r += 1) {
    const tier: 0 | 1 | 2 = r === 0 ? 0 : r <= 2 ? 1 : 2;
    for (let c = 0; c < cols; c += 1) {
      aliens.push({
        x: startX + c * (w + gapX),
        y: startY + r * (h + gapY),
        w,
        h,
        tier,
        alive: true,
      });
    }
  }
  return aliens;
}

function createShields(): ShieldCell[] {
  const cells: ShieldCell[] = [];
  const size = 8;
  const centers = [W * 0.22, W * 0.5, W * 0.78];
  const baseY = SHIP_Y - 56;
  for (const cx of centers) {
    for (let r = 0; r < 3; r += 1) {
      for (let c = -3; c <= 2; c += 1) {
        if (r === 2 && (c === -1 || c === 0)) continue; // arch cutout
        cells.push({
          x: cx + c * size,
          y: baseY + r * size,
          size,
          hp: 2,
        });
      }
    }
  }
  return cells;
}

export default function InvadersGame() {
  const { t } = useI18n();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const best = useArcadeStore((state) => state.bestScores.invaders);
  const recordScore = useArcadeStore((state) => state.recordScore);
  const recordPlaySession = useArcadeStore((state) => state.recordPlaySession);
  const markPlayed = useArcadeStore((state) => state.markPlayed);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused' | 'over'>('idle');
  const [isNewBest, setIsNewBest] = useState(false);

  const simRef = useRef({
    shipX: W / 2,
    aliens: createWave(1),
    alienDir: 1,
    shields: createShields(),
    bullets: [] as Bullet[],
    sparks: [] as Spark[],
    keys: { left: false, right: false, fire: false },
    pointerFiring: false,
    lastFire: 0,
    lastEnemyFire: 0,
    invulnUntil: 0,
    score: 0,
    lives: 3,
    wave: 1,
    status: 'idle' as 'idle' | 'playing' | 'paused' | 'over',
    dark,
    celebrated: false,
  });

  useEffect(() => {
    simRef.current.dark = dark;
  }, [dark]);

  const runLoggedRef = useRef(false);

  useEffect(() => {
    markPlayed('invaders');
  }, [markPlayed]);

  useEffect(() => {
    if (status === 'over' && !runLoggedRef.current) {
      runLoggedRef.current = true;
      recordPlaySession('invaders', `${score} 分`, isNewBest ? '新纪录' : undefined);
    } else if (status === 'playing' || status === 'idle') {
      runLoggedRef.current = false;
    }
  }, [isNewBest, recordPlaySession, score, status]);

  const restart = useCallback((autoStart = true) => {
    playArcadeSound('click');
    const s = simRef.current;
    s.shipX = W / 2;
    s.aliens = createWave(1);
    s.alienDir = 1;
    s.shields = createShields();
    s.bullets = [];
    s.sparks = [];
    s.lastFire = 0;
    s.lastEnemyFire = performance.now();
    s.invulnUntil = 0;
    s.score = 0;
    s.lives = 3;
    s.wave = 1;
    s.celebrated = false;
    s.status = autoStart ? 'playing' : 'idle';
    setScore(0);
    setLives(3);
    setWave(1);
    setIsNewBest(false);
    setStatus(autoStart ? 'playing' : 'idle');
  }, []);

  const togglePause = useCallback(() => {
    const s = simRef.current;
    if (s.status === 'playing') {
      s.status = 'paused';
      setStatus('paused');
    } else if (s.status === 'paused' || s.status === 'idle') {
      s.status = 'playing';
      s.lastEnemyFire = performance.now();
      setStatus('playing');
    }
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'p' || event.key === 'P') {
        event.preventDefault();
        if (simRef.current.status !== 'over') togglePause();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        simRef.current.keys.left = true;
      } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        simRef.current.keys.right = true;
      } else if (event.code === 'Space' || event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
        event.preventDefault();
        if (simRef.current.status === 'idle') togglePause();
        else if (simRef.current.status === 'over') restart(true);
        simRef.current.keys.fire = true;
      }
    }
    function onKeyUp(event: KeyboardEvent) {
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        simRef.current.keys.left = false;
      } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        simRef.current.keys.right = false;
      } else if (event.code === 'Space' || event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
        simRef.current.keys.fire = false;
      }
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [restart, togglePause]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;

    function spawnSparks(x: number, y: number, color: string, count = 9) {
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 1.2 + Math.random() * 2.4;
        simRef.current.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          life: 1,
        });
      }
    }

    function loop(now: number) {
      if (!ctx) return;
      const s = simRef.current;

      if (s.status === 'playing') {
        // Player movement
        const move = (s.keys.right ? 5.2 : 0) - (s.keys.left ? 5.2 : 0);
        if (move !== 0) {
          s.shipX = Math.max(SHIP_W / 2 + 8, Math.min(W - SHIP_W / 2 - 8, s.shipX + move));
        }

        // Player firing
        if ((s.keys.fire || s.pointerFiring) && now - s.lastFire >= 250) {
          s.lastFire = now;
          s.bullets.push({ x: s.shipX, y: SHIP_Y - 8, vy: -7.6, fromPlayer: true });
          playArcadeSound('move');
        }

        // Alien march (accelerates as fewer aliens remain)
        const alive = s.aliens.filter((a) => a.alive);
        const speedBoost = 1 + (40 - alive.length) * 0.045 + (s.wave - 1) * 0.25;
        const stepX = s.alienDir * 0.65 * speedBoost;
        let hitEdge = false;
        for (const a of alive) {
          a.x += stepX;
          if (a.x < 14 || a.x + a.w > W - 14) hitEdge = true;
        }
        if (hitEdge) {
          s.alienDir *= -1;
          for (const a of alive) {
            a.y += 14;
            if (a.y + a.h >= SHIP_Y - 10) {
              s.status = 'over';
              setStatus('over');
              playArcadeSound('lose');
            }
          }
        }

        // Alien return fire
        const fireCooldown = Math.max(420, 1050 - s.wave * 90);
        if (alive.length > 0 && now - s.lastEnemyFire >= fireCooldown) {
          s.lastEnemyFire = now;
          const shooter = alive[Math.floor(Math.random() * alive.length)];
          s.bullets.push({
            x: shooter.x + shooter.w / 2,
            y: shooter.y + shooter.h + 2,
            vy: 3.6 + Math.min(2, s.wave * 0.25),
            fromPlayer: false,
          });
        }

        // Bullet physics & collisions
        for (let i = s.bullets.length - 1; i >= 0; i -= 1) {
          const b = s.bullets[i];
          b.y += b.vy;
          if (b.y < -12 || b.y > H + 12) {
            s.bullets.splice(i, 1);
            continue;
          }

          // Shield hit
          let removed = false;
          for (let k = s.shields.length - 1; k >= 0; k -= 1) {
            const cell = s.shields[k];
            if (b.x >= cell.x && b.x <= cell.x + cell.size && b.y >= cell.y && b.y <= cell.y + cell.size) {
              cell.hp -= 1;
              if (cell.hp <= 0) s.shields.splice(k, 1);
              spawnSparks(b.x, b.y, '#38BDF8', 4);
              s.bullets.splice(i, 1);
              removed = true;
              break;
            }
          }
          if (removed) continue;

          if (b.fromPlayer) {
            for (const a of alive) {
              if (b.x >= a.x && b.x <= a.x + a.w && b.y >= a.y && b.y <= a.y + a.h) {
                a.alive = false;
                s.bullets.splice(i, 1);
                s.score += TIER_POINTS[a.tier];
                setScore(s.score);
                spawnSparks(a.x + a.w / 2, a.y + a.h / 2, TIER_COLORS[a.tier], 10);
                playArcadeSound('merge', 2 - a.tier);
                if (recordScore('invaders', s.score)) {
                  setIsNewBest(true);
                  if (!s.celebrated && s.score >= 500) {
                    s.celebrated = true;
                    void fireCelebration();
                  }
                }
                break;
              }
            }
          } else if (
            now > s.invulnUntil &&
            b.x >= s.shipX - SHIP_W / 2 &&
            b.x <= s.shipX + SHIP_W / 2 &&
            b.y >= SHIP_Y &&
            b.y <= SHIP_Y + SHIP_H
          ) {
            s.bullets.splice(i, 1);
            s.lives -= 1;
            setLives(s.lives);
            spawnSparks(s.shipX, SHIP_Y + 6, '#F43F5E', 14);
            playArcadeSound('lose');
            if (s.lives <= 0) {
              s.status = 'over';
              setStatus('over');
            } else {
              s.invulnUntil = now + 1300;
            }
          }
        }

        // Wave cleared!
        if (s.aliens.every((a) => !a.alive)) {
          s.wave += 1;
          s.lives = Math.min(3, s.lives + 1);
          s.aliens = createWave(s.wave);
          s.alienDir = 1;
          s.bullets = [];
          s.shields = createShields();
          setWave(s.wave);
          setLives(s.lives);
          playArcadeSound('win');
          void fireCelebration();
        }
      }

      // Render
      ctx.fillStyle = s.dark ? '#090B11' : '#111827';
      ctx.fillRect(0, 0, W, H);

      // Subtle starfield dots
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      for (let i = 0; i < 24; i += 1) {
        const sx = ((i * 97) % W);
        const sy = ((i * 131 + Math.floor(now * 0.01)) % H);
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }

      // Shields
      for (const cell of s.shields) {
        ctx.fillStyle = cell.hp === 2 ? 'rgba(56, 189, 248, 0.72)' : 'rgba(56, 189, 248, 0.34)';
        ctx.fillRect(cell.x, cell.y, cell.size - 1, cell.size - 1);
      }

      // Aliens
      const wobble = Math.sin(now * 0.008) > 0 ? 0 : 1;
      for (const a of s.aliens) {
        if (!a.alive) continue;
        const sprite = SPRITES[a.tier];
        const px = a.w / 5;
        const py = a.h / 4;
        ctx.fillStyle = TIER_COLORS[a.tier];
        for (let r = 0; r < 4; r += 1) {
          for (let c = 0; c < 5; c += 1) {
            if (!sprite[r][c]) continue;
            const dy = r === 3 ? wobble * 1.5 : 0;
            ctx.fillRect(a.x + c * px, a.y + r * py + dy, px - 1, py - 1);
          }
        }
      }

      // Bullets
      for (const b of s.bullets) {
        ctx.fillStyle = b.fromPlayer ? '#60A5FA' : '#FB7185';
        ctx.beginPath();
        ctx.roundRect(b.x - 1.75, b.y - 5, 3.5, 10, 2);
        ctx.fill();
      }

      // Player ship
      const blinking = now < s.invulnUntil && Math.floor(now / 90) % 2 === 0;
      if (!blinking) {
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.moveTo(s.shipX, SHIP_Y - 5);
        ctx.lineTo(s.shipX + SHIP_W / 2, SHIP_Y + SHIP_H);
        ctx.lineTo(s.shipX + 5, SHIP_Y + SHIP_H - 3);
        ctx.lineTo(s.shipX - 5, SHIP_Y + SHIP_H - 3);
        ctx.lineTo(s.shipX - SHIP_W / 2, SHIP_Y + SHIP_H);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#3B82F6';
        ctx.fillRect(s.shipX - 3, SHIP_Y + 3, 6, 7);
      }

      // Sparks
      for (let i = s.sparks.length - 1; i >= 0; i -= 1) {
        const sp = s.sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life -= 0.045;
        if (sp.life <= 0) {
          s.sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sp.life;
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3);
        ctx.restore();
      }

      raf = window.requestAnimationFrame(loop);
    }

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [recordScore]);

  function steerPointer(clientX: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    simRef.current.shipX = Math.max(SHIP_W / 2 + 8, Math.min(W - SHIP_W / 2 - 8, x));
  }

  return (
    <GameStage
      title={t.arcadeInvadersTitle}
      tag={t.arcadeGenreShooter}
      stats={[
        { label: t.arcadeScore, value: score, highlight: isNewBest },
        { label: t.arcadeBest, value: Math.max(best, score) },
        { label: t.arcadeWave, value: wave },
        { label: t.arcadeLives, value: '♥'.repeat(Math.max(0, lives)) || '0' },
      ]}
      hint={t.arcadeInvadersHint}
      onRestart={() => restart(true)}
      controls={
        <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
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
      <Box
        onPointerDown={(event) => {
          steerPointer(event.clientX);
          if (simRef.current.status === 'idle') togglePause();
          simRef.current.pointerFiring = true;
        }}
        onPointerMove={(event) => {
          if (simRef.current.pointerFiring || event.pointerType === 'mouse') {
            steerPointer(event.clientX);
          }
        }}
        onPointerUp={() => {
          simRef.current.pointerFiring = false;
        }}
        onPointerLeave={() => {
          simRef.current.pointerFiring = false;
        }}
        sx={{
          position: 'relative',
          width: 'min(440px, 100%)',
          aspectRatio: `${W} / ${H}`,
          borderRadius: 3,
          overflow: 'hidden',
          border: 1,
          borderColor: 'divider',
          touchAction: 'none',
          userSelect: 'none',
          cursor: status === 'over' ? 'default' : 'crosshair',
        }}
      >
        <Box component="canvas" ref={canvasRef} sx={{ display: 'block', width: '100%', height: '100%' }} />
        {status === 'idle' || status === 'paused' || status === 'over' ? (
          <Stack
            spacing={1.5}
            onPointerDown={(event) => event.stopPropagation()}
            sx={{
              position: 'absolute',
              inset: 0,
              bgcolor: 'rgba(9, 11, 17, 0.78)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
              color: '#F4F4F5',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#fff' }}>
              {status === 'over'
                ? t.arcadeGameOver
                : status === 'paused'
                  ? t.arcadePause
                  : t.arcadeInvadersTitle}
            </Typography>
            {status === 'over' && isNewBest ? (
              <Typography variant="caption" sx={{ color: '#60A5FA', fontWeight: 700 }}>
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
    </GameStage>
  );
}
