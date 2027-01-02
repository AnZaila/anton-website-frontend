import * as THREE from 'three';

import { getContactShadowTexture, getZombieFaceTexture } from './TextureFactory';
import { cloneOfficialRobotBoss, isOfficialRobotBossReady, type OfficialRobotBossClone } from './ThreeOfficialAssets';

export type ZombieKind =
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
  | 'boss';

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
  specialOrb?: THREE.Mesh;
  burnAura?: THREE.Mesh;
  frostAura?: THREE.Mesh;
  brittleRing?: THREE.Mesh;
  affixRing?: THREE.Mesh;
  bossLeftPart?: THREE.Object3D;
  bossRightPart?: THREE.Object3D;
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
// Special tactical zombie & debuff shared geometries
const geoRiotShield = new THREE.BoxGeometry(0.84, 1.06, 0.12);
const geoRiotSlit = new THREE.BoxGeometry(0.56, 0.14, 0.14);
const geoBombBarrel = new THREE.CylinderGeometry(0.28, 0.28, 0.72, 10);
const geoShamanStaff = new THREE.CylinderGeometry(0.05, 0.05, 1.45, 7);
const geoShamanOrb = new THREE.OctahedronGeometry(0.22, 0);
const geoSniperRifle = new THREE.BoxGeometry(0.11, 0.14, 1.18);
const geoSniperOptic = new THREE.CylinderGeometry(0.09, 0.09, 0.2, 8);
const geoCryoCrown = new THREE.ConeGeometry(0.11, 0.36, 6);
const geoPhantomClaw = new THREE.ConeGeometry(0.075, 0.56, 5);
const geoPhantomHalo = new THREE.RingGeometry(0.62, 0.78, 22);
const geoPyroCore = new THREE.OctahedronGeometry(0.22, 0);
const geoBurnAura = new THREE.ConeGeometry(0.52, 1.15, 7, 1, true);
const geoFrostAura = new THREE.OctahedronGeometry(0.66, 0);
const geoBrittleRing = new THREE.RingGeometry(0.58, 0.74, 18);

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
let sharedRiotShieldMat: THREE.MeshStandardMaterial | null = null;
let sharedRiotSlitMat: THREE.MeshBasicMaterial | null = null;
let sharedBombBarrelMat: THREE.MeshStandardMaterial | null = null;
let sharedShamanOrbMat: THREE.MeshStandardMaterial | null = null;
let sharedSniperOpticMat: THREE.MeshBasicMaterial | null = null;
let sharedCryoCrystalMat: THREE.MeshStandardMaterial | null = null;
let sharedPhantomClawMat: THREE.MeshStandardMaterial | null = null;
let sharedPhantomHaloMat: THREE.MeshBasicMaterial | null = null;
let sharedPyroMagmaMat: THREE.MeshStandardMaterial | null = null;
let sharedPyroArmorMat: THREE.MeshStandardMaterial | null = null;
let sharedBurnAuraMat: THREE.MeshBasicMaterial | null = null;
let sharedFrostAuraMat: THREE.MeshBasicMaterial | null = null;
let sharedBrittleRingMat: THREE.MeshBasicMaterial | null = null;
let sharedGoldenGoblinMat: THREE.MeshStandardMaterial | null = null;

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
    shielder: '#475569',
    bomber: '#B45309',
    shaman: '#7E22CE',
    sniper: '#334155',
    cryo_mage: '#93C5FD',
    phantom: '#312E81',
    pyro_juggernaut: '#44403C',
    boss: '#475569',
  };
  const coatMap: Record<ZombieKind, string> = {
    walker: '#3F6212',
    runner: '#991B1B',
    brute: '#312E81',
    bloater: '#365314',
    shielder: '#1E3A8A',
    bomber: '#9A3412',
    shaman: '#3B0764',
    sniper: '#0F172A',
    cryo_mage: '#0C4A6E',
    phantom: '#1E1B4B',
    pyro_juggernaut: '#292524',
    boss: '#450A0A',
  };
  const pantsMap: Record<ZombieKind, string> = {
    walker: '#1E293B',
    runner: '#27272A',
    brute: '#0F172A',
    bloater: '#1A2E05',
    shielder: '#0F172A',
    bomber: '#431407',
    shaman: '#1E1B4B',
    sniper: '#18181B',
    cryo_mage: '#082F49',
    phantom: '#0F0B29',
    pyro_juggernaut: '#1C1917',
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
  shielder: [],
  bomber: [],
  shaman: [],
  sniper: [],
  cryo_mage: [],
  phantom: [],
  pyro_juggernaut: [],
  boss: [],
};
const pooledZombieRigs = new WeakSet<ZombieRig3D>();

