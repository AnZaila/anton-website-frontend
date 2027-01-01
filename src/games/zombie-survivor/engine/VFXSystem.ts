import * as THREE from 'three';

import type { VfxDensity } from '../data/config';
import { getBloodSplatTexture, getFlamePuffTexture, getGlowTexture, getSmokePuffTexture } from '../models/TextureFactory';
import { buildCombatDrone3D, buildSawblade3D } from '../models/WeaponBuilder';

export type PickupKind3D = 'xp' | 'xpBig' | 'gold' | 'medkit' | 'magnet' | 'chest';

type Particle3D = {
  mesh: THREE.Mesh;
  baseScale: number;
  isShell: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
  spin: number;
  bounce: boolean;
};

type Shockwave3D = {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  startR: number;
  endR: number;
  life: number;
  maxLife: number;
};

type Beam3D = {
  line: THREE.Line;
  mat: THREE.LineBasicMaterial;
  life: number;
  maxLife: number;
};

type SkyBeam3D = {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  baseR: number;
  life: number;
  maxLife: number;
};

type VolumetricPuff3D = {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  isSmoke: boolean;
  vx: number;
  vy: number;
  vz: number;
  drag: number;
  riseAccel: number;
  startScale: number;
  endScale: number;
  baseOpacity: number;
  colorShiftFlame: boolean;
  life: number;
  maxLife: number;
};

type BlastCore3D = {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  endScale: number;
  life: number;
  maxLife: number;
};

type DashGhost3D = {
  group: THREE.Group;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
};

export type FirePool3D = {
  x: number;
  z: number;
  r: number;
  dps: number;
  enemyDps?: number;
  life: number;
  maxLife: number;
  group: THREE.Group;
  emberTick: number;
};

export type FrostPool3D = {
  x: number;
  z: number;
  r: number;
  enemyDps?: number;
  life: number;
  maxLife: number;
  group: THREE.Group;
  mistTick: number;
};

export type AcidPool3D = {
  x: number;
  z: number;
  r: number;
  enemyDps: number;
  life: number;
  maxLife: number;
  group: THREE.Group;
  bubbles: { mesh: THREE.Mesh; phase: number; baseX: number; baseZ: number }[];
  fumeTick: number;
};

type ThrownProj3D = {
  kind: 'molotov' | 'cryo';
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  life: number;
  maxLife: number;
  mesh: THREE.Group;
  trailTick: number;
  onImpact: () => void;
};

// Shared static geometries (ZERO per-spawn GPU buffer leaks!)
const geoSpark = new THREE.BoxGeometry(0.13, 0.13, 0.13);
const geoShell = new THREE.CylinderGeometry(0.035, 0.035, 0.14, 6);
const geoDecal = new THREE.PlaneGeometry(1.55, 1.55);
const geoRing = new THREE.RingGeometry(0.76, 1.0, 24);
const geoFirePool = new THREE.PlaneGeometry(2.1, 2.1);
const geoSkyBeam = new THREE.CylinderGeometry(1, 1, 24, 14, 1, true);
const geoLaserTube = new THREE.CylinderGeometry(0.11, 0.11, 1, 6, 1, true);
const geoBlastCore = new THREE.SphereGeometry(1, 14, 12);
const geoGhostBody = new THREE.BoxGeometry(0.62, 0.72, 0.36);
const geoGhostHead = new THREE.BoxGeometry(0.46, 0.46, 0.46);
const colFlameHot = new THREE.Color('#FFFBEB');
const colFlameMid = new THREE.Color('#F97316');
const colFlameCool = new THREE.Color('#B91C1C');

// Shared pickup geometries & materials (larger, brighter & with glowing ground halo for crisp top-down readability!)
const geoXpSmall = new THREE.OctahedronGeometry(0.36, 0);
const geoXpBig = new THREE.OctahedronGeometry(0.48, 0);
const geoCoin = new THREE.CylinderGeometry(0.38, 0.38, 0.12, 14);
const geoPickupHalo = new THREE.PlaneGeometry(1.45, 1.45);
const geoMedBox = new THREE.BoxGeometry(0.74, 0.5, 0.56);
const geoMedCross1 = new THREE.BoxGeometry(0.18, 0.05, 0.4);
const geoMedCross2 = new THREE.BoxGeometry(0.4, 0.05, 0.18);
const geoMagnet = new THREE.TorusGeometry(0.34, 0.11, 7, 14, Math.PI);
const geoChest = new THREE.BoxGeometry(1.05, 0.72, 0.74);
const geoChestLatch = new THREE.BoxGeometry(0.24, 0.24, 0.78);
const geoIceSpike = new THREE.ConeGeometry(0.22, 0.95, 5);
const geoAcidBubble = new THREE.SphereGeometry(0.16, 8, 8);
const geoAcidRim = new THREE.RingGeometry(0.76, 1.0, 26);
const geoThrownBottle = new THREE.CylinderGeometry(0.11, 0.15, 0.44, 8);
const geoThrownCap = new THREE.SphereGeometry(0.14, 7, 7);

const matShell = new THREE.MeshStandardMaterial({ color: '#FBBF24', metalness: 0.9, roughness: 0.25 });
const matXpSmall = new THREE.MeshStandardMaterial({ color: '#7DD3FC', emissive: '#38BDF8', emissiveIntensity: 2.1, roughness: 0.15, metalness: 0.25 });
const matXpBig = new THREE.MeshStandardMaterial({ color: '#6EE7B7', emissive: '#10B981', emissiveIntensity: 2.2, roughness: 0.15, metalness: 0.25 });
const matCoin = new THREE.MeshStandardMaterial({ color: '#FEF08A', emissive: '#F59E0B', emissiveIntensity: 1.5, metalness: 0.85, roughness: 0.18 });
const matMedBox = new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FEE2E2', emissiveIntensity: 0.65 });
const matMedCross = new THREE.MeshBasicMaterial({ color: '#EF4444' });
const matMagnet = new THREE.MeshStandardMaterial({ color: '#60A5FA', emissive: '#2563EB', emissiveIntensity: 1.6 });
const matChest = new THREE.MeshStandardMaterial({ color: '#F59E0B', emissive: '#D97706', emissiveIntensity: 1.35, metalness: 0.7, roughness: 0.22 });
const matChestLatch = new THREE.MeshBasicMaterial({ color: '#FEF08A' });
const matIceCrystal = new THREE.MeshStandardMaterial({
  color: '#E0F2FE',
  emissive: '#38BDF8',
  emissiveIntensity: 0.95,
  transparent: true,
  opacity: 0.82,
  roughness: 0.12,
  metalness: 0.2,
});
const matMolotovGlass = new THREE.MeshStandardMaterial({ color: '#F97316', emissive: '#EA580C', emissiveIntensity: 1.4, roughness: 0.2 });
const matMolotovWick = new THREE.MeshBasicMaterial({ color: '#FEF08A' });
const matCryoCanister = new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0284C7', emissiveIntensity: 1.6, roughness: 0.2 });
const matCryoCap = new THREE.MeshBasicMaterial({ color: '#E0F2FE' });
const matAcidBubble = new THREE.MeshStandardMaterial({
  color: '#BEF264',
  emissive: '#4ADE80',
  emissiveIntensity: 1.85,
  transparent: true,
  opacity: 0.84,
  roughness: 0.15,
});
const matAcidRim = new THREE.MeshBasicMaterial({
  color: '#4ADE80',
  transparent: true,
  opacity: 0.72,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});

