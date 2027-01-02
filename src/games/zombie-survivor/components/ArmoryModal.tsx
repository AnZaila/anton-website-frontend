import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import FlashOnRoundedIcon from '@mui/icons-material/FlashOnRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ZoomInRoundedIcon from '@mui/icons-material/ZoomInRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

import {
  MAX_WEAPON_LEVEL,
  WEAPONS,
  WEAPON_MAP,
  WEAPON_SKINS,
  getWeaponUpgradeCost,
  type AuraId,
  type LoadoutPreset,
  type OutfitId,
  type WeaponId,
  type WeaponSkinId,
  type ZombieMetaProgress,
} from '../data/config';
import { playWeaponShot } from '../engine/AudioSynth';
import { VFXSystem3D } from '../engine/VFXSystem';
import { buildSurvivor3D, updateSurvivorRig3D, type SurvivorRig3D } from '../models/CharacterBuilder';
import { buildWeapon3D, type Weapon3DModel } from '../models/WeaponBuilder';
import {
  BRAWL_GREEN_LIP,
  BRAWL_INK,
  BRAWL_PANEL_BG,
  BRAWL_TEXT_OUTLINE,
  BRAWL_TEXT_OUTLINE_SM,
  BRAWL_YELLOW,
  BRAWL_YELLOW_LIP,
  brawlBtnSx,
} from './BrawlEffects';
import { WeaponSvgIcon } from './GameIcons';
import { LoadoutPresetsBar } from './LoadoutPresetsBar';

type Props = {
  open: boolean;
  isEn: boolean;
  progress: ZombieMetaProgress;
  onClose: () => void;
  onWeaponAction: (id: WeaponId) => void;
  onWeaponUpgrade: (id: WeaponId) => void;
  onSetSecondaryWeapon?: (id: WeaponId) => void;
  onSelectWeaponSkin?: (weaponId: WeaponId, skinId: WeaponSkinId) => void;
  onSavePreset: (slotIdx: number) => void;
  onApplyPreset: (preset: LoadoutPreset) => void;
};

function StatBar({ label, valueText, pct, color }: { label: string; valueText: string; pct: number; color: string }) {
  return (
    <Box sx={{ flex: 1, minWidth: 96 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.25 }}>
        <Typography sx={{ fontSize: '0.6rem', fontWeight: 800, color: '#94A3B8' }}>{label}</Typography>
        <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', fontWeight: 900, color: '#F8FAFC' }}>
          {valueText}
        </Typography>
      </Stack>
      <Box
        sx={{
          height: 6,
          borderRadius: 99,
          bgcolor: '#0F172A',
          border: `1.5px solid ${BRAWL_INK}`,
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            width: `${Math.max(8, Math.min(100, pct))}%`,
            height: '100%',
            bgcolor: color,
            boxShadow: `0 0 8px ${color}88`,
          }}
        />
      </Box>
    </Box>
  );
}