/** Acquires a pooled 3D zombie rig (or builds one reusing shared geometries & materials). */
export function acquireZombieRig3D(kind: ZombieKind): ZombieRig3D {
  while (zombiePool[kind].length > 0) {
    const pooled = zombiePool[kind].pop()!;
    pooledZombieRigs.delete(pooled);
    if (kind === 'boss' && !pooled.officialBoss && isOfficialRobotBossReady()) {
      continue;
    }
    pooled.root.visible = true;
    pooled.body.position.set(0, 0, 0);
    pooled.body.rotation.set(0, 0, 0);
    pooled.body.scale.set(1, 1, 1);
    for (const ft of pooled.flashTargets) ft.mesh.material = ft.baseMat;
    pooled.flashing = false;
    if (pooled.telegraphRing) pooled.telegraphRing.visible = false;
    if (pooled.burnAura) pooled.burnAura.visible = false;
    if (pooled.frostAura) pooled.frostAura.visible = false;
    if (pooled.brittleRing) pooled.brittleRing.visible = false;
    if (pooled.affixRing) pooled.affixRing.visible = false;
    if (pooled.bossLeftPart) pooled.bossLeftPart.visible = true;
    if (pooled.bossRightPart) pooled.bossRightPart.visible = true;
    return pooled;
  }
  return buildZombie3D(kind);
}

