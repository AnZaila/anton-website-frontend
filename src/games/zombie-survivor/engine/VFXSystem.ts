import * as THREE from 'three';

import type { VfxDensity } from '../data/config';
import { getBloodSplatTexture, getGlowTexture } from '../models/TextureFactory';
import { buildCombatDrone3D, buildSawblade3D } from '../models/WeaponBuilder';

export type PickupKind3D = 'xp' | 'xpBig' | 'gold' | 'medkit' | 'magnet' | 'chest';

type Particle3D = {
  mesh: THREE.Mesh;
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

export type FirePool3D = {
  x: number;
  z: number;
  r: number;
  dps: number;
  life: number;
  maxLife: number;
  group: THREE.Group;
  emberTick: number;
};

// Shared particle geometries
const geoSpark = new THREE.BoxGeometry(0.13, 0.13, 0.13);
const geoShell = new THREE.CylinderGeometry(0.035, 0.035, 0.14, 6);
const geoDecal = new THREE.PlaneGeometry(1.55, 1.55);
const geoRing = new THREE.RingGeometry(0.76, 1.0, 28);

export class VFXSystem3D {
  private readonly scene: THREE.Scene;
  private particles: Particle3D[] = [];
  private shockwaves: Shockwave3D[] = [];
  private beams: Beam3D[] = [];
  private decals: THREE.Mesh[] = [];
  public firePools: FirePool3D[] = [];

  // Dynamic real-time illumination point lights!
  public readonly muzzleLight: THREE.PointLight;
  public readonly blastLight: THREE.PointLight;
  private muzzleLightLife = 0;
  private blastLightLife = 0;

  // Player-attached 3D gadgets
  private sawGroup = new THREE.Group();
  private sawMeshes: THREE.Group[] = [];
  private droneGroup = new THREE.Group();
  private droneMeshes: THREE.Group[] = [];
  private density: VfxDensity = 'high';

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    this.muzzleLight = new THREE.PointLight('#FEF08A', 0, 11, 1.8);
    this.scene.add(this.muzzleLight);

    this.blastLight = new THREE.PointLight('#FB923C', 0, 18, 1.5);
    this.scene.add(this.blastLight);

    this.scene.add(this.sawGroup);
    this.scene.add(this.droneGroup);
  }

  public setDensity(density: VfxDensity) {
    this.density = density;
  }

  private maxParticles(): number {
    return this.density === 'low' ? 65 : this.density === 'medium' ? 140 : 240;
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

  public spawnShellCasing(x: number, y: number, z: number, dirX: number, dirZ: number) {
    if (this.density === 'low' || this.particles.length > this.maxParticles()) return;
    const mat = new THREE.MeshStandardMaterial({ color: '#FBBF24', metalness: 0.9, roughness: 0.25 });
    const mesh = new THREE.Mesh(geoShell, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    this.scene.add(mesh);

    // Eject perpendicularly to firing direction
    const rightX = -dirZ + (Math.random() - 0.5) * 0.4;
    const rightZ = dirX + (Math.random() - 0.5) * 0.4;
    const spd = 2.6 + Math.random() * 2.1;
    this.particles.push({
      mesh,
      vx: rightX * spd,
      vy: 2.8 + Math.random() * 1.4,
      vz: rightZ * spd,
      life: 0.72,
      maxLife: 0.72,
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
      if (this.particles.length > cap) break;
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(geoSpark, mat);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar((0.6 + Math.random() * 0.85) * scale);
      this.scene.add(mesh);

      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        mesh,
        vx: Math.cos(a) * sp,
        vy: 1.5 + Math.random() * speed * 0.55,
        vz: Math.sin(a) * sp,
        life: 0.28 + Math.random() * 0.28,
        maxLife: 0.56,
        gravity: 11,
        spin: 9,
        bounce: false,
      });
    }
  }

  /** Directional impact spray blasting blood & sparks along bullet trajectory! */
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
      if (this.particles.length > cap) break;
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(geoSpark, mat);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar((0.65 + Math.random() * 0.95) * scale);
      this.scene.add(mesh);

      const a = baseAngle + (Math.random() - 0.5) * 0.92;
      const sp = speed * (0.45 + Math.random() * 0.85);
      this.particles.push({
        mesh,
        vx: Math.cos(a) * sp,
        vy: 1.4 + Math.random() * speed * 0.42,
        vz: Math.sin(a) * sp,
        life: 0.22 + Math.random() * 0.24,
        maxLife: 0.46,
        gravity: 13.5,
        spin: 12,
        bounce: false,
      });
    }
  }

  public spawnShockwave(x: number, z: number, endR: number, colorHex: string, duration = 0.36) {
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
    mesh.position.set(x, 0.12, z);
    mesh.scale.setScalar(0.35);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, mat, startR: 0.35, endR, life: duration, maxLife: duration });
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
    const pts: THREE.Vector3[] = [];
    const segs = jagged ? 8 : 2;
    for (let i = 0; i <= segs; i += 1) {
      const t = i / segs;
      const jitter = jagged && i > 0 && i < segs ? 0.45 : 0;
      pts.push(
        new THREE.Vector3(
          x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
          y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter * 0.6,
          z1 + (z2 - z1) * t + (Math.random() - 0.5) * jitter,
        ),
      );
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.beams.push({ line, mat, life: duration, maxLife: duration });
  }

  public spawnDecal(x: number, z: number, radius: number, colorHex: string) {
    const mat = new THREE.MeshBasicMaterial({
      map: getBloodSplatTexture(),
      color: colorHex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geoDecal, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.random() * Math.PI * 2;
    mesh.position.set(x, 0.032, z);
    mesh.scale.setScalar(radius);
    this.scene.add(mesh);
    this.decals.push(mesh);
    if (this.decals.length > 32) {
      const old = this.decals.shift()!;
      this.scene.remove(old);
      (old.material as THREE.Material).dispose();
    }
  }

  public spawnFirePool(x: number, z: number, r: number, dps: number, duration: number) {
    const group = new THREE.Group();
    group.position.set(x, 0.04, z);
    const disc = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 2.1, r * 2.1),
      new THREE.MeshBasicMaterial({
        map: getGlowTexture('#F97316'),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    disc.rotation.x = -Math.PI / 2;
    group.add(disc);
    this.scene.add(group);
    this.firePools.push({ x, z, r, dps, life: duration, maxLife: duration, group, emberTick: 0 });
  }

  public createPickupMesh(kind: PickupKind3D): THREE.Group {
    const g = new THREE.Group();
    if (kind === 'xp' || kind === 'xpBig') {
      const col = kind === 'xpBig' ? '#34D399' : '#38BDF8';
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(kind === 'xpBig' ? 0.34 : 0.24, 0),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 1.4,
          roughness: 0.2,
          metalness: 0.3,
        }),
      );
      mesh.position.y = 0.42;
      g.add(mesh);
    } else if (kind === 'gold') {
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.26, 0.08, 12),
        new THREE.MeshStandardMaterial({
          color: '#FACC15',
          emissive: '#D97706',
          emissiveIntensity: 0.8,
          metalness: 0.9,
          roughness: 0.2,
        }),
      );
      coin.rotation.x = Math.PI / 2;
      coin.position.y = 0.44;
      g.add(coin);
    } else if (kind === 'medkit') {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.44, 0.48),
        new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FEE2E2', emissiveIntensity: 0.4 }),
      );
      box.position.y = 0.38;
      g.add(box);
      const crossMat = new THREE.MeshBasicMaterial({ color: '#EF4444' });
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.34), crossMat);
      c1.position.y = 0.62;
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.14), crossMat);
      c2.position.y = 0.62;
      g.add(c1, c2);
    } else if (kind === 'magnet') {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.09, 8, 16, Math.PI),
        new THREE.MeshStandardMaterial({ color: '#3B82F6', emissive: '#2563EB', emissiveIntensity: 1.2 }),
      );
      arch.position.y = 0.48;
      g.add(arch);
    } else {
      // Golden Boss Supply Chest!
      const chest = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.66, 0.68),
        new THREE.MeshStandardMaterial({
          color: '#D97706',
          emissive: '#F59E0B',
          emissiveIntensity: 1.1,
          metalness: 0.7,
          roughness: 0.25,
        }),
      );
      chest.position.y = 0.45;
      chest.castShadow = true;
      g.add(chest);
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.72), new THREE.MeshBasicMaterial({ color: '#FEF08A' }));
      latch.position.y = 0.48;
      g.add(latch);
    }
    return g;
  }

  public syncOrbitalGadgets(
    px: number,
    pz: number,
    sawCount: number,
    sawAngle: number,
    droneCount: number,
    droneAngle: number,
    time: number,
  ) {
    // Sync 16-tooth Curved Metallic Plasma Sawblades
    while (this.sawMeshes.length < sawCount) {
      const blade = buildSawblade3D();
      this.sawGroup.add(blade);
      this.sawMeshes.push(blade);
    }
    while (this.sawMeshes.length > sawCount) {
      const b = this.sawMeshes.pop()!;
      this.sawGroup.remove(b);
    }
    const sawR = 3.25;
    for (let i = 0; i < this.sawMeshes.length; i += 1) {
      const a = sawAngle + (Math.PI * 2 * i) / this.sawMeshes.length;
      const m = this.sawMeshes[i];
      m.position.set(px + Math.cos(a) * sawR, 0.76, pz + Math.sin(a) * sawR);
      m.rotation.y = -time * 22;
    }

    // Sync High-Detail Quad-Rotor Armed Combat Drones
    while (this.droneMeshes.length < droneCount) {
      const dg = buildCombatDrone3D();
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
    // Dynamic lights decay
    if (this.muzzleLightLife > 0) {
      this.muzzleLightLife -= dt;
      if (this.muzzleLightLife <= 0) this.muzzleLight.intensity = 0;
    }
    if (this.blastLightLife > 0) {
      this.blastLightLife -= dt;
      this.blastLight.intensity = Math.max(0, (this.blastLightLife / 0.24) * 9);
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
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
      const mat = pt.mesh.material as THREE.MeshBasicMaterial;
      if (mat.transparent) mat.opacity = Math.max(0, pt.life / pt.maxLife);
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

    // Fire pools + rising embers
    for (let i = this.firePools.length - 1; i >= 0; i -= 1) {
      const fp = this.firePools[i];
      fp.life -= dt;
      if (fp.life <= 0) {
        this.scene.remove(fp.group);
        this.firePools.splice(i, 1);
        continue;
      }
      fp.emberTick -= dt;
      if (fp.emberTick <= 0) {
        fp.emberTick = 0.09;
        const a = Math.random() * Math.PI * 2;
        const d = Math.random() * fp.r * 0.85;
        this.spawnBurst(fp.x + Math.cos(a) * d, 0.2, fp.z + Math.sin(a) * d, Math.random() < 0.5 ? '#FDE047' : '#F97316', 1, 2.2, 0.9);
      }
    }
  }

  public clearAll() {
    for (const pt of this.particles) {
      this.scene.remove(pt.mesh);
      (pt.mesh.material as THREE.Material).dispose();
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
    for (const fp of this.firePools) this.scene.remove(fp.group);
    this.firePools = [];
    for (const d of this.decals) {
      this.scene.remove(d);
      (d.material as THREE.Material).dispose();
    }
    this.decals = [];
    this.syncOrbitalGadgets(0, 0, 0, 0, 0, 0, 0);
  }
}
