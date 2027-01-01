import * as THREE from 'three';

import type { OutfitId } from '../data/config';

const cache = new Map<string, THREE.CanvasTexture>();

function makeTexture(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  opts: { repeat?: [number, number]; srgb?: boolean } = {},
): THREE.CanvasTexture {
  const existing = cache.get(key);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (opts.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

/** Sun-weathered urban asphalt (natural sunlit grey-slate, crisp aggregate & cracks). */
export function getAsphaltTexture(): THREE.CanvasTexture {
  return makeTexture(
    'asphalt-v2',
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#4A5260';
      ctx.fillRect(0, 0, w, h);

      // Subtle pavement expansion joints
      ctx.strokeStyle = 'rgba(28, 33, 42, 0.32)';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      let seed = 918273;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      // Mineral aggregate gravel noise
      for (let i = 0; i < 6000; i += 1) {
        const x = rand() * w;
        const y = rand() * h;
        const sz = 1 + rand() * 2.2;
        ctx.fillStyle =
          rand() < 0.45
            ? 'rgba(255,255,255,0.085)'
            : rand() < 0.8
              ? 'rgba(20,25,35,0.16)'
              : 'rgba(180,165,140,0.08)';
        ctx.fillRect(x, y, sz, sz);
      }

      // Dusty tire & weathering blotches
      for (let p = 0; p < 14; p += 1) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 24 + rand() * 64;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, p % 2 === 0 ? 'rgba(30, 35, 44, 0.2)' : 'rgba(198, 185, 162, 0.11)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Asphalt stress cracks
      ctx.strokeStyle = 'rgba(22, 26, 34, 0.5)';
      ctx.lineWidth = 1.6;
      for (let c = 0; c < 6; c += 1) {
        let cx = rand() * w;
        let cy = rand() * h;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        for (let s = 0; s < 7; s += 1) {
          cx += (rand() - 0.5) * 44;
          cy += (rand() - 0.5) * 44;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
    },
    { repeat: [24, 24] },
  );
}

/** Matching grayscale bump map for subtle sunlit asphalt grain relief. */
export function getAsphaltBumpTexture(): THREE.CanvasTexture {
  return makeTexture(
    'asphalt-bump-v1',
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      let seed = 44221;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < 3200; i += 1) {
        const v = Math.floor(90 + rand() * 85);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rand() * w, rand() * h, 2, 2);
      }
    },
    { repeat: [24, 24], srgb: false },
  );
}

/** Natural weathered urban park grass texture with varied olive-emerald blades & earth flecks. */
export function getGrassTexture(): THREE.CanvasTexture {
  return makeTexture(
    'park-grass-v1',
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#4B6B3B';
      ctx.fillRect(0, 0, w, h);
      let seed = 55109;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      // Subtle sun-baked earth & moss patches
      for (let p = 0; p < 18; p += 1) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 18 + rand() * 34;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, p % 3 === 0 ? 'rgba(116, 102, 72, 0.28)' : 'rgba(42, 74, 34, 0.32)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Layered grass blades
      const bladeCols = ['#5E8547', '#3E5B30', '#709452', '#829957', '#344F29'];
      for (let i = 0; i < 2400; i += 1) {
        const x = rand() * w;
        const y = rand() * h;
        ctx.fillStyle = bladeCols[Math.floor(rand() * bladeCols.length)];
        ctx.fillRect(x, y, 1.8, 4 + rand() * 5);
      }
    },
    { repeat: [5, 5] },
  );
}

