import * as THREE from 'three';

import { getContactShadowTexture, getZombieFaceTexture } from './TextureFactory';
import { cloneOfficialRobotBoss, isOfficialRobotBossReady, type OfficialRobotBossClone } from './ThreeOfficialAssets';

export type ZombieKind = 'walker' | 'runner' | 'brute' | 'bloater' | 'boss';

export type ZombieRig3D = {
  kind: ZombieKind;
  root: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  flashTargets: { mesh: THREE.Mesh; baseMat: THREE.Material | THREE.Material[] }[];
  flashing: boolean;
  pustules?: THREE.Mesh[];
  telegraphRing?: THREE.Mesh;
  bossAuraRing?: THREE.Mesh;
  bossCore?: THREE.Mesh;
  bossEmitter?: THREE.Mesh;
  officialBoss?: OfficialRobotBossClone;
};

// Shared cached geometries across ALL zombies (ZERO per-spawn GPU buffer leaks!)
const geoBoxLeg = new THREE.BoxGeometry(0.22, 0.44, 0.22);
const geoBoxTorso = new THREE.BoxGeometry(0.66, 0.68, 0.4);
const geoBoxHead = new THREE.BoxGeometry(0.52, 0.5, 0.5);
const geoBoxArm = new THREE.BoxGeometry(0.18, 0.54, 0.18);
const geoShadow = new THREE.PlaneGeometry(1.4, 1.4);
const geoBrutePad = new THREE.BoxGeometry(0.28, 0.28, 0.38);
const geoPustule = new THREE.SphereGeometry(0.16, 7, 7);
const geoBossHorn = new THREE.ConeGeometry(0.1, 0.5, 7);
const geoBossSpike = new THREE.ConeGeometry(0.065, 0.28, 6);
const geoBossPauldron = new THREE.BoxGeometry(0.38, 0.34, 0.48);
const geoBossArmorPlate = new THREE.BoxGeometry(0.76, 0.56, 0.48);
const geoBossCore = new THREE.OctahedronGeometry(0.18, 0);
const geoBossCrystal = new THREE.OctahedronGeometry(0.13, 0);
const geoBossCannon = new THREE.CylinderGeometry(0.13, 0.17, 0.72, 10);
const geoBossEmitter = new THREE.SphereGeometry(0.12, 8, 8);
const geoBossMortarTube = new THREE.CylinderGeometry(0.1, 0.12, 0.46, 8);
const geoBossGauntlet = new THREE.BoxGeometry(0.32, 0.32, 0.38);
const geoBossVisor = new THREE.BoxGeometry(0.46, 0.11, 0.08);
const geoBossRing = new THREE.RingGeometry(1.25, 1.62, 28);
const geoBossAura = new THREE.RingGeometry(0.95, 1.18, 28);

// Shared cached materials per ZombieKind (ZERO per-spawn material leaks!)
type SharedKindMats = {
  skinMat: THREE.MeshStandardMaterial;
  coatMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  headMats: THREE.MeshStandardMaterial[];
};

const kindMatsCache = new Map<ZombieKind, SharedKindMats>();
let sharedShadowMat: THREE.MeshBasicMaterial | null = null;
let sharedFlashMat: THREE.MeshBasicMaterial | null = null;
let sharedBruteArmorMat: THREE.MeshStandardMaterial | null = null;
let sharedPustuleMat: THREE.MeshStandardMaterial | null = null;
let sharedBossHornMat: THREE.MeshStandardMaterial | null = null;
let sharedBossPauldronMat: THREE.MeshStandardMaterial | null = null;
let sharedBossArmorMat: THREE.MeshStandardMaterial | null = null;
let sharedBossCoreMat: THREE.MeshStandardMaterial | null = null;
let sharedBossMetalMat: THREE.MeshStandardMaterial | null = null;
let sharedBossRingMat: THREE.MeshBasicMaterial | null = null;
let sharedBossAuraMat: THREE.MeshBasicMaterial | null = null;

function getShadowMat(): THREE.MeshBasicMaterial {
  if (!sharedShadowMat) {
    sharedShadowMat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
    });
  }
  return sharedShadowMat;
}

function getFlashMat(): THREE.MeshBasicMaterial {
  if (!sharedFlashMat) {
    sharedFlashMat = new THREE.MeshBasicMaterial({ color: '#FFE4E6' });
  }
  return sharedFlashMat;
}

