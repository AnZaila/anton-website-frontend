import { useEffect, useRef } from 'react';
import Box from '@mui/material/Box';

import { useWeather } from '../../hooks/useWeather';
import { computeSkyPhase, weatherKind, type SkyPhase, type WeatherKind } from '../../utils/weather';
import type { BackgroundProps } from './types';

type CloudPuff = {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  alpha: number;
  depth: number;
};

type RainDrop = {
  x: number;
  y: number;
  len: number;
  vx: number;
  vy: number;
  alpha: number;
};

type SnowFlake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
  sway: number;
  alpha: number;
};

type Star = {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
};

type SunMote = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
};

const TARGET_FPS = 30;
const FRAME_MS = 1000 / TARGET_FPS;

function createClouds(width: number, height: number, count: number, isFog: boolean): CloudPuff[] {
  return Array.from({ length: count }, (_, i) => ({
    x: (width / Math.max(1, count)) * i + (Math.random() - 0.5) * 140,
    y: isFog
      ? height * (0.2 + (i / Math.max(1, count)) * 0.65)
      : height * (0.06 + Math.random() * 0.38),
    w: isFog ? 320 + Math.random() * 260 : 170 + Math.random() * 210,
    h: isFog ? 70 + Math.random() * 55 : 54 + Math.random() * 52,
    speed: isFog ? 0.24 + Math.random() * 0.26 : 0.32 + Math.random() * 0.52,
    alpha: isFog ? 0.14 + Math.random() * 0.1 : 0.2 + Math.random() * 0.22,
    depth: 0.4 + Math.random() * 0.8,
  }));
}

function createRain(width: number, height: number, count: number, heavy: boolean): RainDrop[] {
  return Array.from({ length: count }, () => ({
    x: Math.random() * (width + 120) - 60,
    y: Math.random() * height,
    len: heavy ? 18 + Math.random() * 14 : 11 + Math.random() * 9,
    vx: heavy ? -3.4 : -1.6,
    vy: heavy ? 17 + Math.random() * 8 : 10 + Math.random() * 5,
    alpha: heavy ? 0.24 + Math.random() * 0.26 : 0.16 + Math.random() * 0.18,
  }));
}

function createSnow(width: number, height: number, count: number): SnowFlake[] {
  return Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 1.5 + Math.random() * 2.5,
    vy: 1.0 + Math.random() * 1.7,
    phase: Math.random() * Math.PI * 2,
    sway: 0.65 + Math.random() * 1.1,
    alpha: 0.35 + Math.random() * 0.45,
  }));
}

function createStars(width: number, height: number): Star[] {
  return Array.from({ length: 52 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height * 0.65,
    r: 0.7 + Math.random() * 1.2,
    phase: Math.random() * Math.PI * 2,
    speed: 0.028 + Math.random() * 0.045,
  }));
}

function createMotes(width: number, height: number): SunMote[] {
  return Array.from({ length: 22 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height * 0.78,
    r: 1.1 + Math.random() * 1.5,
    vx: (Math.random() - 0.5) * 0.4,
    vy: -0.12 - Math.random() * 0.28,
    phase: Math.random() * Math.PI * 2,
  }));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

// Offscreen sprite cache: avoids allocating dozens of radial gradients every frame
function makeRadialSprite(size: number, rgb: string, midStop = 0.55): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return off;
  const half = size / 2;
  const grad = octx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, `rgba(${rgb}, 1)`);
  grad.addColorStop(midStop, `rgba(${rgb}, 0.4)`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  return off;
}

