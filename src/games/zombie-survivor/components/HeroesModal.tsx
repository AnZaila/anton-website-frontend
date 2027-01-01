import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import FlashOnRoundedIcon from '@mui/icons-material/FlashOnRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

import {
  AURAS,
  AURA_MAP,
  MAX_WEAPON_LEVEL,
  OUTFITS,
  OUTFIT_MAP,
  type AuraId,
  type OutfitId,
  type StarPowerId,
  type ZombieMetaProgress,
} from '../data/config';
import {
  playCryoShatter,
  playExplosionSound,
  playLaserFire,
  playOrbitalStrike,
  playSawCleave,
  playWeaponShot,
} from '../engine/AudioSynth';
import { VFXSystem3D } from '../engine/VFXSystem';
import { buildSurvivor3D, updateSurvivorRig3D, type SurvivorRig3D } from '../models/CharacterBuilder';
import {
  BRAWL_INK,
  BRAWL_PANEL_BG,
  BRAWL_TEXT_OUTLINE,
  BRAWL_TEXT_OUTLINE_SM,
  BRAWL_YELLOW,
  BRAWL_YELLOW_LIP,
  brawlBtnSx,
} from './BrawlEffects';
import { StarPowerSelector } from './StarPowerSelector';

type Props = {
  open: boolean;
  isEn: boolean;
  progress: ZombieMetaProgress;
  onClose: () => void;
  onOutfitAction: (id: OutfitId) => void;
  onAuraAction: (id: AuraId) => void;
  onStarPowerAction: (spId: StarPowerId) => void;
};

