import * as THREE from 'three';

import { getContactShadowTexture, getZombieFaceTexture } from './TextureFactory';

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
};

// Shared cached geometries across ALL zombies (ZERO per-spawn GPU buffer leaks!)
const geoBoxLeg = new THREE.BoxGeometry(0.22, 0.44, 0.22);
const geoBoxTorso = new THREE.BoxGeometry(0.66, 0.68, 0.4);
const geoBoxHead = new THREE.BoxGeometry(0.52, 0.5, 0.5);
const geoBoxArm = new THREE.BoxGeometry(0.18, 0.54, 0.18);
const geoShadow = new THREE.PlaneGeometry(1.4, 1.4);
const geoBrutePad = new THREE.BoxGeometry(0.28, 0.28, 0.38);
const geoPustule = new THREE.SphereGeometry(0.16, 7, 7);
const geoBossHorn = new THREE.ConeGeometry(0.11, 0.44, 7);
const geoBossPauldron = new THREE.BoxGeometry(0.32, 0.3, 0.4);
const geoBossCleaver = new THREE.BoxGeometry(0.06, 0.36, 0.85);
const geoBossRing = new THREE.RingGeometry(1.3, 1.65, 24);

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
let sharedBossCleaverMat: THREE.MeshStandardMaterial | null = null;
let sharedBossRingMat: THREE.MeshBasicMaterial | null = null;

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
  if (pooled) {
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
        emissive: '#D97706',
        emissiveIntensity: 0.85,
        metalness: 0.5,
        roughness: 0.3,
      });
      sharedBossPauldronMat = new THREE.MeshStandardMaterial({ color: '#7F1D1D', metalness: 0.65, roughness: 0.35 });
      sharedBossCleaverMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.9, roughness: 0.2 });
      sharedBossRingMat = new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
      });
    }
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(geoBossHorn, sharedBossHornMat);
      horn.position.set(sx * 0.26, 1.78, 0.02);
      horn.rotation.z = -sx * 0.42;
      body.add(horn);

      const pauldron = new THREE.Mesh(geoBossPauldron, sharedBossPauldronMat!);
      pauldron.position.set(sx * 0.5, 1.12, 0);
      body.add(pauldron);
    }
    const cleaver = new THREE.Mesh(geoBossCleaver, sharedBossCleaverMat!);
    cleaver.position.set(0, 0.06, 0.72);
    rightArm.add(cleaver);

    const ring = new THREE.Mesh(geoBossRing, sharedBossRingMat!);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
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
  };
}

export function updateZombieRig3D(
  rig: ZombieRig3D,
  opts: { time: number; walkPhase: number; hitFlash: number; hitSquash?: number; telegraph: number },
) {
  const stride = Math.sin(opts.walkPhase) * 0.65;
  const sq = Math.max(0, Math.min(1, opts.hitSquash ?? 0));
  rig.leftLeg.rotation.x = stride;
  rig.rightLeg.rotation.x = -stride;
  rig.body.position.y = Math.abs(Math.sin(opts.walkPhase)) * 0.09;
  rig.body.rotation.z = Math.sin(opts.walkPhase) * 0.07;
  rig.body.rotation.x = -sq * 0.36;
  rig.body.scale.set(1 + sq * 0.18, 1 - sq * 0.16, 1 + sq * 0.18);

  rig.leftArm.rotation.x = Math.sin(opts.walkPhase + 0.5) * 0.18 - sq * 0.35;
  rig.rightArm.rotation.x = -Math.sin(opts.walkPhase + 0.5) * 0.18 - sq * 0.35;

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
      const s = 1 + (1 - Math.min(1, opts.telegraph)) * 0.55;
      rig.telegraphRing.scale.setScalar(s);
    }
  }
}