/** Weathered urban brick / plaster storefront facade texture. */
export function getBuildingWallTexture(baseHex: string): THREE.CanvasTexture {
  return makeTexture(
    `bldg-wall-${baseHex}`,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      // Horizontal masonry courses + subtle weathering grime at bottom
      ctx.strokeStyle = 'rgba(20, 24, 32, 0.24)';
      ctx.lineWidth = 2;
      const rowH = 16;
      for (let y = 0; y < h; y += rowH) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
        const offset = (y / rowH) % 2 === 0 ? 0 : 16;
        for (let x = offset; x < w; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + rowH);
          ctx.stroke();
        }
      }
      const grime = ctx.createLinearGradient(0, h * 0.55, 0, h);
      grime.addColorStop(0, 'rgba(15, 23, 42, 0)');
      grime.addColorStop(1, 'rgba(15, 23, 42, 0.34)');
      ctx.fillStyle = grime;
      ctx.fillRect(0, h * 0.55, w, h * 0.45);
    },
    { repeat: [2, 2] },
  );
}

/** Procedural urban skyscraper facade with lit/dark window grid for outer metropolis skyline! */
export function getSkyscraperFacadeTexture(variant: 'glass' | 'brick' | 'concrete'): THREE.CanvasTexture {
  return makeTexture(
    `sky-facade-${variant}-v1`,
    256,
    256,
    (ctx, w, h) => {
      const bg = variant === 'glass' ? '#1E293B' : variant === 'brick' ? '#4C362D' : '#3B4250';
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      let seed = variant === 'glass' ? 1091 : variant === 'brick' ? 2089 : 3137;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      const cols = 8;
      const rows = 12;
      const cw = w / cols;
      const rh = h / rows;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const lit = rand();
          if (lit < 0.18) {
            ctx.fillStyle = lit < 0.08 ? '#FDE68A' : '#93C5FD';
          } else if (lit < 0.36) {
            ctx.fillStyle = '#334155';
          } else {
            ctx.fillStyle = variant === 'glass' ? '#0F172A' : '#1E2430';
          }
          ctx.fillRect(c * cw + 5, r * rh + 4, cw - 10, rh - 8);
        }
      }
      // Subtle floor spandrel bands
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      for (let r = 0; r < rows; r += 1) {
        ctx.fillRect(0, r * rh, w, 2);
      }
    },
    { repeat: [2, 4] },
  );
}