const sparkMatCache = new Map<string, THREE.MeshBasicMaterial>();
const decalMatCache = new Map<string, THREE.MeshBasicMaterial>();
const haloMatCache = new Map<string, THREE.MeshBasicMaterial>();
let sharedFireMat: THREE.MeshBasicMaterial | null = null;
let sharedFrostMat: THREE.MeshBasicMaterial | null = null;
let sharedAcidMat: THREE.MeshBasicMaterial | null = null;

function getPickupHaloMat(colorHex: string): THREE.MeshBasicMaterial {
  let m = haloMatCache.get(colorHex);
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      map: getGlowTexture(colorHex),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    haloMatCache.set(colorHex, m);
  }
  return m;
}

function getFrostMat(): THREE.MeshBasicMaterial {
  if (!sharedFrostMat) {
    sharedFrostMat = new THREE.MeshBasicMaterial({
      map: getGlowTexture('#38BDF8'),
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }
  return sharedFrostMat;
}

function getSparkMat(colorHex: string): THREE.MeshBasicMaterial {
  let m = sparkMatCache.get(colorHex);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: colorHex });
    sparkMatCache.set(colorHex, m);
  }
  return m;
}

function getDecalMat(colorHex: string): THREE.MeshBasicMaterial {
  let m = decalMatCache.get(colorHex);
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      map: getBloodSplatTexture(),
      color: colorHex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    decalMatCache.set(colorHex, m);
  }
  return m;
}