export function HeroesModal({
  open,
  isEn,
  progress,
  onClose,
  onOutfitAction,
  onAuraAction,
  onStarPowerAction,
}: Props) {
  const [tab, setTab] = useState<'suits' | 'auras'>('suits');
  const [selectedOutfit, setSelectedOutfit] = useState<OutfitId>(progress.selectedOutfit);
  const [selectedAura, setSelectedAura] = useState<AuraId>(progress.selectedAura);
  const [demoPulse, setDemoPulse] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const triggerUltRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedOutfit(progress.selectedOutfit);
      setSelectedAura(progress.selectedAura);
    }
  }, [open, progress.selectedOutfit, progress.selectedAura]);

  const outfitSpec = OUTFIT_MAP[selectedOutfit] ?? OUTFITS[0];
  const auraSpec = AURA_MAP[selectedAura] ?? AURAS[0];

  const outfitUnlocked = progress.unlockedOutfits.includes(selectedOutfit);
  const outfitEquipped = progress.selectedOutfit === selectedOutfit;
  const outfitCanAfford = progress.gold >= outfitSpec.cost;

  const auraUnlocked = progress.unlockedAuras.includes(selectedAura);
  const auraEquipped = progress.selectedAura === selectedAura;
  const auraCanAfford = progress.gold >= auraSpec.cost;

  const weaponId = progress.selectedWeapon;
  const weaponMasterwork = (progress.weaponLevels[weaponId] ?? 0) >= MAX_WEAPON_LEVEL;

  const handleDemoUlt = useCallback(() => {
    setDemoPulse((v) => v + 1);
    triggerUltRef.current?.();
  }, []);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B1224');
    scene.fog = new THREE.FogExp2('#0B1224', 0.036);

    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 80);

    const hemi = new THREE.HemisphereLight('#BAE6FD', '#1E293B', 1.15);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#FFFBEB', 1.9);
    keyLight.position.set(5, 11, 7);
    scene.add(keyLight);
    const accentColor = tab === 'auras' && selectedAura !== 'none' ? auraSpec.color : outfitSpec.ultColor;
    const rimLight = new THREE.PointLight(accentColor, 4.8, 18, 1.5);
    rimLight.position.set(-4.2, 3.0, -3.5);
    scene.add(rimLight);

    const floorGeo = new THREE.CircleGeometry(14, 40);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#111C33', roughness: 0.82, metalness: 0.25 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const grid = new THREE.GridHelper(24, 24, '#1E3A8A', '#172554');
    grid.position.y = 0.012;
    scene.add(grid);

    const pedGeo = new THREE.CylinderGeometry(1.65, 1.92, 0.16, 32);
    const pedMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.65, roughness: 0.35 });
    const pedestal = new THREE.Mesh(pedGeo, pedMat);
    pedestal.position.y = 0.08;
    scene.add(pedestal);

    const pedRingGeo = new THREE.RingGeometry(1.68, 1.86, 36);
    const pedRingMat = new THREE.MeshBasicMaterial({ color: accentColor, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    const pedRing = new THREE.Mesh(pedRingGeo, pedRingMat);
    pedRing.rotation.x = -Math.PI / 2;
    pedRing.position.y = 0.17;
    scene.add(pedRing);

    const vfx = new VFXSystem3D(scene);
    vfx.setDensity('high');

    const rig: SurvivorRig3D = buildSurvivor3D(selectedOutfit, weaponId, {
      auraId: selectedAura,
      masterwork: weaponMasterwork,
    });
    rig.root.position.set(0, 0.16, 0);
    scene.add(rig.root);

    if (tab === 'auras') {
      camera.position.set(2.4, 2.35, 3.85);
      camera.lookAt(0, 0.65, 0);
    } else {
      camera.position.set(2.5, 2.45, 4.75);
      camera.lookAt(0, 1.05, -0.3);
    }

    const scheduled: { delay: number; fn: () => void }[] = [];
    let yaw = 0.32;
    let userDragging = false;
    let lastPtrX = 0;
    let animTime = 0;
    let recoil = 0;
    let muzzleFlash = 0;
    let shieldTimer = 0;
    let offsetX = 0;
    let offsetZ = 0;
    let autoDemoCd = tab === 'suits' ? 0.55 : 0.4;

    const performShowcase = () => {
      scheduled.length = 0;
      if (tab === 'auras') {
        const col = auraSpec.color || '#FACC15';
        vfx.spawnShockwave(0, 0, 3.0, col, 0.42);
        vfx.spawnBurst(0, 0.55, 0, col, 14, 6.2, 0.95);
        return;
      }

      // Hero Ultimate Live 3D Showcase!
      if (selectedOutfit === 'agent') {
        // Sky-to-ground Golden Orbital Nuclear Pulse!
        playOrbitalStrike();
        vfx.spawnSkyBeam(0, -2.8, 1.6, '#FACC15', 0.85);
        vfx.spawnShockwave(0, -2.8, 4.6, '#FACC15', 0.55);
        vfx.spawnBurst(0, 1.2, -2.8, '#FEF08A', 20, 8.5, 1.15);
      } else if (selectedOutfit === 'hazmat') {
        // Absolute Zero Cryo Domain with 3D Ice Spikes!
        playCryoShatter();
        vfx.spawnFrostPool(0, -1.8, 2.8, 2.9, 0);
        vfx.spawnShockwave(0, 0, 4.2, '#38BDF8', 0.48);
      } else if (selectedOutfit === 'cowboy') {
        // High Noon Golden Fanning Volley INTO background!
        yaw = Math.PI - 0.28;
        vfx.spawnShockwave(0, 0, 3.2, '#F59E0B', 0.36);
        for (let i = 0; i < 5; i += 1) {
          scheduled.push({
            delay: i * 0.14,
            fn: () => {
              recoil = 1;
              muzzleFlash = 1;
              playWeaponShot('rifle', 0.5);
              const a = yaw + (i - 2) * 0.16;
              vfx.spawnBeam(0, 1.15, 0, Math.sin(a) * 8.5, 1.15, Math.cos(a) * 8.5, '#FACC15', true, 0.22);
              vfx.spawnBurst(Math.sin(a) * 1.1, 1.15, Math.cos(a) * 1.1, '#FB923C', 6, 5.5, 0.85);
            },
          });
        }
      } else if (selectedOutfit === 'ninja') {
        // Thunder Shadow-Blade Dash Dance!
        const pts: [number, number][] = [
          [-1.8, -1.4],
          [1.8, -1.8],
          [0, 0],
        ];
        pts.forEach(([px, pz], idx) => {
          scheduled.push({
            delay: idx * 0.2,
            fn: () => {
              playSawCleave();
              vfx.spawnDashGhost(offsetX, offsetZ, yaw, '#EC4899', 0.45);
              vfx.spawnBeam(offsetX, 1.0, offsetZ, px, 1.0, pz, '#EC4899', true, 0.28);
              vfx.spawnShockwave(px, pz, 2.2, '#38BDF8', 0.3);
              offsetX = px;
              offsetZ = pz;
            },
          });
        });
      } else if (selectedOutfit === 'riot') {
        // Fortress Aegis Energy Shield Dome + Seismic Shockwaves!
        shieldTimer = 2.4;
        playLaserFire();
        vfx.spawnShockwave(0, 0, 4.4, '#38BDF8', 0.48);
        vfx.spawnShockwave(0, 0, 3.2, '#FACC15', 0.38);
        vfx.spawnBurst(0, 1.1, 0, '#7DD3FC', 16, 7.0, 1.0);
      } else {
        // Space Marine Hellfire Airstrike!
        const strikes: [number, number][] = [
          [-1.8, -2.2],
          [1.7, -2.5],
          [0, -3.4],
        ];
        strikes.forEach(([sx, sz], idx) => {
          scheduled.push({
            delay: idx * 0.22,
            fn: () => {
              playExplosionSound();
              vfx.spawnCinematicExplosion(sx, sz, 2.6, '#F97316');
              vfx.spawnFirePool(sx, sz, 1.6, 0, 2.4, 0);
            },
          });
        });
      }
    };

    triggerUltRef.current = () => {
      autoDemoCd = 3.8;
      performShowcase();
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
      recoil = Math.max(0, recoil - dt * 7);
      muzzleFlash = Math.max(0, muzzleFlash - dt * 14);
      shieldTimer = Math.max(0, shieldTimer - dt);
      pedRing.rotation.z = animTime * 0.8;

      if (!userDragging) {
        yaw += dt * (tab === 'auras' ? 0.58 : 0.36);
      }

      autoDemoCd -= dt;
      if (autoDemoCd <= 0) {
        autoDemoCd = tab === 'suits' ? 3.8 : 4.2;
        performShowcase();
      }

      for (let i = scheduled.length - 1; i >= 0; i -= 1) {
        scheduled[i].delay -= dt;
        if (scheduled[i].delay <= 0) {
          const fn = scheduled.splice(i, 1)[0].fn;
          fn();
        }
      }

      rig.root.position.set(offsetX, 0.16, offsetZ);
      rig.root.rotation.y = yaw;
      updateSurvivorRig3D(rig, {
        time: animTime,
        dt,
        walkPhase: 0,
        moving: false,
        recoil,
        muzzleFlash,
        hurtFlash: 0,
        firing: recoil > 0.1,
        shieldActive: shieldTimer > 0,
      });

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
      triggerUltRef.current = null;
      vfx.clearAll();
      floorGeo.dispose();
      floorMat.dispose();
      pedGeo.dispose();
      pedMat.dispose();
      pedRingGeo.dispose();
      pedRingMat.dispose();
      renderer.dispose();
    };
  }, [open, tab, selectedOutfit, selectedAura, weaponId, weaponMasterwork, outfitSpec, auraSpec]);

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
          maxWidth: 880,
          height: { xs: '90%', sm: 580 },
          maxHeight: '94%',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 2.4,
          background: BRAWL_PANEL_BG,
          border: `3px solid ${BRAWL_INK}`,
          boxShadow: `inset 0 3px 0 rgba(255,255,255,0.22), 0 8px 0 ${BRAWL_INK}, 0 20px 44px rgba(0,0,0,0.78)`,
          overflow: 'hidden',
          animation: 'brawlHeroesPop 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
          '@keyframes brawlHeroesPop': {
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
            py: 1.0,
            background: 'linear-gradient(180deg, #0284C7 0%, #075985 100%)',
            borderBottom: `3px solid ${BRAWL_INK}`,
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
            gap: 1,
          }}
        >
          <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Typography sx={{ fontSize: '1.15rem', lineHeight: 1 }}>🦸</Typography>
            <Box>
              <Typography
                sx={{
                  fontWeight: 900,
                  fontSize: { xs: '0.92rem', sm: '1.06rem' },
                  color: BRAWL_YELLOW,
                  textShadow: BRAWL_TEXT_OUTLINE,
                  lineHeight: 1.1,
                }}
              >
                {isEn ? '3D HEROES & FOOT AURAS' : '3D 英雄涂装 & 脚底光环'}
              </Typography>
              <Typography sx={{ fontSize: '0.6rem', color: '#E0F2FE', mt: 0.1 }}>
                {isEn ? 'Inspect 3D outfits, live Ultimates, Star Powers & 3D Auras' : '点击左侧预览 3D 英雄、超技特效、星徽之力与脚底光环'}
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={0.7} sx={{ alignItems: 'center' }}>
            {/* Top Mode Switcher: Suits vs Foot Auras */}
            <Stack direction="row" spacing={0.45}>
              {(
                [
                  { id: 'suits' as const, zh: `英雄 (${progress.unlockedOutfits.length}/${OUTFITS.length})`, en: 'Heroes' },
                  { id: 'auras' as const, zh: `光环 (${progress.unlockedAuras.length}/${AURAS.length})`, en: 'Auras' },
                ] as const
              ).map((t) => {
                const active = tab === t.id;
                return (
                  <Button
                    key={t.id}
                    size="small"
                    onClick={() => setTab(t.id)}
                    sx={{
                      ...(active
                        ? brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK)
                        : brawlBtnSx('#334155', '#1E293B', '#0F172A', '#CBD5E1')),
                      height: 30,
                      px: { xs: 0.75, sm: 1.1 },
                      fontSize: '0.66rem',
                    }}
                  >
                    {isEn ? t.en : t.zh}
                  </Button>
                );
              })}
            </Stack>

            <Box
              sx={{
                display: { xs: 'none', sm: 'block' },
                px: 0.95,
                py: 0.28,
                borderRadius: 1.1,
                bgcolor: 'rgba(15, 23, 42, 0.75)',
                border: `2px solid ${BRAWL_INK}`,
                fontFamily: 'var(--font-mono)',
                fontSize: '0.74rem',
                fontWeight: 900,
                color: BRAWL_YELLOW,
              }}
            >
              💰 {progress.gold}G
            </Box>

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
        </Stack>

        {/* Left-Right Master-Detail Split */}
        <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'row', overflow: 'hidden' }}>
          {/* LEFT COLUMN: Outfits OR Auras Selector */}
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
            {tab === 'suits'
              ? OUTFITS.map((o) => {
                  const active = o.id === selectedOutfit;
                  const isUnlocked = progress.unlockedOutfits.includes(o.id);
                  const isEquipped = progress.selectedOutfit === o.id;
                  return (
                    <Box
                      key={o.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedOutfit(o.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setSelectedOutfit(o.id);
                      }}
                      sx={{
                        p: { xs: 0.65, sm: 0.85 },
                        borderRadius: 1.25,
                        cursor: 'pointer',
                        background: active
                          ? 'linear-gradient(180deg, #1E3A8A 0%, #172554 100%)'
                          : 'rgba(20, 32, 62, 0.62)',
                        border: `2px solid ${active ? o.ultColor : isEquipped ? BRAWL_YELLOW : BRAWL_INK}`,
                        borderLeft: `4px solid ${o.ultColor}`,
                        boxShadow: active ? `0 3px 0 ${BRAWL_INK}, 0 0 12px ${o.ultColor}44` : 'none',
                        opacity: isUnlocked || active ? 1 : 0.78,
                        transition: 'all 0.12s ease',
                        '&:hover': { borderColor: o.ultColor },
                      }}
                    >
                      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                        <Stack direction="row" spacing={0.55} sx={{ alignItems: 'center', minWidth: 0 }}>
                          <Box
                            sx={{
                              width: 12,
                              height: 12,
                              borderRadius: '3px',
                              bgcolor: o.primary,
                              border: `2px solid ${o.accent}`,
                              flexShrink: 0,
                            }}
                          />
                          <Typography
                            sx={{
                              fontWeight: 900,
                              fontSize: { xs: '0.68rem', sm: '0.76rem' },
                              color: active ? '#FFFFFF' : '#CBD5E1',
                              lineHeight: 1.2,
                            }}
                            noWrap
                          >
                            {isEn ? o.nameEn : o.nameZh}
                          </Typography>
                        </Stack>
                      </Stack>
                      <Stack direction="row" spacing={0.45} sx={{ alignItems: 'center', justifyContent: 'space-between', mt: 0.3 }}>
                        <Typography sx={{ fontSize: '0.56rem', color: o.ultColor, fontWeight: 800 }} noWrap>
                          ★ {isEn ? o.ultNameEn : o.ultNameZh}
                        </Typography>
                        <Typography
                          sx={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.56rem',
                            fontWeight: 900,
                            color: isEquipped ? BRAWL_YELLOW : isUnlocked ? '#4ADE80' : '#FB923C',
                            flexShrink: 0,
                          }}
                        >
                          {isEquipped ? (isEn ? 'ON' : '出战') : isUnlocked ? (isEn ? 'Owned' : '已有') : `🔒${o.cost}G`}
                        </Typography>
                      </Stack>
                    </Box>
                  );
                })
              : AURAS.map((a) => {
                  const active = a.id === selectedAura;
                  const isUnlocked = progress.unlockedAuras.includes(a.id);
                  const isEquipped = progress.selectedAura === a.id;
                  return (
                    <Box
                      key={a.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedAura(a.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setSelectedAura(a.id);
                      }}
                      sx={{
                        p: { xs: 0.65, sm: 0.85 },
                        borderRadius: 1.25,
                        cursor: 'pointer',
                        background: active
                          ? 'linear-gradient(180deg, #1E3A8A 0%, #172554 100%)'
                          : 'rgba(20, 32, 62, 0.62)',
                        border: `2px solid ${active ? a.color : isEquipped ? BRAWL_YELLOW : BRAWL_INK}`,
                        borderLeft: `4px solid ${a.color}`,
                        boxShadow: active ? `0 3px 0 ${BRAWL_INK}, 0 0 12px ${a.color}44` : 'none',
                        opacity: isUnlocked || active ? 1 : 0.78,
                        transition: 'all 0.12s ease',
                        '&:hover': { borderColor: a.color },
                      }}
                    >
                      <Stack direction="row" spacing={0.55} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                        <Stack direction="row" spacing={0.55} sx={{ alignItems: 'center', minWidth: 0 }}>
                          <Box
                            sx={{
                              width: 12,
                              height: 12,
                              borderRadius: '50%',
                              bgcolor: a.color,
                              boxShadow: a.id !== 'none' ? `0 0 8px ${a.color}` : 'none',
                              flexShrink: 0,
                            }}
                          />
                          <Typography
                            sx={{
                              fontWeight: 900,
                              fontSize: { xs: '0.68rem', sm: '0.76rem' },
                              color: active ? '#FFFFFF' : '#CBD5E1',
                              lineHeight: 1.2,
                            }}
                            noWrap
                          >
                            {isEn ? a.nameEn : a.nameZh}
                          </Typography>
                        </Stack>
                      </Stack>
                      <Stack direction="row" sx={{ justifyContent: 'flex-end', mt: 0.3 }}>
                        <Typography
                          sx={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.56rem',
                            fontWeight: 900,
                            color: isEquipped ? BRAWL_YELLOW : isUnlocked ? '#4ADE80' : '#FB923C',
                          }}
                        >
                          {isEquipped ? (isEn ? 'ON' : '佩戴中') : isUnlocked ? (isEn ? 'Owned' : '已拥有') : `🔒${a.cost}G`}
                        </Typography>
                      </Stack>
                    </Box>
                  );
                })}
          </Stack>

          {/* RIGHT COLUMN: Live 3D Stage + Hero/Aura Details + Star Power + Equip */}
          <Stack spacing={0.95} sx={{ flex: 1, minWidth: 0, p: { xs: 1.0, sm: 1.3 }, overflowY: 'auto' }}>
            {/* Live Interactive 3D Stage */}
            <Box
              sx={{
                position: 'relative',
                width: '100%',
                height: { xs: 200, sm: 256 },
                flexShrink: 0,
                borderRadius: 1.8,
                overflow: 'hidden',
                border: `2.5px solid ${tab === 'auras' ? auraSpec.color : outfitSpec.ultColor}`,
                boxShadow: `inset 0 0 28px ${(tab === 'auras' ? auraSpec.color : outfitSpec.ultColor)}28, 0 4px 0 ${BRAWL_INK}`,
                bgcolor: '#0B1224',
                cursor: 'grab',
                '&:active': { cursor: 'grabbing' },
              }}
            >
              <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }} />

              {/* Top-left Name & Active Ultimate / Aura Badge */}
              <Box sx={{ position: 'absolute', top: 8, left: 10, pointerEvents: 'none' }}>
                <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
                  <Typography
                    sx={{
                      fontWeight: 900,
                      fontSize: { xs: '0.88rem', sm: '1.05rem' },
                      color: '#FFFFFF',
                      textShadow: BRAWL_TEXT_OUTLINE,
                    }}
                  >
                    {tab === 'suits'
                      ? isEn ? outfitSpec.nameEn : outfitSpec.nameZh
                      : isEn ? auraSpec.nameEn : auraSpec.nameZh}
                  </Typography>
                  <Box
                    sx={{
                      px: 0.65,
                      py: 0.1,
                      borderRadius: 0.7,
                      bgcolor: tab === 'suits' ? outfitSpec.ultColor : auraSpec.color,
                      border: `1.5px solid ${BRAWL_INK}`,
                      fontSize: '0.58rem',
                      fontWeight: 900,
                      color: BRAWL_INK,
                    }}
                  >
                    {tab === 'suits'
                      ? outfitEquipped ? (isEn ? 'ACTIVE' : '出战中') : outfitUnlocked ? (isEn ? 'OWNED' : '已解锁') : `${outfitSpec.cost}G`
                      : auraEquipped ? (isEn ? 'ACTIVE' : '佩戴中') : auraUnlocked ? (isEn ? 'OWNED' : '已解锁') : `${auraSpec.cost}G`}
                  </Box>
                </Stack>
                <Typography
                  key={`${tab}-${selectedOutfit}-${selectedAura}-${demoPulse}`}
                  sx={{ mt: 0.2, fontSize: '0.62rem', fontWeight: 800, color: '#FEF08A', textShadow: BRAWL_TEXT_OUTLINE_SM }}
                >
                  {tab === 'suits'
                    ? `⚡ ${isEn ? `Ultimate: ${outfitSpec.ultNameEn}` : `专属超级技能：${outfitSpec.ultNameZh}`}`
                    : `✨ ${isEn ? '3D Live Foot Aura Preview' : '3D 动态脚底光环实景预览'}`}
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

              {/* Bottom-right Cast Ultimate / Aura Pulse Demo Button */}
              <Button
                size="small"
                startIcon={tab === 'suits' ? <FlashOnRoundedIcon sx={{ fontSize: 15 }} /> : <AutoAwesomeRoundedIcon sx={{ fontSize: 15 }} />}
                onClick={handleDemoUlt}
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
                {tab === 'suits' ? (isEn ? 'Demo Ultimate' : '演示超级技能') : isEn ? 'Aura Burst' : '释放光环特效'}
              </Button>
            </Box>

            {/* Bottom Intel & Unlock/Equip Card */}
            {tab === 'suits' ? (
              <Stack
                spacing={0.85}
                sx={{
                  p: 1.15,
                  borderRadius: 1.6,
                  bgcolor: 'rgba(11, 18, 33, 0.84)',
                  border: `2px solid ${BRAWL_INK}`,
                }}
              >
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.6 }}>
                  <Box
                    sx={{
                      px: 0.85,
                      py: 0.25,
                      borderRadius: 0.85,
                      bgcolor: 'rgba(56, 189, 248, 0.16)',
                      border: '1px solid rgba(56, 189, 248, 0.45)',
                      fontSize: '0.68rem',
                      fontWeight: 900,
                      color: '#7DD3FC',
                    }}
                  >
                    🛡 {isEn ? outfitSpec.bonusTextEn : outfitSpec.bonusTextZh}
                  </Box>
                </Stack>

                <Box
                  sx={{
                    p: 0.9,
                    borderRadius: 1.2,
                    bgcolor: 'rgba(15, 23, 42, 0.78)',
                    borderLeft: `3.5px solid ${outfitSpec.ultColor}`,
                  }}
                >
                  <Typography sx={{ fontSize: '0.76rem', fontWeight: 900, color: outfitSpec.ultColor }}>
                    ★ {isEn ? outfitSpec.ultNameEn : outfitSpec.ultNameZh}
                  </Typography>
                  <Typography sx={{ fontSize: '0.7rem', color: '#CBD5E1', mt: 0.2, lineHeight: 1.45 }}>
                    {isEn ? outfitSpec.ultDescEn : outfitSpec.ultDescZh}
                  </Typography>
                </Box>

                <Button
                  fullWidth
                  disabled={!outfitUnlocked && !outfitCanAfford}
                  startIcon={!outfitUnlocked ? <LockOutlinedIcon sx={{ fontSize: 15 }} /> : undefined}
                  onClick={() => onOutfitAction(selectedOutfit)}
                  sx={{
                    ...(outfitEquipped
                      ? brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK)
                      : outfitUnlocked
                        ? brawlBtnSx('#38BDF8', '#0284C7', '#075985', '#FFFFFF')
                        : brawlBtnSx('#FB923C', '#D97706', '#78350F', '#FFFFFF')),
                    height: 38,
                    fontSize: '0.78rem',
                  }}
                >
                  {outfitEquipped
                    ? isEn ? '✓ Active Hero' : '✓ 当前出战英雄'
                    : outfitUnlocked
                      ? isEn ? 'Equip Hero' : '切换出战'
                      : isEn ? `Unlock Hero · ${outfitSpec.cost}G` : `解锁英雄涂装 · ${outfitSpec.cost}G`}
                </Button>

                {outfitUnlocked ? (
                  <StarPowerSelector
                    outfitId={selectedOutfit}
                    isEn={isEn}
                    gold={progress.gold}
                    unlocked={progress.unlockedStarPowers ?? []}
                    selected={progress.selectedStarPowers?.[selectedOutfit]}
                    onUnlockOrEquip={onStarPowerAction}
                  />
                ) : null}
              </Stack>
            ) : (
              <Stack
                spacing={0.85}
                sx={{
                  p: 1.15,
                  borderRadius: 1.6,
                  bgcolor: 'rgba(11, 18, 33, 0.84)',
                  border: `2px solid ${BRAWL_INK}`,
                }}
              >
                <Typography sx={{ fontSize: '0.76rem', color: '#E2E8F0', lineHeight: 1.5 }}>
                  {isEn ? auraSpec.descEn : auraSpec.descZh}
                </Typography>
                <Button
                  fullWidth
                  disabled={!auraUnlocked && !auraCanAfford}
                  startIcon={!auraUnlocked ? <LockOutlinedIcon sx={{ fontSize: 15 }} /> : undefined}
                  onClick={() => onAuraAction(selectedAura)}
                  sx={{
                    ...(auraEquipped
                      ? brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK)
                      : auraUnlocked
                        ? brawlBtnSx('#38BDF8', '#0284C7', '#075985', '#FFFFFF')
                        : brawlBtnSx('#FB923C', '#D97706', '#78350F', '#FFFFFF')),
                    height: 38,
                    fontSize: '0.78rem',
                  }}
                >
                  {auraEquipped
                    ? isEn ? '✓ Equipped Aura' : '✓ 当前佩戴光环'
                    : auraUnlocked
                      ? isEn ? 'Equip Aura' : '佩戴此光环'
                      : isEn ? `Unlock Aura · ${auraSpec.cost}G` : `解锁脚底光环 · ${auraSpec.cost}G`}
                </Button>
              </Stack>
            )}
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
