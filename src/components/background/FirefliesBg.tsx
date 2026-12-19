import { useEffect, useRef } from 'react';
import Box from '@mui/material/Box';

import type { BackgroundProps } from './types';

type Firefly = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  speed: number;
  depth: number;
  tone: 0 | 1 | 2;
  life?: number;
};

const LIGHT_TONES: readonly [string, string, string] = [
  '37, 99, 235',
  '99, 102, 241',
  '217, 119, 6',
];

const DARK_TONES: readonly [string, string, string] = [
  '96, 165, 250',
  '165, 180, 252',
  '251, 191, 36',
];

function createFireflies(width: number, height: number): Firefly[] {
  const count = Math.min(48, Math.max(20, Math.floor((width * height) / 34000)));
  const tones: (0 | 1 | 2)[] = [0, 1, 0, 2];
  return Array.from({ length: count }, (_, index) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.28,
    vy: -0.12 - Math.random() * 0.24,
    radius: 1.6 + Math.random() * 2.1,
    phase: Math.random() * Math.PI * 2,
    speed: 0.012 + Math.random() * 0.018,
    depth: 0.4 + Math.random() * 0.9,
    tone: tones[index % tones.length],
  }));
}

export default function FirefliesBg({ cursorGlow, reducedMotion }: BackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef(cursorGlow);

  useEffect(() => {
    glowRef.current = cursorGlow;
  }, [cursorGlow]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = reducedMotion || reduceQuery.matches;
    let dark = document.documentElement.classList.contains('dark');
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flies = createFireflies(width, height);
    const bursts: Firefly[] = [];
    let frame = 0;
    let hidden = document.hidden;

    const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
    const pointer = { x: -9999, y: -9999, active: false };

    function drawFly(fly: Firefly, tones: readonly [string, string, string], alphaScale: number) {
      if (!ctx) return;
      const pulse = 0.45 + 0.55 * Math.sin(fly.phase);
      const baseAlpha = (dark ? 0.72 : 0.56) * pulse * alphaScale;
      const drawX = fly.x + parallax.x * fly.depth;
      const drawY = fly.y + parallax.y * fly.depth;
      const haloRadius = fly.radius * (dark ? 6.2 : 5);
      const rgb = tones[fly.tone];

      const halo = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, haloRadius);
      halo.addColorStop(0, `rgba(${rgb}, ${(baseAlpha * 0.55).toFixed(3)})`);
      halo.addColorStop(0.45, `rgba(${rgb}, ${(baseAlpha * 0.16).toFixed(3)})`);
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(drawX, drawY, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, baseAlpha * 1.25).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(drawX, drawY, fly.radius * (0.75 + pulse * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }

    function drawFrame(stepPhysics: boolean) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const tones = dark ? DARK_TONES : LIGHT_TONES;

      if (stepPhysics) {
        parallax.x += (parallax.tx - parallax.x) * 0.04;
        parallax.y += (parallax.ty - parallax.y) * 0.04;
      }

      if (pointer.active && glowRef.current && !reduced) {
        const glow = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 170);
        glow.addColorStop(0, dark ? 'rgba(165, 180, 252, 0.09)' : 'rgba(99, 102, 241, 0.06)');
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 170, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const fly of flies) {
        if (stepPhysics) {
          fly.phase += fly.speed;
          fly.x += fly.vx + Math.sin(fly.phase * 0.6) * 0.16;
          fly.y += fly.vy;

          const pad = 28;
          if (fly.y < -pad) {
            fly.y = height + pad;
            fly.x = Math.random() * width;
          }
          if (fly.x < -pad) fly.x = width + pad;
          else if (fly.x > width + pad) fly.x = -pad;
        }
        drawFly(fly, tones, 1);
      }

      for (let i = bursts.length - 1; i >= 0; i -= 1) {
        const spark = bursts[i];
        if (stepPhysics) {
          spark.phase += spark.speed * 2;
          spark.x += spark.vx;
          spark.y += spark.vy;
          spark.vx *= 0.965;
          spark.vy = spark.vy * 0.965 - 0.015;
          spark.life = (spark.life ?? 1) - 0.022;
        }
        const life = spark.life ?? 0;
        if (life <= 0) {
          bursts.splice(i, 1);
          continue;
        }
        drawFly(spark, tones, life);
      }
    }

    function resize() {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(48, Math.max(20, Math.floor((width * height) / 34000)));
      if (Math.abs(flies.length - targetCount) > 8) {
        flies = createFireflies(width, height);
      }
      if (reduced) drawFrame(false);
    }

    function loop() {
      if (hidden || reduced) return;
      drawFrame(true);
      frame = window.requestAnimationFrame(loop);
    }

    function start() {
      window.cancelAnimationFrame(frame);
      if (reduced) {
        drawFrame(false);
        return;
      }
      if (!hidden) frame = window.requestAnimationFrame(loop);
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
      parallax.tx = (event.clientX / width - 0.5) * -28;
      parallax.ty = (event.clientY / height - 0.5) * -22;
    }

    function onPointerLeave() {
      pointer.active = false;
      parallax.tx = 0;
      parallax.ty = 0;
    }

    function onPointerDown(event: PointerEvent) {
      if (reduced || event.pointerType === 'touch') return;
      const tones: (0 | 1 | 2)[] = [0, 1, 2];
      for (let i = 0; i < 8; i += 1) {
        const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;
        const speed = 0.7 + Math.random() * 1.4;
        bursts.push({
          x: event.clientX,
          y: event.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 1.3 + Math.random() * 1.2,
          phase: Math.PI / 2,
          speed: 0.03,
          depth: 0,
          tone: tones[i % tones.length],
          life: 1,
        });
      }
      if (bursts.length > 32) bursts.splice(0, bursts.length - 32);
    }

    function onVisibilityChange() {
      hidden = document.hidden;
      if (hidden) window.cancelAnimationFrame(frame);
      else start();
    }

    function onReduceChange(event: MediaQueryListEvent) {
      reduced = reducedMotion || event.matches;
      start();
    }

    const themeObserver = new MutationObserver(() => {
      const nextDark = document.documentElement.classList.contains('dark');
      if (nextDark !== dark) {
        dark = nextDark;
        if (reduced) drawFrame(false);
      }
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    resize();
    start();

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('blur', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    reduceQuery.addEventListener('change', onReduceChange);

    return () => {
      window.cancelAnimationFrame(frame);
      themeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reduceQuery.removeEventListener('change', onReduceChange);
    };
  }, [reducedMotion]);

  return (
    <Box
      component="canvas"
      ref={canvasRef}
      aria-hidden="true"
      sx={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}
    />
  );
}
