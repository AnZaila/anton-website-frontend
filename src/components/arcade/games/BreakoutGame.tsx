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

type Brick = {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  color: string;
};

type Spark = { x: number; y: number; vx: number; vy: number; color: string; life: number };

const W = 440;
const H = 460;
const PADDLE_W = 86;
const PADDLE_H = 12;
const PADDLE_Y = H - 30;
const BALL_R = 7;

const ROW_COLORS = ['#6366F1', '#3B82F6', '#06B6D4', '#10B981', '#F59E0B', '#F43F5E'];

function buildBricks(level: number): Brick[] {
  const cols = 8;
  const rows = Math.min(6, 4 + Math.floor((level - 1) / 2));
  const gap = 6;
  const marginX = 20;
  const topY = 48;
  const w = (W - marginX * 2 - gap * (cols - 1)) / cols;
  const h = 18;
  const bricks: Brick[] = [];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      // Subtle pattern variation on higher levels
      if (level % 2 === 0 && (r + c) % 5 === 0 && r > 0) continue;
      const armored = level >= 2 && r === 0;
      bricks.push({
        x: marginX + c * (w + gap),
        y: topY + r * (h + gap),
        w,
        h,
        hp: armored ? 2 : 1,
        maxHp: armored ? 2 : 1,
        color: ROW_COLORS[(r + level - 1) % ROW_COLORS.length],
      });
    }
  }
  return bricks;
}