function getFireMat(): THREE.MeshBasicMaterial {
  if (!sharedFireMat) {
    sharedFireMat = new THREE.MeshBasicMaterial({
      map: getGlowTexture('#F97316'),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }
  return sharedFireMat;
}

function getAcidMat(): THREE.MeshBasicMaterial {
  if (!sharedAcidMat) {
    sharedAcidMat = new THREE.MeshBasicMaterial({
      map: getGlowTexture('#84CC16'),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }
  return sharedAcidMat;
}

export class VFXSystem3D {
  private readonly scene: THREE.Scene;
  private particles: Particle3D[] = [];
  private sparkPool: THREE.Mesh[] = [];
  private shellPool: THREE.Mesh[] = [];
  private shockwaves: Shockwave3D[] = [];
  private beams: Beam3D[] = [];
  private skyBeams: SkyBeam3D[] = [];
  private puffs: VolumetricPuff3D[] = [];
  private flamePuffPool: { sprite: THREE.Sprite; mat: THREE.SpriteMaterial }[] = [];
  private smokePuffPool: { sprite: THREE.Sprite; mat: THREE.SpriteMaterial }[] = [];
  private blastCores: BlastCore3D[] = [];
  private blastCorePool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  private dashGhosts: DashGhost3D[] = [];
  private dashGhostPool: { group: THREE.Group; mat: THREE.MeshBasicMaterial }[] = [];
  private decals: THREE.Mesh[] = [];
  private decalCursor = 0;
  private pickupPools: Record<PickupKind3D, THREE.Group[]> = {
    xp: [],
    xpBig: [],
    gold: [],
    medkit: [],
    magnet: [],
    chest: [],
  };
  public firePools: FirePool3D[] = [];
  public frostPools: FrostPool3D[] = [];
  public acidPools: AcidPool3D[] = [];
  private thrownProjs: ThrownProj3D[] = [];

  public readonly muzzleLight: THREE.PointLight;
  public readonly blastLight: THREE.PointLight;
  private muzzleLightLife = 0;
  private blastLightLife = 0;

  private sawGroup = new THREE.Group();
  private sawMeshes: THREE.Group[] = [];
  private sawEvolvedState = false;
  private droneGroup = new THREE.Group();
  private droneMeshes: THREE.Group[] = [];
  private droneEvolvedState = false;
  private density: VfxDensity = 'high';

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    this.muzzleLight = new THREE.PointLight('#FBBF24', 0, 12, 2);
    this.scene.add(this.muzzleLight);

    this.blastLight = new THREE.PointLight('#F97316', 0, 20, 1.8);
    this.scene.add(this.blastLight);

    this.scene.add(this.sawGroup);
    this.scene.add(this.droneGroup);
  }

  public setDensity(density: VfxDensity) {
    this.density = density;
  }

  private maxParticles(): number {
    return this.density === 'low' ? 60 : this.density === 'medium' ? 120 : 190;
  }

  public flashMuzzleLight(x: number, y: number, z: number, colorHex: string, intensity = 5.5) {
    this.muzzleLight.position.set(x, y, z);
    this.muzzleLight.color.set(colorHex);
    this.muzzleLight.intensity = intensity;
    this.muzzleLightLife = 0.075;
  }

  public flashBlastLight(x: number, y: number, z: number, colorHex: string, intensity = 9) {
    this.blastLight.position.set(x, y, z);
    this.blastLight.color.set(colorHex);
    this.blastLight.intensity = intensity;
    this.blastLightLife = 0.24;
  }

  private acquireSpark(colorHex: string): THREE.Mesh {
    const mat = getSparkMat(colorHex);
    const mesh = this.sparkPool.pop() ?? new THREE.Mesh(geoSpark, mat);
    mesh.material = mat;
    mesh.visible = true;
    if (!mesh.parent) this.scene.add(mesh);
    return mesh;
  }

  private acquireShell(): THREE.Mesh {
    const mesh = this.shellPool.pop() ?? new THREE.Mesh(geoShell, matShell);
    mesh.visible = true;
    if (!mesh.parent) this.scene.add(mesh);
    return mesh;
  }

  public spawnShellCasing(x: number, y: number, z: number, dirX: number, dirZ: number) {
    if (this.density === 'low' || this.particles.length >= this.maxParticles()) return;
    const mesh = this.acquireShell();
    mesh.position.set(x, y, z);
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    mesh.scale.setScalar(1);

    const rightX = -dirZ + (Math.random() - 0.5) * 0.4;
    const rightZ = dirX + (Math.random() - 0.5) * 0.4;
    const spd = 2.6 + Math.random() * 2.1;
    this.particles.push({
      mesh,
      baseScale: 1,
      isShell: true,
      vx: rightX * spd,
      vy: 2.8 + Math.random() * 1.4,
      vz: rightZ * spd,
      life: 0.62,
      maxLife: 0.62,
      gravity: 14,
      spin: 18,
      bounce: true,
    });
  }

  public spawnBurst(x: number, y: number, z: number, colorHex: string, count: number, speed = 6.5, scale = 1) {
    const mult = this.density === 'low' ? 0.4 : this.density === 'medium' ? 0.72 : 1;
    const finalCount = Math.max(1, Math.round(count * mult));
    const cap = this.maxParticles();
    for (let i = 0; i < finalCount; i += 1) {
      if (this.particles.length >= cap) break;
      const mesh = this.acquireSpark(colorHex);
      const baseScale = (0.6 + Math.random() * 0.85) * scale;
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(baseScale);

      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      const maxLife = 0.28 + Math.random() * 0.24;
      this.particles.push({
        mesh,
        baseScale,
        isShell: false,
        vx: Math.cos(a) * sp,
        vy: 1.5 + Math.random() * speed * 0.55,
        vz: Math.sin(a) * sp,
        life: maxLife,
        maxLife,
        gravity: 11,
        spin: 9,
        bounce: false,
      });
    }
  }

  public spawnDirectionalBurst(
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirZ: number,
    colorHex: string,
    count: number,
    speed: number,
    scale = 1,
  ) {
    const cap = this.maxParticles();
    const mult = this.density === 'low' ? 0.4 : this.density === 'medium' ? 0.72 : 1;
    const scaled = Math.max(1, Math.round(count * mult));
    const baseAngle = Math.atan2(dirZ, dirX);
    for (let i = 0; i < scaled; i += 1) {
      if (this.particles.length >= cap) break;
      const mesh = this.acquireSpark(colorHex);
      const baseScale = (0.65 + Math.random() * 0.9) * scale;
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(baseScale);

      const a = baseAngle + (Math.random() - 0.5) * 0.92;
      const sp = speed * (0.45 + Math.random() * 0.85);
      const maxLife = 0.22 + Math.random() * 0.22;
      this.particles.push({
        mesh,
        baseScale,
        isShell: false,
        vx: Math.cos(a) * sp,
        vy: 1.4 + Math.random() * speed * 0.42,
        vz: Math.sin(a) * sp,
        life: maxLife,
        maxLife,
        gravity: 13.5,
        spin: 12,
        bounce: false,
      });
    }
  }

  public spawnShockwave(x: number, z: number, endR: number, colorHex: string, duration = 0.36) {
    if (this.shockwaves.length > 16) return;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geoRing, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.14, z);
    mesh.scale.setScalar(0.35);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, mat, startR: 0.35, endR, life: duration, maxLife: duration });
  }

  /** Pooled translucent 3D survivor silhouette trail left behind during Tactical Dash! */
  public spawnDashGhost(x: number, z: number, yaw: number, colorHex = '#38BDF8', duration = 0.28) {
    if (this.dashGhosts.length > 14) return;
    let entry = this.dashGhostPool.pop();
    if (!entry) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const group = new THREE.Group();
      const torso = new THREE.Mesh(geoGhostBody, mat);
      torso.position.y = 0.85;
      const head = new THREE.Mesh(geoGhostHead, mat);
      head.position.y = 1.46;
      group.add(torso, head);
      this.scene.add(group);
      entry = { group, mat };
    } else {
      entry.mat.color.set(colorHex);
      entry.mat.opacity = 0.55;
      entry.group.visible = true;
    }
    entry.group.position.set(x, 0, z);
    entry.group.rotation.y = yaw;
    entry.group.scale.setScalar(1);
    this.dashGhosts.push({ group: entry.group, mat: entry.mat, life: duration, maxLife: duration });
  }

  /** Punchy directional gunfire muzzle sparks + bright gunsmoke gas puff! */
  public spawnMuzzleBlast(x: number, y: number, z: number, dirX: number, dirZ: number, colorHex: string, heavy = false) {
    this.spawnDirectionalBurst(x, y, z, dirX, dirZ, colorHex, heavy ? 7 : 3, heavy ? 13 : 9, heavy ? 0.95 : 0.65);
    this.spawnVolumetricPuff({
      x: x + dirX * 0.2,
      y,
      z: z + dirZ * 0.2,
      vx: dirX * (heavy ? 5.5 : 3.2),
      vy: 0.45,
      vz: dirZ * (heavy ? 5.5 : 3.2),
      drag: 4.0,
      riseAccel: 1.0,
      startScale: heavy ? 0.48 : 0.26,
      endScale: heavy ? 1.55 : 0.85,
      duration: heavy ? 0.24 : 0.15,
      isSmoke: false,
      colorHex,
      opacity: heavy ? 0.85 : 0.62,
      colorShiftFlame: false,
    });
    if (heavy) {
      this.spawnVolumetricPuff({
        x: x + dirX * 0.35,
        y: y + 0.05,
        z: z + dirZ * 0.35,
        vx: dirX * 2.5,
        vy: 0.9,
        vz: dirZ * 2.5,
        startScale: 0.38,
        endScale: 1.5,
        duration: 0.38,
        isSmoke: true,
        colorHex: '#475569',
        opacity: 0.45,
      });
    }
  }

  public spawnBeam(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    colorHex: string,
    jagged = true,
    duration = 0.22,
  ) {
    if (this.beams.length > 36) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dy, dz);

    // 1. Volumetric 3D Plasma Cylinder Core (WebGL LineBasicMaterial is 1px — cylinder gives TRUE thick glowing laser!)
    if (len > 0.25 && this.skyBeams.length < 28) {
      const midX = (x1 + x2) * 0.5;
      const midY = (y1 + y2) * 0.5;
      const midZ = (z1 + z2) * 0.5;
      const dir = new THREE.Vector3(dx, dy, dz).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

      const outerMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: jagged ? 0.52 : 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const outerTube = new THREE.Mesh(geoLaserTube, outerMat);
      outerTube.position.set(midX, midY, midZ);
      outerTube.quaternion.copy(quat);
      const rad = jagged ? 1.15 : 1.85;
      outerTube.scale.set(rad, len, rad);
      this.scene.add(outerTube);
      this.skyBeams.push({ mesh: outerTube, mat: outerMat, baseR: rad, life: duration, maxLife: duration });

      const coreMat = new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const coreTube = new THREE.Mesh(geoLaserTube, coreMat);
      coreTube.position.set(midX, midY, midZ);
      coreTube.quaternion.copy(quat);
      const coreR = jagged ? 0.36 : 0.65;
      coreTube.scale.set(coreR, len, coreR);
      this.scene.add(coreTube);
      this.skyBeams.push({ mesh: coreTube, mat: coreMat, baseR: coreR, life: duration * 0.85, maxLife: duration * 0.85 });
    }

    // 2. Jagged High-Voltage Electric Arc Strands
    const strands = jagged ? 2 : 1;
    for (let s = 0; s < strands; s += 1) {
      const pts: THREE.Vector3[] = [];
      const segs = jagged ? 8 : 2;
      for (let i = 0; i <= segs; i += 1) {
        const t = i / segs;
        const jitter = jagged && i > 0 && i < segs ? (s === 0 ? 0.48 : 0.72) : 0;
        pts.push(
          new THREE.Vector3(
            x1 + dx * t + (Math.random() - 0.5) * jitter,
            y1 + dy * t + (Math.random() - 0.5) * jitter * 0.65,
            z1 + dz * t + (Math.random() - 0.5) * jitter,
          ),
        );
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: s === 0 ? '#FFFFFF' : colorHex,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(geo, mat);
      this.scene.add(line);
      this.beams.push({ line, mat, life: duration, maxLife: duration });
    }
  }

  /** Pooled billowing volumetric flame/smoke sprite puff (zero WebGL leaks!). */
  public spawnVolumetricPuff(opts: {
    x: number;
    y: number;
    z: number;
    vx?: number;
    vy?: number;
    vz?: number;
    drag?: number;
    riseAccel?: number;
    startScale: number;
    endScale: number;
    duration: number;
    isSmoke?: boolean;
    colorHex?: string;
    opacity?: number;
    colorShiftFlame?: boolean;
  }) {
    const cap = this.density === 'low' ? 65 : this.density === 'medium' ? 115 : 175;
    if (this.puffs.length >= cap) return;
    const isSmoke = Boolean(opts.isSmoke);
    const pool = isSmoke ? this.smokePuffPool : this.flamePuffPool;
    let entry = pool.pop();
    if (!entry) {
      const mat = new THREE.SpriteMaterial({
        map: isSmoke ? getSmokePuffTexture() : getFlamePuffTexture(),
        transparent: true,
        opacity: 1,
        blending: isSmoke ? THREE.NormalBlending : THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      this.scene.add(sprite);
      entry = { sprite, mat };
    }
    entry.sprite.visible = true;
    entry.sprite.position.set(opts.x, opts.y, opts.z);
    entry.sprite.scale.setScalar(opts.startScale);
    entry.mat.color.set(opts.colorHex ?? (isSmoke ? '#334155' : '#FFFBEB'));
    entry.mat.rotation = Math.random() * Math.PI * 2;
    const baseOpacity = opts.opacity ?? (isSmoke ? 0.65 : 0.92);
    entry.mat.opacity = baseOpacity;
    this.puffs.push({
      sprite: entry.sprite,
      mat: entry.mat,
      isSmoke,
      vx: opts.vx ?? 0,
      vy: opts.vy ?? 0.6,
      vz: opts.vz ?? 0,
      drag: opts.drag ?? 2.2,
      riseAccel: opts.riseAccel ?? (isSmoke ? 1.8 : 2.1),
      startScale: opts.startScale,
      endScale: opts.endScale,
      baseOpacity,
      colorShiftFlame: Boolean(opts.colorShiftFlame),
      life: opts.duration,
      maxLife: opts.duration,
    });
  }

  /** True Volumetric 3D Flamethrower Stream (continuous expanding fiery clouds + rising embers + tail smoke!). */
  public spawnFlameJet(x: number, y: number, z: number, dirX: number, dirZ: number, maxRange = 9.5) {
    const count = this.density === 'low' ? 3 : this.density === 'medium' ? 4 : 5;
    const baseAng = Math.atan2(dirZ, dirX);
    const speedScale = Math.max(0.45, Math.min(1.15, maxRange / 9.5));
    for (let i = 0; i < count; i += 1) {
      const spread = (Math.random() - 0.5) * 0.44;
      const a = baseAng + spread;
      const spd = (13.5 + Math.random() * 8.5) * speedScale;
      const dur = (0.32 + Math.random() * 0.16) * (0.7 + speedScale * 0.3);
      this.spawnVolumetricPuff({
        x: x + Math.cos(a) * (0.18 + i * 0.14),
        y: y + (Math.random() - 0.5) * 0.18,
        z: z + Math.sin(a) * (0.18 + i * 0.14),
        vx: Math.cos(a) * spd,
        vy: 0.35 + Math.random() * 0.7,
        vz: Math.sin(a) * spd,
        drag: 2.7,
        riseAccel: 2.4,
        startScale: 0.46 + Math.random() * 0.18,
        endScale: 1.95 + Math.random() * 0.65,
        duration: dur,
        isSmoke: false,
        colorHex: '#FFFBEB',
        opacity: 0.88,
        colorShiftFlame: true,
      });
    }
    // Subtle dark combustion smoke wisp at flame tip
    if (Math.random() < 0.55) {
      const a = baseAng + (Math.random() - 0.5) * 0.32;
      const spd = 11 * speedScale;
      this.spawnVolumetricPuff({
        x: x + Math.cos(a) * 1.1,
        y: y + 0.1,
        z: z + Math.sin(a) * 1.1,
        vx: Math.cos(a) * spd,
        vy: 1.1,
        vz: Math.sin(a) * spd,
        drag: 2.1,
        riseAccel: 2.2,
        startScale: 0.55,
        endScale: 2.25,
        duration: 0.55,
        isSmoke: true,
        colorHex: '#334155',
        opacity: 0.44,
      });
    }
    // Fine glowing embers shooting ahead
    if (Math.random() < 0.7) {
      this.spawnDirectionalBurst(x, y, z, dirX, dirZ, '#FEF08A', 2, 14 * speedScale, 0.72);
    }
  }

  /** Multi-stage Cinematic 3D Explosion (Incandescent core + Fireball plume + Billowing smoke + Dual shockwaves + Shrapnel!). */
  public spawnCinematicExplosion(x: number, z: number, radius: number, primaryColor = '#F97316') {
    const rScale = Math.max(0.65, radius / 4.2);

    // 1. Expanding Incandescent Core Flash Sphere
    if (this.blastCores.length < 10) {
      let core = this.blastCorePool.pop();
      if (!core) {
        const mat = new THREE.MeshBasicMaterial({
          color: '#FEF9C3',
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(geoBlastCore, mat);
        this.scene.add(mesh);
        core = { mesh, mat };
      }
      core.mesh.visible = true;
      core.mesh.position.set(x, 0.65, z);
      core.mesh.scale.setScalar(0.35);
      core.mat.color.set('#FEF9C3');
      core.mat.opacity = 0.96;
      this.blastCores.push({
        mesh: core.mesh,
        mat: core.mat,
        endScale: Math.max(1.45, radius * 0.52),
        life: 0.22,
        maxLife: 0.22,
      });
    }

    // 2. Volumetric Expanding Fireball Plume
    const firePuffs = this.density === 'low' ? 5 : this.density === 'medium' ? 8 : 11;
    for (let i = 0; i < firePuffs; i += 1) {
      const a = (i / firePuffs) * Math.PI * 2 + Math.random() * 0.5;
      const spd = (1.8 + Math.random() * 5.2) * rScale;
      this.spawnVolumetricPuff({
        x: x + Math.cos(a) * 0.35 * rScale,
        y: 0.45 + Math.random() * 0.5,
        z: z + Math.sin(a) * 0.35 * rScale,
        vx: Math.cos(a) * spd,
        vy: 1.8 + Math.random() * 3.4,
        vz: Math.sin(a) * spd,
        drag: 3.1,
        riseAccel: 2.2,
        startScale: 0.9 * rScale,
        endScale: (2.8 + Math.random() * 1.4) * rScale,
        duration: 0.38 + Math.random() * 0.22,
        isSmoke: false,
        colorHex: '#FFFBEB',
        opacity: 0.94,
        colorShiftFlame: true,
      });
    }

    // 3. Rising Dark Billowing Smoke Cloud
    const smokePuffs = this.density === 'low' ? 3 : this.density === 'medium' ? 5 : 7;
    for (let i = 0; i < smokePuffs; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const spd = (1.0 + Math.random() * 3.2) * rScale;
      this.spawnVolumetricPuff({
        x: x + Math.cos(a) * 0.5 * rScale,
        y: 0.8 + Math.random() * 0.7,
        z: z + Math.sin(a) * 0.5 * rScale,
        vx: Math.cos(a) * spd,
        vy: 2.1 + Math.random() * 2.2,
        vz: Math.sin(a) * spd,
        drag: 1.9,
        riseAccel: 1.8,
        startScale: 1.15 * rScale,
        endScale: (3.6 + Math.random() * 1.5) * rScale,
        duration: 0.72 + Math.random() * 0.35,
        isSmoke: true,
        colorHex: '#27272A',
        opacity: 0.62,
      });
    }

    // 4. Triple Expanding Ground Pressure Shockwaves + Vertical Fire Pillar + Dense Hot Shrapnel + Crater!
    this.spawnShockwave(x, z, radius * 0.55, '#FFFFFF', 0.16);
    this.spawnShockwave(x, z, radius * 0.92, '#FEF08A', 0.28);
    this.spawnShockwave(x, z, radius * 1.28, primaryColor, 0.48);
    this.spawnVolumetricPuff({
      x,
      y: 0.7,
      z,
      vy: 6.2 * rScale,
      drag: 1.8,
      riseAccel: 2.5,
      startScale: 1.0 * rScale,
      endScale: 3.4 * rScale,
      duration: 0.46,
      isSmoke: false,
      colorHex: '#FFFBEB',
      opacity: 0.96,
      colorShiftFlame: true,
    });
    this.spawnBurst(x, 0.95, z, primaryColor, 26, 14.5, 1.4);
    this.spawnBurst(x, 0.75, z, '#FEF08A', 16, 11.5, 1.1);
    this.spawnDecal(x, z, radius * 0.56, '#09090B');
    this.flashBlastLight(x, 2.8, z, primaryColor, 15.0);
  }

  /** Dramatic Dual-Layer Sky-to-Ground Orbital Laser Pillar + Upward Plasma Plume + Ground Scorch! */
  public spawnSkyBeam(x: number, z: number, radius: number, colorHex: string, duration = 0.56) {
    if (this.skyBeams.length >= 28) return;
    const matOuter = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const outer = new THREE.Mesh(geoSkyBeam, matOuter);
    outer.position.set(x, 12, z);
    outer.scale.set(radius, 1, radius);
    this.scene.add(outer);
    this.skyBeams.push({ mesh: outer, mat: matOuter, baseR: radius, life: duration, maxLife: duration });

    // Blinding white-cyan inner laser core
    const matInner = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const inner = new THREE.Mesh(geoSkyBeam, matInner);
    inner.position.set(x, 12, z);
    inner.scale.set(radius * 0.42, 1, radius * 0.42);
    this.scene.add(inner);
    this.skyBeams.push({ mesh: inner, mat: matInner, baseR: radius * 0.42, life: duration * 0.88, maxLife: duration * 0.88 });

    // Triple ground plasma shockwaves, scorch decal & upward rising plasma sparks!
    this.spawnShockwave(x, z, radius * 1.15, '#FFFFFF', 0.2);
    this.spawnShockwave(x, z, radius * 1.85, colorHex, 0.36);
    this.spawnShockwave(x, z, radius * 2.75, '#FDE047', 0.52);
    this.spawnDecal(x, z, radius * 0.85, '#09090B');
    this.spawnBurst(x, 0.9, z, colorHex, 24, 13, 1.25);
    this.spawnBurst(x, 1.1, z, '#FFFFFF', 12, 11, 0.95);
    this.flashBlastLight(x, 3.0, z, colorHex, 14);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      this.spawnVolumetricPuff({
        x: x + Math.cos(a) * radius * 0.48,
        y: 0.5,
        z: z + Math.sin(a) * radius * 0.48,
        vx: Math.cos(a) * 4.2,
        vy: 5.5,
        vz: Math.sin(a) * 4.2,
        startScale: 1.0,
        endScale: 2.9,
        duration: 0.52,
        isSmoke: false,
        colorHex,
        opacity: 0.78,
      });
    }
    this.flashBlastLight(x, 3.8, z, colorHex, 13);
  }

  /** Ring-buffer pooled ground decals (sits safely above asphalt, sidewalks & grass lawns!). */
  public spawnDecal(x: number, z: number, radius: number, colorHex: string) {
    const mat = getDecalMat(colorHex);
    let mesh: THREE.Mesh;
    if (this.decals.length < 32) {
      mesh = new THREE.Mesh(geoDecal, mat);
      mesh.rotation.x = -Math.PI / 2;
      this.scene.add(mesh);
      this.decals.push(mesh);
    } else {
      mesh = this.decals[this.decalCursor];
      this.decalCursor = (this.decalCursor + 1) % 32;
      mesh.material = mat;
      mesh.visible = true;
    }
    mesh.rotation.z = Math.random() * Math.PI * 2;
    mesh.position.set(x, 0.105, z);
    mesh.scale.setScalar(radius);
  }

  /** Blazing 3D Molotov / Magma Fire Pool (elevated cleanly above sidewalks/grass with roaring continuous flames!). */
  public spawnFirePool(x: number, z: number, r: number, dps: number, duration: number, enemyDps = 0) {
    if (this.firePools.length >= 10) {
      const oldest = this.firePools.shift()!;
      this.scene.remove(oldest.group);
    }
    const group = new THREE.Group();
    group.position.set(x, 0.125, z);
    const disc = new THREE.Mesh(geoFirePool, getFireMat());
    disc.rotation.x = -Math.PI / 2;
    disc.scale.setScalar(r * 1.05);
    group.add(disc);
    this.scene.add(group);
    // Immediate ignition flame burst across the pool!
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
      const d = Math.random() * r * 0.72;
      this.spawnVolumetricPuff({
        x: x + Math.cos(a) * d,
        y: 0.35,
        z: z + Math.sin(a) * d,
        vy: 1.8 + Math.random() * 1.5,
        startScale: 0.75,
        endScale: 2.0,
        duration: 0.45 + Math.random() * 0.2,
        isSmoke: false,
        colorHex: '#FFFBEB',
        opacity: 0.9,
        colorShiftFlame: true,
      });
    }
    this.firePools.push({ x, z, r, dps, enemyDps, life: duration, maxLife: duration, group, emberTick: 0.04 });
  }

  /** Persistent 3D Cryo Frozen Zone with glowing frost ground, jagged 3D ice spikes & swirling nitrogen mist! */
  public spawnFrostPool(x: number, z: number, r: number, duration = 3.4, enemyDps = 0) {
    if (this.frostPools.length >= 8) {
      const oldest = this.frostPools.shift()!;
      this.scene.remove(oldest.group);
    }
    const group = new THREE.Group();
    group.position.set(x, 0.128, z);

    const disc = new THREE.Mesh(geoFirePool, getFrostMat());
    disc.rotation.x = -Math.PI / 2;
    disc.scale.setScalar(r * 1.02);
    group.add(disc);

    // 7 Jagged 3D Translucent Ice Crystal Spikes erupting around the frozen zone!
    const spikes = 7;
    for (let i = 0; i < spikes; i += 1) {
      const a = (i / spikes) * Math.PI * 2 + Math.random() * 0.35;
      const dist = (i === 0 ? 0.15 : 0.42 + Math.random() * 0.42) * r;
      const sp = new THREE.Mesh(geoIceSpike, matIceCrystal);
      const sc = 0.65 + Math.random() * 0.75;
      sp.scale.set(sc * 0.9, sc * 1.15, sc * 0.9);
      sp.position.set(Math.cos(a) * dist, sc * 0.42, Math.sin(a) * dist);
      sp.rotation.z = (Math.random() - 0.5) * 0.55;
      sp.rotation.x = (Math.random() - 0.5) * 0.55;
      group.add(sp);
    }
    this.scene.add(group);
    this.spawnShockwave(x, z, r * 1.1, '#38BDF8', 0.36);
    this.spawnBurst(x, 0.5, z, '#E0F2FE', 10, 6.2, 0.9);
    this.frostPools.push({ x, z, r, enemyDps, life: duration, maxLife: duration, group, mistTick: 0.05 });
  }

  /** Bubbling Radioactive Neon-Green 3D Acid Pool (Acid Bloater signature hazard with rising toxic bubbles & fumes!). */
  public spawnAcidPool(x: number, z: number, r: number, duration = 4.2, enemyDps = 14) {
    if (this.acidPools.length >= 10) {
      const oldest = this.acidPools.shift()!;
      this.scene.remove(oldest.group);
    }
    const group = new THREE.Group();
    group.position.set(x, 0.132, z);

    const disc = new THREE.Mesh(geoFirePool, getAcidMat());
    disc.rotation.x = -Math.PI / 2;
    disc.scale.setScalar(r * 1.06);
    group.add(disc);

    const rim = new THREE.Mesh(geoAcidRim, matAcidRim);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.015;
    rim.scale.setScalar(r * 0.92);
    group.add(rim);

    const bubbles: { mesh: THREE.Mesh; phase: number; baseX: number; baseZ: number }[] = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + Math.random() * 0.5;
      const dist = (0.18 + Math.random() * 0.56) * r;
      const bx = Math.cos(a) * dist;
      const bz = Math.sin(a) * dist;
      const bMesh = new THREE.Mesh(geoAcidBubble, matAcidBubble);
      bMesh.position.set(bx, 0.08, bz);
      group.add(bMesh);
      bubbles.push({ mesh: bMesh, phase: Math.random() * Math.PI * 2, baseX: bx, baseZ: bz });
    }
    this.scene.add(group);
    this.spawnAcidSplash(x, 0.45, z, r);
    this.acidPools.push({ x, z, r, enemyDps, life: duration, maxLife: duration, group, bubbles, fumeTick: 0.06 });
  }

  /** Caustic neon-green acid splatter burst + rising fume puff! */
  public spawnAcidSplash(x: number, y: number, z: number, radius = 2.0) {
    this.spawnShockwave(x, z, radius * 1.08, '#84CC16', 0.3);
    this.spawnBurst(x, y, z, '#A3E635', 9, 6.2, 0.95);
    this.spawnBurst(x, y + 0.15, z, '#4ADE80', 5, 4.4, 0.78);
    this.spawnVolumetricPuff({
      x,
      y: y + 0.2,
      z,
      vy: 1.4,
      startScale: 0.65,
      endScale: 2.1,
      duration: 0.48,
      isSmoke: false,
      colorHex: '#84CC16',
      opacity: 0.72,
    });
  }

  /** Phantom Stalker Shadow Blink: violet afterimage + warp rings + purple rift trail! */
  public spawnShadowBlink(x0: number, z0: number, x1: number, z1: number, yaw: number) {
    this.spawnDashGhost(x0, z0, yaw, '#D946EF');
    this.spawnShockwave(x0, z0, 1.85, '#C026D3', 0.3);
    this.spawnShockwave(x1, z1, 2.2, '#E879F9', 0.34);
    this.spawnBeam(x0, 1.0, z0, x1, 1.0, z1, '#E879F9', true, 0.26);
    this.spawnBurst(x0, 0.95, z0, '#A855F7', 8, 5.5, 0.85);
    this.spawnBurst(x1, 0.95, z1, '#F0ABFC', 10, 6.5, 0.95);
  }

  /** Visible Arcing Thrown Molotov Bottle / Cryo Canister flying from survivor to target impact! */
  public spawnThrownProjectile(
    kind: 'molotov' | 'cryo',
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    duration: number,
    onImpact: () => void,
  ) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(geoThrownBottle, kind === 'molotov' ? matMolotovGlass : matCryoCanister);
    const cap = new THREE.Mesh(geoThrownCap, kind === 'molotov' ? matMolotovWick : matCryoCap);
    cap.position.y = 0.28;
    g.add(body, cap);
    g.position.set(x0, 1.35, z0);
    this.scene.add(g);
    this.thrownProjs.push({
      kind,
      x0,
      z0,
      x1,
      z1,
      life: duration,
      maxLife: duration,
      mesh: g,
      trailTick: 0,
      onImpact,
    });
  }

  /** Acquires a pooled Pickup 3D mesh with luminous ground halo & crisp top-down scale! */
  public acquirePickupMesh(kind: PickupKind3D): THREE.Group {
    const pooled = this.pickupPools[kind].pop();
    if (pooled) {
      pooled.visible = true;
      pooled.rotation.set(0, 0, 0);
      return pooled;
    }
    const g = new THREE.Group();
    const haloColor =
      kind === 'xp'
        ? '#38BDF8'
        : kind === 'xpBig'
          ? '#34D399'
          : kind === 'gold'
            ? '#FACC15'
            : kind === 'medkit'
              ? '#4ADE80'
              : kind === 'magnet'
                ? '#60A5FA'
                : '#F59E0B';
    const halo = new THREE.Mesh(geoPickupHalo, getPickupHaloMat(haloColor));
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.14;
    if (kind === 'chest' || kind === 'medkit') halo.scale.setScalar(1.35);
    g.add(halo);

    if (kind === 'xp' || kind === 'xpBig') {
      const mesh = new THREE.Mesh(kind === 'xpBig' ? geoXpBig : geoXpSmall, kind === 'xpBig' ? matXpBig : matXpSmall);
      mesh.position.y = 0.58;
      g.add(mesh);
    } else if (kind === 'gold') {
      const coin = new THREE.Mesh(geoCoin, matCoin);
      coin.rotation.x = Math.PI / 2.4;
      coin.position.y = 0.58;
      g.add(coin);
    } else if (kind === 'medkit') {
      const box = new THREE.Mesh(geoMedBox, matMedBox);
      box.position.y = 0.52;
      g.add(box);
      const c1 = new THREE.Mesh(geoMedCross1, matMedCross);
      c1.position.y = 0.78;
      const c2 = new THREE.Mesh(geoMedCross2, matMedCross);
      c2.position.y = 0.78;
      g.add(c1, c2);
    } else if (kind === 'magnet') {
      const arch = new THREE.Mesh(geoMagnet, matMagnet);
      arch.position.y = 0.62;
      g.add(arch);
    } else {
      const chest = new THREE.Mesh(geoChest, matChest);
      chest.position.y = 0.58;
      chest.castShadow = true;
      g.add(chest);
      const latch = new THREE.Mesh(geoChestLatch, matChestLatch);
      latch.position.y = 0.62;
      g.add(latch);
    }
    return g;
  }

  public releasePickupMesh(kind: PickupKind3D, mesh: THREE.Group) {
    mesh.visible = false;
    this.scene.remove(mesh);
    if (this.pickupPools[kind].length < 100) {
      this.pickupPools[kind].push(mesh);
    }
  }

  public syncOrbitalGadgets(
    px: number,
    pz: number,
    sawCount: number,
    sawAngle: number,
    droneCount: number,
    droneAngle: number,
    time: number,
    sawEvolved = false,
    droneEvolved = false,
  ) {
    if (this.sawEvolvedState !== sawEvolved) {
      for (const b of this.sawMeshes) this.sawGroup.remove(b);
      this.sawMeshes = [];
      this.sawEvolvedState = sawEvolved;
    }
    while (this.sawMeshes.length < sawCount) {
      const blade = buildSawblade3D(sawEvolved);
      this.sawGroup.add(blade);
      this.sawMeshes.push(blade);
    }
    while (this.sawMeshes.length > sawCount) {
      const b = this.sawMeshes.pop()!;
      this.sawGroup.remove(b);
    }
    const sawR = sawEvolved ? 3.85 : 3.25;
    for (let i = 0; i < this.sawMeshes.length; i += 1) {
      const a = sawAngle + (Math.PI * 2 * i) / this.sawMeshes.length;
      const m = this.sawMeshes[i];
      m.position.set(px + Math.cos(a) * sawR, 0.76, pz + Math.sin(a) * sawR);
      m.rotation.y = -time * (sawEvolved ? 30 : 22);
    }

    if (this.droneEvolvedState !== droneEvolved) {
      for (const d of this.droneMeshes) this.droneGroup.remove(d);
      this.droneMeshes = [];
      this.droneEvolvedState = droneEvolved;
    }
    while (this.droneMeshes.length < droneCount) {
      const dg = buildCombatDrone3D(droneEvolved);
      this.droneGroup.add(dg);
      this.droneMeshes.push(dg);
    }
    while (this.droneMeshes.length > droneCount) {
      const d = this.droneMeshes.pop()!;
      this.droneGroup.remove(d);
    }
    const droneR = 2.35;
    for (let i = 0; i < this.droneMeshes.length; i += 1) {
      const a = droneAngle + (Math.PI * 2 * i) / this.droneMeshes.length;
      const d = this.droneMeshes[i];
      d.position.set(
        px + Math.cos(a) * droneR,
        2.45 + Math.sin(time * 5 + i) * 0.16,
        pz + Math.sin(a) * droneR,
      );
      d.rotation.y = a + Math.PI / 2;
    }
  }

  public getDronePositions(): THREE.Vector3[] {
    return this.droneMeshes.map((d) => d.position.clone());
  }

  public update(dt: number) {
    if (this.muzzleLightLife > 0) {
      this.muzzleLightLife -= dt;
      if (this.muzzleLightLife <= 0) this.muzzleLight.intensity = 0;
    }
    if (this.blastLightLife > 0) {
      this.blastLightLife -= dt;
      this.blastLight.intensity = Math.max(0, (this.blastLightLife / 0.24) * 9);
    }

    // Pooled particles (fade via crisp scale-out -> ZERO material mutations/disposals!)
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.mesh.visible = false;
        if (pt.isShell) this.shellPool.push(pt.mesh);
        else this.sparkPool.push(pt.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy -= pt.gravity * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      if (pt.mesh.position.y < 0.06) {
        pt.mesh.position.y = 0.06;
        if (pt.bounce) {
          pt.vy = Math.abs(pt.vy) * 0.42;
          pt.vx *= 0.65;
          pt.vz *= 0.65;
        } else {
          pt.vy = 0;
          pt.vx *= 0.8;
          pt.vz *= 0.8;
        }
      }
      pt.mesh.rotation.x += pt.spin * dt;
      pt.mesh.rotation.y += pt.spin * 0.7 * dt;
      const ratio = Math.max(0.05, pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(pt.baseScale * (pt.isShell ? Math.min(1, ratio * 2.5) : ratio));
    }

    // Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i -= 1) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        sw.mat.dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const p = 1 - sw.life / sw.maxLife;
      const curR = sw.startR + (sw.endR - sw.startR) * (1 - Math.pow(1 - p, 3));
      sw.mesh.scale.setScalar(curR);
      sw.mat.opacity = 1 - p;
    }

    // Beams
    for (let i = this.beams.length - 1; i >= 0; i -= 1) {
      const bm = this.beams[i];
      bm.life -= dt;
      if (bm.life <= 0) {
        this.scene.remove(bm.line);
        bm.line.geometry.dispose();
        bm.mat.dispose();
        this.beams.splice(i, 1);
        continue;
      }
      bm.mat.opacity = bm.life / bm.maxLife;
    }

    // Sky-to-Ground Orbital Beams
    for (let i = this.skyBeams.length - 1; i >= 0; i -= 1) {
      const sb = this.skyBeams[i];
      sb.life -= dt;
      if (sb.life <= 0) {
        this.scene.remove(sb.mesh);
        sb.mat.dispose();
        this.skyBeams.splice(i, 1);
        continue;
      }
      const t = sb.life / sb.maxLife;
      const curR = sb.baseR * (0.25 + t * 0.9);
      sb.mesh.scale.x = curR;
      sb.mesh.scale.z = curR;
      sb.mat.opacity = t * 0.9;
    }

    // Volumetric Flame & Smoke Puffs (pooled, color-shifting fire -> crimson!)
    for (let i = this.puffs.length - 1; i >= 0; i -= 1) {
      const pf = this.puffs[i];
      pf.life -= dt;
      if (pf.life <= 0) {
        pf.sprite.visible = false;
        const pool = pf.isSmoke ? this.smokePuffPool : this.flamePuffPool;
        if (pool.length < 180) pool.push({ sprite: pf.sprite, mat: pf.mat });
        else {
          this.scene.remove(pf.sprite);
          pf.mat.dispose();
        }
        this.puffs.splice(i, 1);
        continue;
      }
      const p = 1 - pf.life / pf.maxLife;
      const damp = Math.exp(-pf.drag * dt);
      pf.vx *= damp;
      pf.vz *= damp;
      pf.vy += pf.riseAccel * dt;
      pf.sprite.position.x += pf.vx * dt;
      pf.sprite.position.y += pf.vy * dt;
      pf.sprite.position.z += pf.vz * dt;
      const sc = pf.startScale + (pf.endScale - pf.startScale) * (1 - Math.pow(1 - p, 2));
      pf.sprite.scale.setScalar(sc);
      pf.mat.rotation += (pf.isSmoke ? 0.65 : 1.8) * dt;
      if (pf.colorShiftFlame) {
        if (p < 0.35) {
          pf.mat.color.lerpColors(colFlameHot, colFlameMid, p / 0.35);
        } else {
          pf.mat.color.lerpColors(colFlameMid, colFlameCool, (p - 0.35) / 0.65);
        }
      }
      const fadeIn = p < 0.12 ? p / 0.12 : 1;
      const fadeOut = 1 - Math.pow(p, 1.45);
      pf.mat.opacity = pf.baseOpacity * fadeIn * fadeOut;
    }

    // Incandescent Explosion Core Spheres
    for (let i = this.blastCores.length - 1; i >= 0; i -= 1) {
      const bc = this.blastCores[i];
      bc.life -= dt;
      if (bc.life <= 0) {
        bc.mesh.visible = false;
        if (this.blastCorePool.length < 12) this.blastCorePool.push({ mesh: bc.mesh, mat: bc.mat });
        else {
          this.scene.remove(bc.mesh);
          bc.mat.dispose();
        }
        this.blastCores.splice(i, 1);
        continue;
      }
      const p = 1 - bc.life / bc.maxLife;
      bc.mesh.scale.setScalar(0.35 + (bc.endScale - 0.35) * (1 - Math.pow(1 - p, 3)));
      bc.mat.opacity = (1 - p) * 0.95;
    }

    // Translucent 3D Dash Ghost Afterimages
    for (let i = this.dashGhosts.length - 1; i >= 0; i -= 1) {
      const dg = this.dashGhosts[i];
      dg.life -= dt;
      if (dg.life <= 0) {
        dg.group.visible = false;
        if (this.dashGhostPool.length < 16) this.dashGhostPool.push({ group: dg.group, mat: dg.mat });
        else {
          this.scene.remove(dg.group);
          dg.mat.dispose();
        }
        this.dashGhosts.splice(i, 1);
        continue;
      }
      const ratio = dg.life / dg.maxLife;
      dg.mat.opacity = ratio * 0.52;
      dg.group.scale.set(1 + (1 - ratio) * 0.16, 1, 1 + (1 - ratio) * 0.16);
    }

    // Arcing Thrown Skill Bottles (Molotov & Cryo Canister)
    for (let i = this.thrownProjs.length - 1; i >= 0; i -= 1) {
      const tp = this.thrownProjs[i];
      tp.life -= dt;
      const p = Math.min(1, 1 - tp.life / tp.maxLife);
      const cx = tp.x0 + (tp.x1 - tp.x0) * p;
      const cz = tp.z0 + (tp.z1 - tp.z0) * p;
      const cy = 1.35 * (1 - p) + 4 * 3.8 * p * (1 - p);
      tp.mesh.position.set(cx, cy, cz);
      tp.mesh.rotation.x += dt * 11;
      tp.mesh.rotation.z += dt * 7;
      tp.trailTick -= dt;
      if (tp.trailTick <= 0) {
        tp.trailTick = 0.04;
        this.spawnVolumetricPuff({
          x: cx,
          y: cy,
          z: cz,
          vy: 0.5,
          startScale: 0.36,
          endScale: 0.92,
          duration: 0.24,
          isSmoke: false,
          colorHex: tp.kind === 'molotov' ? '#FEF08A' : '#BAE6FD',
          opacity: 0.78,
          colorShiftFlame: tp.kind === 'molotov',
        });
      }
      if (tp.life <= 0) {
        this.scene.remove(tp.mesh);
        this.thrownProjs.splice(i, 1);
        tp.onImpact();
      }
    }

    // Blazing Fire Pools (continuous roaring volumetric flames + rising embers & smoke!)
    for (let i = this.firePools.length - 1; i >= 0; i -= 1) {
      const fp = this.firePools[i];
      fp.life -= dt;
      if (fp.life <= 0) {
        this.scene.remove(fp.group);
        this.firePools.splice(i, 1);
        continue;
      }
      const fadeScale = fp.life < 0.6 ? Math.max(0.15, fp.life / 0.6) : 1;
      fp.group.scale.setScalar(fadeScale);
      fp.emberTick -= dt;
      if (fp.emberTick <= 0) {
        fp.emberTick = this.density === 'low' ? 0.14 : 0.075;
        const flames = this.density === 'low' ? 1 : 2;
        for (let f = 0; f < flames; f += 1) {
          const a = Math.random() * Math.PI * 2;
          const d = Math.sqrt(Math.random()) * fp.r * 0.82;
          const fx = fp.x + Math.cos(a) * d;
          const fz = fp.z + Math.sin(a) * d;
          this.spawnVolumetricPuff({
            x: fx,
            y: 0.28,
            z: fz,
            vx: (Math.random() - 0.5) * 0.8,
            vy: 1.5 + Math.random() * 1.4,
            vz: (Math.random() - 0.5) * 0.8,
            drag: 1.8,
            riseAccel: 2.0,
            startScale: 0.62,
            endScale: 1.65,
            duration: 0.42 + Math.random() * 0.18,
            isSmoke: false,
            colorHex: '#FFFBEB',
            opacity: 0.86 * fadeScale,
            colorShiftFlame: true,
          });
        }
        if (Math.random() < 0.45) {
          const a = Math.random() * Math.PI * 2;
          const d = Math.random() * fp.r * 0.75;
          this.spawnBurst(fp.x + Math.cos(a) * d, 0.3, fp.z + Math.sin(a) * d, '#FDE047', 1, 3.2, 0.8);
        }
      }
    }

    // Persistent 3D Cryo Frozen Zones (swirling icy nitrogen mist + crystalline fade-out!)
    for (let i = this.frostPools.length - 1; i >= 0; i -= 1) {
      const fr = this.frostPools[i];
      fr.life -= dt;
      if (fr.life <= 0) {
        this.scene.remove(fr.group);
        this.frostPools.splice(i, 1);
        continue;
      }
      const fadeScale = fr.life < 0.65 ? Math.max(0.1, fr.life / 0.65) : 1;
      fr.group.scale.set(1, fadeScale, 1);
      fr.mistTick -= dt;
      if (fr.mistTick <= 0) {
        fr.mistTick = this.density === 'low' ? 0.18 : 0.095;
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random()) * fr.r * 0.85;
        this.spawnVolumetricPuff({
          x: fr.x + Math.cos(a) * d,
          y: 0.3,
          z: fr.z + Math.sin(a) * d,
          vx: (Math.random() - 0.5) * 1.4,
          vy: 0.85 + Math.random() * 0.6,
          vz: (Math.random() - 0.5) * 1.4,
          drag: 2.0,
          riseAccel: 0.8,
          startScale: 0.65,
          endScale: 1.9,
          duration: 0.52,
          isSmoke: false,
          colorHex: Math.random() < 0.5 ? '#BAE6FD' : '#38BDF8',
          opacity: 0.58 * fadeScale,
        });
      }
    }

    // Bubbling Radioactive Neon-Green Acid Pools (popping bubbles + rising toxic fumes!)
    for (let i = this.acidPools.length - 1; i >= 0; i -= 1) {
      const ac = this.acidPools[i];
      ac.life -= dt;
      if (ac.life <= 0) {
        this.scene.remove(ac.group);
        this.acidPools.splice(i, 1);
        continue;
      }
      const fadeScale = ac.life < 0.65 ? Math.max(0.12, ac.life / 0.65) : 1;
      ac.group.scale.setScalar(fadeScale);
      for (const b of ac.bubbles) {
        b.phase += dt * 4.2;
        const cycle = (b.phase % (Math.PI * 2)) / (Math.PI * 2);
        b.mesh.position.y = 0.06 + cycle * 0.34;
        const sc = Math.sin(cycle * Math.PI) * 1.15;
        b.mesh.scale.setScalar(Math.max(0.05, sc));
      }
      ac.fumeTick -= dt;
      if (ac.fumeTick <= 0) {
        ac.fumeTick = this.density === 'low' ? 0.16 : 0.085;
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random()) * ac.r * 0.82;
        this.spawnVolumetricPuff({
          x: ac.x + Math.cos(a) * d,
          y: 0.28,
          z: ac.z + Math.sin(a) * d,
          vx: (Math.random() - 0.5) * 0.7,
          vy: 1.15 + Math.random() * 0.9,
          vz: (Math.random() - 0.5) * 0.7,
          drag: 1.6,
          riseAccel: 0.7,
          startScale: 0.52,
          endScale: 1.55,
          duration: 0.48,
          isSmoke: false,
          colorHex: Math.random() < 0.55 ? '#84CC16' : '#4ADE80',
          opacity: 0.62 * fadeScale,
        });
        if (Math.random() < 0.45) {
          this.spawnBurst(ac.x + Math.cos(a) * d, 0.26, ac.z + Math.sin(a) * d, '#BEF264', 1, 2.8, 0.72);
        }
      }
    }
  }

  public clearAll() {
    for (const pt of this.particles) {
      pt.mesh.visible = false;
      if (pt.isShell) this.shellPool.push(pt.mesh);
      else this.sparkPool.push(pt.mesh);
    }
    this.particles = [];
    for (const sw of this.shockwaves) {
      this.scene.remove(sw.mesh);
      sw.mat.dispose();
    }
    this.shockwaves = [];
    for (const bm of this.beams) {
      this.scene.remove(bm.line);
      bm.line.geometry.dispose();
      bm.mat.dispose();
    }
    this.beams = [];
    for (const sb of this.skyBeams) {
      this.scene.remove(sb.mesh);
      sb.mat.dispose();
    }
    this.skyBeams = [];
    for (const pf of this.puffs) {
      pf.sprite.visible = false;
      const pool = pf.isSmoke ? this.smokePuffPool : this.flamePuffPool;
      if (pool.length < 180) pool.push({ sprite: pf.sprite, mat: pf.mat });
      else {
        this.scene.remove(pf.sprite);
        pf.mat.dispose();
      }
    }
    this.puffs = [];
    for (const bc of this.blastCores) {
      bc.mesh.visible = false;
      if (this.blastCorePool.length < 12) this.blastCorePool.push({ mesh: bc.mesh, mat: bc.mat });
      else {
        this.scene.remove(bc.mesh);
        bc.mat.dispose();
      }
    }
    this.blastCores = [];
    for (const dg of this.dashGhosts) {
      dg.group.visible = false;
      if (this.dashGhostPool.length < 16) this.dashGhostPool.push({ group: dg.group, mat: dg.mat });
      else {
        this.scene.remove(dg.group);
        dg.mat.dispose();
      }
    }
    this.dashGhosts = [];
    for (const fp of this.firePools) this.scene.remove(fp.group);
    this.firePools = [];
    for (const fr of this.frostPools) this.scene.remove(fr.group);
    this.frostPools = [];
    for (const ac of this.acidPools) this.scene.remove(ac.group);
    this.acidPools = [];
    for (const tp of this.thrownProjs) this.scene.remove(tp.mesh);
    this.thrownProjs = [];
    for (const d of this.decals) d.visible = false;
    this.decalCursor = 0;
    this.syncOrbitalGadgets(0, 0, 0, 0, 0, 0, 0);
  }
}
