import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import FlashOnRoundedIcon from '@mui/icons-material/FlashOnRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

import {
  ZOMBIE_CODEX,
  getBestiaryMasteryInfo,
  type ZombieCodexEntry,
} from '../data/config';
import {
  playCryoShatter,
  playExplosionSound,
  playLaserCharge,
  playLaserFire,
  playMortarLaunch,
  playShamanHealSound,
  playSniperLockSound,
  playZombieGroan,
} from '../engine/AudioSynth';
import { VFXSystem3D } from '../engine/VFXSystem';
import { buildZombie3D, updateZombieRig3D, type ZombieKind, type ZombieRig3D } from '../models/ZombieBuilder';
import {
  BRAWL_INK,
  BRAWL_PANEL_BG,
  BRAWL_TEXT_OUTLINE,
  BRAWL_TEXT_OUTLINE_SM,
  BRAWL_YELLOW,
  BRAWL_YELLOW_LIP,
  brawlBtnSx,
} from './BrawlEffects';

type Props = {
  open: boolean;
  isEn: boolean;
  bestiaryKills?: Partial<Record<string, number>>;
  bestiaryClaimedTier?: Partial<Record<string, number>>;
  onClaimMastery?: (kind: ZombieKind, tier: number, rewardGold: number) => void;
  onClose: () => void;
};

type DemoProj = {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  life: number;
  color: string;
  onDone: (x: number, z: number) => void;
};

function StatPips({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
      <Typography sx={{ fontSize: '0.62rem', fontWeight: 900, color: '#94A3B8', minWidth: 32 }}>{label}</Typography>
      <Stack direction="row" spacing={0.3}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Box
            key={n}
            sx={{
              width: 12,
              height: 7,
              borderRadius: 0.45,
              bgcolor: n <= value ? color : 'rgba(15, 23, 42, 0.9)',
              border: `1.5px solid ${BRAWL_INK}`,
              boxShadow: n <= value ? `0 0 6px ${color}88` : 'none',
            }}
          />
        ))}
      </Stack>
    </Stack>
  );
}

