import { useCallback, useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import Matter from 'matter-js';

import { useI18n } from '../../../i18n';
import { useArcadeStore } from '../../../store/arcade';
import { playArcadeSound } from '../../../utils/arcadeAudio';
import { fireCelebration } from '../../../utils/confetti';
import { GameStage } from '../GameStage';

type OrbSpec = {
  tier: number;
  radius: number;
  fill: string;
  highlight: string;
  stroke: string;
  points: number;
};

type OrbBody = Matter.Body & {
  orbTier?: number;
  orbBornAt?: number;
  orbMerging?: boolean;
};

type Burst = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius: number;
  life: number;
};

const WIDTH = 360;
const HEIGHT = 510;
const DANGER_Y = 86;
const DROP_Y = 44;

const ORBS: readonly OrbSpec[] = [
  { tier: 0, radius: 15, fill: '#38BDF8', highlight: '#BAE6FD', stroke: '#0284C7', points: 2 },
  { tier: 1, radius: 20, fill: '#3B82F6', highlight: '#BFDBFE', stroke: '#1D4ED8', points: 4 },
  { tier: 2, radius: 26, fill: '#6366F1', highlight: '#C7D2FE', stroke: '#4338CA', points: 8 },
  { tier: 3, radius: 33, fill: '#8B5CF6', highlight: '#DDD6FE', stroke: '#6D28D9', points: 16 },
  { tier: 4, radius: 40, fill: '#EC4899', highlight: '#FBCFE8', stroke: '#BE185D', points: 28 },
  { tier: 5, radius: 48, fill: '#F43F5E', highlight: '#FECDD3', stroke: '#BE123C', points: 44 },
  { tier: 6, radius: 56, fill: '#F97316', highlight: '#FED7AA', stroke: '#C2410C', points: 64 },
  { tier: 7, radius: 64, fill: '#F59E0B', highlight: '#FDE68A', stroke: '#B45309', points: 92 },
  { tier: 8, radius: 73, fill: '#10B981', highlight: '#A7F3D0', stroke: '#047857', points: 128 },
  { tier: 9, radius: 83, fill: '#EAB308', highlight: '#FEF08A', stroke: '#A16207', points: 200 },
];

function randomSpawnTier(): number {
  const roll = Math.random();
  if (roll < 0.34) return 0;
  if (roll < 0.62) return 1;
  if (roll < 0.84) return 2;
  if (roll < 0.95) return 3;
  return 4;
}

function drawOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  spec: OrbSpec,
  alpha = 1,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);

  const grad = ctx.createRadialGradient(
    -spec.radius * 0.32,
    -spec.radius * 0.34,
    spec.radius * 0.1,
    0,
    0,
    spec.radius,
  );
  grad.addColorStop(0, spec.highlight);
  grad.addColorStop(0.55, spec.fill);
  grad.addColorStop(1, spec.stroke);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, spec.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.stroke();

  // Subtle level numeral
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font = `700 ${Math.max(11, Math.round(spec.radius * 0.56))}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(spec.tier + 1), 0, 1);

  ctx.restore();
}

export default function SuikaGame() {
  const { t } = useI18n();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const best = useArcadeStore((state) => state.bestScores.suika);
  const recordScore = useArcadeStore((state) => state.recordScore);
  const recordPlaySession = useArcadeStore((state) => state.recordPlaySession);
  const markPlayed = useArcadeStore((state) => state.markPlayed);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [currentTier, setCurrentTier] = useState<number>(() => randomSpawnTier());
  const [nextTier, setNextTier] = useState<number>(() => randomSpawnTier());
  const [gameOver, setGameOver] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);
  const [sessionKey, setSessionKey] = useState(0);

  const simRef = useRef({
    engine: null as Matter.Engine | null,
    aimX: WIDTH / 2,
    currentTier: 0,
    nextTier: 1,
    lastDropAt: 0,
    score: 0,
    gameOver: false,
    dark,
    bursts: [] as Burst[],
    dangerMs: 0,
    celebrated: false,
  });

  useEffect(() => {
    simRef.current.dark = dark;
  }, [dark]);

  useEffect(() => {
    simRef.current.currentTier = currentTier;
    simRef.current.nextTier = nextTier;
  }, [currentTier, nextTier]);

  const runLoggedRef = useRef(false);

  useEffect(() => {
    markPlayed('suika');
  }, [markPlayed]);

  useEffect(() => {
    if (gameOver && !runLoggedRef.current) {
      runLoggedRef.current = true;
      recordPlaySession('suika', `${score} 分`, isNewBest ? '新纪录' : undefined);
    } else if (!gameOver) {
      runLoggedRef.current = false;
    }
  }, [gameOver, isNewBest, recordPlaySession, score]);

  const restart = useCallback(() => {
    playArcadeSound('click');
    const first = randomSpawnTier();
    const second = randomSpawnTier();
    simRef.current.score = 0;
    simRef.current.gameOver = false;
    simRef.current.bursts = [];
    simRef.current.dangerMs = 0;
    simRef.current.lastDropAt = 0;
    simRef.current.celebrated = false;
    simRef.current.aimX = WIDTH / 2;
    setScore(0);
    setCurrentTier(first);
    setNextTier(second);
    setGameOver(false);
    setIsNewBest(false);
    setSessionKey((prev) => prev + 1);
  }, []);

  const spawnOrbBody = useCallback((x: number, y: number, tier: number): OrbBody => {
    const spec = ORBS[tier];
    const body = Matter.Bodies.circle(x, y, spec.radius, {
      restitution: 0.22,
      friction: 0.14,
      frictionAir: 0.008,
      density: 0.0018,
    }) as OrbBody;
    body.orbTier = tier;
    body.orbBornAt = performance.now();
    body.orbMerging = false;
    return body;
  }, []);

  const dropCurrentOrb = useCallback(() => {
    const sim = simRef.current;
    if (sim.gameOver || !sim.engine) return;
    const now = performance.now();
    if (now - sim.lastDropAt < 380) return;

    const spec = ORBS[sim.currentTier];
    const clampedX = Math.min(WIDTH - spec.radius - 6, Math.max(spec.radius + 6, sim.aimX));
    const body = spawnOrbBody(clampedX, DROP_Y, sim.currentTier);
    Matter.Composite.add(sim.engine.world, body);
    sim.lastDropAt = now;
    playArcadeSound('drop');

    const upcoming = sim.nextTier;
    const after = randomSpawnTier();
    sim.currentTier = upcoming;
    sim.nextTier = after;
    setCurrentTier(upcoming);
    setNextTier(after);
  }, [spawnOrbBody]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const engine = Matter.Engine.create({ gravity: { x: 0, y: 1.15 } });
    const simState = simRef.current;
    simState.engine = engine;

    const wallOpts = { isStatic: true, friction: 0.3, restitution: 0.15 };
    const walls = [
      Matter.Bodies.rectangle(WIDTH / 2, HEIGHT + 24, WIDTH + 80, 48, wallOpts),
      Matter.Bodies.rectangle(-24, HEIGHT / 2, 48, HEIGHT + 240, wallOpts),
      Matter.Bodies.rectangle(WIDTH + 24, HEIGHT / 2, 48, HEIGHT + 240, wallOpts),
    ];
    Matter.Composite.add(engine.world, walls);

    const pendingMerges: [OrbBody, OrbBody][] = [];

    Matter.Events.on(engine, 'collisionStart', (event) => {
      for (const pair of event.pairs) {
        const a = pair.bodyA as OrbBody;
        const b = pair.bodyB as OrbBody;
        if (
          a.orbTier != null &&
          b.orbTier != null &&
          a.orbTier === b.orbTier &&
          a.orbTier < ORBS.length - 1 &&
          !a.orbMerging &&
          !b.orbMerging
        ) {
          a.orbMerging = true;
          b.orbMerging = true;
          pendingMerges.push([a, b]);
        }
      }
    });

    let raf = 0;
    let lastTime = performance.now();

    function step(now: number) {
      if (!ctx) return;
      const sim = simRef.current;
      const dt = Math.min(24, Math.max(8, now - lastTime));
      lastTime = now;

      if (!sim.gameOver) {
        Matter.Engine.update(engine, dt);

        // Process queued merges safely after physics tick
        while (pendingMerges.length > 0) {
          const pair = pendingMerges.shift();
          if (!pair) break;
          const [a, b] = pair;
          const tier = a.orbTier;
          if (tier == null || tier >= ORBS.length - 1) continue;
          const next = tier + 1;
          const mx = (a.position.x + b.position.x) / 2;
          const my = (a.position.y + b.position.y) / 2;
          Matter.Composite.remove(engine.world, [a, b]);

          const merged = spawnOrbBody(mx, my, next);
          Matter.Body.setVelocity(merged, { x: 0, y: -1.4 });
          Matter.Composite.add(engine.world, merged);

          const spec = ORBS[next];
          for (let i = 0; i < 12; i += 1) {
            const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
            const speed = 1.4 + Math.random() * 2.4;
            sim.bursts.push({
              x: mx,
              y: my,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              color: spec.fill,
              radius: 2.5 + Math.random() * 2,
              life: 1,
            });
          }

          playArcadeSound('merge', next);
          sim.score += spec.points;
          setScore(sim.score);
          if (recordScore('suika', sim.score)) {
            setIsNewBest(true);
            if (!sim.celebrated && sim.score >= 200) {
              sim.celebrated = true;
              void fireCelebration();
            }
          }
          if (next >= ORBS.length - 2) {
            void fireCelebration();
          }
        }

        // Check danger threshold with fair grace timer
        const bodies = Matter.Composite.allBodies(engine.world) as OrbBody[];
        let breaching = false;
        for (const body of bodies) {
          if (body.isStatic || body.orbTier == null) continue;
          const age = now - (body.orbBornAt ?? 0);
          const radius = ORBS[body.orbTier].radius;
          if (age > 1200 && body.position.y - radius < DANGER_Y) {
            breaching = true;
            break;
          }
        }
        if (breaching) {
          sim.dangerMs += dt;
          if (sim.dangerMs >= 2200) {
            sim.gameOver = true;
            setGameOver(true);
            playArcadeSound('lose');
          }
        } else {
          sim.dangerMs = Math.max(0, sim.dangerMs - dt * 2);
        }
      }

      // Render canvas
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = sim.dark ? '#0D1016' : '#F4F4F1';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Danger line
      const dangerRatio = Math.min(1, sim.dangerMs / 2200);
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = dangerRatio > 0 ? 1.8 : 1;
      ctx.strokeStyle =
        dangerRatio > 0
          ? `rgba(239, 68, 68, ${(0.45 + 0.55 * dangerRatio).toFixed(2)})`
          : sim.dark
            ? 'rgba(255, 255, 255, 0.14)'
            : 'rgba(24, 24, 27, 0.14)';
      ctx.beginPath();
      ctx.moveTo(0, DANGER_Y);
      ctx.lineTo(WIDTH, DANGER_Y);
      ctx.stroke();
      ctx.restore();

      // Aiming guide & preview orb
      if (!sim.gameOver) {
        const preview = ORBS[sim.currentTier];
        const aimX = Math.min(WIDTH - preview.radius - 6, Math.max(preview.radius + 6, sim.aimX));
        const ready = now - sim.lastDropAt >= 380;

        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = sim.dark ? 'rgba(96, 165, 250, 0.25)' : 'rgba(37, 99, 235, 0.22)';
        ctx.beginPath();
        ctx.moveTo(aimX, DROP_Y + preview.radius);
        ctx.lineTo(aimX, HEIGHT);
        ctx.stroke();
        ctx.restore();

        drawOrb(ctx, aimX, DROP_Y, 0, preview, ready ? 0.95 : 0.4);
      }

      // Dynamic orbs
      const allBodies = Matter.Composite.allBodies(engine.world) as OrbBody[];
      for (const body of allBodies) {
        if (body.isStatic || body.orbTier == null) continue;
        drawOrb(ctx, body.position.x, body.position.y, body.angle, ORBS[body.orbTier]);
      }

      // Merge burst sparks
      for (let i = sim.bursts.length - 1; i >= 0; i -= 1) {
        const b = sim.bursts[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.94;
        b.vy *= 0.94;
        b.life -= 0.04;
        if (b.life <= 0) {
          sim.bursts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = b.life;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * b.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      raf = window.requestAnimationFrame(step);
    }

    raf = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(raf);
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
      if (simState.engine === engine) simState.engine = null;
    };
  }, [recordScore, sessionKey, spawnOrbBody]);

  function updateAim(clientX: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * WIDTH;
    simRef.current.aimX = x;
  }

  const nextSpec = ORBS[nextTier];

  return (
    <GameStage
      title={t.arcadeSuikaTitle}
      tag={t.arcadeGenrePhysics}
      stats={[
        { label: t.arcadeScore, value: score, highlight: isNewBest },
        { label: t.arcadeBest, value: Math.max(best, score) },
      ]}
      hint={t.arcadeSuikaHint}
      onRestart={restart}
      controls={
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center', overflowX: 'auto', py: 0.25 }}>
            {ORBS.map((orb) => (
              <Box
                key={orb.tier}
                title={`${orb.tier + 1}`}
                sx={{
                  width: 14 + orb.tier * 1.4,
                  height: 14 + orb.tier * 1.4,
                  flexShrink: 0,
                  borderRadius: '50%',
                  bgcolor: orb.fill,
                  border: '1px solid rgba(255,255,255,0.35)',
                }}
              />
            ))}
          </Stack>
          <Stack
            direction="row"
            spacing={1}
            sx={{
              alignItems: 'center',
              flexShrink: 0,
              px: 1.25,
              py: 0.45,
              borderRadius: 999,
              border: 1,
              borderColor: 'divider',
              bgcolor: 'action.hover',
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
              {t.arcadeNext}
            </Typography>
            <Box
              sx={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                bgcolor: nextSpec.fill,
                color: '#fff',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.72rem',
                fontWeight: 700,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              {nextSpec.tier + 1}
            </Box>
          </Stack>
        </Stack>
      }
    >
      <Box
        onPointerMove={(event) => updateAim(event.clientX)}
        onPointerDown={(event) => {
          updateAim(event.clientX);
          if (event.pointerType === 'mouse') dropCurrentOrb();
        }}
        onPointerUp={(event) => {
          if (event.pointerType !== 'mouse') {
            updateAim(event.clientX);
            dropCurrentOrb();
          }
        }}
        sx={{
          position: 'relative',
          width: 'min(360px, 100%)',
          aspectRatio: `${WIDTH} / ${HEIGHT}`,
          borderRadius: 3,
          overflow: 'hidden',
          border: 1,
          borderColor: 'divider',
          cursor: gameOver ? 'default' : 'crosshair',
          touchAction: 'none',
          userSelect: 'none',
        }}
      >
        <Box component="canvas" ref={canvasRef} sx={{ display: 'block', width: '100%', height: '100%' }} />
        {gameOver ? (
          <Stack
            spacing={1.5}
            sx={{
              position: 'absolute',
              inset: 0,
              bgcolor: dark ? 'rgba(11, 12, 15, 0.78)' : 'rgba(255, 255, 255, 0.82)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              alignItems: 'center',
              justifyContent: 'center',
              p: 3,
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {t.arcadeGameOver}
            </Typography>
            {isNewBest ? (
              <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                {t.arcadeNewBest}
              </Typography>
            ) : null}
            <Button variant="contained" onClick={restart}>
              {t.arcadeRestart}
            </Button>
          </Stack>
        ) : null}
      </Box>
    </GameStage>
  );
}