function getKindMats(kind: ZombieKind): SharedKindMats {
  const cached = kindMatsCache.get(kind);
  if (cached) return cached;

  const skinMap: Record<ZombieKind, string> = {
    walker: '#7CB342',
    runner: '#8BC34A',
    brute: '#64748B',
    bloater: '#A3E635',
    boss: '#475569',
  };
  const coatMap: Record<ZombieKind, string> = {
    walker: '#3F6212',
    runner: '#991B1B',
    brute: '#312E81',
    bloater: '#365314',
    boss: '#450A0A',
  };
  const pantsMap: Record<ZombieKind, string> = {
    walker: '#1E293B',
    runner: '#27272A',
    brute: '#0F172A',
    bloater: '#1A2E05',
    boss: '#18181B',
  };

  const skinMat = new THREE.MeshStandardMaterial({ color: skinMap[kind], roughness: 0.72, metalness: 0.05 });
  const coatMat = new THREE.MeshStandardMaterial({
    color: coatMap[kind],
    roughness: 0.75,
    metalness: kind === 'boss' || kind === 'brute' ? 0.35 : 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsMap[kind], roughness: 0.8 });
  const faceMat = new THREE.MeshStandardMaterial({
    map: getZombieFaceTexture(kind),
    roughness: 0.65,
  });
  const headMats = [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat];
  const entry = { skinMat, coatMat, pantsMat, headMats };
  kindMatsCache.set(kind, entry);
  return entry;
}

// Per-archetype Object Pool for zero-GC late-game 100+ zombie hordes!
const zombiePool: Record<ZombieKind, ZombieRig3D[]> = {
  walker: [],
  runner: [],
  brute: [],
  bloater: [],
  boss: [],
};

/** Acquires a pooled 3D zombie rig (or builds one reusing shared geometries & materials). */
export function acquireZombieRig3D(kind: ZombieKind): ZombieRig3D {
  const pooled = zombiePool[kind].pop();
  if (pooled && (kind !== 'boss' || pooled.officialBoss || !isOfficialRobotBossReady())) {
    pooled.root.visible = true;
    pooled.body.position.set(0, 0, 0);
    pooled.body.rotation.set(0, 0, 0);
    pooled.body.scale.set(1, 1, 1);
    if (pooled.flashing) {
      for (const ft of pooled.flashTargets) ft.mesh.material = ft.baseMat;
      pooled.flashing = false;
    }
    if (pooled.telegraphRing) pooled.telegraphRing.visible = false;
    return pooled;
  }
  return buildZombie3D(kind);
}

/** Returns a dead zombie rig back to the pool for instant zero-allocation reuse! */
export function releaseZombieRig3D(rig: ZombieRig3D) {
  if (rig.flashing) {
    for (const ft of rig.flashTargets) ft.mesh.material = ft.baseMat;
    rig.flashing = false;
  }
  if (rig.telegraphRing) rig.telegraphRing.visible = false;
  rig.root.visible = false;
  if (zombiePool[rig.kind].length < 90) {
    zombiePool[rig.kind].push(rig);
  }
}