export default function WeatherSkyBg({ cursorGlow, reducedMotion }: BackgroundProps) {
  const { query } = useWeather();
  const kind: WeatherKind = query.data ? weatherKind(query.data.code) : 'clear';
  const sunrise = query.data?.sunrise;
  const sunset = query.data?.sunset;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const configRef = useRef({ kind, sunrise, sunset, cursorGlow });

  useEffect(() => {
    configRef.current = { kind, sunrise, sunset, cursorGlow };
  }, [kind, sunrise, sunset, cursorGlow]);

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
    let frame = 0;
    let lastDrawnAt = 0;
    let hidden = document.hidden;

    const spriteCache = new Map<string, HTMLCanvasElement>();
    function getSprite(rgb: string, size: number, midStop = 0.55): HTMLCanvasElement {
      const key = `${rgb}|${size}|${midStop}`;
      let sprite = spriteCache.get(key);
      if (!sprite) {
        sprite = makeRadialSprite(size, rgb, midStop);
        spriteCache.set(key, sprite);
      }
      return sprite;
    }

    let activeKind: WeatherKind = configRef.current.kind;
    let clouds: CloudPuff[] = [];
    let rain: RainDrop[] = [];
    let snow: SnowFlake[] = [];
    let stars = createStars(width, height);
    let motes = createMotes(width, height);

    let lightningAlpha = 0;
    let nextLightningAt = performance.now() + 7000 + Math.random() * 7000;

    const pointer = { x: -9999, y: -9999, active: false };
    const parallax = { x: 0, y: 0, tx: 0, ty: 0 };

    function rebuildParticles(targetKind: WeatherKind) {
      activeKind = targetKind;
      const isFog = targetKind === 'fog';
      const cloudCount =
        targetKind === 'partly'
          ? 4
          : targetKind === 'cloudy'
            ? 6
            : targetKind === 'overcast' || targetKind === 'rain' || targetKind === 'storm'
              ? 8
              : isFog
                ? 5
                : targetKind === 'drizzle' || targetKind === 'snow'
                  ? 5
                  : 0;
      clouds = cloudCount > 0 ? createClouds(width, height, cloudCount, isFog) : [];

      const rainCount =
        targetKind === 'storm' ? 115 : targetKind === 'rain' ? 80 : targetKind === 'drizzle' ? 38 : 0;
      rain = rainCount > 0 ? createRain(width, height, rainCount, targetKind !== 'drizzle') : [];

      snow = targetKind === 'snow' ? createSnow(width, height, 56) : [];
    }

    function drawSkyAtmosphere(phase: SkyPhase, weather: WeatherKind) {
      if (!ctx) return;
      const overcastFactor =
        weather === 'overcast' || weather === 'rain' || weather === 'storm' || weather === 'fog'
          ? 0.72
          : weather === 'cloudy' || weather === 'drizzle' || weather === 'snow'
            ? 0.42
            : 0;

      const grad = ctx.createLinearGradient(0, 0, 0, height);
      if (phase.isDay) {
        const w = phase.warmth;
        if (dark) {
          const topR = Math.round(lerp(28, 72, w) * (1 - overcastFactor * 0.4));
          const topG = Math.round(lerp(58, 52, w) * (1 - overcastFactor * 0.35));
          const topB = Math.round(lerp(138, 96, w) * (1 - overcastFactor * 0.25));
          const botR = Math.round(lerp(30, 180, w) * (1 - overcastFactor * 0.5));
          const botG = Math.round(lerp(41, 83, w) * (1 - overcastFactor * 0.45));
          const botB = Math.round(lerp(59, 45, w) * (1 - overcastFactor * 0.3));
          grad.addColorStop(0, `rgba(${topR}, ${topG}, ${topB}, 0.24)`);
          grad.addColorStop(0.55, `rgba(${botR}, ${botG}, ${botB}, 0.08)`);
          grad.addColorStop(1, 'transparent');
        } else {
          const topR = Math.round(lerp(56, 245, w * 0.75) * (1 - overcastFactor * 0.2) + overcastFactor * 30);
          const topG = Math.round(lerp(168, 158, w * 0.75) * (1 - overcastFactor * 0.15) + overcastFactor * 26);
          const topB = Math.round(lerp(248, 128, w * 0.75) * (1 - overcastFactor * 0.25) + overcastFactor * 40);
          const midR = Math.round(lerp(147, 251, w));
          const midG = Math.round(lerp(197, 146, w));
          const midB = Math.round(lerp(253, 90, w));
          grad.addColorStop(0, `rgba(${topR}, ${topG}, ${topB}, ${(0.2 - overcastFactor * 0.05).toFixed(3)})`);
          grad.addColorStop(0.48, `rgba(${midR}, ${midG}, ${midB}, ${(0.08 + w * 0.08).toFixed(3)})`);
          grad.addColorStop(1, 'transparent');
        }
      } else if (dark) {
        grad.addColorStop(0, 'rgba(30, 41, 82, 0.38)');
        grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.14)');
        grad.addColorStop(1, 'transparent');
      } else {
        grad.addColorStop(0, 'rgba(49, 64, 128, 0.14)');
        grad.addColorStop(0.45, 'rgba(99, 102, 241, 0.05)');
        grad.addColorStop(1, 'transparent');
      }

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    function drawSun(nowMs: number, phase: SkyPhase, weather: WeatherKind) {
      if (!ctx) return;
      const veil =
        weather === 'overcast' || weather === 'storm'
          ? 0.22
          : weather === 'rain' || weather === 'fog' || weather === 'snow'
            ? 0.32
            : weather === 'cloudy' || weather === 'drizzle'
              ? 0.52
              : weather === 'partly'
                ? 0.82
                : 1;

      const sx = width * (0.1 + 0.8 * phase.progress) + parallax.x * 0.65;
      const sy = height * (0.42 - 0.31 * phase.elevation) + parallax.y * 0.65;

      const w = phase.warmth;
      const coreR = 255;
      const coreG = Math.round(lerp(244, 184, w));
      const coreB = Math.round(lerp(196, 108, w));
      const glowR = 255;
      const glowG = Math.round(lerp(212, 134, w));
      const glowB = Math.round(lerp(112, 74, w));

      // Ambient solar wash
      const washRadius = Math.max(width, height) * 0.68;
      const wash = ctx.createRadialGradient(sx, sy, 0, sx, sy, washRadius);
      wash.addColorStop(0, `rgba(${glowR}, ${glowG}, ${glowB}, ${(0.24 * veil).toFixed(3)})`);
      wash.addColorStop(0.28, `rgba(${glowR}, ${glowG}, ${glowB}, ${(0.11 * veil).toFixed(3)})`);
      wash.addColorStop(0.65, `rgba(${glowR}, ${glowG}, ${glowB}, ${(0.03 * veil).toFixed(3)})`);
      wash.addColorStop(1, 'transparent');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);

      // Gentle rotating solar rays on clear / partly cloudy days
      if (veil >= 0.75) {
        ctx.save();
        ctx.translate(sx, sy);
        const angleBase = reduced ? 0.35 : nowMs * 0.000045;
        const rayCount = 10;
        const rayLen = Math.min(width, height) * 0.44;
        const rayGrad = ctx.createRadialGradient(0, 0, 22, 0, 0, rayLen);
        rayGrad.addColorStop(0, `rgba(${coreR}, ${coreG}, ${coreB}, ${(0.11 * veil).toFixed(3)})`);
        rayGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = rayGrad;
        for (let i = 0; i < rayCount; i += 1) {
          const a = angleBase + (i * Math.PI * 2) / rayCount;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, rayLen, a - 0.075, a + 0.075);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Corona & sun disc
      const discRadius = Math.min(width, height) < 600 ? 22 : 28;
      const corona = ctx.createRadialGradient(sx, sy, discRadius * 0.3, sx, sy, discRadius * 3.8);
      corona.addColorStop(0, `rgba(${coreR}, ${coreG}, ${coreB}, ${(0.88 * veil).toFixed(3)})`);
      corona.addColorStop(0.32, `rgba(${glowR}, ${glowG}, ${glowB}, ${(0.38 * veil).toFixed(3)})`);
      corona.addColorStop(1, 'transparent');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(sx, sy, discRadius * 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(${coreR}, ${coreG}, ${coreB}, ${(0.92 * veil).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, discRadius * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawNightSky(phase: SkyPhase, weather: WeatherKind, animate: boolean) {
      if (!ctx) return;
      const clarity =
        weather === 'overcast' || weather === 'storm' || weather === 'rain' || weather === 'fog'
          ? 0.2
          : weather === 'cloudy' || weather === 'drizzle' || weather === 'snow'
            ? 0.48
            : weather === 'partly'
              ? 0.78
              : 1;

      // Twinkling stars
      const starBoost = dark ? 1 : 0.45;
      for (const star of stars) {
        if (animate) star.phase += star.speed;
        const twinkle = 0.35 + 0.65 * Math.sin(star.phase);
        const alpha = twinkle * clarity * starBoost * 0.75;
        if (alpha < 0.03) continue;
        ctx.fillStyle = dark
          ? `rgba(226, 232, 240, ${alpha.toFixed(3)})`
          : `rgba(79, 70, 229, ${(alpha * 0.75).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(star.x + parallax.x * 0.25, star.y + parallax.y * 0.25, star.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Moon along its night arc
      const mx = width * (0.12 + 0.76 * phase.progress) + parallax.x * 0.65;
      const my = height * (0.38 - 0.25 * phase.elevation) + parallax.y * 0.65;
      const moonR = Math.min(width, height) < 600 ? 18 : 22;

      const halo = ctx.createRadialGradient(mx, my, moonR * 0.2, mx, my, moonR * 5.2);
      halo.addColorStop(0, `rgba(191, 219, 254, ${(0.36 * clarity).toFixed(3)})`);
      halo.addColorStop(0.38, `rgba(129, 140, 248, ${(0.13 * clarity).toFixed(3)})`);
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, moonR * 5.2, 0, Math.PI * 2);
      ctx.fill();

      // Crescent moon silhouette
      ctx.save();
      ctx.beginPath();
      ctx.arc(mx, my, moonR, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = `rgba(241, 245, 249, ${(0.9 * clarity).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, moonR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(mx + moonR * 0.44, my - moonR * 0.22, moonR * 0.86, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawClouds(phase: SkyPhase, weather: WeatherKind, animate: boolean) {
      if (!ctx || clouds.length === 0) return;
      const gloomy = weather === 'overcast' || weather === 'rain' || weather === 'storm';

      let rgb: string;
      if (dark) {
        rgb = gloomy ? '71, 85, 105' : phase.isDay && phase.warmth > 0.3 ? '180, 130, 120' : '148, 163, 184';
      } else {
        rgb = gloomy ? '100, 116, 139' : phase.isDay && phase.warmth > 0.3 ? '253, 186, 116' : '148, 163, 184';
      }
      const puffSprite = getSprite(rgb, 96, 0.55);

      ctx.save();
      for (const c of clouds) {
        if (animate) {
          c.x += c.speed;
          if (c.x - c.w > width + 80) c.x = -c.w - 40;
        }
        const cx = c.x + parallax.x * c.depth;
        const cy = c.y + parallax.y * c.depth;
        ctx.globalAlpha = c.alpha * (dark ? 0.55 : 0.48);

        const puffs: [number, number, number][] = [
          [0, 0, c.w * 0.46],
          [-c.w * 0.24, c.h * 0.14, c.w * 0.34],
          [c.w * 0.24, c.h * 0.12, c.w * 0.36],
        ];
        for (const [ox, oy, rad] of puffs) {
          ctx.drawImage(puffSprite, cx + ox - rad, cy + oy - rad, rad * 2, rad * 2);
        }
      }
      ctx.restore();
    }

    function drawWeatherParticles(nowMs: number, phase: SkyPhase, weather: WeatherKind, animate: boolean) {
      if (!ctx) return;

      // Clear daytime drifting sun motes
      if (phase.isDay && (weather === 'clear' || weather === 'partly')) {
        for (const m of motes) {
          if (animate) {
            m.phase += 0.036;
            m.x += m.vx + Math.sin(m.phase) * 0.2;
            m.y += m.vy;
            if (m.y < -16) {
              m.y = height * 0.8 + 16;
              m.x = Math.random() * width;
            }
            if (m.x < -16) m.x = width + 16;
            else if (m.x > width + 16) m.x = -16;
          }
          const pulse = 0.3 + 0.7 * Math.sin(m.phase);
          ctx.fillStyle = `rgba(251, 191, 36, ${(pulse * (dark ? 0.38 : 0.3)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Rain / drizzle / storm streaks
      if (rain.length > 0) {
        const rainRgb = dark ? '147, 197, 253' : '59, 130, 246';
        ctx.lineWidth = weather === 'drizzle' ? 0.9 : 1.15;
        ctx.lineCap = 'round';
        for (const drop of rain) {
          if (animate) {
            let pushX = 0;
            if (pointer.active && configRef.current.cursorGlow) {
              const dx = drop.x - pointer.x;
              const dy = drop.y - pointer.y;
              const distSq = dx * dx + dy * dy;
              if (distSq > 1 && distSq < 110 * 110) {
                pushX = (dx / Math.sqrt(distSq)) * 3.8;
              }
            }
            drop.x += drop.vx + pushX;
            drop.y += drop.vy;
            if (drop.y > height + 20) {
              drop.y = -20 - Math.random() * 40;
              drop.x = Math.random() * (width + 120) - 60;
            }
          }
          ctx.strokeStyle = `rgba(${rainRgb}, ${drop.alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(drop.x, drop.y);
          ctx.lineTo(drop.x + drop.vx * 0.8, drop.y + drop.len);
          ctx.stroke();
        }
      }

      // Subtle distant storm sheet-lightning
      if (weather === 'storm' && animate) {
        if (nowMs >= nextLightningAt) {
          lightningAlpha = dark ? 0.14 : 0.11;
          nextLightningAt = nowMs + 8500 + Math.random() * 8500;
        }
        if (lightningAlpha > 0.005) {
          ctx.fillStyle = `rgba(224, 242, 254, ${lightningAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, width, height);
          lightningAlpha *= 0.8;
        }
      }

      // Snowflakes drawn via cached radial sprite
      if (snow.length > 0) {
        const snowSprite = getSprite(dark ? '226, 232, 240' : '96, 165, 250', 24, 0.45);
        ctx.save();
        for (const flake of snow) {
          if (animate) {
            flake.phase += 0.04;
            let driftX = Math.sin(flake.phase) * flake.sway;
            if (pointer.active && configRef.current.cursorGlow) {
              const dx = flake.x - pointer.x;
              const dy = flake.y - pointer.y;
              const distSq = dx * dx + dy * dy;
              if (distSq > 1 && distSq < 130 * 130) {
                driftX += (dx / Math.sqrt(distSq)) * 2.2;
              }
            }
            flake.x += driftX;
            flake.y += flake.vy;
            if (flake.y > height + 12) {
              flake.y = -12;
              flake.x = Math.random() * width;
            }
            if (flake.x < -12) flake.x = width + 12;
            else if (flake.x > width + 12) flake.x = -12;
          }
          const rad = flake.r * 2.2;
          ctx.globalAlpha = flake.alpha;
          ctx.drawImage(snowSprite, flake.x - rad, flake.y - rad, rad * 2, rad * 2);
        }
        ctx.restore();
      }
    }

    function drawFrame(nowMs: number, animate: boolean) {
      if (!ctx) return;
      const cfg = configRef.current;
      if (cfg.kind !== activeKind) rebuildParticles(cfg.kind);

      if (animate) {
        parallax.x += (parallax.tx - parallax.x) * 0.08;
        parallax.y += (parallax.ty - parallax.y) * 0.08;
      }

      const phase = computeSkyPhase(new Date(), cfg.sunrise, cfg.sunset);
      ctx.clearRect(0, 0, width, height);

      drawSkyAtmosphere(phase, cfg.kind);
      if (phase.isDay) drawSun(nowMs, phase, cfg.kind);
      else drawNightSky(phase, cfg.kind, animate);
      drawClouds(phase, cfg.kind, animate);
      drawWeatherParticles(nowMs, phase, cfg.kind, animate);
    }

    function resize() {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      // 1x DPR for soft ambient sky gradients cuts GPU pixel fill by 75% on HiDPI displays
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      stars = createStars(width, height);
      motes = createMotes(width, height);
      rebuildParticles(configRef.current.kind);
      drawFrame(performance.now(), false);
    }

    function loop(nowMs: number) {
      if (hidden || reduced) return;
      if (nowMs - lastDrawnAt >= FRAME_MS) {
        lastDrawnAt = nowMs;
        drawFrame(nowMs, true);
      }
      frame = window.requestAnimationFrame(loop);
    }

    function start() {
      window.cancelAnimationFrame(frame);
      if (reduced) {
        drawFrame(performance.now(), false);
        return;
      }
      if (!hidden) {
        lastDrawnAt = 0;
        frame = window.requestAnimationFrame(loop);
      }
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
      if (configRef.current.cursorGlow) {
        parallax.tx = (event.clientX / width - 0.5) * -22;
        parallax.ty = (event.clientY / height - 0.5) * -16;
      }
    }

    function onPointerLeave() {
      pointer.active = false;
      parallax.tx = 0;
      parallax.ty = 0;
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
        if (reduced) drawFrame(performance.now(), false);
      }
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    resize();
    start();

    const minuteTimer = window.setInterval(() => {
      if (reduced && !hidden) drawFrame(performance.now(), false);
    }, 60_000);

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('blur', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    reduceQuery.addEventListener('change', onReduceChange);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(minuteTimer);
      themeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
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
