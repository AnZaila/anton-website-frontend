import { useEffect, useRef } from 'react';
import Box from '@mui/material/Box';

import type { BackgroundProps } from './types';

type Ripple = {
  x: number;
  y: number;
  radius: number;
  alpha: number;
};

const SPACING = 30;
const INTERACT_RADIUS = 165;
const MAX_PUSH = 7;

export default function DotGridBg({ cursorGlow, reducedMotion }: BackgroundProps) {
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
    let frame = 0;
    let hidden = document.hidden;

    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
    const ripples: Ripple[] = [];

    function drawFrame(animate: boolean) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      if (animate && pointer.active) {
        pointer.x += (pointer.tx - pointer.x) * 0.22;
        pointer.y += (pointer.ty - pointer.y) * 0.22;
      }

      if (pointer.active && glowRef.current && !reduced) {
        const glow = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          INTERACT_RADIUS * 1.15,
        );
        glow.addColorStop(0, dark ? 'rgba(96, 165, 250, 0.11)' : 'rgba(37, 99, 235, 0.07)');
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, INTERACT_RADIUS * 1.15, 0, Math.PI * 2);
        ctx.fill();
      }

      if (animate) {
        for (let i = ripples.length - 1; i >= 0; i -= 1) {
          ripples[i].radius += 5.5;
          ripples[i].alpha *= 0.945;
          if (ripples[i].alpha < 0.02 || ripples[i].radius > 340) {
            ripples.splice(i, 1);
          }
        }
      }

      const baseColor = dark ? '161, 161, 170' : '113, 113, 122';
      const accentColor = dark ? '96, 165, 250' : '37, 99, 235';
      const baseAlpha = dark ? 0.18 : 0.2;

      const offsetX = (width % SPACING) / 2;
      const offsetY = (height % SPACING) / 2;

      for (let gx = offsetX; gx <= width; gx += SPACING) {
        for (let gy = offsetY; gy <= height; gy += SPACING) {
          let x = gx;
          let y = gy;
          let energy = 0;

          if (!reduced && pointer.active) {
            const dx = gx - pointer.x;
            const dy = gy - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < INTERACT_RADIUS * INTERACT_RADIUS) {
              const dist = Math.sqrt(distSq);
              const t = 1 - dist / INTERACT_RADIUS;
              const smooth = t * t * (3 - 2 * t);
              energy = Math.max(energy, smooth);
              if (dist > 0.01) {
                const push = Math.sin(smooth * Math.PI) * MAX_PUSH;
                x += (dx / dist) * push;
                y += (dy / dist) * push;
              }
            }
          }

          if (!reduced && ripples.length > 0) {
            for (const ripple of ripples) {
              const dx = gx - ripple.x;
              const dy = gy - ripple.y;
              const dist = Math.hypot(dx, dy);
              const band = Math.abs(dist - ripple.radius);
              if (band < 28) {
                const wave = (1 - band / 28) * ripple.alpha;
                energy = Math.max(energy, wave);
                if (dist > 0.01) {
                  x += (dx / dist) * wave * 5;
                  y += (dy / dist) * wave * 5;
                }
              }
            }
          }

          const radius = 1.15 + energy * 1.65;
          if (energy > 0.04) {
            const alpha = Math.min(0.88, baseAlpha + energy * (dark ? 0.72 : 0.65));
            ctx.fillStyle = `rgba(${accentColor}, ${alpha.toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(${baseColor}, ${baseAlpha})`;
          }

          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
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
      drawFrame(false);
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
      if (!pointer.active) {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
      }
      pointer.tx = event.clientX;
      pointer.ty = event.clientY;
      pointer.active = true;
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    function onPointerDown(event: PointerEvent) {
      if (reduced || event.pointerType === 'touch') return;
      ripples.push({ x: event.clientX, y: event.clientY, radius: 6, alpha: 0.9 });
      if (ripples.length > 4) ripples.shift();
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