export function buildZombie3D(kind: ZombieKind): ZombieRig3D {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const contactShadow = new THREE.Mesh(geoShadow, getShadowMat());
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.028;
  root.add(contactShadow);

  // Official Three.js RobotExpressive.glb reskinned as Towering Crimson-Obsidian Mech Boss!
  if (kind === 'boss') {
    const officialBoss = cloneOfficialRobotBoss();
    if (officialBoss) {
      contactShadow.scale.setScalar(2.6);
      body.add(officialBoss.root);

      if (!sharedBossRingMat) {
        sharedBossRingMat = new THREE.MeshBasicMaterial({
          color: '#EF4444',
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
        });
        sharedBossAuraMat = new THREE.MeshBasicMaterial({
          color: '#DC2626',
          transparent: true,
          opacity: 0.52,
          side: THREE.DoubleSide,
        });
      }

      const bossAuraRing = new THREE.Mesh(geoBossAura, sharedBossAuraMat!);
      bossAuraRing.rotation.x = -Math.PI / 2;
      bossAuraRing.position.y = 0.05;
      bossAuraRing.scale.setScalar(2.1);
      root.add(bossAuraRing);

      const telegraphRing = new THREE.Mesh(geoBossRing, sharedBossRingMat!);
      telegraphRing.rotation.x = -Math.PI / 2;
      telegraphRing.position.y = 0.07;
      telegraphRing.scale.setScalar(2.2);
      telegraphRing.visible = false;
      root.add(telegraphRing);

      const flashTargets = officialBoss.meshes.map((mesh) => ({ mesh, baseMat: mesh.material }));
      return {
        kind,
        root,
        body,
        leftLeg: new THREE.Group(),
        rightLeg: new THREE.Group(),
        leftArm: new THREE.Group(),
        rightArm: new THREE.Group(),
        flashTargets,
        flashing: false,
        telegraphRing,
        bossAuraRing,
        officialBoss,
      };
    }
  }

  const scaleMap: Record<ZombieKind, number> = {
    walker: 0.96,
    runner: 0.88,
    brute: 1.48,
    bloater: 1.24,
    boss: 2.25,
  };
  root.scale.setScalar(scaleMap[kind]);

  const { skinMat, coatMat, pantsMat, headMats } = getKindMats(kind);

  // Legs (skip tiny limb shadow casting for 3x faster shadow pass with identical visual silhouette)
  const makeLeg = (xSign: number) => {
    const g = new THREE.Group();
    g.position.set(xSign * 0.19, 0.46, 0);
    const m = new THREE.Mesh(geoBoxLeg, pantsMat);
    m.position.y = -0.22;
    g.add(m);
    return g;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  // Torso (casts shadow)
  const torso = new THREE.Mesh(geoBoxTorso, coatMat);
  torso.position.y = 0.82;
  if (kind === 'bloater') torso.scale.set(1.38, 1.05, 1.35);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Head (casts shadow)
  const head = new THREE.Mesh(geoBoxHead, headMats);
  head.position.set(0, 1.42, kind === 'runner' ? 0.1 : 0);
  head.castShadow = true;
  body.add(head);

  // Arms
  const makeArm = (xSign: number) => {
    const g = new THREE.Group();
    g.position.set(xSign * (kind === 'bloater' ? 0.56 : 0.44), 1.06, 0.05);
    const m = new THREE.Mesh(geoBoxArm, skinMat);
    m.position.set(0, 0, 0.24);
    m.rotation.x = Math.PI / 2;
    g.add(m);
    return g;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  const flashTargets: { mesh: THREE.Mesh; baseMat: THREE.Material | THREE.Material[] }[] = [
    { mesh: torso, baseMat: coatMat },
    { mesh: head, baseMat: headMats },
  ];

  let pustules: THREE.Mesh[] | undefined;
  let telegraphRing: THREE.Mesh | undefined;
  let bossAuraRing: THREE.Mesh | undefined;
  let bossCore: THREE.Mesh | undefined;
  let bossEmitter: THREE.Mesh | undefined;

  if (kind === 'brute') {
    if (!sharedBruteArmorMat) {
      sharedBruteArmorMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.72, roughness: 0.35 });
    }
    for (const sx of [-0.46, 0.46]) {
      const pad = new THREE.Mesh(geoBrutePad, sharedBruteArmorMat);
      pad.position.set(sx, 1.12, 0);
      body.add(pad);
    }
  } else if (kind === 'bloater') {
    if (!sharedPustuleMat) {
      sharedPustuleMat = new THREE.MeshStandardMaterial({
        color: '#BEF264',
        emissive: '#84CC16',
        emissiveIntensity: 1.5,
        roughness: 0.25,
      });
    }
    pustules = [];
    const locs: [number, number, number, number][] = [
      [-0.32, 0.9, 0.26, 1.05],
      [0.3, 0.76, 0.28, 0.95],
      [0.05, 1.02, -0.28, 1.15],
      [-0.28, 0.7, -0.24, 0.88],
    ];
    for (const [px, py, pz, ps] of locs) {
      const sp = new THREE.Mesh(geoPustule, sharedPustuleMat);
      sp.position.set(px, py, pz);
      sp.scale.setScalar(ps);
      body.add(sp);
      pustules.push(sp);
    }
  } else if (kind === 'boss') {
    if (!sharedBossHornMat) {
      sharedBossHornMat = new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        emissive: '#EA580C',
        emissiveIntensity: 0.95,
        metalness: 0.45,
        roughness: 0.28,
      });
      sharedBossPauldronMat = new THREE.MeshStandardMaterial({ color: '#7F1D1D', metalness: 0.72, roughness: 0.32 });
      sharedBossArmorMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.78, roughness: 0.34 });
      sharedBossCoreMat = new THREE.MeshStandardMaterial({
        color: '#FEF08A',
        emissive: '#EF4444',
        emissiveIntensity: 2.2,
        roughness: 0.18,
      });
      sharedBossMetalMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.9, roughness: 0.22 });
      sharedBossRingMat = new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      });
      sharedBossAuraMat = new THREE.MeshBasicMaterial({
        color: '#DC2626',
        transparent: true,
        opacity: 0.46,
        side: THREE.DoubleSide,
      });
    }

    // Heavy Obsidian Bio-Armor Chestplate + Pulsing Crimson Bio-Core Reactor
    const chestArmor = new THREE.Mesh(geoBossArmorPlate, sharedBossArmorMat!);
    chestArmor.position.set(0, 0.88, 0.02);
    chestArmor.castShadow = true;
    body.add(chestArmor);

    bossCore = new THREE.Mesh(geoBossCore, sharedBossCoreMat!);
    bossCore.position.set(0, 0.88, 0.27);
    body.add(bossCore);

    // Glowing Visor Strip across Boss face
    const visor = new THREE.Mesh(geoBossVisor, sharedBossCoreMat!);
    visor.position.set(0, 1.46, 0.26);
    body.add(visor);

    // Swept Dual Demon Horns + Spiked Layered Pauldrons + Shoulder Mortar Tubes!
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(geoBossHorn, sharedBossHornMat);
      horn.position.set(sx * 0.28, 1.82, 0.05);
      horn.rotation.z = -sx * 0.48;
      horn.rotation.x = 0.2;
      body.add(horn);

      const pauldron = new THREE.Mesh(geoBossPauldron, sharedBossPauldronMat!);
      pauldron.position.set(sx * 0.54, 1.15, 0);
      pauldron.rotation.z = -sx * 0.14;
      pauldron.castShadow = true;
      body.add(pauldron);

      // 3 Steel Spikes per shoulder pauldron
      for (let sp = -1; sp <= 1; sp += 1) {
        const spike = new THREE.Mesh(geoBossSpike, sharedBossMetalMat!);
        spike.position.set(sx * 0.58, 1.38, sp * 0.16);
        spike.rotation.z = -sx * 0.35;
        body.add(spike);
      }

      // Twin Shoulder-Mounted Mortar Artillery Tubes behind back!
      const mortar = new THREE.Mesh(geoBossMortarTube, sharedBossArmorMat!);
      mortar.position.set(sx * 0.34, 1.48, -0.26);
      mortar.rotation.x = -0.45;
      mortar.rotation.z = -sx * 0.18;
      body.add(mortar);
    }

    // 4 Glowing Dorsal Mutation Spine Crystals along back
    for (let c = 0; c < 4; c += 1) {
      const crys = new THREE.Mesh(geoBossCrystal, sharedBossHornMat);
      crys.position.set(0, 1.24 - c * 0.18, -0.28 - (c === 1 ? 0.06 : 0));
      crys.scale.set(0.85, 1.35, 0.85);
      crys.rotation.x = -0.5;
      body.add(crys);
    }

    // Left Arm: Heavy Spiked Siege Gauntlet
    const gauntlet = new THREE.Mesh(geoBossGauntlet, sharedBossPauldronMat!);
    gauntlet.position.set(0, 0, 0.52);
    leftArm.add(gauntlet);
    const knuckleSpike = new THREE.Mesh(geoBossSpike, sharedBossMetalMat!);
    knuckleSpike.rotation.x = Math.PI / 2;
    knuckleSpike.position.set(0, 0, 0.78);
    leftArm.add(knuckleSpike);

    // Right Arm: Wrist-Mounted Bio-Plasma & Sweeping Laser Cannon!
    const cannon = new THREE.Mesh(geoBossCannon, sharedBossArmorMat!);
    cannon.rotation.x = Math.PI / 2;
    cannon.position.set(0, 0.02, 0.62);
    cannon.castShadow = true;
    rightArm.add(cannon);

    bossEmitter = new THREE.Mesh(geoBossEmitter, sharedBossCoreMat!);
    bossEmitter.position.set(0, 0.02, 1.0);
    rightArm.add(bossEmitter);

    // Permanent Menacing Boss Ground Aura Ring
    bossAuraRing = new THREE.Mesh(geoBossAura, sharedBossAuraMat!);
    bossAuraRing.rotation.x = -Math.PI / 2;
    bossAuraRing.position.y = 0.04;
    root.add(bossAuraRing);

    // Charge / Attack Telegraph Ring
    const ring = new THREE.Mesh(geoBossRing, sharedBossRingMat!);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    ring.visible = false;
    root.add(ring);
    telegraphRing = ring;
  }

  return {
    kind,
    root,
    body,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    flashTargets,
    flashing: false,
    pustules,
    telegraphRing,
    bossAuraRing,
    bossCore,
    bossEmitter,
  };
}