/** Organic billowing multi-lobe flame sprite texture for true volumetric flamethrower & fireballs! */
export function getFlamePuffTexture(): THREE.CanvasTexture {
  return makeTexture('flame-puff-v1', 128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const lobes: [number, number, number][] = [
      [64, 66, 46],
      [46, 60, 32],
      [82, 58, 30],
      [58, 44, 28],
      [72, 78, 28],
      [64, 56, 36],
    ];
    for (const [cx, cy, r] of lobes) {
      const g = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
      g.addColorStop(0, 'rgba(255, 251, 235, 0.92)');
      g.addColorStop(0.28, 'rgba(253, 224, 71, 0.82)');
      g.addColorStop(0.58, 'rgba(249, 115, 22, 0.58)');
      g.addColorStop(0.84, 'rgba(220, 38, 38, 0.24)');
      g.addColorStop(1, 'rgba(153, 27, 27, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Soft billowing dark charcoal smoke plume sprite texture for explosions & scorch trails. */
export function getSmokePuffTexture(): THREE.CanvasTexture {
  return makeTexture('smoke-puff-v1', 128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const lobes: [number, number, number][] = [
      [64, 64, 48],
      [46, 56, 34],
      [82, 60, 32],
      [60, 46, 30],
      [68, 80, 30],
    ];
    for (const [cx, cy, r] of lobes) {
      const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      g.addColorStop(0, 'rgba(42, 46, 56, 0.68)');
      g.addColorStop(0.55, 'rgba(28, 32, 40, 0.42)');
      g.addColorStop(1, 'rgba(15, 18, 24, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Concrete sidewalk paving slabs texture. */
export function getSidewalkTexture(): THREE.CanvasTexture {
  return makeTexture(
    'sidewalk-v1',
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#8C94A0';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(55, 62, 74, 0.45)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w / 2 - 4, h / 2 - 4);
      ctx.strokeRect(w / 2 + 2, 2, w / 2 - 4, h / 2 - 4);
      ctx.strokeRect(2, h / 2 + 2, w / 2 - 4, h / 2 - 4);
      ctx.strokeRect(w / 2 + 2, h / 2 + 2, w / 2 - 4, h / 2 - 4);
      for (let i = 0; i < 800; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(30,35,45,0.08)';
        ctx.fillRect((i * 53) % w, (i * 97) % h, 2, 2);
      }
    },
    { repeat: [10, 2] },
  );
}

/** Brushed gunmetal / machined steel texture for crisp 3D firearm bodies. */
export function getGunMetalTexture(): THREE.CanvasTexture {
  return makeTexture('gun-metal-v1', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const shade = 65 + ((y * 17) % 28);
      ctx.fillStyle = `rgba(${shade}, ${shade + 8}, ${shade + 18}, 0.35)`;
      ctx.fillRect(0, y, w, 1.5);
    }
    // Machined panel seam + rivets
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#1E293B';
    for (const [rx, ry] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Rich walnut woodgrain texture for shotgun stock & forend. */
export function getWoodGrainTexture(): THREE.CanvasTexture {
  return makeTexture('wood-grain-v1', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#7C3E1D';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      ctx.strokeStyle = y % 8 === 0 ? 'rgba(69, 26, 3, 0.45)' : 'rgba(180, 105, 58, 0.25)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.33, y + Math.sin(y * 0.1) * 5, w * 0.66, y - Math.cos(y * 0.1) * 5, w, y);
      ctx.stroke();
    }
  });
}

/** Gnarled dead-tree weathered bark texture for withered wasteland trees. */
export function getBarkTexture(): THREE.CanvasTexture {
  return makeTexture(
    'dead-bark-v1',
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#4B3E36';
      ctx.fillRect(0, 0, w, h);
      let seed = 7731;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      // Vertical gnarled bark ridges
      for (let x = 0; x < w; x += 6) {
        ctx.strokeStyle = rand() < 0.5 ? '#2C231E' : '#635347';
        ctx.lineWidth = 2 + rand() * 4;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        for (let y = 32; y <= h; y += 32) {
          ctx.lineTo(x + (rand() - 0.5) * 6, y);
        }
        ctx.stroke();
      }
      // Pale dry moss / sun-bleached bark streaks
      for (let i = 0; i < 60; i += 1) {
        ctx.fillStyle = 'rgba(180, 170, 152, 0.12)';
        ctx.fillRect(rand() * w, rand() * h, 4 + rand() * 8, 12 + rand() * 24);
      }
    },
    { repeat: [2, 3] },
  );
}

/** Burlap woven sandbag texture. */
export function getSandbagTexture(): THREE.CanvasTexture {
  return makeTexture('sandbag-v1', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#B8A27A';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(105, 88, 58, 0.32)';
    ctx.lineWidth = 2;
    for (let i = 0; i < w; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
  });
}

/** Brushed steel circular sawblade disc texture with concentric grooves & hazard chevrons. */
export function getSawbladeTexture(): THREE.CanvasTexture {
  return makeTexture('sawblade-v1', 256, 256, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, w / 2);
    grad.addColorStop(0, '#E2E8F0');
    grad.addColorStop(0.55, '#94A3B8');
    grad.addColorStop(0.85, '#F43F5E');
    grad.addColorStop(1, '#FDE047');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Concentric machined steel rings
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.lineWidth = 3;
    for (const r of [38, 66, 94]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4 cooling vent slots
    ctx.fillStyle = '#1E293B';
    for (let i = 0; i < 4; i += 1) {
      const a = (Math.PI / 2) * i + Math.PI / 4;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Military wooden supply crate texture with planks, metal framing, and stencil stripes. */
export function getCrateTexture(): THREE.CanvasTexture {
  return makeTexture('crate-v2', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#A87035';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#5C3814';
    ctx.lineWidth = 5;
    for (let y = 44; y < h; y += 44) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#7C4B1E';
    ctx.lineWidth = 26;
    ctx.strokeRect(13, 13, w - 26, h - 26);
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(22, 22);
    ctx.lineTo(w - 22, h - 22);
    ctx.stroke();
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, w - 52, h - 52);

    ctx.fillStyle = '#334155';
    for (const [bx, by] of [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]]) {
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(254, 243, 199, 0.8)';
    ctx.fillRect(w / 2 - 38, h / 2 - 14, 76, 28);
    ctx.fillStyle = '#451A03';
    ctx.font = '900 16px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SUPPLY', w / 2, h / 2 + 1);
  });
}

/** Yellow & black weathered concrete hazard barrier stripes. */
export function getHazardTexture(): THREE.CanvasTexture {
  return makeTexture('hazard-v2', 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#788496';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 14, w, 46);
    ctx.clip();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(0, 14, w, 46);
    ctx.fillStyle = '#18181B';
    for (let x = -64; x < w + 64; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 14);
      ctx.lineTo(x + 18, 14);
      ctx.lineTo(x + 4, 60);
      ctx.lineTo(x - 14, 60);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    for (let i = 0; i < 180; i += 1) {
      ctx.fillRect((i * 73) % w, (i * 41) % h, 3, 3);
    }
  });
}

/** Explosive red fuel drum texture with metallic bands & hazard diamond. */
export function getBarrelTexture(): THREE.CanvasTexture {
  return makeTexture('barrel-v2', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(0, 56, w, 14);
    ctx.fillRect(0, 186, w, 14);
    ctx.fillStyle = '#FCA5A5';
    ctx.fillRect(0, 53, w, 3);
    ctx.fillRect(0, 183, w, 3);

    for (const cx of [w * 0.25, w * 0.75]) {
      ctx.save();
      ctx.translate(cx, h / 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-24, -24, 48, 48);
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 4;
      ctx.strokeRect(-22, -22, 44, 44);
      ctx.restore();
      ctx.fillStyle = '#18181B';
      ctx.font = '900 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', cx, h / 2 + 1);
    }
  });
}

/** Stylized painted torso texture per character outfit. */
export function getOutfitTorsoTexture(outfitId: OutfitId): THREE.CanvasTexture {
  return makeTexture(`outfit-torso-${outfitId}`, 256, 256, (ctx, w, h) => {
    if (outfitId === 'agent') {
      ctx.fillStyle = '#1E3A5F';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(36, 28, w - 72, h - 56);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(58, 48, w - 116, 18);
      ctx.fillStyle = '#334155';
      for (let i = 0; i < 3; i += 1) {
        ctx.fillRect(48 + i * 56, 148, 44, 52);
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 3;
        ctx.strokeRect(48 + i * 56, 148, 44, 52);
      }
    } else if (outfitId === 'hazmat') {
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#A16207';
      ctx.fillRect(w / 2 - 5, 0, 10, h);
      ctx.fillStyle = '#15803D';
      ctx.fillRect(0, 165, w, 34);
      ctx.fillStyle = '#86EFAC';
      ctx.beginPath();
      ctx.arc(w / 2, 92, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18181B';
      ctx.font = '900 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('☣', w / 2, 94);
    } else if (outfitId === 'cowboy') {
      ctx.fillStyle = '#92400E';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.moveTo(w / 2 - 42, 0);
      ctx.lineTo(w / 2 + 42, 0);
      ctx.lineTo(w / 2, 118);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#451A03';
      ctx.fillRect(0, 180, w, 34);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(w / 2 - 22, 183, 44, 28);
      ctx.font = '900 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', w * 0.72, 96);
    } else if (outfitId === 'ninja') {
      ctx.fillStyle = '#18181B';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#EC4899';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(20, 10);
      ctx.lineTo(w - 20, h - 10);
      ctx.moveTo(w - 20, 10);
      ctx.lineTo(20, h - 10);
      ctx.stroke();
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 24, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfitId === 'riot') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(28, 22, w - 56, 86);
      ctx.fillRect(28, 122, w - 56, 86);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(42, 48, w - 84, 26);
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 20px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SWAT', w / 2, 62);
    } else {
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(26, 20, w - 52, 74);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(46, 130, w - 92, 66);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(w / 2, 104, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(w / 2, 104, 13, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Stylized painted zombie face textures. */
export function getZombieFaceTexture(
  kind:
    | 'walker'
    | 'runner'
    | 'brute'
    | 'bloater'
    | 'shielder'
    | 'bomber'
    | 'shaman'
    | 'sniper'
    | 'cryo_mage'
    | 'phantom'
    | 'pyro_juggernaut'
    | 'boss',
): THREE.CanvasTexture {
  return makeTexture(`zombie-face-${kind}`, 128, 128, (ctx, w, h) => {
    const bgMap = {
      walker: '#7CB342',
      runner: '#8BC34A',
      brute: '#64748B',
      bloater: '#A3E635',
      shielder: '#475569',
      bomber: '#B45309',
      shaman: '#581C87',
      sniper: '#334155',
      cryo_mage: '#93C5FD',
      phantom: '#312E81',
      pyro_juggernaut: '#44403C',
      boss: '#475569',
    };
    const eyeMap = {
      walker: '#EF4444',
      runner: '#FEF08A',
      brute: '#FB923C',
      bloater: '#4ADE80',
      shielder: '#38BDF8',
      bomber: '#FACC15',
      shaman: '#4ADE80',
      sniper: '#F43F5E',
      cryo_mage: '#E0F2FE',
      phantom: '#E879F9',
      pyro_juggernaut: '#FB923C',
      boss: '#FACC15',
    };

    ctx.fillStyle = bgMap[kind];
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(20, 30, 15, 0.22)';
    ctx.beginPath();
    ctx.arc(28, 32, 18, 0, Math.PI * 2);
    ctx.arc(102, 86, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.fillRect(24, 42, 30, 22);
    ctx.fillRect(74, 42, 30, 22);
    ctx.fillStyle = eyeMap[kind];
    ctx.fillRect(32, 48, 16, 11);
    ctx.fillRect(80, 48, 16, 11);

    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(20, 36);
    ctx.lineTo(56, 46);
    ctx.moveTo(108, 36);
    ctx.lineTo(72, 46);
    ctx.stroke();

    ctx.fillStyle = '#450A0A';
    ctx.fillRect(32, 82, 64, 24);
    ctx.fillStyle = '#FEF9C3';
    for (let tx = 38; tx <= 84; tx += 15) {
      ctx.fillRect(tx, 83, 8, 9);
      ctx.fillRect(tx + 4, 97, 8, 8);
    }
  });
}

/** Soft contact shadow blob texture placed beneath every character/zombie/prop for realistic grounding! */
export function getContactShadowTexture(): THREE.CanvasTexture {
  return makeTexture('contact-shadow-v1', 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
    g.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

/** Soft radial glow sprite for muzzle flashes, lamp halos, and additive fire/plasma particles. */
export function getGlowTexture(colorHex: string): THREE.CanvasTexture {
  return makeTexture(`glow-${colorHex}`, 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.28, colorHex);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

/** Organic irregular splatter & scorch decal alpha mask (tinted by material color). */
export function getBloodSplatTexture(): THREE.CanvasTexture {
  return makeTexture('organic-splat-v1', 128, 128, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    // Soft feathered core splash
    const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34);
    core.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    core.addColorStop(0.62, 'rgba(255, 255, 255, 0.65)');
    core.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();

    // Organic irregular radial lobes & splash droplets
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      const dist = 12 + rand() * 34;
      const rx = cx + Math.cos(a) * dist;
      const ry = cy + Math.sin(a) * dist;
      const rad = dist < 24 ? 8 + rand() * 10 : 2.5 + rand() * 5.5;
      const g = ctx.createRadialGradient(rx, ry, 0.5, rx, ry, rad);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
