import { useCallback, useEffect, useRef, useState } from 'react';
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

type Pipe = {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
};

type Spark = { x: number; y: number; vx: number; vy: number; life: number };
type Star = { x: number; y: number; r: number; spd: number };

const W = 380;
const H = 500;
const ORB_X = 104;
const ORB_R = 13;
const PIPE_W = 54;
const GRAVITY = 0.39;
const FLAP_VEL = -7.0;

function makeStars(): Star[] {
  return Array.from({ length: 28 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: 0.8 + Math.random() * 1.4,
    spd: 0.25 + Math.random() * 0.55,
  }));
}

export default function FlappyGame() {
  const { t } = useI18n();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const best = useArcadeStore((state) => state.bestScores.flappy);
  const recordScore = useArcadeStore((state) => state.recordScore);
  const recordPlaySession = useArcadeStore((state) => state.recordPlaySession);
  const markPlayed = useArcadeStore((state) => state.markPlayed);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<'idle' | 'playing' | 'over'>('idle');
  const [isNewBest, setIsNewBest] = useState(false);

  const simRef = useRef({
    y: H * 0.48,
    vy: 0,
    pipes: [] as Pipe[],
    sparks: [] as Spark[],
    stars: makeStars(),
    score: 0,
    status: 'idle' as 'idle' | 'playing' | 'over',
    dark,
    celebrated: false,
    lastSpawnX: 0,
  });

  useEffect(() => {
    simRef.current.dark = dark;
  }, [dark]);

  const runLoggedRef = useRef(false);

  useEffect(() => {
    markPlayed('flappy');
  }, [markPlayed]);

  useEffect(() => {
    if (status === 'over' && !runLoggedRef.current) {
      runLoggedRef.current = true;
      recordPlaySession('flappy', `${score} 分`, isNewBest ? '新纪录' : undefined);
    } else if (status === 'playing' || status === 'idle') {
      runLoggedRef.current = false;
    }
  }, [isNewBest, recordPlaySession, score, status]);

  const spawnPipe = useCallback((x: number, curScore: number): Pipe => {
    const gapH = Math.max(108, 142 - Math.min(34, curScore * 1.2));
    const minY = 64 + gapH / 2;
    const maxY = H - 64 - gapH / 2;
    const gapY = minY + Math.random() * (maxY - minY);
    return { x, gapY, gapH, passed: false };
  }, []);

  const restart = useCallback(
    (autoFlap = false) => {
      const s = simRef.current;
      s.y = H * 0.48;
      s.vy = autoFlap ? FLAP_VEL : 0;
      s.pipes = autoFlap ? [spawnPipe(W + 90, 0)] : [];
      s.sparks = [];
      s.score = 0;
      s.celebrated = false;
      s.status = autoFlap ? 'playing' : 'idle';
      setScore(0);
      setIsNewBest(false);
      setStatus(autoFlap ? 'playing' : 'idle');
      playArcadeSound(autoFlap ? 'move' : 'click');
    },
    [spawnPipe],
  );

  const flap = useCallback(() => {
    const s = simRef.current;
    if (s.status === 'over') {
      restart(true);
      return;
    }
    if (s.status === 'idle') {
      s.status = 'playing';
      s.pipes = [spawnPipe(W + 90, 0)];
      setStatus('playing');
    }
    s.vy = FLAP_VEL;
    playArcadeSound('move');
    for (let i = 0; i < 7; i += 1) {
      s.sparks.push({
        x: ORB_X - 8,
        y: s.y + 4,
        vx: -1.4 - Math.random() * 1.8,
        vy: 0.6 + Math.random() * 1.8,
        life: 1,
      });
    }
  }, [restart, spawnPipe]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.code === 'Space' || event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
        event.preventDefault();
        if (!event.repeat) flap();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flap]);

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
    let last = performance.now();

    function loop(now: number) {
      if (!ctx) return;
      const s = simRef.current;
      const dt = Math.min(1.6, Math.max(0.5, (now - last) / 16.67));
      last = now;

      // Ambient drifting background stars
      for (const star of s.stars) {
        star.x -= star.spd * (s.status === 'playing' ? 1.5 : 0.4) * dt;
        if (star.x < -4) {
          star.x = W + 4;
          star.y = Math.random() * H;
        }
      }

      if (s.status === 'idle') {
        s.y = H * 0.48 + Math.sin(now * 0.0045) * 9;
      } else if (s.status === 'playing') {
        const speed = Math.min(3.6, 2.35 + s.score * 0.045);
        s.vy += GRAVITY * dt;
        s.y += s.vy * dt;

        // Spawn next pipe evenly spaced
        const lastPipe = s.pipes[s.pipes.length - 1];
        if (!lastPipe || lastPipe.x <= W - 196) {
          s.pipes.push(spawnPipe(W + 30, s.score));
        }

        // Move pipes & collision
        const hitR = ORB_R - 2.5;
        let crashed = s.y - hitR <= 0 || s.y + hitR >= H;

        for (let i = s.pipes.length - 1; i >= 0; i -= 1) {
          const p = s.pipes[i];
          p.x -= speed * dt;
          if (!p.passed && p.x + PIPE_W < ORB_X) {
            p.passed = true;
            s.score += 1;
            setScore(s.score);
            playArcadeSound('eat');
            if (recordScore('flappy', s.score)) {
              setIsNewBest(true);
              if (!s.celebrated && s.score >= 10) {
                s.celebrated = true;
                void fireCelebration();
              }
            }
          }

          if (ORB_X + hitR > p.x && ORB_X - hitR < p.x + PIPE_W) {
            const topEnd = p.gapY - p.gapH / 2;
            const botStart = p.gapY + p.gapH / 2;
            if (s.y - hitR < topEnd || s.y + hitR > botStart) {
              crashed = true;
            }
          }

          if (p.x + PIPE_W < -20) s.pipes.splice(i, 1);
        }

        if (crashed) {
          s.status = 'over';
          setStatus('over');
          playArcadeSound('lose');
        }
      }

      // Render backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      if (s.dark) {
        bgGrad.addColorStop(0, '#0B0F19');
        bgGrad.addColorStop(1, '#111827');
      } else {
        bgGrad.addColorStop(0, '#EFF6FF');
        bgGrad.addColorStop(1, '#F5F3FF');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Stars
      ctx.fillStyle = s.dark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(99, 102, 241, 0.22)';
      for (const star of s.stars) {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pipes
      for (const p of s.pipes) {
        const topH = Math.max(0, p.gapY - p.gapH / 2);
        const botY = p.gapY + p.gapH / 2;
        const botH = Math.max(0, H - botY);

        const pGrad = ctx.createLinearGradient(p.x, 0, p.x + PIPE_W, 0);
        if (s.dark) {
          pGrad.addColorStop(0, '#1E3A8A');
          pGrad.addColorStop(0.5, '#3B82F6');
          pGrad.addColorStop(1, '#1E40AF');
        } else {
          pGrad.addColorStop(0, '#3B82F6');
          pGrad.addColorStop(0.5, '#60A5FA');
          pGrad.addColorStop(1, '#2563EB');
        }
        ctx.fillStyle = pGrad;

        // Top pillar + lip
        if (topH > 0) {
          ctx.beginPath();
          ctx.roundRect(p.x, -6, PIPE_W, topH + 6, [0, 0, 8, 8]);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.fillRect(p.x + 4, topH - 6, PIPE_W - 8, 3);
        }

        // Bottom pillar + lip
        ctx.fillStyle = pGrad;
        if (botH > 0) {
          ctx.beginPath();
          ctx.roundRect(p.x, botY, PIPE_W, botH + 6, [8, 8, 0, 0]);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.fillRect(p.x + 4, botY + 3, PIPE_W - 8, 3);
        }
      }

      // Flap sparks
      for (let i = s.sparks.length - 1; i >= 0; i -= 1) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= 0.045 * dt;
        if (sp.life <= 0) {
          s.sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sp.life * 0.85;
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 3.2 * sp.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Glowing Orb
      const halo = ctx.createRadialGradient(ORB_X, s.y, 2, ORB_X, s.y, ORB_R * 2.4);
      halo.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(ORB_X, s.y, ORB_R * 2.4, 0, Math.PI * 2);
      ctx.fill();

      const orbGrad = ctx.createRadialGradient(ORB_X - 4, s.y - 4, 1, ORB_X, s.y, ORB_R);
      orbGrad.addColorStop(0, '#E0F2FE');
      orbGrad.addColorStop(0.55, '#38BDF8');
      orbGrad.addColorStop(1, '#2563EB');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(ORB_X, s.y, ORB_R, 0, Math.PI * 2);
      ctx.fill();

      // Big subtle score watermark while playing
      if (s.status === 'playing') {
        ctx.fillStyle = s.dark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(24, 24, 27, 0.14)';
        ctx.font = '700 44px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(s.score), W / 2, 62);
      }

      raf = window.requestAnimationFrame(loop);
    }

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [recordScore, spawnPipe]);

  return (
    <GameStage
      title={t.arcadeFlappyTitle}
      tag={t.arcadeGenreTap}
      stats={[
        { label: t.arcadeScore, value: score, highlight: isNewBest },
        { label: t.arcadeBest, value: Math.max(best, score) },
      ]}
      hint={t.arcadeFlappyHint}
      onRestart={() => restart(false)}
    >
      <Box
        onPointerDown={(event) => {
          if (event.button === 0 || event.pointerType !== 'mouse') flap();
        }}
        sx={{
          position: 'relative',
          width: 'min(380px, 100%)',
          aspectRatio: `${W} / ${H}`,
          borderRadius: 3,
          overflow: 'hidden',
          border: 1,
          borderColor: 'divider',
          cursor: 'pointer',
          touchAction: 'manipulation',
          userSelect: 'none',
        }}
      >
        <Box component="canvas" ref={canvasRef} sx={{ display: 'block', width: '100%', height: '100%' }} />
        {status === 'idle' || status === 'over' ? (
          <Stack
            spacing={1.5}
            onPointerDown={(event) => event.stopPropagation()}
            sx={{
              position: 'absolute',
              inset: 0,
              bgcolor: dark ? 'rgba(11, 12, 15, 0.64)' : 'rgba(255, 255, 255, 0.68)',
              backdropFilter: 'blur(5px)',
              WebkitBackdropFilter: 'blur(5px)',
              alignItems: 'center',
              justifyContent: 'center',
              p: 3,
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {status === 'over' ? t.arcadeGameOver : t.arcadeFlappyTitle}
            </Typography>
            {status === 'over' && isNewBest ? (
              <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                {t.arcadeNewBest}
              </Typography>
            ) : null}
            <Button variant="contained" onClick={flap}>
              {status === 'over' ? t.arcadeRestart : t.arcadeStart}
            </Button>
          </Stack>
        ) : null}
      </Box>
    </GameStage>
  );
}