export function updateZombieRig3D(
  rig: ZombieRig3D,
  opts: { time: number; dt?: number; walkPhase: number; hitFlash: number; hitSquash?: number; telegraph: number; enraged?: boolean },
) {
  const sq = Math.max(0, Math.min(1, opts.hitSquash ?? 0));
  if (rig.officialBoss) {
    const ob = rig.officialBoss;
    const desired: 'walk' | 'run' | 'punch' = opts.telegraph > 0 ? 'punch' : opts.enraged ? 'run' : 'walk';
    if (desired !== ob.activeState) {
      const prev = ob.activeState === 'run' ? ob.actions.run : ob.activeState === 'punch' ? ob.actions.punch : ob.actions.walk;
      const next = desired === 'run' ? ob.actions.run : desired === 'punch' ? ob.actions.punch : ob.actions.walk;
      if (next) {
        next.reset().setEffectiveTimeScale(desired === 'run' ? 1.25 : 1.0).setEffectiveWeight(1).play();
        if (prev && prev !== next) prev.crossFadeTo(next, 0.16, false);
      }
      ob.activeState = desired;
    }
    ob.mixer.update(Math.min(0.05, opts.dt ?? 0.016));
    rig.body.scale.set(1 + sq * 0.08, 1 - sq * 0.07, 1 + sq * 0.08);
  } else {
    const stride = Math.sin(opts.walkPhase) * 0.65;
    rig.leftLeg.rotation.x = stride;
    rig.rightLeg.rotation.x = -stride;
    rig.body.position.y = Math.abs(Math.sin(opts.walkPhase)) * 0.09;
    rig.body.rotation.z = Math.sin(opts.walkPhase) * 0.07;
    rig.body.rotation.x = -sq * 0.36;
    rig.body.scale.set(1 + sq * 0.18, 1 - sq * 0.16, 1 + sq * 0.18);

    rig.leftArm.rotation.x = Math.sin(opts.walkPhase + 0.5) * 0.18 - sq * 0.35;
    rig.rightArm.rotation.x = -Math.sin(opts.walkPhase + 0.5) * 0.18 - sq * 0.35;
  }

  // Instant shared-material swap for hit flash (ZERO material allocations!)
  const shouldFlash = opts.hitFlash > 0;
  if (shouldFlash !== rig.flashing) {
    rig.flashing = shouldFlash;
    const fMat = getFlashMat();
    for (const ft of rig.flashTargets) {
      ft.mesh.material = shouldFlash ? fMat : ft.baseMat;
    }
  }

  if (rig.pustules) {
    const p = 1 + Math.sin(opts.time * 8) * 0.14;
    for (const sp of rig.pustules) sp.scale.setScalar(p);
  }

  if (rig.telegraphRing) {
    rig.telegraphRing.visible = opts.telegraph > 0;
    if (opts.telegraph > 0) {
      const base = rig.officialBoss ? 2.2 : 1.0;
      const s = base * (1 + (1 - Math.min(1, opts.telegraph)) * 0.55);
      rig.telegraphRing.scale.setScalar(s);
    }
  }

  if (rig.bossCore) {
    const freq = opts.enraged ? 14 : 6;
    const pulse = 1 + Math.sin(opts.time * freq) * (opts.enraged ? 0.26 : 0.14);
    rig.bossCore.scale.setScalar(pulse);
    rig.bossCore.rotation.y = opts.time * (opts.enraged ? 5 : 2);
  }

  if (rig.bossEmitter) {
    const pulse = 1 + Math.sin(opts.time * 12) * 0.18;
    rig.bossEmitter.scale.setScalar(pulse);
  }

  if (rig.bossAuraRing) {
    const base = rig.officialBoss ? 2.1 : 1.0;
    const s = base * ((opts.enraged ? 1.18 : 1.0) + Math.sin(opts.time * (opts.enraged ? 10 : 4.5)) * 0.08);
    rig.bossAuraRing.scale.setScalar(s);
    rig.bossAuraRing.rotation.z = opts.time * (opts.enraged ? 3.2 : 1.2);
  }
}