/** Returns a dead zombie rig back to the pool for instant zero-allocation reuse (strictly idempotent). */
export function releaseZombieRig3D(rig: ZombieRig3D) {
  if (pooledZombieRigs.has(rig)) return;
  for (const ft of rig.flashTargets) ft.mesh.material = ft.baseMat;
  rig.flashing = false;
  if (rig.telegraphRing) rig.telegraphRing.visible = false;
  if (rig.burnAura) rig.burnAura.visible = false;
  if (rig.frostAura) rig.frostAura.visible = false;
  if (rig.brittleRing) rig.brittleRing.visible = false;
  if (rig.affixRing) rig.affixRing.visible = false;
  rig.root.visible = false;
  if (zombiePool[rig.kind].length < 90) {
    pooledZombieRigs.add(rig);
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
    shielder: 1.22,
    bomber: 1.04,
    shaman: 1.08,
    sniper: 1.0,
    cryo_mage: 1.12,
    phantom: 1.02,
    pyro_juggernaut: 1.54,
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
  let specialOrb: THREE.Mesh | undefined;

  // Lightweight shared status-effect visual overlays (burning / chilled / brittle)
  if (!sharedBurnAuraMat) {
    sharedBurnAuraMat = new THREE.MeshBasicMaterial({
      color: '#F97316',
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    sharedFrostAuraMat = new THREE.MeshBasicMaterial({
      color: '#7DD3FC',
      transparent: true,
      opacity: 0.42,
      wireframe: false,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    sharedBrittleRingMat = new THREE.MeshBasicMaterial({
      color: '#E879F9',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }
  const burnAura = new THREE.Mesh(geoBurnAura, sharedBurnAuraMat!);
  burnAura.position.set(0, 0.92, 0);
  burnAura.visible = false;
  body.add(burnAura);

  const frostAura = new THREE.Mesh(geoFrostAura, sharedFrostAuraMat!);
  frostAura.position.set(0, 0.9, 0);
  frostAura.scale.set(0.95, 1.45, 0.95);
  frostAura.visible = false;
  body.add(frostAura);

  const brittleRing = new THREE.Mesh(geoBrittleRing, sharedBrittleRingMat!);
  brittleRing.rotation.x = -Math.PI / 2;
  brittleRing.position.set(0, 0.08, 0);
  brittleRing.visible = false;
  root.add(brittleRing);

  const affixRing = new THREE.Mesh(
    geoBrittleRing,
    new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  affixRing.rotation.x = -Math.PI / 2;
  affixRing.scale.setScalar(1.32);
  affixRing.position.set(0, 0.07, 0);
  affixRing.visible = false;
  root.add(affixRing);

  if (kind === 'shielder') {
    if (!sharedRiotShieldMat) {
      sharedRiotShieldMat = new THREE.MeshStandardMaterial({ color: '#0F172A', metalness: 0.8, roughness: 0.28 });
      sharedRiotSlitMat = new THREE.MeshBasicMaterial({ color: '#38BDF8' });
    }
    const shield = new THREE.Mesh(geoRiotShield, sharedRiotShieldMat!);
    shield.position.set(0, 0.95, 0.56);
    shield.castShadow = true;
    body.add(shield);
    const slit = new THREE.Mesh(geoRiotSlit, sharedRiotSlitMat!);
    slit.position.set(0, 1.24, 0.57);
    body.add(slit);
  } else if (kind === 'bomber') {
    if (!sharedBombBarrelMat) {
      sharedBombBarrelMat = new THREE.MeshStandardMaterial({
        color: '#DC2626',
        emissive: '#F97316',
        emissiveIntensity: 1.35,
        metalness: 0.35,
        roughness: 0.3,
      });
    }
    const barrel = new THREE.Mesh(geoBombBarrel, sharedBombBarrelMat!);
    barrel.position.set(0, 1.04, -0.34);
    barrel.rotation.x = -0.22;
    barrel.castShadow = true;
    body.add(barrel);
    specialOrb = new THREE.Mesh(geoShamanOrb, sharedBombBarrelMat!);
    specialOrb.position.set(0, 1.56, -0.38);
    specialOrb.scale.setScalar(0.85);
    body.add(specialOrb);
  } else if (kind === 'shaman') {
    if (!sharedShamanOrbMat) {
      sharedShamanOrbMat = new THREE.MeshStandardMaterial({
        color: '#4ADE80',
        emissive: '#A855F7',
        emissiveIntensity: 1.9,
        roughness: 0.2,
      });
    }
    const staff = new THREE.Mesh(geoShamanStaff, coatMat);
    staff.position.set(0.46, 1.05, 0.38);
    staff.rotation.x = 0.2;
    body.add(staff);
    specialOrb = new THREE.Mesh(geoShamanOrb, sharedShamanOrbMat!);
    specialOrb.position.set(0.46, 1.85, 0.52);
    body.add(specialOrb);
  } else if (kind === 'sniper') {
    if (!sharedSniperOpticMat) {
      sharedSniperOpticMat = new THREE.MeshBasicMaterial({ color: '#F43F5E' });
    }
    const rifle = new THREE.Mesh(geoSniperRifle, coatMat);
    rifle.position.set(0.28, 1.02, 0.62);
    body.add(rifle);
    specialOrb = new THREE.Mesh(geoSniperOptic, sharedSniperOpticMat!);
    specialOrb.rotation.x = Math.PI / 2;
    specialOrb.position.set(0.14, 1.46, 0.3);
    body.add(specialOrb);
  } else if (kind === 'cryo_mage') {
    if (!sharedCryoCrystalMat) {
      sharedCryoCrystalMat = new THREE.MeshStandardMaterial({
        color: '#E0F2FE',
        emissive: '#38BDF8',
        emissiveIntensity: 2.1,
        metalness: 0.3,
        roughness: 0.12,
      });
    }
    // Ice Crown Spires atop head
    for (const cx of [-0.18, 0, 0.18]) {
      const spire = new THREE.Mesh(geoCryoCrown, sharedCryoCrystalMat!);
      spire.position.set(cx, 1.78 + (cx === 0 ? 0.08 : 0), 0);
      spire.rotation.z = -cx * 1.4;
      body.add(spire);
    }
    // Glacial Staff + Floating Cryo Prism
    const staff = new THREE.Mesh(geoShamanStaff, sharedCryoCrystalMat!);
    staff.position.set(0.46, 1.08, 0.38);
    staff.rotation.x = 0.22;
    body.add(staff);
    specialOrb = new THREE.Mesh(geoShamanOrb, sharedCryoCrystalMat!);
    specialOrb.position.set(0.46, 1.9, 0.54);
    body.add(specialOrb);
  } else if (kind === 'phantom') {
    if (!sharedPhantomClawMat) {
      sharedPhantomClawMat = new THREE.MeshStandardMaterial({
        color: '#F5D0FE',
        emissive: '#C026D3',
        emissiveIntensity: 2.3,
        roughness: 0.15,
      });
      sharedPhantomHaloMat = new THREE.MeshBasicMaterial({
        color: '#D946EF',
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
    }
    // Twin Glowing Violet Shadow Claws
    const lClaw = new THREE.Mesh(geoPhantomClaw, sharedPhantomClawMat!);
    lClaw.rotation.x = Math.PI / 2;
    lClaw.position.set(0, 0, 0.64);
    leftArm.add(lClaw);
    const rClaw = new THREE.Mesh(geoPhantomClaw, sharedPhantomClawMat!);
    rClaw.rotation.x = Math.PI / 2;
    rClaw.position.set(0, 0, 0.64);
    rightArm.add(rClaw);
    // Spectral Ground Ring
    bossAuraRing = new THREE.Mesh(geoPhantomHalo, sharedPhantomHaloMat!);
    bossAuraRing.rotation.x = -Math.PI / 2;
    bossAuraRing.position.y = 0.05;
    root.add(bossAuraRing);
  } else if (kind === 'pyro_juggernaut') {
    if (!sharedPyroMagmaMat) {
      sharedPyroMagmaMat = new THREE.MeshStandardMaterial({
        color: '#FEF08A',
        emissive: '#F97316',
        emissiveIntensity: 2.35,
        roughness: 0.2,
      });
      sharedPyroArmorMat = new THREE.MeshStandardMaterial({
        color: '#1C1917',
        metalness: 0.72,
        roughness: 0.38,
      });
    }
    // Heavy Volcanic Shoulder Pauldrons + Twin Magma Mortar Vents + Glowing Furnace Core!
    for (const sx of [-1, 1]) {
      const pad = new THREE.Mesh(geoBrutePad, sharedPyroArmorMat!);
      pad.position.set(sx * 0.48, 1.14, 0);
      body.add(pad);
      const vent = new THREE.Mesh(geoBossMortarTube, sharedPyroArmorMat!);
      vent.position.set(sx * 0.34, 1.46, -0.24);
      vent.rotation.x = -0.4;
      vent.rotation.z = -sx * 0.16;
      body.add(vent);
      const glowTip = new THREE.Mesh(geoBossEmitter, sharedPyroMagmaMat!);
      glowTip.position.set(sx * 0.38, 1.66, -0.34);
      body.add(glowTip);
    }
    specialOrb = new THREE.Mesh(geoPyroCore, sharedPyroMagmaMat!);
    specialOrb.position.set(0, 0.88, 0.24);
    body.add(specialOrb);
  } else if (kind === 'brute') {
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
    specialOrb,
    burnAura,
    frostAura,
    brittleRing,
    affixRing,
    bossLeftPart: kind === 'boss' ? leftArm : undefined,
    bossRightPart: kind === 'boss' ? rightArm : undefined,
  };
}

export function updateZombieRig3D(
  rig: ZombieRig3D,
  opts: {
    time: number;
    dt?: number;
    walkPhase: number;
    hitFlash: number;
    hitSquash?: number;
    telegraph: number;
    enraged?: boolean;
    burning?: boolean;
    chilled?: boolean;
    brittle?: boolean;
  },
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

  if (rig.specialOrb) {
    rig.specialOrb.rotation.y = opts.time * 4.2;
    const sp = 1 + Math.sin(opts.time * (rig.kind === 'bomber' ? 14 : 6)) * 0.22;
    rig.specialOrb.scale.setScalar(sp);
  }

  if (rig.burnAura) {
    rig.burnAura.visible = Boolean(opts.burning);
    if (opts.burning) {
      rig.burnAura.rotation.y = opts.time * 9;
      const fy = 0.85 + Math.sin(opts.time * 22) * 0.22;
      rig.burnAura.scale.set(1, fy, 1);
    }
  }

  if (rig.frostAura) {
    rig.frostAura.visible = Boolean(opts.chilled);
    if (opts.chilled) {
      rig.frostAura.rotation.y = opts.time * 2.5;
    }
  }

  if (rig.brittleRing) {
    rig.brittleRing.visible = Boolean(opts.brittle);
    if (opts.brittle) {
      rig.brittleRing.rotation.z = -opts.time * 3.5;
    }
  }
}

/** Tints a Boss 3D rig's ground aura, telegraph ring & core for Chapter 1 (Cyan) / Ch 2 (Molten) / Ch 3 (Cryo Violet)! */
export function applyBossChapterTheme(rig: ZombieRig3D, chapter: number) {
  if (rig.kind !== 'boss') return;
  const col = chapter === 1 ? '#38BDF8' : chapter === 2 ? '#F97316' : chapter === 3 ? '#A855F7' : '#EF4444';
  const rim = chapter === 1 ? '#0284C7' : chapter === 2 ? '#DC2626' : chapter === 3 ? '#60A5FA' : '#DC2626';
  if (rig.bossAuraRing && rig.bossAuraRing.material instanceof THREE.MeshBasicMaterial) {
    rig.bossAuraRing.material.color.set(rim);
  }
  if (rig.telegraphRing && rig.telegraphRing.material instanceof THREE.MeshBasicMaterial) {
    rig.telegraphRing.material.color.set(col);
  }
  if (rig.bossCore && rig.bossCore.material instanceof THREE.MeshStandardMaterial) {
    rig.bossCore.material.emissive.set(col);
  }
  if (rig.officialBoss) {
    for (const m of rig.officialBoss.meshes) {
      const mat = m.material;
      if (mat instanceof THREE.MeshStandardMaterial && mat.emissiveIntensity > 0.4) {
        mat.emissive.set(col);
      }
    }
  }
}

/** Highlights a Golden Treasure Goblin zombie (Endless Wave Event) with gleaming gold armor! */
export function applyGoldenGoblinStyle(rig: ZombieRig3D, active: boolean) {
  if (!sharedGoldenGoblinMat) {
    sharedGoldenGoblinMat = new THREE.MeshStandardMaterial({
      color: '#FACC15',
      emissive: '#D97706',
      emissiveIntensity: 1.35,
      metalness: 0.82,
      roughness: 0.18,
    });
  }
  for (const ft of rig.flashTargets) {
    ft.mesh.material = active ? sharedGoldenGoblinMat : ft.baseMat;
  }
}

/**
 * High-performance InstancedMesh batch renderer for 250+ simultaneous walker/runner hordes
 * (only 4 WebGL draw calls total: torso, head, legs, contact shadow!).
 */
export class ZombieHordeInstancer {
  private readonly maxCount: number;
  public readonly group = new THREE.Group();
  private readonly torsoMesh: THREE.InstancedMesh;
  private readonly headMesh: THREE.InstancedMesh;
  private readonly legMesh: THREE.InstancedMesh;
  private readonly shadowMesh: THREE.InstancedMesh;
  private readonly dummy = new THREE.Object3D();
  private readonly tmpCol = new THREE.Color();

  constructor(maxCount = 260) {
    this.maxCount = maxCount;
    const baseMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.72, metalness: 0.08 });
    const headMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.65, metalness: 0.05 });
    const legMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.82 });

    this.torsoMesh = new THREE.InstancedMesh(geoBoxTorso, baseMat, maxCount);
    this.headMesh = new THREE.InstancedMesh(geoBoxHead, headMat, maxCount);
    this.legMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.48, 0.44, 0.24), legMat, maxCount);
    this.shadowMesh = new THREE.InstancedMesh(geoShadow, getShadowMat(), maxCount);

    for (const m of [this.torsoMesh, this.headMesh, this.legMesh, this.shadowMesh]) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.count = 0;
      this.group.add(m);
    }
    this.torsoMesh.castShadow = true;
    this.headMesh.castShadow = true;
  }

  public sync(
    items: Array<{
      x: number;
      z: number;
      yaw: number;
      kind: 'walker' | 'runner';
      walkPhase: number;
      hitFlash: number;
      hitSquash: number;
      burning: boolean;
      chilled: boolean;
    }>,
  ) {
    const n = Math.min(this.maxCount, items.length);
    for (let i = 0; i < n; i += 1) {
      const it = items[i];
      const sc = it.kind === 'runner' ? 0.88 : 0.96;
      const bob = Math.abs(Math.sin(it.walkPhase)) * 0.09;
      const sq = Math.max(0, Math.min(1, it.hitSquash));

      // Torso
      this.dummy.position.set(it.x, (0.82 + bob) * sc, it.z);
      this.dummy.rotation.set(-sq * 0.3, it.yaw, Math.sin(it.walkPhase) * 0.07);
      this.dummy.scale.set(sc * (1 + sq * 0.16), sc * (1 - sq * 0.14), sc * (1 + sq * 0.16));
      this.dummy.updateMatrix();
      this.torsoMesh.setMatrixAt(i, this.dummy.matrix);
      this.tmpCol.set(
        it.hitFlash > 0
          ? '#FFE4E6'
          : it.burning
            ? '#FB923C'
            : it.chilled
              ? '#7DD3FC'
              : it.kind === 'runner'
                ? '#991B1B'
                : '#3F6212',
      );
      this.torsoMesh.setColorAt(i, this.tmpCol);

      // Head
      this.dummy.position.set(it.x, (1.42 + bob) * sc, it.z);
      this.dummy.rotation.set(0, it.yaw, Math.sin(it.walkPhase) * 0.06);
      this.dummy.scale.setScalar(sc);
      this.dummy.updateMatrix();
      this.headMesh.setMatrixAt(i, this.dummy.matrix);
      this.tmpCol.set(
        it.hitFlash > 0
          ? '#FFFFFF'
          : it.chilled
            ? '#BAE6FD'
            : it.kind === 'runner'
              ? '#8BC34A'
              : '#7CB342',
      );
      this.headMesh.setColorAt(i, this.tmpCol);

      // Legs
      this.dummy.position.set(it.x, 0.24 * sc, it.z);
      this.dummy.rotation.set(Math.sin(it.walkPhase) * 0.32, it.yaw, 0);
      this.dummy.scale.setScalar(sc);
      this.dummy.updateMatrix();
      this.legMesh.setMatrixAt(i, this.dummy.matrix);

      // Shadow
      this.dummy.position.set(it.x, 0.028, it.z);
      this.dummy.rotation.set(-Math.PI / 2, 0, 0);
      this.dummy.scale.setScalar(sc);
      this.dummy.updateMatrix();
      this.shadowMesh.setMatrixAt(i, this.dummy.matrix);
    }

    this.torsoMesh.count = n;
    this.headMesh.count = n;
    this.legMesh.count = n;
    this.shadowMesh.count = n;
    this.torsoMesh.instanceMatrix.needsUpdate = true;
    this.headMesh.instanceMatrix.needsUpdate = true;
    this.legMesh.instanceMatrix.needsUpdate = true;
    this.shadowMesh.instanceMatrix.needsUpdate = true;
    if (this.torsoMesh.instanceColor) this.torsoMesh.instanceColor.needsUpdate = true;
    if (this.headMesh.instanceColor) this.headMesh.instanceColor.needsUpdate = true;
  }

  public dispose() {
    this.legMesh.geometry.dispose();
    (this.torsoMesh.material as THREE.Material).dispose();
    (this.headMesh.material as THREE.Material).dispose();
    (this.legMesh.material as THREE.Material).dispose();
  }
}