export function ArmoryModal({
  open,
  isEn,
  progress,
  onClose,
  onWeaponAction,
  onWeaponUpgrade,
  onSetSecondaryWeapon,
  onSelectWeaponSkin,
  onSavePreset,
  onApplyPreset,
}: Props) {
  const [selectedId, setSelectedId] = useState<WeaponId>(progress.selectedWeapon);
  const [closeup, setCloseup] = useState(false);
  const [firingBadge, setFiringBadge] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const triggerFireRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedId(progress.selectedWeapon);
    }
  }, [open, progress.selectedWeapon]);

  const spec = WEAPON_MAP[selectedId] ?? WEAPONS[0];
  const unlocked = progress.unlockedWeapons.includes(selectedId);
  const equipped = progress.selectedWeapon === selectedId;
  const isSecondary = progress.secondaryWeapon === selectedId;
  const activeSkin: WeaponSkinId = progress.selectedWeaponSkins?.[selectedId] ?? 'default';
  const weaponKillCount = progress.weaponKills?.[selectedId] ?? 0;
  const wLv = progress.weaponLevels[selectedId] ?? 0;
  const maxed = wLv >= MAX_WEAPON_LEVEL;
  const upgCost = getWeaponUpgradeCost(spec, wLv);
  const canAfford = progress.gold >= spec.cost;
  const canUpgrade = unlocked && !maxed && progress.gold >= upgCost;

  const effDmg = Math.round(spec.damage * (1 + wLv * 0.12));
  const effRate = spec.fireRate * (1 + wLv * 0.04);

  const handleTestFire = useCallback(() => {
    if (closeup) setCloseup(false);
    triggerFireRef.current?.();
  }, [closeup]);

  const outfitId: OutfitId = progress.selectedOutfit;
  const auraId: AuraId = progress.selectedAura;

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
    keyLight.position.set(5, 10, 7);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(spec.color, 4.8, 18, 1.5);
    rimLight.position.set(-4.2, 3.0, -3.5);
    scene.add(rimLight);

    // Cyber Armory Pedestal & Range Floor
    const floorGeo = new THREE.CircleGeometry(14, 40);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#111C33', roughness: 0.82, metalness: 0.25 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const grid = new THREE.GridHelper(24, 24, '#1E3A8A', '#172554');
    grid.position.y = 0.012;
    scene.add(grid);

    const pedGeo = new THREE.CylinderGeometry(1.55, 1.82, 0.16, 32);
    const pedMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.68, roughness: 0.32 });
    const pedestal = new THREE.Mesh(pedGeo, pedMat);
    pedestal.position.y = 0.08;
    scene.add(pedestal);

    const pedRingGeo = new THREE.RingGeometry(1.58, 1.76, 36);
    const pedRingMat = new THREE.MeshBasicMaterial({ color: spec.color, side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
    const pedRing = new THREE.Mesh(pedRingGeo, pedRingMat);
    pedRing.rotation.x = -Math.PI / 2;
    pedRing.position.y = 0.17;
    scene.add(pedRing);

    const vfx = new VFXSystem3D(scene);
    vfx.setDensity('high');

    let heroRig: SurvivorRig3D | null = null;
    let soloWeapon: Weapon3DModel | null = null;
    const soloHolder = new THREE.Group();
    scene.add(soloHolder);

    if (closeup) {
      soloWeapon = buildWeapon3D(selectedId, maxed, activeSkin);
      soloWeapon.group.scale.setScalar(2.45);
      soloWeapon.group.position.set(0, 1.15, -0.45);
      soloHolder.add(soloWeapon.group);
      camera.position.set(2.4, 1.85, 3.2);
      camera.lookAt(0, 1.12, 0);
    } else {
      heroRig = buildSurvivor3D(outfitId, selectedId, { auraId, masterwork: maxed, weaponSkin: activeSkin });
      heroRig.root.position.set(0, 0.16, 0);
      scene.add(heroRig.root);
      camera.position.set(2.6, 2.55, 4.6);
      camera.lookAt(0.15, 1.05, -0.6);
    }

    const tmpMuzzle = new THREE.Vector3();
    const tmpOffMuzzle = new THREE.Vector3();

    // Shoot INTO the background (-Z / diagonally forward-right away from camera), NEVER toward the viewer!
    const DEMO_BASE_YAW = Math.PI - 0.35;
    let yaw = closeup ? 0.65 : DEMO_BASE_YAW;
    let userDragging = false;
    let lastPtrX = 0;
    let animTime = 0;
    let recoil = 0;
    let muzzleFlash = 0;
    let demoTimer = closeup ? 0 : 2.0;
    let fireCd = closeup ? 99 : 0.25;
    setFiringBadge(!closeup);

    const emitShot = () => {
      if (!heroRig) return;
      heroRig.root.rotation.y = yaw;
      heroRig.root.updateMatrixWorld(true);
      heroRig.weaponModel.muzzle.getWorldPosition(tmpMuzzle);
      const hasOff = Boolean(heroRig.offhandModel);
      if (heroRig.offhandModel) {
        heroRig.offhandModel.muzzle.getWorldPosition(tmpOffMuzzle);
      }
      const mx = tmpMuzzle.x;
      const my = tmpMuzzle.y || 1.1;
      const mz = tmpMuzzle.z;
      const omx = hasOff ? tmpOffMuzzle.x : mx;
      const omy = hasOff ? tmpOffMuzzle.y || 1.1 : my;
      const omz = hasOff ? tmpOffMuzzle.z : mz;
      const ux = Math.sin(yaw);
      const uz = Math.cos(yaw);

      recoil = 1;
      muzzleFlash = 1;
      playWeaponShot(selectedId, 0.55);
      vfx.flashMuzzleLight(mx, my + 0.25, mz, spec.color, 9.0);

      if (spec.isBeam) {
        vfx.spawnBeam(mx, my, mz, mx + ux * 11, my, mz + uz * 11, spec.color, true, 0.28);
        vfx.spawnShockwave(mx + ux * 5.2, mz + uz * 5.2, 2.2, spec.color, 0.28);
      } else if (spec.isFlame) {
        vfx.spawnFlameJet(mx, my, mz, ux, uz, 6.2);
      } else if (spec.isVoid) {
        vfx.spawnShockwave(mx + ux * 4.5, mz + uz * 4.5, 3.8, '#A855F7', 0.42);
        vfx.spawnBurst(mx + ux * 4.5, my, mz + uz * 4.5, '#FACC15', 14, 7.0, 1.0);
      } else if (spec.isArc) {
        const midX = mx + ux * 3.8 - uz * (Math.random() - 0.5) * 1.6;
        const midZ = mz + uz * 3.8 + ux * (Math.random() - 0.5) * 1.6;
        vfx.spawnBeam(mx, my, mz, midX, my, midZ, '#22D3EE', true, 0.22);
        vfx.spawnBeam(midX, my, midZ, mx + ux * 7.5, my, mz + uz * 7.5, '#FACC15', true, 0.22);
        vfx.spawnBurst(mx + ux * 7.5, my, mz + uz * 7.5, '#38BDF8', 8, 6.2, 0.85);
      } else if (spec.isHoming || spec.splashRadius > 0) {
        vfx.spawnMuzzleBlast(mx, my, mz, ux, uz, spec.color, true);
        vfx.spawnCinematicExplosion(mx + ux * 5.2, mz + uz * 5.2, 2.5, spec.color);
      } else {
        vfx.spawnMuzzleBlast(mx, my, mz, ux, uz, spec.color, spec.id === 'shotgun');
        if (hasOff) vfx.spawnMuzzleBlast(omx, omy, omz, ux, uz, spec.color, false);
        vfx.spawnShellCasing(mx, my, mz, ux, uz);
        if (hasOff) vfx.spawnShellCasing(omx, omy, omz, ux, uz);
        const cnt = Math.min(5, Math.max(1, spec.pellets));
        for (let i = 0; i < cnt; i += 1) {
          const useLeft = hasOff && i % 2 === 1;
          const sx = useLeft ? omx : mx;
          const sy = useLeft ? omy : my;
          const sz = useLeft ? omz : mz;
          const fan = hasOff
            ? (Math.random() - 0.5) * 0.08
            : cnt > 1
              ? (i - (cnt - 1) / 2) * 0.08
              : (Math.random() - 0.5) * spec.spread;
          const a = yaw + fan;
          vfx.spawnBeam(sx, sy, sz, sx + Math.sin(a) * 8.4, sy, sz + Math.cos(a) * 8.4, spec.color, false, 0.12);
        }
      }
    };

    triggerFireRef.current = () => {
      demoTimer = 2.0;
      fireCd = 0;
      yaw = DEMO_BASE_YAW;
      setFiringBadge(true);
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
      pedRing.rotation.z = -animTime * 0.85;

      if (closeup) {
        if (!userDragging) yaw += dt * 0.85;
        soloHolder.rotation.y = yaw;
        soloHolder.position.y = Math.sin(animTime * 2.4) * 0.06;
        if (soloWeapon?.spinner) {
          soloWeapon.spinner.rotation.z += 0.25;
        }
      } else if (heroRig) {
        if (demoTimer > 0) {
          demoTimer = Math.max(0, demoTimer - dt);
          fireCd -= dt;
          if (!userDragging) {
            const p = 1 - demoTimer / 2.0;
            yaw = DEMO_BASE_YAW + Math.sin(p * Math.PI * 2) * 0.34;
          }
          if (fireCd <= 0) {
            emitShot();
            const rate = Math.max(1.8, Math.min(11, spec.fireRate));
            fireCd = 1 / rate;
          }
          if (demoTimer <= 0) {
            setFiringBadge(false);
          }
        } else if (!userDragging) {
          yaw += dt * 0.42;
        }

        heroRig.root.rotation.y = yaw;
        updateSurvivorRig3D(heroRig, {
          time: animTime,
          dt,
          walkPhase: 0,
          moving: false,
          recoil,
          muzzleFlash,
          hurtFlash: 0,
          firing: demoTimer > 0,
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
      triggerFireRef.current = null;
      vfx.clearAll();
      floorGeo.dispose();
      floorMat.dispose();
      pedGeo.dispose();
      pedMat.dispose();
      pedRingGeo.dispose();
      pedRingMat.dispose();
      renderer.dispose();
    };
  }, [open, selectedId, outfitId, auraId, maxed, closeup, spec, activeSkin]);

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
          animation: 'brawlArmoryPop 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
          '@keyframes brawlArmoryPop': {
            '0%': { opacity: 0, transform: 'scale(0.92) translateY(14px)' },
            '100%': { opacity: 1, transform: 'scale(1) translateY(0)' },
          },
        }}
      >
        {/* Left-Right Master-Detail Split (Headerless full-bleed showcase) */}
        <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'row', overflow: 'hidden' }}>
          {/* LEFT COLUMN: Weapon List */}
          <Stack
            spacing={0.55}
            sx={{
              width: { xs: 126, sm: 228 },
              flexShrink: 0,
              p: { xs: 0.7, sm: 1.0 },
              borderRight: `2.5px solid ${BRAWL_INK}`,
              bgcolor: 'rgba(9, 15, 32, 0.68)',
              overflowY: 'auto',
            }}
          >
            {WEAPONS.map((w) => {
              const active = w.id === selectedId;
              const isUnlocked = progress.unlockedWeapons.includes(w.id);
              const isEquipped = progress.selectedWeapon === w.id;
              const lv = progress.weaponLevels[w.id] ?? 0;
              const isMax = lv >= MAX_WEAPON_LEVEL;
              return (
                <Box
                  key={w.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedId(w.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelectedId(w.id);
                  }}
                  sx={{
                    p: { xs: 0.65, sm: 0.85 },
                    borderRadius: 1.25,
                    cursor: 'pointer',
                    background: active
                      ? 'linear-gradient(180deg, #1E3A8A 0%, #172554 100%)'
                      : 'rgba(20, 32, 62, 0.62)',
                    border: `2px solid ${active ? w.color : isEquipped ? BRAWL_YELLOW : BRAWL_INK}`,
                    borderLeft: `4px solid ${w.color}`,
                    boxShadow: active ? `0 3px 0 ${BRAWL_INK}, 0 0 12px ${w.color}44` : 'none',
                    opacity: isUnlocked || active ? 1 : 0.78,
                    transition: 'all 0.12s ease',
                    '&:hover': { borderColor: w.color },
                  }}
                >
                  <Stack direction="row" spacing={0.55} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', minWidth: 0 }}>
                      <WeaponSvgIcon id={w.id} size={20} color={w.color} />
                      <Typography
                        sx={{
                          fontWeight: 900,
                          fontSize: { xs: '0.68rem', sm: '0.76rem' },
                          color: isMax ? '#FDE68A' : active ? '#FFFFFF' : '#CBD5E1',
                          lineHeight: 1.2,
                        }}
                        noWrap
                      >
                        {isEn ? w.nameEn : w.nameZh}
                      </Typography>
                    </Stack>
                  </Stack>
                  <Stack direction="row" spacing={0.45} sx={{ alignItems: 'center', justifyContent: 'space-between', mt: 0.3 }}>
                    <Typography sx={{ fontSize: '0.56rem', color: w.color, fontWeight: 800 }} noWrap>
                      {isEn ? w.tagEn : w.tagZh}
                    </Typography>
                    <Typography
                      sx={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.56rem',
                        fontWeight: 900,
                        color: isEquipped ? BRAWL_YELLOW : isUnlocked ? (isMax ? '#FACC15' : '#7DD3FC') : '#FB923C',
                        flexShrink: 0,
                      }}
                    >
                      {isEquipped
                        ? isEn ? 'ON' : '出战'
                        : isUnlocked
                          ? isMax ? '★Lv5' : `Lv.${lv}`
                          : `🔒${w.cost}G`}
                    </Typography>
                  </Stack>
                </Box>
              );
            })}
          </Stack>

          {/* RIGHT COLUMN: Live 3D Showcase + Stats + Actions + Presets */}
          <Stack spacing={0.95} sx={{ flex: 1, minWidth: 0, p: { xs: 1.0, sm: 1.3 }, overflowY: 'auto' }}>
            {/* 3D Interactive Stage */}
            <Box
              sx={{
                position: 'relative',
                width: '100%',
                height: { xs: 215, sm: 278 },
                flexShrink: 0,
                borderRadius: 1.8,
                overflow: 'hidden',
                border: `2.5px solid ${maxed ? BRAWL_YELLOW : spec.color}`,
                boxShadow: `inset 0 0 28px ${spec.color}28, 0 4px 0 ${BRAWL_INK}`,
                bgcolor: '#0B1224',
                cursor: 'grab',
                '&:active': { cursor: 'grabbing' },
              }}
            >
              <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }} />

              {/* Top-left Weapon Title & Level Badge */}
              <Box sx={{ position: 'absolute', top: 8, left: 10, pointerEvents: 'none' }}>
                <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                  <Typography
                    sx={{
                      fontWeight: 900,
                      fontSize: { xs: '0.88rem', sm: '1.05rem' },
                      color: maxed ? '#FDE68A' : '#FFFFFF',
                      textShadow: BRAWL_TEXT_OUTLINE,
                    }}
                  >
                    {isEn ? spec.nameEn : spec.nameZh}
                  </Typography>
                  <Box
                    sx={{
                      px: 0.65,
                      py: 0.1,
                      borderRadius: 0.7,
                      bgcolor: maxed ? BRAWL_YELLOW : spec.color,
                      border: `1.5px solid ${BRAWL_INK}`,
                      fontSize: '0.58rem',
                      fontWeight: 900,
                      color: BRAWL_INK,
                    }}
                  >
                    {maxed ? '★ Lv.5 宗师镀金' : unlocked ? `Lv.${wLv}` : isEn ? 'LOCKED' : '未解锁'}
                  </Box>
                  <Box
                    sx={{
                      px: 0.6,
                      py: 0.1,
                      borderRadius: 0.7,
                      bgcolor: 'rgba(15, 23, 42, 0.88)',
                      border: `1.5px solid ${BRAWL_INK}`,
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.58rem',
                      fontWeight: 900,
                      color: '#FB923C',
                    }}
                  >
                    ☠ {weaponKillCount.toLocaleString()} {isEn ? 'Kills' : '杀'}
                  </Box>
                </Stack>
                <Typography sx={{ mt: 0.2, fontSize: '0.62rem', fontWeight: 800, color: '#BAE6FD', textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                  {firingBadge ? (isEn ? '🔥 Live 2.0s Test Fire Active' : '🔥 正在向靶场深处实景试射...') : isEn ? 'Drag to rotate 360°' : '拖动可 360° 旋转观赏'}
                </Typography>
              </Box>

              {/* Top-right Controls: View Toggle, Gold Pill & Close Button */}
              <Stack
                direction="row"
                spacing={0.5}
                sx={{ position: 'absolute', top: 8, right: 8, alignItems: 'center', zIndex: 2 }}
              >
                <Box
                  sx={{
                    display: { xs: 'none', sm: 'block' },
                    px: 0.8,
                    py: 0.22,
                    borderRadius: 1.0,
                    bgcolor: 'rgba(9, 13, 24, 0.82)',
                    border: `2px solid ${BRAWL_INK}`,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.7rem',
                    fontWeight: 900,
                    color: BRAWL_YELLOW,
                  }}
                >
                  💰 {progress.gold}G
                </Box>
                <Button
                  size="small"
                  startIcon={<ZoomInRoundedIcon sx={{ fontSize: 14 }} />}
                  onClick={() => setCloseup((v) => !v)}
                  sx={{
                    ...brawlBtnSx('#334155', '#1E293B', '#0F172A', '#E2E8F0'),
                    height: 28,
                    px: 0.85,
                    fontSize: '0.62rem',
                  }}
                >
                  {closeup ? (isEn ? 'Hero' : '持枪演示') : isEn ? 'Close-up' : '枪械特写'}
                </Button>
                <IconButton
                  size="small"
                  onClick={onClose}
                  aria-label={isEn ? 'Close' : '关闭'}
                  sx={{
                    width: 28,
                    height: 28,
                    color: '#FFFFFF',
                    bgcolor: 'rgba(9, 13, 24, 0.82)',
                    border: `2px solid ${BRAWL_INK}`,
                    '&:hover': { bgcolor: '#EF4444' },
                  }}
                >
                  <CloseRoundedIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Stack>

              {/* Bottom-right 2.0s Live Test Fire Button */}
              <Button
                size="small"
                startIcon={<FlashOnRoundedIcon sx={{ fontSize: 15 }} />}
                onClick={handleTestFire}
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
                {isEn ? 'Test Fire (2s)' : '实景试射 (2s)'}
              </Button>
            </Box>

            {/* Weapon Intel, Stats & Upgrade Actions */}
            <Stack
              spacing={0.85}
              sx={{
                p: 1.15,
                borderRadius: 1.6,
                bgcolor: 'rgba(11, 18, 33, 0.84)',
                border: `2px solid ${BRAWL_INK}`,
              }}
            >
              <Typography sx={{ fontSize: '0.73rem', color: '#E2E8F0', lineHeight: 1.48 }}>
                {isEn ? spec.descEn : spec.descZh}
              </Typography>

              {/* Dynamic Stat Bars */}
              <Stack direction="row" spacing={1.0} sx={{ flexWrap: 'wrap', rowGap: 0.65 }}>
                <StatBar
                  label={isEn ? 'DMG' : '单发伤害'}
                  valueText={`${effDmg}${spec.pellets > 1 ? `×${spec.pellets}` : ''}`}
                  pct={(effDmg * Math.max(1, spec.pellets * 0.65)) / 1.8}
                  color="#F97316"
                />
                <StatBar
                  label={isEn ? 'ROF' : '射速'}
                  valueText={`${effRate.toFixed(1)}/s`}
                  pct={(effRate / 14) * 100}
                  color="#38BDF8"
                />
                <StatBar
                  label={isEn ? 'RANGE' : '射程'}
                  valueText={`${spec.range}m`}
                  pct={(spec.range / 28) * 100}
                  color="#4ADE80"
                />
                <StatBar
                  label={isEn ? 'PIERCE' : '穿透'}
                  valueText={spec.pierce > 0 ? `+${spec.pierce}` : spec.splashRadius > 0 ? 'AOE' : '单体'}
                  pct={spec.pierce > 0 ? (spec.pierce / 5) * 100 : spec.splashRadius > 0 ? 75 : 22}
                  color="#C084FC"
                />
              </Stack>

              {/* Lv.3 Signature Mod Box */}
              <Box
                sx={{
                  px: 1.0,
                  py: 0.6,
                  borderRadius: 1.1,
                  bgcolor: wLv >= 3 ? 'rgba(34, 197, 94, 0.14)' : 'rgba(30, 41, 59, 0.72)',
                  border: `1px solid ${wLv >= 3 ? 'rgba(74, 222, 128, 0.55)' : 'rgba(148, 163, 184, 0.25)'}`,
                }}
              >
                <Typography sx={{ fontSize: '0.68rem', fontWeight: 800, color: wLv >= 3 ? '#4ADE80' : '#CBD5E1' }}>
                  {wLv >= 3 ? '✓ 已激活 ' : '🔒 Lv.3 解锁 '}
                  {isEn ? spec.modLv3En : spec.modLv3Zh}
                </Typography>
              </Box>

              {/* 3D Weapon Skin Selector Strip */}
              {onSelectWeaponSkin ? (
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
                  <Typography sx={{ fontSize: '0.62rem', fontWeight: 900, color: '#94A3B8', mr: 0.25 }}>
                    {isEn ? 'SKIN:' : '涂装:'}
                  </Typography>
                  {WEAPON_SKINS.map((sk) => {
                    const owned = sk.id === 'default' || (progress.unlockedWeaponSkins ?? ['default']).includes(sk.id);
                    const isCur = activeSkin === sk.id;
                    const canBuy = !owned && progress.gold >= sk.cost;
                    return (
                      <Button
                        key={sk.id}
                        size="small"
                        disabled={!owned && !canBuy}
                        onClick={() => onSelectWeaponSkin(selectedId, sk.id)}
                        sx={{
                          ...(isCur
                            ? brawlBtnSx(sk.color, sk.color, BRAWL_INK, BRAWL_INK)
                            : owned
                              ? brawlBtnSx('#334155', '#1E293B', '#0F172A', '#E2E8F0')
                              : brawlBtnSx('#1E293B', '#0F172A', '#020617', '#FB923C')),
                          height: 24,
                          minWidth: 0,
                          px: 0.75,
                          fontSize: '0.6rem',
                          borderColor: isCur ? '#FFFFFF' : BRAWL_INK,
                        }}
                      >
                        {isCur ? '✓ ' : !owned ? '🔒 ' : ''}
                        {isEn ? sk.nameEn : sk.nameZh}
                        {!owned ? ` ${sk.cost}G` : ''}
                      </Button>
                    );
                  })}
                </Stack>
              ) : null}

              {/* Equip / Unlock + Secondary Q-Swap + Upgrade Action Buttons */}
              <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', rowGap: 0.65 }}>
                <Button
                  sx={{
                    flex: '1 1 130px',
                    ...(equipped
                      ? brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK)
                      : unlocked
                        ? brawlBtnSx('#38BDF8', '#0284C7', '#075985', '#FFFFFF')
                        : brawlBtnSx('#FB923C', '#D97706', '#78350F', '#FFFFFF')),
                    height: 36,
                    fontSize: '0.74rem',
                  }}
                  disabled={!unlocked && !canAfford}
                  startIcon={!unlocked ? <LockOutlinedIcon sx={{ fontSize: 15 }} /> : undefined}
                  onClick={() => onWeaponAction(selectedId)}
                >
                  {equipped
                    ? isEn ? '✓ Primary' : '✓ 主武器出战'
                    : unlocked
                      ? isEn ? 'Equip Primary' : '设为主武器'
                      : isEn ? `Unlock · ${spec.cost}G` : `解锁武器 · ${spec.cost}G`}
                </Button>

                {unlocked && !equipped && onSetSecondaryWeapon ? (
                  <Button
                    onClick={() => onSetSecondaryWeapon(selectedId)}
                    sx={{
                      flex: '1 1 120px',
                      ...(isSecondary
                        ? brawlBtnSx('#C084FC', '#9333EA', '#581C87', '#FFFFFF')
                        : brawlBtnSx('#334155', '#1E293B', '#0F172A', '#E2E8F0')),
                      height: 36,
                      fontSize: '0.72rem',
                    }}
                  >
                    {isSecondary
                      ? isEn ? '✓ 2nd Slot (Q)' : '✓ 已设副武 (Q切)'
                      : isEn ? 'Set 2nd (Q Swap)' : '设为副武 (Q热切)'}
                  </Button>
                ) : null}

                {unlocked ? (
                  <Button
                    disabled={!canUpgrade}
                    onClick={() => onWeaponUpgrade(selectedId)}
                    sx={{
                      flex: '1 1 130px',
                      ...(maxed
                        ? brawlBtnSx('#FDE047', '#EAB308', '#A16207', BRAWL_INK)
                        : brawlBtnSx('#4ADE80', '#16A34A', BRAWL_GREEN_LIP, '#FFFFFF')),
                      height: 36,
                      fontSize: '0.74rem',
                    }}
                  >
                    {maxed
                      ? isEn ? '★ MAXED Lv.5' : '★ 宗师满级 Lv.5'
                      : isEn ? `Upgrade Lv.${wLv + 1} · ${upgCost}G` : `强化 Lv.${wLv + 1} · ${upgCost}G`}
                  </Button>
                ) : null}
              </Stack>
            </Stack>

            {/* Quick 3-Slot Loadout Presets */}
            <LoadoutPresetsBar
              isEn={isEn}
              presets={progress.loadoutPresets ?? []}
              onSavePreset={onSavePreset}
              onApplyPreset={onApplyPreset}
            />
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