export function BestiaryModal({
  open,
  isEn,
  bestiaryKills,
  bestiaryClaimedTier,
  onClaimMastery,
  onClose,
}: Props) {
  const [selectedKind, setSelectedKind] = useState<ZombieKind>('bloater');
  const [skillPulse, setSkillPulse] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const triggerSkillRef = useRef<(() => void) | null>(null);

  const selectedEntry: ZombieCodexEntry =
    ZOMBIE_CODEX.find((z) => z.kind === selectedKind) ?? ZOMBIE_CODEX[0];
  const selectedKills = bestiaryKills?.[selectedKind] ?? 0;
  const selectedMastery = getBestiaryMasteryInfo(
    selectedKind,
    selectedKills,
    bestiaryClaimedTier?.[selectedKind] ?? 0,
  );

  const handleManualSkill = useCallback(() => {
    setSkillPulse((v) => v + 1);
    triggerSkillRef.current?.();
  }, []);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B1224');
    scene.fog = new THREE.FogExp2('#0B1224', 0.042);

    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 80);

    const hemi = new THREE.HemisphereLight('#BAE6FD', '#1E293B', 1.1);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#FFFBEB', 1.85);
    keyLight.position.set(6, 11, 7);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight('#84CC16', 4.5, 18, 1.5);
    rimLight.position.set(-4.5, 3.2, -3.5);
    scene.add(rimLight);

    // Sleek 3D Arena Pedestal & Tactical Grid
    const floorGeo = new THREE.CircleGeometry(9.5, 40);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#111C33', roughness: 0.82, metalness: 0.25 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const grid = new THREE.GridHelper(16, 16, '#1E3A8A', '#172554');
    grid.position.y = 0.012;
    scene.add(grid);

    const pedGeo = new THREE.CylinderGeometry(1.75, 2.05, 0.16, 32);
    const pedMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.65, roughness: 0.35 });
    const pedestal = new THREE.Mesh(pedGeo, pedMat);
    pedestal.position.y = 0.08;
    scene.add(pedestal);

    const pedRingGeo = new THREE.RingGeometry(1.78, 1.98, 36);
    const pedRingMat = new THREE.MeshBasicMaterial({ color: '#84CC16', side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    const pedRing = new THREE.Mesh(pedRingGeo, pedRingMat);
    pedRing.rotation.x = -Math.PI / 2;
    pedRing.position.y = 0.17;
    scene.add(pedRing);

    const vfx = new VFXSystem3D(scene);
    vfx.setDensity('high');

    const projGeo = new THREE.SphereGeometry(0.24, 10, 10);
    const demoProjs: DemoProj[] = [];
    const scheduled: { delay: number; fn: () => void }[] = [];

    let rig: ZombieRig3D | null = null;
    let activeKind: ZombieKind = selectedKind;
    let yaw = 0.55;
    let userDragging = false;
    let lastPtrX = 0;
    let autoDemoCd = 0.55;
    let animTime = 0;
    let walkPhase = 0;
    let telegraph = 0;
    let hitSquash = 0;
    let lungeOffset = 0;
    let blinkOffsetX = 0;
    let blinkOffsetZ = 0;

    const clearDemoProjs = () => {
      for (const dp of demoProjs) {
        scene.remove(dp.mesh);
        (dp.mesh.material as THREE.Material).dispose();
      }
      demoProjs.length = 0;
      scheduled.length = 0;
    };

    const spawnArcOrb = (
      x0: number,
      y0: number,
      z0: number,
      x1: number,
      z1: number,
      dur: number,
      arcH: number,
      color: string,
      onDone: (x: number, z: number) => void,
    ) => {
      const mat = new THREE.MeshBasicMaterial({ color });
      const mesh = new THREE.Mesh(projGeo, mat);
      mesh.position.set(x0, y0, z0);
      scene.add(mesh);
      const gravity = (8 * arcH) / (dur * dur);
      const vy = (0.15 - y0) / dur + 0.5 * gravity * dur;
      demoProjs.push({
        mesh,
        x: x0,
        y: y0,
        z: z0,
        vx: (x1 - x0) / dur,
        vy,
        vz: (z1 - z0) / dur,
        gravity,
        life: dur,
        color,
        onDone,
      });
    };

    const mountZombie = (kind: ZombieKind) => {
      if (rig) {
        scene.remove(rig.root);
      }
      clearDemoProjs();
      vfx.clearAll();
      activeKind = kind;
      rig = buildZombie3D(kind);
      rig.root.position.set(0, 0.16, 0);
      scene.add(rig.root);

      const entry = ZOMBIE_CODEX.find((e) => e.kind === kind);
      const accent = entry?.color ?? '#FACC15';
      rimLight.color.set(accent);
      pedRingMat.color.set(accent);

      const isTall = kind === 'boss';
      const isLarge = kind === 'brute' || kind === 'pyro_juggernaut';
      camera.position.set(isTall ? 4.8 : isLarge ? 3.5 : 3.0, isTall ? 4.4 : isLarge ? 3.1 : 2.65, isTall ? 7.4 : isLarge ? 5.8 : 5.1);
      camera.lookAt(0.4, isTall ? 1.85 : 1.05, 0.4);

      yaw = 0.55;
      lungeOffset = 0;
      blinkOffsetX = 0;
      blinkOffsetZ = 0;
      telegraph = 0;
      autoDemoCd = 0.45;
    };

    const performSkillDemo = () => {
      const k = activeKind;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      const tx = fx * 3.1;
      const tz = fz * 3.1;
      hitSquash = 0.45;

      if (k === 'bloater') {
        // Acid Bloater: spits glowing neon-green acid glob -> splashes into bubbling green 3D Acid Pool!
        playZombieGroan('bloater');
        vfx.spawnBurst(fx * 0.65, 1.35, fz * 0.65, '#84CC16', 10, 5.5, 0.95);
        spawnArcOrb(fx * 0.6, 1.35, fz * 0.6, tx, tz, 0.46, 1.35, '#A3E635', (lx, lz) => {
          vfx.spawnAcidPool(lx, lz, 2.05, 3.0, 0);
        });
      } else if (k === 'cryo_mage') {
        // Cryo Weaver: channels frost prism -> hurls cryo orb -> erupts jagged 3D ice spikes & frost mist!
        vfx.spawnBurst(fx * 0.5, 1.85, fz * 0.5, '#7DD3FC', 10, 5.8, 0.95);
        vfx.spawnShockwave(0, 0, 2.0, '#38BDF8', 0.35);
        spawnArcOrb(fx * 0.5, 1.8, fz * 0.5, tx, tz, 0.44, 1.2, '#38BDF8', (lx, lz) => {
          vfx.spawnFrostPool(lx, lz, 2.15, 2.9, 0);
          playCryoShatter();
        });
      } else if (k === 'phantom') {
        // Phantom Stalker: Shadow Blink warp forward with violet afterimage + rift beam, then blinks back!
        const ox = blinkOffsetX;
        const oz = blinkOffsetZ;
        const nx = fx * 2.2;
        const nz = fz * 2.2;
        vfx.spawnShadowBlink(ox, oz, nx, nz, yaw);
        blinkOffsetX = nx;
        blinkOffsetZ = nz;
        scheduled.push({
          delay: 0.85,
          fn: () => {
            vfx.spawnShadowBlink(blinkOffsetX, blinkOffsetZ, 0, 0, yaw);
            blinkOffsetX = 0;
            blinkOffsetZ = 0;
          },
        });
      } else if (k === 'pyro_juggernaut') {
        // Magma Juggernaut: lobs arcing volcanic mortar shell -> cinematic fireball + blazing lava pool!
        playMortarLaunch();
        vfx.spawnBurst(0, 2.2, 0, '#FB923C', 10, 6.2, 1.0);
        spawnArcOrb(0, 2.15, 0, tx * 1.05, tz * 1.05, 0.55, 2.6, '#FDE047', (lx, lz) => {
          vfx.spawnCinematicExplosion(lx, lz, 2.8, '#F97316');
          vfx.spawnFirePool(lx, lz, 1.8, 0, 2.6, 0);
          playExplosionSound();
        });
      } else if (k === 'shaman') {
        // Blood Shaman: dual violet-green healing pulse + sparkling emerald healing tether rays!
        playShamanHealSound();
        vfx.spawnShockwave(0, 0, 4.2, '#A855F7', 0.52);
        vfx.spawnShockwave(0, 0, 3.4, '#4ADE80', 0.44);
        vfx.spawnBurst(0, 1.9, 0, '#4ADE80', 12, 6.0, 0.95);
        for (let i = 0; i < 4; i += 1) {
          const a = (i / 4) * Math.PI * 2 + animTime;
          vfx.spawnBeam(0, 1.85, 0, Math.cos(a) * 2.9, 0.9, Math.sin(a) * 2.9, '#4ADE80', false, 0.42);
        }
      } else if (k === 'sniper') {
        // Cyber Sniper: thin crimson lock-on sightline -> 0.55s later fires piercing crimson rail beam!
        playSniperLockSound();
        vfx.spawnBeam(fx * 0.7, 1.35, fz * 0.7, fx * 7.5, 1.2, fz * 7.5, '#FB7185', false, 0.55);
        scheduled.push({
          delay: 0.55,
          fn: () => {
            const fx2 = Math.sin(yaw);
            const fz2 = Math.cos(yaw);
            vfx.spawnBeam(fx2 * 0.7, 1.35, fz2 * 0.7, fx2 * 8.2, 1.2, fz2 * 8.2, '#F43F5E', true, 0.28);
            vfx.spawnBurst(fx2 * 0.85, 1.35, fz2 * 0.85, '#F43F5E', 12, 8.0, 0.95);
            playLaserFire();
          },
        });
      } else if (k === 'bomber') {
        // Volatile Bomber: rapid hazard pulse -> violent fiery detonation + fire pool!
        vfx.spawnShockwave(0, 0, 2.2, '#FACC15', 0.35);
        scheduled.push({
          delay: 0.32,
          fn: () => {
            vfx.spawnCinematicExplosion(0, 0, 3.6, '#F97316');
            vfx.spawnFirePool(0, 0, 1.85, 0, 2.2, 0);
            playExplosionSound();
          },
        });
      } else if (k === 'shielder') {
        // Riot Shielder: incoming enemy tracer shots visibly deflected off the glowing front riot shield!
        for (let i = 0; i < 3; i += 1) {
          scheduled.push({
            delay: i * 0.14,
            fn: () => {
              const fx2 = Math.sin(yaw);
              const fz2 = Math.cos(yaw);
              const sx = fx2 * 0.75;
              const sz = fz2 * 0.75;
              vfx.spawnBeam(fx2 * 4.5, 1.25, fz2 * 4.5, sx, 1.15, sz, '#FACC15', false, 0.12);
              vfx.spawnBurst(sx, 1.15, sz, '#38BDF8', 9, 6.8, 0.88);
              vfx.spawnShockwave(sx, sz, 1.15, '#38BDF8', 0.22);
            },
          });
        }
      } else if (k === 'brute') {
        // Armored Brute: heavy stomp shockwave + dust burst!
        playZombieGroan('brute');
        lungeOffset = 0.65;
        vfx.spawnShockwave(0, 0, 3.8, '#818CF8', 0.42);
        vfx.spawnBurst(0, 0.45, 0, '#CBD5E1', 14, 6.8, 0.95);
      } else if (k === 'boss') {
        // Mech Overlord: red slam telegraph -> shockwave + sweeping crimson laser + fiery explosions!
        telegraph = 0.75;
        playLaserCharge();
        vfx.spawnShockwave(0, 0, 5.2, '#EF4444', 0.55);
        scheduled.push({
          delay: 0.45,
          fn: () => {
            const fx2 = Math.sin(yaw);
            const fz2 = Math.cos(yaw);
            vfx.spawnBeam(fx2 * 1.4, 2.2, fz2 * 1.4, fx2 * 9.0, 1.6, fz2 * 9.0, '#EF4444', true, 0.45);
            vfx.spawnCinematicExplosion(fx2 * 3.8, fz2 * 3.8, 2.8, '#F97316');
            playLaserFire();
          },
        });
      } else if (k === 'runner') {
        // Crimson Runner: turbo lunge forward + crimson speed sparks!
        lungeOffset = 1.05;
        vfx.spawnDashGhost(0, 0, yaw, '#EF4444', 0.35);
        vfx.spawnBurst(fx * 0.8, 1.0, fz * 0.8, '#F87171', 10, 6.5, 0.85);
      } else {
        // Walker: claw swipe lunge + green infection mist
        lungeOffset = 0.65;
        vfx.spawnBurst(fx * 0.75, 1.1, fz * 0.75, '#84CC16', 9, 5.0, 0.85);
        vfx.spawnShockwave(fx * 0.8, fz * 0.8, 1.4, '#84CC16', 0.28);
      }
    };

    triggerSkillRef.current = () => {
      autoDemoCd = 3.1;
      performSkillDemo();
    };

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(120, Math.floor(rect.width));
      const h = Math.max(120, Math.floor(rect.height));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);
    syncSize();
    mountZombie(selectedKind);

    const onDown = (e: PointerEvent) => {
      userDragging = true;
      lastPtrX = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!userDragging) return;
      const dx = e.clientX - lastPtrX;
      lastPtrX = e.clientX;
      yaw += dx * 0.013;
    };
    const onUp = () => {
      userDragging = false;
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    let raf = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      animTime += dt;
      walkPhase += dt * (activeKind === 'runner' || activeKind === 'phantom' ? 12.5 : 6.2);
      telegraph = Math.max(0, telegraph - dt);
      hitSquash = Math.max(0, hitSquash - dt * 2.8);
      lungeOffset *= Math.pow(0.04, dt);

      if (!userDragging) {
        yaw += dt * 0.34;
      }

      autoDemoCd -= dt;
      if (autoDemoCd <= 0) {
        autoDemoCd = 3.2;
        performSkillDemo();
      }

      for (let i = scheduled.length - 1; i >= 0; i -= 1) {
        scheduled[i].delay -= dt;
        if (scheduled[i].delay <= 0) {
          const fn = scheduled.splice(i, 1)[0].fn;
          fn();
        }
      }

      for (let i = demoProjs.length - 1; i >= 0; i -= 1) {
        const dp = demoProjs[i];
        dp.life -= dt;
        dp.x += dp.vx * dt;
        dp.y += dp.vy * dt;
        dp.z += dp.vz * dt;
        dp.vy -= dp.gravity * dt;
        dp.mesh.position.set(dp.x, Math.max(0.18, dp.y), dp.z);
        if (Math.random() < dt * 26) {
          vfx.spawnBurst(dp.x, Math.max(0.25, dp.y), dp.z, dp.color, 1, 1.8, 0.52);
        }
        if (dp.life <= 0) {
          dp.onDone(dp.x, dp.z);
          scene.remove(dp.mesh);
          (dp.mesh.material as THREE.Material).dispose();
          demoProjs.splice(i, 1);
        }
      }

      pedRing.rotation.z = animTime * 0.9;
      if (rig) {
        const lx = Math.sin(yaw) * lungeOffset + blinkOffsetX;
        const lz = Math.cos(yaw) * lungeOffset + blinkOffsetZ;
        rig.root.position.set(lx, 0.16, lz);
        rig.root.rotation.y = yaw;
        updateZombieRig3D(rig, {
          time: animTime,
          dt,
          walkPhase,
          hitFlash: 0,
          hitSquash,
          telegraph,
          enraged: activeKind === 'boss',
        });
      }

      vfx.update(dt);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      triggerSkillRef.current = null;
      clearDemoProjs();
      vfx.clearAll();
      floorGeo.dispose();
      floorMat.dispose();
      pedGeo.dispose();
      pedMat.dispose();
      pedRingGeo.dispose();
      pedRingMat.dispose();
      projGeo.dispose();
      renderer.dispose();
    };
  }, [open, selectedKind]);

  if (!open) return null;

  return (
    <Box
      onClick={onClose}
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 33,
        bgcolor: 'rgba(6, 10, 22, 0.74)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 1, sm: 2 },
      }}
    >
      <Box
        onClick={(e) => e.stopPropagation()}
        sx={{
          width: '100%',
          maxWidth: 860,
          height: { xs: '88%', sm: 556 },
          maxHeight: '92%',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 2.4,
          background: BRAWL_PANEL_BG,
          border: `3px solid ${BRAWL_INK}`,
          boxShadow: `inset 0 3px 0 rgba(255,255,255,0.22), 0 8px 0 ${BRAWL_INK}, 0 20px 44px rgba(0,0,0,0.78)`,
          overflow: 'hidden',
          animation: 'brawlBestiaryPop 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
          '@keyframes brawlBestiaryPop': {
            '0%': { opacity: 0, transform: 'scale(0.92) translateY(14px)' },
            '100%': { opacity: 1, transform: 'scale(1) translateY(0)' },
          },
        }}
      >
        {/* Top Header */}
        <Stack
          direction="row"
          sx={{
            px: { xs: 1.5, sm: 2 },
            py: 1.05,
            background: 'linear-gradient(180deg, #1E40AF 0%, #172554 100%)',
            borderBottom: `3px solid ${BRAWL_INK}`,
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
            <Typography sx={{ fontSize: '1.15rem', lineHeight: 1 }}>🧟</Typography>
            <Box>
              <Stack direction="row" spacing={0.65} sx={{ alignItems: 'center' }}>
                <Typography
                  sx={{
                    fontWeight: 900,
                    fontSize: { xs: '0.94rem', sm: '1.08rem' },
                    color: BRAWL_YELLOW,
                    textShadow: BRAWL_TEXT_OUTLINE,
                    lineHeight: 1.1,
                  }}
                >
                  {isEn ? '3D ZOMBIE BESTIARY' : '3D 丧尸档案图鉴'}
                </Typography>
                <Box
                  sx={{
                    px: 0.65,
                    py: 0.08,
                    borderRadius: 0.75,
                    bgcolor: '#22C55E',
                    border: `1.5px solid ${BRAWL_INK}`,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.6rem',
                    fontWeight: 900,
                    color: BRAWL_INK,
                  }}
                >
                  {ZOMBIE_CODEX.length} {isEn ? 'TYPES' : '种变异体'}
                </Box>
              </Stack>
              <Typography sx={{ fontSize: '0.62rem', color: '#BAE6FD', mt: 0.1 }}>
                {isEn
                  ? 'Select a zombie to inspect its 3D model, live skill VFX & spawn rules'
                  : '点击左侧丧尸切换 3D 实时展示与招牌技能演示，拖动舞台可 360° 旋转'}
              </Typography>
            </Box>
          </Stack>

          <IconButton
            size="small"
            onClick={onClose}
            aria-label={isEn ? 'Close' : '关闭'}
            sx={{
              color: '#FFFFFF',
              bgcolor: 'rgba(15, 23, 42, 0.55)',
              border: `2px solid ${BRAWL_INK}`,
              '&:hover': { bgcolor: '#EF4444' },
            }}
          >
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </Stack>

        {/* Left-Right Master-Detail Split */}
        <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'row', overflow: 'hidden' }}>
          {/* LEFT COLUMN: 12 Zombies Selector */}
          <Stack
            spacing={0.55}
            sx={{
              width: { xs: 124, sm: 224 },
              flexShrink: 0,
              p: { xs: 0.7, sm: 1.0 },
              borderRight: `2.5px solid ${BRAWL_INK}`,
              bgcolor: 'rgba(9, 15, 32, 0.68)',
              overflowY: 'auto',
            }}
          >
            {ZOMBIE_CODEX.map((z) => {
              const active = z.kind === selectedKind;
              const zKills = bestiaryKills?.[z.kind] ?? 0;
              const mastery = getBestiaryMasteryInfo(
                z.kind,
                zKills,
                bestiaryClaimedTier?.[z.kind] ?? 0,
              );
              const hasReward = mastery.claimableTier !== null;
              return (
                <Box
                  key={z.kind}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedKind(z.kind)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelectedKind(z.kind);
                  }}
                  sx={{
                    position: 'relative',
                    p: { xs: 0.65, sm: 0.85 },
                    borderRadius: 1.25,
                    cursor: 'pointer',
                    background: active
                      ? 'linear-gradient(180deg, #1E3A8A 0%, #172554 100%)'
                      : 'rgba(20, 32, 62, 0.62)',
                    border: `2px solid ${active ? z.color : hasReward ? BRAWL_YELLOW : BRAWL_INK}`,
                    borderLeft: `4px solid ${z.color}`,
                    boxShadow: active ? `0 3px 0 ${BRAWL_INK}, 0 0 12px ${z.color}44` : 'none',
                    transition: 'all 0.12s ease',
                    '&:hover': { borderColor: z.color },
                  }}
                >
                  {hasReward ? (
                    <Box
                      sx={{
                        position: 'absolute',
                        top: -4,
                        right: -4,
                        width: 11,
                        height: 11,
                        borderRadius: '50%',
                        bgcolor: '#FACC15',
                        border: `1.5px solid ${BRAWL_INK}`,
                        boxShadow: '0 0 8px #FACC15',
                      }}
                    />
                  ) : null}
                  <Stack direction="row" spacing={0.45} sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 0.4 }}>
                    <Typography
                      sx={{
                        fontWeight: 900,
                        fontSize: { xs: '0.68rem', sm: '0.76rem' },
                        color: active ? '#FFFFFF' : '#CBD5E1',
                        lineHeight: 1.2,
                      }}
                      noWrap
                    >
                      {isEn ? z.nameEn : z.nameZh}
                    </Typography>
                    <Box
                      sx={{
                        display: { xs: 'none', sm: 'inline-block' },
                        px: 0.45,
                        py: 0.04,
                        borderRadius: 0.5,
                        bgcolor: `${z.color}28`,
                        border: `1px solid ${z.color}88`,
                        fontSize: '0.52rem',
                        fontWeight: 900,
                        color: z.color,
                        flexShrink: 0,
                      }}
                    >
                      {isEn ? z.tagEn : z.tagZh}
                    </Box>
                  </Stack>
                  <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 0.4, mt: 0.25 }}>
                    <Typography
                      sx={{
                        fontSize: '0.56rem',
                        color: active ? '#BAE6FD' : '#64748B',
                        lineHeight: 1.2,
                      }}
                      noWrap
                    >
                      {isEn ? z.spawnRuleEn : z.spawnRuleZh}
                    </Typography>
                    {zKills > 0 ? (
                      <Typography
                        sx={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.54rem',
                          fontWeight: 900,
                          color: hasReward ? BRAWL_YELLOW : '#94A3B8',
                          flexShrink: 0,
                        }}
                      >
                        ☠ {zKills}
                      </Typography>
                    ) : null}
                  </Stack>
                </Box>
              );
            })}
          </Stack>

          {/* RIGHT COLUMN: Live 3D Skill Showcase Stage + Tactical Intel */}
          <Stack
            spacing={1.0}
            sx={{
              flex: 1,
              minWidth: 0,
              p: { xs: 1.0, sm: 1.35 },
              overflowY: 'auto',
            }}
          >
            {/* Interactive 3D Stage */}
            <Box
              sx={{
                position: 'relative',
                width: '100%',
                height: { xs: 205, sm: 268 },
                flexShrink: 0,
                borderRadius: 1.8,
                overflow: 'hidden',
                border: `2.5px solid ${selectedEntry.color}`,
                boxShadow: `inset 0 0 28px ${selectedEntry.color}28, 0 4px 0 ${BRAWL_INK}`,
                bgcolor: '#0B1224',
                cursor: 'grab',
                '&:active': { cursor: 'grabbing' },
              }}
            >
              <canvas
                ref={canvasRef}
                style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
              />

              {/* Top-left Live Name & Skill Pill */}
              <Box
                sx={{
                  position: 'absolute',
                  top: 8,
                  left: 10,
                  pointerEvents: 'none',
                }}
              >
                <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
                  <Typography
                    sx={{
                      fontWeight: 900,
                      fontSize: { xs: '0.88rem', sm: '1.05rem' },
                      color: '#FFFFFF',
                      textShadow: BRAWL_TEXT_OUTLINE,
                    }}
                  >
                    {isEn ? selectedEntry.nameEn : selectedEntry.nameZh}
                  </Typography>
                  <Box
                    sx={{
                      px: 0.65,
                      py: 0.1,
                      borderRadius: 0.7,
                      bgcolor: selectedEntry.color,
                      border: `1.5px solid ${BRAWL_INK}`,
                      fontSize: '0.58rem',
                      fontWeight: 900,
                      color: BRAWL_INK,
                    }}
                  >
                    {isEn ? selectedEntry.tagEn : selectedEntry.tagZh}
                  </Box>
                </Stack>
                <Typography
                  key={`${selectedKind}-${skillPulse}`}
                  sx={{
                    mt: 0.25,
                    fontSize: '0.64rem',
                    fontWeight: 800,
                    color: '#FEF08A',
                    textShadow: BRAWL_TEXT_OUTLINE_SM,
                  }}
                >
                  ✨ {isEn ? `Skill: ${selectedEntry.skillNameEn}` : `招牌招式：${selectedEntry.skillNameZh}`}
                </Typography>
              </Box>

              {/* Bottom-left Rotate Hint */}
              <Box
                sx={{
                  position: 'absolute',
                  bottom: 8,
                  left: 10,
                  px: 0.75,
                  py: 0.2,
                  borderRadius: 99,
                  bgcolor: 'rgba(9, 13, 24, 0.72)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  pointerEvents: 'none',
                }}
              >
                <Typography sx={{ fontSize: '0.56rem', color: '#CBD5E1', fontWeight: 700 }}>
                  {isEn ? 'Drag to rotate 360°' : '拖动可 360° 旋转预览'}
                </Typography>
              </Box>

              {/* Bottom-right Manual Cast Skill Demo Button */}
              <Button
                size="small"
                startIcon={<FlashOnRoundedIcon sx={{ fontSize: 15 }} />}
                onClick={handleManualSkill}
                sx={{
                  ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK),
                  position: 'absolute',
                  bottom: 8,
                  right: 10,
                  height: 30,
                  px: 1.15,
                  fontSize: '0.68rem',
                }}
              >
                {isEn ? 'Cast Skill' : '演示招式'}
              </Button>
            </Box>

            {/* Tactical Intel Card */}
            <Stack
              spacing={0.8}
              sx={{
                p: 1.15,
                borderRadius: 1.6,
                bgcolor: 'rgba(11, 18, 33, 0.82)',
                border: `2px solid ${BRAWL_INK}`,
              }}
            >
              {/* Stat Bars + Spawn Condition */}
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={0.8}
                sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', flexWrap: 'wrap' }}
              >
                <Stack direction="row" spacing={1.25} sx={{ flexWrap: 'wrap', rowGap: 0.45 }}>
                  <StatPips label={isEn ? 'HP' : '生命'} value={selectedEntry.stats.hp} color="#4ADE80" />
                  <StatPips label={isEn ? 'SPD' : '移速'} value={selectedEntry.stats.speed} color="#38BDF8" />
                  <StatPips label={isEn ? 'RISK' : '威胁'} value={selectedEntry.stats.threat} color="#F43F5E" />
                </Stack>
                <Box
                  sx={{
                    px: 0.8,
                    py: 0.25,
                    borderRadius: 0.85,
                    bgcolor: 'rgba(30, 58, 138, 0.55)',
                    border: '1px solid rgba(125, 211, 252, 0.45)',
                    fontSize: '0.64rem',
                    fontWeight: 800,
                    color: '#BAE6FD',
                  }}
                >
                  📅 {isEn ? selectedEntry.spawnRuleEn : `登场条件：${selectedEntry.spawnRuleZh}`}
                </Box>
              </Stack>

              <Typography sx={{ fontSize: '0.74rem', color: '#E2E8F0', lineHeight: 1.5 }}>
                {isEn ? selectedEntry.descEn : selectedEntry.descZh}
              </Typography>

              <Box
                sx={{
                  px: 1.0,
                  py: 0.65,
                  borderRadius: 1.1,
                  bgcolor: 'rgba(250, 204, 21, 0.1)',
                  border: '1px solid rgba(250, 204, 21, 0.35)',
                }}
              >
                <Typography sx={{ fontSize: '0.7rem', color: '#FDE68A', fontWeight: 800, lineHeight: 1.4 }}>
                  💡 {isEn ? `Counter Tip: ${selectedEntry.tipEn}` : `克制建议：${selectedEntry.tipZh}`}
                </Typography>
              </Box>
            </Stack>

            {/* Hunter Kill Mastery & Bounty Card */}
            <Stack
              spacing={0.65}
              sx={{
                p: 1.05,
                borderRadius: 1.5,
                bgcolor: selectedMastery.claimableTier
                  ? 'rgba(250, 204, 21, 0.12)'
                  : 'rgba(11, 18, 33, 0.82)',
                border: `2px solid ${selectedMastery.claimableTier ? BRAWL_YELLOW : BRAWL_INK}`,
              }}
            >
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.6 }}>
                <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
                  <Typography sx={{ fontSize: '0.74rem', fontWeight: 900, color: '#FFFFFF' }}>
                    🎯 {isEn ? 'Hunter Mastery' : '猎手击杀熟练度'}
                  </Typography>
                  <Box
                    sx={{
                      px: 0.55,
                      py: 0.08,
                      borderRadius: 0.6,
                      bgcolor: selectedMastery.currentBonus > 0 ? 'rgba(74, 222, 128, 0.2)' : 'rgba(148, 163, 184, 0.16)',
                      border: `1px solid ${selectedMastery.currentBonus > 0 ? '#4ADE80' : '#475569'}`,
                      fontSize: '0.6rem',
                      fontWeight: 900,
                      color: selectedMastery.currentBonus > 0 ? '#4ADE80' : '#94A3B8',
                    }}
                  >
                    {selectedMastery.currentBonus > 0
                      ? isEn
                        ? `+${Math.round(selectedMastery.currentBonus * 100)}% DMG`
                        : `永久对该类增伤 +${Math.round(selectedMastery.currentBonus * 100)}%`
                      : isEn
                        ? 'Tier 0 / 3'
                        : '未解锁永久增伤'}
                  </Box>
                </Stack>
                <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 900, color: '#CBD5E1' }}>
                  {isEn ? `Kills: ${selectedKills}` : `累计击杀：${selectedKills}`}
                  {selectedMastery.unlockedTier < 3 ? ` / ${selectedMastery.nextTarget}` : ' (MAX)'}
                </Typography>
              </Stack>

              {/* 3-Tier Mastery Progress Strip */}
              <Stack direction="row" spacing={0.55}>
                {selectedMastery.thresholds.map((th, idx) => {
                  const tierNum = idx + 1;
                  const pct = Math.min(100, Math.round((selectedKills / th) * 100));
                  const claimed = selectedMastery.claimedTier >= tierNum;
                  const reached = selectedKills >= th;
                  const dmgPct = [3, 6, 10][idx];
                  return (
                    <Box
                      key={tierNum}
                      sx={{
                        flex: 1,
                        p: 0.55,
                        borderRadius: 1,
                        bgcolor: claimed
                          ? 'rgba(34, 197, 94, 0.14)'
                          : reached
                            ? 'rgba(250, 204, 21, 0.16)'
                            : 'rgba(15, 23, 42, 0.78)',
                        border: `1.5px solid ${claimed ? '#22C55E' : reached ? BRAWL_YELLOW : 'rgba(255,255,255,0.1)'}`,
                      }}
                    >
                      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.3 }}>
                        <Typography sx={{ fontSize: '0.58rem', fontWeight: 900, color: claimed ? '#4ADE80' : reached ? BRAWL_YELLOW : '#94A3B8' }}>
                          T{tierNum} · +{dmgPct}%
                        </Typography>
                        <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.56rem', color: '#CBD5E1' }}>
                          {claimed ? '✓' : `${th}杀`}
                        </Typography>
                      </Stack>
                      <Box sx={{ height: 5, borderRadius: 99, bgcolor: 'rgba(2,6,23,0.85)', overflow: 'hidden' }}>
                        <Box
                          sx={{
                            width: `${pct}%`,
                            height: '100%',
                            bgcolor: claimed ? '#22C55E' : reached ? BRAWL_YELLOW : '#38BDF8',
                            transition: 'width 0.2s ease',
                          }}
                        />
                      </Box>
                    </Box>
                  );
                })}
              </Stack>

              {selectedMastery.claimableTier !== null && onClaimMastery ? (
                <Button
                  fullWidth
                  size="small"
                  onClick={() =>
                    onClaimMastery(
                      selectedKind,
                      selectedMastery.claimableTier!,
                      selectedMastery.claimableReward,
                    )
                  }
                  sx={{
                    ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK),
                    height: 32,
                    fontSize: '0.72rem',
                  }}
                >
                  {isEn
                    ? `Claim T${selectedMastery.claimableTier} Bounty (+${selectedMastery.claimableReward}G & Permanent DMG)`
                    : `领取 T${selectedMastery.claimableTier} 赏金：+${selectedMastery.claimableReward}G & 激活永久增伤`}
                </Button>
              ) : null}
            </Stack>
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
