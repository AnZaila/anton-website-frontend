import { useEffect, useRef } from 'react';
import Box from '@mui/material/Box';

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseVx: number;
  baseVy: number;
  radius: number;
  alpha: number;
  tone: 0 | 1 | 2;
};

type Palette = {
  dots: readonly [string, string, string];
  link: string;
  cursorLink: string;
  cursorGlow: string;
  dotBoost: number;
  linkAlpha: number;
  cursorLinkAlpha: number;
};

const LIGHT_PALETTE: Palette = {
  dots: ['37, 99, 235', '99, 102, 241', '100, 116, 139'],
  link: '37, 99, 235',
  cursorLink: '37, 99, 235',
  cursorGlow: 'rgba(37, 99, 235, 0.075)',
  dotBoost: 0.72,
  linkAlpha: 0.16,
  cursorLinkAlpha: 0.34,
};

const DARK_PALETTE: Palette = {
  dots: ['96, 165, 250', '129, 140, 248', '148, 163, 184'],
  link: '96, 165, 250',
  cursorLink: '129, 140, 248',
  cursorGlow: 'rgba(96, 165, 250, 0.11)',
  dotBoost: 0.88,
  linkAlpha: 0.2,
  cursorLinkAlpha: 0.44,
};

const LINK_DIST = 128;
const CURSOR_RADIUS = 190;
const ORBIT_FLOOR = 34;

function createParticles(width: number, height: number): Particle[] {
  const count = Math.min(92, Math.max(32, Math.floor((width * height) / 16000)));
  const tones: (0 | 1 | 2)[] = [0, 0, 1, 2];
  return Array.from({ length: count }, (_, index) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.16 + Math.random() * 0.28;
    const baseVx = Math.cos(angle) * speed;
    const baseVy = Math.sin(angle) * speed;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: baseVx,
      vy: baseVy,
      baseVx,
      baseVy,
      radius: 1.15 + Math.random() * 1.45,
      alpha: 0.28 + Math.random() * 0.44,
      tone: tones[index % tones.length],
    };
  });
}

export function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = reduceQuery.matches;
    let dark = document.documentElement.classList.contains('dark');
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles = createParticles(width, height);
    let frame = 0;
    let hidden = document.hidden;

    const pointer = { x: -9999, y: -9999, active: false };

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

      const targetCount = Math.min(92, Math.max(32, Math.floor((width * height) / 16000)));
      if (Math.abs(particles.length - targetCount) > 12) {
        particles = createParticles(width, height);
      } else {
        for (const p of particles) {
          if (p.x > width) p.x = Math.random() * width;
          if (p.y > height) p.y = Math.random() * height;
        }
      }
      if (reduced) drawFrame(false);
    }

    function drawFrame(stepPhysics: boolean) {
      if (!ctx) return;
      const palette = dark ? DARK_PALETTE : LIGHT_PALETTE;
      ctx.clearRect(0, 0, width, height);

      // Soft ambient halo following active cursor
      if (pointer.active) {
        const glow = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          CURSOR_RADIUS * 0.9,
        );
        glow.addColorStop(0, palette.cursorGlow);
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, CURSOR_RADIUS * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      if (stepPhysics) {
        for (const p of particles) {
          if (pointer.active) {
            const dx = pointer.x - p.x;
            const dy = pointer.y - p.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 0.01 && distSq < CURSOR_RADIUS * CURSOR_RADIUS) {
              const dist = Math.sqrt(distSq);
              const pull = (1 - dist / CURSOR_RADIUS) * 0.075;
              if (dist > ORBIT_FLOOR) {
                // Smooth magnetic attraction toward cursor
                p.vx += (dx / dist) * pull;
                p.vy += (dy / dist) * pull;
              } else {
                // Soft cushion near cursor so particles orbit instead of collapsing into a single dot
                const push = (1 - dist / ORBIT_FLOOR) * 0.09;
                p.vx -= (dx / dist) * push;
                p.vy -= (dy / dist) * push;
              }
            }
          }

          // Gentle relaxation back toward organic base drift
          p.vx += (p.baseVx - p.vx) * 0.025;
          p.vy += (p.baseVy - p.vy) * 0.025;

          // Clamp max speed for silkiness
          const speedSq = p.vx * p.vx + p.vy * p.vy;
          if (speedSq > 9) {
            const scale = 3 / Math.sqrt(speedSq);
            p.vx *= scale;
            p.vy *= scale;
          }

          p.x += p.vx;
          p.y += p.vy;

          // Seamless edge wrap with margin
          const margin = 24;
          if (p.x < -margin) p.x = width + margin;
          else if (p.x > width + margin) p.x = -margin;
          if (p.y < -margin) p.y = height + margin;
          else if (p.y > height + margin) p.y = -margin;
        }
      }

      // Draw inter-particle constellation links
      ctx.lineWidth = 0.85;
      for (let i = 0; i < particles.length; i += 1) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j += 1) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < LINK_DIST * LINK_DIST) {
            const ratio = 1 - Math.sqrt(distSq) / LINK_DIST;
            ctx.strokeStyle = `rgba(${palette.link}, ${(ratio * palette.linkAlpha).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw particles and magnetic cursor tethers
      for (const p of particles) {
        let boost = 0;
        if (pointer.active) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < CURSOR_RADIUS * CURSOR_RADIUS) {
            const ratio = 1 - Math.sqrt(distSq) / CURSOR_RADIUS;
            boost = ratio;
            ctx.lineWidth = 0.95;
            ctx.strokeStyle = `rgba(${palette.cursorLink}, ${(ratio * palette.cursorLinkAlpha).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }

        const dotAlpha = Math.min(1, (p.alpha + boost * 0.45) * palette.dotBoost);
        const dotRadius = p.radius + boost * 0.75;
        ctx.fillStyle = `rgba(${palette.dots[p.tone]}, ${dotAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, dotRadius, 0, Math.PI * 2);
        ctx.fill();
      }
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
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    function onPointerDown(event: PointerEvent) {
      if (reduced || event.pointerType === 'touch') return;
      const cx = event.clientX;
      const cy = event.clientY;
      const rippleRadius = CURSOR_RADIUS * 1.15;
      for (const p of particles) {
        const dx = p.x - cx;
        const dy = p.y - cy;
        const distSq = dx * dx + dy * dy;
        if (distSq > 0.01 && distSq < rippleRadius * rippleRadius) {
          const dist = Math.sqrt(distSq);
          const impulse = (1 - dist / rippleRadius) * 2.4;
          p.vx += (dx / dist) * impulse;
          p.vy += (dy / dist) * impulse;
        }
      }
    }

    function onVisibilityChange() {
      hidden = document.hidden;
      if (hidden) window.cancelAnimationFrame(frame);
      else start();
    }

    function onReduceChange(event: MediaQueryListEvent) {
      reduced = event.matches;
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
  }, []);

  return (
    <Box
      component="canvas"
      ref={canvasRef}
      aria-hidden="true"
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
}