export default function BreakoutGame() {
  const { t } = useI18n();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const best = useArcadeStore((state) => state.bestScores.breakout);
  const recordScore = useArcadeStore((state) => state.recordScore);
  const recordPlaySession = useArcadeStore((state) => state.recordPlaySession);
  const markPlayed = useArcadeStore((state) => state.markPlayed);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [status, setStatus] = useState<'ready' | 'playing' | 'paused' | 'over'>('ready');
  const [isNewBest, setIsNewBest] = useState(false);

  const simRef = useRef({
    paddleX: (W - PADDLE_W) / 2,
    ballX: W / 2,
    ballY: PADDLE_Y - BALL_R - 2,
    vx: 3.1,
    vy: -4.2,
    trail: [] as { x: number; y: number }[],
    bricks: buildBricks(1),
    sparks: [] as Spark[],
    keys: { left: false, right: false },
    score: 0,
    combo: 0,
    lives: 3,
    level: 1,
    status: 'ready' as 'ready' | 'playing' | 'paused' | 'over',
    dark,
    celebrated: false,
  });

  useEffect(() => {
    simRef.current.dark = dark;
  }, [dark]);

  const runLoggedRef = useRef(false);

  useEffect(() => {
    markPlayed('breakout');
  }, [markPlayed]);

  useEffect(() => {
    if (status === 'over' && !runLoggedRef.current) {
      runLoggedRef.current = true;
      recordPlaySession('breakout', `${score} 分`, isNewBest ? '新纪录' : undefined);
    } else if (status === 'playing' || status === 'ready') {
      runLoggedRef.current = false;
    }
  }, [isNewBest, recordPlaySession, score, status]);

  const dockBall = useCallback(() => {
    const s = simRef.current;
    s.ballX = s.paddleX + PADDLE_W / 2;
    s.ballY = PADDLE_Y - BALL_R - 2;
    s.trail = [];
    s.combo = 0;
  }, []);

  const launch = useCallback(() => {
    const s = simRef.current;
    if (s.status !== 'ready') return;
    const speed = Math.min(6.4, 4.9 + (s.level - 1) * 0.35);
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.65;
    s.vx = Math.cos(angle) * speed;
    s.vy = Math.sin(angle) * speed;
    s.status = 'playing';
    setStatus('playing');
    playArcadeSound('click');
  }, []);

  const restart = useCallback(() => {
    playArcadeSound('click');
    const s = simRef.current;
    s.paddleX = (W - PADDLE_W) / 2;
    s.bricks = buildBricks(1);
    s.sparks = [];
    s.score = 0;
    s.combo = 0;
    s.lives = 3;
    s.level = 1;
    s.status = 'ready';
    s.celebrated = false;
    dockBall();
    setScore(0);
    setLives(3);
    setLevel(1);
    setIsNewBest(false);
    setStatus('ready');
  }, [dockBall]);

  const togglePause = useCallback(() => {
    const s = simRef.current;
    if (s.status === 'playing') {
      s.status = 'paused';
      setStatus('paused');
    } else if (s.status === 'paused') {
      s.status = 'playing';
      setStatus('playing');
    } else if (s.status === 'ready') {
      launch();
    }
  }, [launch]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        simRef.current.keys.left = true;
      } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        simRef.current.keys.right = true;
      } else if (event.key === ' ') {
        event.preventDefault();
        if (simRef.current.status === 'over') restart();
        else togglePause();
      }
    }
    function onKeyUp(event: KeyboardEvent) {
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        simRef.current.keys.left = false;
      } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        simRef.current.keys.right = false;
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

    function loop() {
      if (!ctx) return;
      const s = simRef.current;

      // Keyboard paddle movement
      if (s.status === 'playing' || s.status === 'ready') {
        const move = (s.keys.right ? 6.5 : 0) - (s.keys.left ? 6.5 : 0);
        if (move !== 0) {
          s.paddleX = Math.max(8, Math.min(W - PADDLE_W - 8, s.paddleX + move));
        }
        if (s.status === 'ready') {
          s.ballX = s.paddleX + PADDLE_W / 2;
          s.ballY = PADDLE_Y - BALL_R - 2;
        }
      }

      if (s.status === 'playing') {
        s.trail.push({ x: s.ballX, y: s.ballY });
        if (s.trail.length > 9) s.trail.shift();

        s.ballX += s.vx;
        s.ballY += s.vy;

        // Wall bounces
        if (s.ballX - BALL_R < 0) {
          s.ballX = BALL_R;
          s.vx = Math.abs(s.vx);
          playArcadeSound('move');
        } else if (s.ballX + BALL_R > W) {
          s.ballX = W - BALL_R;
          s.vx = -Math.abs(s.vx);
          playArcadeSound('move');
        }
        if (s.ballY - BALL_R < 0) {
          s.ballY = BALL_R;
          s.vy = Math.abs(s.vy);
          playArcadeSound('move');
        }

        // Paddle bounce
        if (
          s.vy > 0 &&
          s.ballY + BALL_R >= PADDLE_Y &&
          s.ballY - BALL_R <= PADDLE_Y + PADDLE_H &&
          s.ballX >= s.paddleX - BALL_R &&
          s.ballX <= s.paddleX + PADDLE_W + BALL_R
        ) {
          const hitRatio = ((s.ballX - (s.paddleX + PADDLE_W / 2)) / (PADDLE_W / 2));
          const clamped = Math.max(-0.92, Math.min(0.92, hitRatio));
          const speed = Math.hypot(s.vx, s.vy);
          const angle = -Math.PI / 2 + clamped * 1.12;
          s.vx = Math.cos(angle) * speed;
          s.vy = Math.sin(angle) * speed;
          s.ballY = PADDLE_Y - BALL_R - 0.5;
          s.combo = 0;
          playArcadeSound('click');
        }

        // Brick collisions
        for (let i = s.bricks.length - 1; i >= 0; i -= 1) {
          const b = s.bricks[i];
          const closestX = Math.max(b.x, Math.min(s.ballX, b.x + b.w));
          const closestY = Math.max(b.y, Math.min(s.ballY, b.y + b.h));
          const dx = s.ballX - closestX;
          const dy = s.ballY - closestY;
          if (dx * dx + dy * dy <= BALL_R * BALL_R) {
            if (Math.abs(dx) > Math.abs(dy)) s.vx = -s.vx;
            else s.vy = -s.vy;

            b.hp -= 1;
            s.combo += 1;
            const gained = 10 * Math.min(5, s.combo);
            s.score += gained;
            setScore(s.score);
            playArcadeSound('merge', Math.min(8, s.combo));

            for (let k = 0; k < 8; k += 1) {
              const angle = (Math.PI * 2 * k) / 8 + Math.random() * 0.4;
              const spd = 1.2 + Math.random() * 2.2;
              s.sparks.push({
                x: b.x + b.w / 2,
                y: b.y + b.h / 2,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                color: b.color,
                life: 1,
              });
            }

            if (b.hp <= 0) s.bricks.splice(i, 1);

            if (recordScore('breakout', s.score)) {
              setIsNewBest(true);
              if (!s.celebrated && s.score >= 300) {
                s.celebrated = true;
                void fireCelebration();
              }
            }
            break;
          }
        }

        // Wave cleared!
        if (s.bricks.length === 0) {
          s.level += 1;
          s.lives = Math.min(3, s.lives + 1);
          s.bricks = buildBricks(s.level);
          s.status = 'ready';
          dockBall();
          setLevel(s.level);
          setLives(s.lives);
          setStatus('ready');
          playArcadeSound('win');
          void fireCelebration();
        }

        // Missed ball
        if (s.ballY - BALL_R > H) {
          s.lives -= 1;
          setLives(s.lives);
          if (s.lives <= 0) {
            s.status = 'over';
            setStatus('over');
            playArcadeSound('lose');
          } else {
            s.status = 'ready';
            dockBall();
            setStatus('ready');
            playArcadeSound('lose');
          }
        }
      }

      // Draw frame
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = s.dark ? '#0D1016' : '#F3F4F6';
      ctx.fillRect(0, 0, W, H);

      // Bricks
      for (const b of s.bricks) {
        ctx.fillStyle = b.color;
        ctx.globalAlpha = b.hp < b.maxHp ? 0.55 : 1;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 5);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.beginPath();
        ctx.roundRect(b.x + 2, b.y + 2, b.w - 4, 4, 2);
        ctx.fill();
        if (b.hp > 1) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 5);
          ctx.stroke();
        }
      }

      // Sparks
      for (let i = s.sparks.length - 1; i >= 0; i -= 1) {
        const p = s.sparks[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.life -= 0.04;
        if (p.life <= 0) {
          s.sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.4 * p.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Paddle
      const pGrad = ctx.createLinearGradient(s.paddleX, 0, s.paddleX + PADDLE_W, 0);
      pGrad.addColorStop(0, '#3B82F6');
      pGrad.addColorStop(1, '#6366F1');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.roundRect(s.paddleX, PADDLE_Y, PADDLE_W, PADDLE_H, 6);
      ctx.fill();

      // Ball trail
      for (let i = 0; i < s.trail.length; i += 1) {
        const pt = s.trail[i];
        const ratio = (i + 1) / (s.trail.length + 1);
        ctx.fillStyle = s.dark
          ? `rgba(96, 165, 250, ${(ratio * 0.35).toFixed(2)})`
          : `rgba(37, 99, 235, ${(ratio * 0.25).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, BALL_R * (0.45 + ratio * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }

      // Ball
      ctx.fillStyle = s.dark ? '#F8FAFC' : '#18181B';
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, BALL_R, 0, Math.PI * 2);
      ctx.fill();

      raf = window.requestAnimationFrame(loop);
    }

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [dockBall, recordScore]);

  function steerTo(clientX: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    simRef.current.paddleX = Math.max(8, Math.min(W - PADDLE_W - 8, x - PADDLE_W / 2));
  }

  return (
    <GameStage
      title={t.arcadeBreakoutTitle}
      tag={t.arcadeGenreBreakout}
      stats={[
        { label: t.arcadeScore, value: score, highlight: isNewBest },
        { label: t.arcadeBest, value: Math.max(best, score) },
        { label: t.arcadeLevel, value: level },
        { label: t.arcadeLives, value: '♥'.repeat(Math.max(0, lives)) || '0' },
      ]}
      hint={t.arcadeBreakoutHint}
      onRestart={restart}
      controls={
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={status === 'playing' ? <PauseRoundedIcon /> : <PlayArrowRoundedIcon />}
            disabled={status === 'over'}
            onClick={togglePause}
          >
            {status === 'playing' ? t.arcadePause : status === 'paused' ? t.arcadeResume : t.arcadeStart}
          </Button>
        </Stack>
      }
    >
      <Box
        onPointerMove={(event) => steerTo(event.clientX)}
        onPointerDown={(event) => {
          steerTo(event.clientX);
          if (simRef.current.status === 'ready') launch();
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
          cursor: status === 'over' ? 'default' : 'pointer',
        }}
      >
        <Box component="canvas" ref={canvasRef} sx={{ display: 'block', width: '100%', height: '100%' }} />
        {status === 'paused' || status === 'over' ? (
          <Stack
            spacing={1.5}
            sx={{
              position: 'absolute',
              inset: 0,
              bgcolor: dark ? 'rgba(11, 12, 15, 0.76)' : 'rgba(255, 255, 255, 0.8)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {status === 'over' ? t.arcadeGameOver : t.arcadePause}
            </Typography>
            {status === 'over' && isNewBest ? (
              <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                {t.arcadeNewBest}
              </Typography>
            ) : null}
            <Button variant="contained" onClick={status === 'over' ? restart : togglePause}>
              {status === 'over' ? t.arcadeRestart : t.arcadeResume}
            </Button>
          </Stack>
        ) : null}
      </Box>
    </GameStage>
  );
}
