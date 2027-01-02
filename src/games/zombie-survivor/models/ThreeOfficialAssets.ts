import * as THREE from 'three';
import { LoftGeometry } from 'three/examples/jsm/geometries/LoftGeometry.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

import { getBarkTexture, getContactShadowTexture, getGlowTexture, getSkyscraperFacadeTexture } from './TextureFactory';

/**
 * Official Three.js Models & City Furniture Asset Bridge
 * - Animated GLB model sourced directly from threejs.org/examples/models/gltf/:
 *   RobotExpressive.glb (rigged heavy mech Boss with Walking / Running / Punch / Idle clips)
 * - WebGL-native geometry ports of official Three.js r188 examples/jsm/generators/city/:
 *   StreetTreeGenerator, BenchGenerator, HydrantGenerator, TrashcanGenerator, TrafficlightGenerator.
 */

export type OfficialRobotBossClone = {
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: {
    idle: THREE.AnimationAction | null;
    walk: THREE.AnimationAction | null;
    run: THREE.AnimationAction | null;
    punch: THREE.AnimationAction | null;
  };
  activeState: 'walk' | 'run' | 'punch';
  meshes: THREE.Mesh[];
};

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('/draco/gltf/');
const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);
let robotGltf: GLTF | null = null;
let preloadStarted = false;

export type LittlestTokyoLandmark = {
  group: THREE.Group;
  mixer: THREE.AnimationMixer;
  hx: number;
  hz: number;
};

export type CirclingStorkFlock = {
  group: THREE.Group;
  update: (dt: number, time: number) => void;
  dispose: () => void;
};

export type ForestHousePlacement = {
  x: number;
  y: number;
  z: number;
  rotY: number;
  targetSpan?: number;
};

export type ForestHouseInstance = {
  group: THREE.Group;
  x: number;
  z: number;
  hx: number;
  hz: number;
};

/**
 * Loads official Three.js AVIFTest/forest_house.glb (EXT_texture_avif + Draco) once
 * and instantiates cloned Forest House cottages across multiple scenic map spots!
 */
export function loadForestHouseLandmarks(
  placements: ForestHousePlacement[],
  onLoaded?: (instances: ForestHouseInstance[]) => void,
) {
  loader.load(
    '/models/zombie-survivor/forest_house.glb',
    (gltf) => {
      const proto = gltf.scene;

      // forest_house.glb ships with KHR_materials_unlit (MeshBasicMaterial), which ignores scene
      // lights, shadows & night/dusk mood tint. Convert all materials to PBR MeshStandardMaterial
      // with harmonized albedo & warm cabin window glow so it blends naturally with city lighting!
      const convertToPbr = (src: THREE.Material): THREE.Material => {
        const name = (src.name || '').toLowerCase();
        const isGroundApron = name.includes('ground') || name.includes('plane') || name.includes('grass');
        const isWindow = name.includes('window');
        const isFoliage = name.includes('leaf') || name.includes('moss') || name.includes('tree');
        const basic = src as THREE.MeshBasicMaterial;

        const std = new THREE.MeshStandardMaterial({
          name: src.name,
          map: basic.map ?? null,
          alphaMap: basic.alphaMap ?? null,
          // Slightly cool-desaturated albedo multiplier counters baked daylight brightness in the AVIF textures
          color: new THREE.Color(isGroundApron ? '#A8B5BF' : isFoliage ? '#BAC7C4' : '#C6CFD9'),
          roughness: isWindow ? 0.35 : isGroundApron ? 0.96 : 0.9,
          metalness: isWindow ? 0.15 : 0.03,
          envMapIntensity: isWindow ? 0.85 : 0.52,
          transparent: src.transparent,
          opacity: src.opacity,
          alphaTest: src.alphaTest > 0 ? src.alphaTest : src.transparent ? 0.04 : 0,
          depthWrite: isGroundApron && src.transparent ? false : src.depthWrite,
          side: src.side,
          vertexColors: src.vertexColors,
          emissive: isWindow ? new THREE.Color('#F59E0B') : new THREE.Color('#000000'),
          emissiveIntensity: isWindow ? 0.45 : 0,
        });
        src.dispose();
        return std;
      };

      proto.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const mName = (obj.name || '').toLowerCase();
          const isGroundApron = mName.includes('ground') || mName.includes('plane') || mName.includes('grass');
          obj.material = Array.isArray(obj.material)
            ? obj.material.map(convertToPbr)
            : convertToPbr(obj.material);
          obj.castShadow = !isGroundApron;
          obj.receiveShadow = true;
        }
      });

      proto.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(proto);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const rawCenter = rawBox.getCenter(new THREE.Vector3());
      const maxHoriz = Math.max(rawSize.x, rawSize.z, 1);

      const results: ForestHouseInstance[] = [];

      for (let i = 0; i < placements.length; i += 1) {
        const p = placements[i];
        const span = p.targetSpan ?? 9.2;
        const scale = span / maxHoriz;

        const clone = i === 0 ? proto : proto.clone(true);
        clone.scale.setScalar(scale);
        clone.position.set(-rawCenter.x * scale, -rawBox.min.y * scale, -rawCenter.z * scale);

        const scaledW = rawSize.x * scale;
        const scaledD = rawSize.z * scale;

        const holder = new THREE.Group();
        holder.name = `ForestHouseLandmark_${i + 1}`;
        holder.position.set(p.x, p.y, p.z);
        holder.rotation.y = p.rotY;

        // Soft ground contact shadow grounding the cottage cleanly on grass/sidewalk
        const shadow = new THREE.Mesh(
          new THREE.PlaneGeometry(scaledW * 0.92, scaledD * 0.92),
          new THREE.MeshBasicMaterial({
            map: getContactShadowTexture(),
            transparent: true,
            opacity: 0.56,
            depthWrite: false,
          }),
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.025;
        holder.add(shadow, clone);

        // Solid cabin world-space AABB after rotation so players can NEVER walk inside cottage walls!
        holder.updateMatrixWorld(true);
        const worldBox = new THREE.Box3().setFromObject(clone);
        const worldCenter = worldBox.getCenter(new THREE.Vector3());
        const worldSize = worldBox.getSize(new THREE.Vector3());
        const hx = Math.max(1.8, worldSize.x * 0.44);
        const hz = Math.max(1.8, worldSize.z * 0.44);
        results.push({ group: holder, x: worldCenter.x, z: worldCenter.z, hx, hz });
      }

      onLoaded?.(results);
    },
    undefined,
    () => {
      /* ignore if browser/network cannot load AVIF glb */
    },
  );
}

/** Loads official Three.js ferrari.glb (Draco) as a grounded abandoned supercar showcase landmark! */
export function loadFerrariLandmark(onLoaded?: (result: { group: THREE.Group; hx: number; hz: number }) => void) {
  loader.load(
    '/models/zombie-survivor/ferrari.glb',
    (gltf) => {
      const car = gltf.scene;
      // Scale cleanly to realistic ~4.6m length matching our urban road scale
      const rawBox = new THREE.Box3().setFromObject(car);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const maxLen = Math.max(rawSize.x, rawSize.z, 1);
      const scale = 4.65 / maxLen;
      car.scale.setScalar(scale);
      car.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(car);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      car.position.set(-center.x, -box.min.y, -center.z);

      car.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      const group = new THREE.Group();
      group.name = 'FerrariLandmark';
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(size.x * 1.25, size.z * 1.15),
        new THREE.MeshBasicMaterial({
          map: getContactShadowTexture(),
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        }),
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.03;
      group.add(shadow, car);
      onLoaded?.({ group, hx: size.x * 0.5, hz: size.z * 0.5 });
    },
    undefined,
    () => {
      /* ignore */
    },
  );
}

/** Loads official Three.js Flower.glb (5KB!) and scatters 180 colorful wildflowers across park lawns via InstancedMesh! */
export function loadInstancedParkFlowers(
  grassZones: { x: number; z: number; w: number; d: number }[],
  onLoaded?: (group: THREE.Group) => void,
) {
  loader.load(
    '/models/zombie-survivor/Flower.glb',
    (gltf) => {
      let stemMesh: THREE.Mesh | null = null;
      let blossomMesh: THREE.Mesh | null = null;
      gltf.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.name.toLowerCase().includes('stem')) stemMesh = obj;
          else if (obj.name.toLowerCase().includes('blossom')) blossomMesh = obj;
        }
      });
      if (!stemMesh || !blossomMesh) return;
      const sm = stemMesh as THREE.Mesh;
      const bm = blossomMesh as THREE.Mesh;

      const placements: { x: number; z: number; scale: number; rotY: number; color: string }[] = [];
      const palette = ['#FACC15', '#FB7185', '#FEFCE8', '#38BDF8', '#C084FC', '#FB923C'];
      let seed = 82731;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      for (const gz of grassZones) {
        const count = Math.min(22, Math.max(10, Math.round((gz.w * gz.d) / 26)));
        for (let i = 0; i < count; i += 1) {
          placements.push({
            x: gz.x + (rand() - 0.5) * (gz.w - 1.6),
            z: gz.z + (rand() - 0.5) * (gz.d - 1.6),
            scale: 0.42 + rand() * 0.38,
            rotY: rand() * Math.PI * 2,
            color: palette[Math.floor(rand() * palette.length)],
          });
        }
      }

      const stemMat = new THREE.MeshStandardMaterial({ color: '#3F7D20', roughness: 0.85 });
      const blossomMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.55 });
      const instStem = new THREE.InstancedMesh(sm.geometry, stemMat, placements.length);
      const instBlossom = new THREE.InstancedMesh(bm.geometry, blossomMat, placements.length);
      const dummy = new THREE.Object3D();
      const tmpC = new THREE.Color();

      placements.forEach((p, idx) => {
        dummy.position.set(p.x, 0.09, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        instStem.setMatrixAt(idx, dummy.matrix);
        instBlossom.setMatrixAt(idx, dummy.matrix);
        tmpC.set(p.color);
        instBlossom.setColorAt(idx, tmpC);
      });
      instStem.instanceMatrix.needsUpdate = true;
      instBlossom.instanceMatrix.needsUpdate = true;
      if (instBlossom.instanceColor) instBlossom.instanceColor.needsUpdate = true;

      const group = new THREE.Group();
      group.name = 'InstancedParkFlowers';
      group.add(instStem, instBlossom);
      onLoaded?.(group);
    },
    undefined,
    () => {
      /* ignore */
    },
  );
}

/** Loads official Three.js Stork.glb (animated soaring bird) to create a living circling flock above the city! */
export function loadCirclingStorks(onLoaded?: (flock: CirclingStorkFlock) => void) {
  loader.load(
    '/models/zombie-survivor/Stork.glb',
    (gltf) => {
      const group = new THREE.Group();
      group.name = 'CirclingStorks';
      const birds: {
        pivot: THREE.Group;
        mixer: THREE.AnimationMixer;
        radius: number;
        speed: number;
        alt: number;
        phase: number;
        cx: number;
        cz: number;
      }[] = [];

      const specs = [
        { radius: 22, speed: 0.22, alt: 13.5, phase: 0.4, cx: 0, cz: -8 },
        { radius: 32, speed: -0.18, alt: 16.0, phase: 2.1, cx: 12, cz: -18 },
        { radius: 28, speed: 0.2, alt: 15.0, phase: 4.0, cx: -14, cz: 10 },
        { radius: 38, speed: -0.16, alt: 18.0, phase: 5.2, cx: 6, cz: 6 },
      ];

      for (const sp of specs) {
        const clone = SkeletonUtils.clone(gltf.scene);
        clone.scale.setScalar(0.014);
        clone.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = false;
            obj.receiveShadow = false;
          }
        });
        const mixer = new THREE.AnimationMixer(clone);
        if (gltf.animations.length > 0) {
          const act = mixer.clipAction(gltf.animations[0]);
          act.time = sp.phase;
          act.play();
        }
        const pivot = new THREE.Group();
        pivot.add(clone);
        group.add(pivot);
        birds.push({ pivot, mixer, ...sp });
      }

      onLoaded?.({
        group,
        update: (dt, time) => {
          for (const b of birds) {
            b.mixer.update(dt);
            const a = b.phase + time * b.speed;
            const x = b.cx + Math.cos(a) * b.radius;
            const z = b.cz + Math.sin(a) * b.radius;
            const y = b.alt + Math.sin(time * 1.4 + b.phase) * 0.9;
            b.pivot.position.set(x, y, z);
            // Tangent facing direction along circular flight path
            const vx = -Math.sin(a) * b.speed;
            const vz = Math.cos(a) * b.speed;
            b.pivot.rotation.y = Math.atan2(vx, vz);
          }
        },
        dispose: () => {
          for (const b of birds) b.mixer.stopAllAction();
        },
      });
    },
    undefined,
    () => {
      /* ignore */
    },
  );
}

/**
 * Loads the official Three.js LittlestTokyo.glb animated diorama landmark (Draco-compressed)
 * scaled cleanly to fit an urban plaza block with grounded base & live tram/street AnimationMixer!
 */
export function loadLittlestTokyoLandmark(
  targetSpan = 14.2,
  onLoaded?: (landmark: LittlestTokyoLandmark) => void,
) {
  loader.load(
    '/models/zombie-survivor/LittlestTokyo.glb',
    (gltf) => {
      const model = gltf.scene;
      // Measure raw bounding box to normalize scale & ground alignment precisely
      const rawBox = new THREE.Box3().setFromObject(model);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const maxHoriz = Math.max(rawSize.x, rawSize.z, 1);
      const scale = targetSpan / maxHoriz;
      model.scale.setScalar(scale);
      model.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(model);
      const center = scaledBox.getCenter(new THREE.Vector3());
      const size = scaledBox.getSize(new THREE.Vector3());

      // Center horizontally at (0, 0) and rest base flush on y = 0
      model.position.set(-center.x, -scaledBox.min.y, -center.z);

      model.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      const group = new THREE.Group();
      group.name = 'LittlestTokyoLandmark';
      group.add(model);

      const mixer = new THREE.AnimationMixer(model);
      if (gltf.animations.length > 0) {
        mixer.clipAction(gltf.animations[0]).play();
      }

      onLoaded?.({
        group,
        mixer,
        hx: size.x * 0.5,
        hz: size.z * 0.5,
      });
    },
    undefined,
    () => {
      /* gracefully ignore if model fails to load */
    },
  );
}

export function isOfficialRobotBossReady(): boolean {
  return Boolean(robotGltf);
}

export function preloadOfficialModels() {
  if (preloadStarted) return;
  preloadStarted = true;

  loader.load(
    '/models/zombie-survivor/RobotExpressive.glb',
    (gltf) => {
      robotGltf = gltf;
    },
    undefined,
    () => {
      /* fallback procedural Boss rig stays active */
    },
  );
}

/** Clones the official Three.js RobotExpressive.glb reskinned as a towering crimson-obsidian Mech Boss! */
export function cloneOfficialRobotBoss(): OfficialRobotBossClone | null {
  if (!robotGltf) return null;
  const root = new THREE.Group();
  const cloned = SkeletonUtils.clone(robotGltf.scene);
  // RobotExpressive natively faces +Z at ~4.5m tall; scale cleanly to fit our Boss hitbox (r=1.55, ~3.9m tall)
  cloned.scale.setScalar(0.86);

  const darkArmor = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.78, roughness: 0.3 });
  const crimsonPlate = new THREE.MeshStandardMaterial({ color: '#881337', metalness: 0.68, roughness: 0.34 });
  const glowEye = new THREE.MeshStandardMaterial({
    color: '#FEF08A',
    emissive: '#EF4444',
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  const meshes: THREE.Mesh[] = [];
  let idx = 0;
  cloned.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.frustumCulled = false;
      const nm = (obj.name || '').toLowerCase();
      if (nm.includes('eye') || nm.includes('face') || nm.includes('visor')) {
        obj.material = glowEye;
      } else if (idx % 3 === 0 || nm.includes('head') || nm.includes('torso')) {
        obj.material = crimsonPlate;
      } else {
        obj.material = darkArmor;
      }
      idx += 1;
      meshes.push(obj);
    }
  });

  root.add(cloned);

  const mixer = new THREE.AnimationMixer(cloned);
  const findClip = (name: string) => robotGltf!.animations.find((c) => c.name === name);
  const idleClip = findClip('Idle');
  const walkClip = findClip('Walking');
  const runClip = findClip('Running');
  const punchClip = findClip('Punch');

  const idle = idleClip ? mixer.clipAction(idleClip) : null;
  const walk = walkClip ? mixer.clipAction(walkClip) : null;
  const run = runClip ? mixer.clipAction(runClip) : null;
  const punch = punchClip ? mixer.clipAction(punchClip) : null;
  if (punch) {
    punch.setLoop(THREE.LoopOnce, 1);
    punch.clampWhenFinished = false;
  }
  if (walk) walk.play();

  return {
    root,
    mixer,
    actions: { idle, walk, run, punch },
    activeState: 'walk',
    meshes,
  };
}

// =============================================================================
// WEBGL PORTS OF OFFICIAL THREE.JS r188 CITY GENERATORS (examples/jsm/generators/city/)
// =============================================================================

function normalizeForMerge(raw: THREE.BufferGeometry, colorHex: string): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (g.attributes.uv) g.deleteAttribute('uv');
  const c = new THREE.Color(colorHex);
  const count = g.attributes.position.count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

const matVertexStandard = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.72,
  metalness: 0.22,
});

const matVertexMetal = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.42,
  metalness: 0.68,
});

const matVertexFoliage = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.88,
  metalness: 0.02,
});

// 1. Official Three.js StreetTreeGenerator geometry (cast-iron tree pit grate + flared trunk + crown-blended leaf clumps!)
let cachedStreetTreeGeo: THREE.BufferGeometry | null = null;
const CROWN_CENTER = new THREE.Vector3(0, 3.9, 0.1);

function treeHash(x: number, y: number, z: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

function buildOfficialLeafClump(radius: number, x: number, y: number, z: number): THREE.BufferGeometry {
  const g = mergeVertices(new THREE.IcosahedronGeometry(radius, 1).scale(1, 0.82, 1));
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const n = treeHash(v.x, v.y, v.z);
    v.multiplyScalar(0.86 + n * 0.3);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.translate(x, y, z);
  g.computeVertexNormals();

  // Official Three.js crown-sphere normal blending + interior canopy AO baked into vertex colors!
  const nonIdx = g.toNonIndexed();
  if (nonIdx.attributes.uv) nonIdx.deleteAttribute('uv');
  const nPos = nonIdx.attributes.position;
  const norm = nonIdx.attributes.normal;
  const colors = new Float32Array(nPos.count * 3);
  const cDeep = new THREE.Color('#2F5222');
  const cMid = new THREE.Color('#4F7B30');
  const cSun = new THREE.Color('#789A42');
  const tmpC = new THREE.Color();

  for (let i = 0; i < nPos.count; i += 1) {
    v.fromBufferAttribute(nPos, i);
    const toRim = v.clone().sub(CROWN_CENTER);
    const ao = THREE.MathUtils.clamp(0.58 + (toRim.length() / 3.1) * 0.48, 0.55, 1.05);
    toRim.normalize();
    norm.setXYZ(
      i,
      norm.getX(i) * 0.45 + toRim.x * 0.55,
      norm.getY(i) * 0.45 + toRim.y * 0.55,
      norm.getZ(i) * 0.45 + toRim.z * 0.55,
    );
    const sky = THREE.MathUtils.clamp(toRim.y * 0.5 + 0.5, 0, 1);
    tmpC.lerpColors(cDeep, cMid, sky).lerp(cSun, Math.max(0, sky - 0.45) * 0.7).multiplyScalar(ao);
    colors[i * 3] = tmpC.r;
    colors[i * 3 + 1] = tmpC.g;
    colors[i * 3 + 2] = tmpC.b;
  }
  nonIdx.normalizeNormals();
  nonIdx.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return nonIdx;
}

export function buildOfficialStreetTree3D(): THREE.Mesh {
  if (!cachedStreetTreeGeo) {
    const r = 0.18;
    const h = 2.6;
    const parts: THREE.BufferGeometry[] = [
      normalizeForMerge(new THREE.CylinderGeometry(0.24, 0.3, 0.05, 10).translate(0, 0.025, 0), '#3D352B'),
      normalizeForMerge(new THREE.RingGeometry(0.24, 0.62, 16, 2).rotateX(-Math.PI / 2).translate(0, 0.045, 0), '#27272A'),
      normalizeForMerge(new THREE.CylinderGeometry(r * 1.15, r * 1.6, 0.22, 8).translate(0, 0.11, 0), '#5B4634'),
      normalizeForMerge(new THREE.CylinderGeometry(r * 0.55, r * 1.1, h, 8).translate(0, h / 2, 0), '#5B4634'),
    ];
    for (const [rx, rz, len] of [
      [0.5, 0.2, 1.5],
      [-0.45, -0.3, 1.4],
      [0.1, -0.55, 1.2],
      [-0.15, 0.5, 1.3],
    ]) {
      parts.push(
        normalizeForMerge(
          new THREE.CylinderGeometry(0.03, 0.07, len, 5)
            .translate(0, len / 2, 0)
            .rotateX(rx)
            .rotateZ(rz)
            .translate(0, h - 0.15, 0),
          '#4E3B2B',
        ),
      );
    }
    const clumps: [number, number, number, number][] = [
      [2.0, 0, 3.9, 0.1],
      [1.45, 1.1, 4.3, 0.48],
      [1.4, -1.0, 3.55, -0.48],
      [1.25, 0.35, 4.7, -0.62],
      [1.2, -0.35, 4.45, 0.85],
      [1.05, 0.85, 3.3, -0.8],
    ];
    for (const [cr, cx, cy, cz] of clumps) {
      parts.push(buildOfficialLeafClump(cr, cx, cy, cz));
    }
    cachedStreetTreeGeo = mergeGeometries(parts);
  }
  const mesh = new THREE.Mesh(cachedStreetTreeGeo, matVertexFoliage);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// 2. Official Three.js BenchGenerator geometry (cast-iron curled armrests + slatted timber park bench!)
let cachedBenchGeo: THREE.BufferGeometry | null = null;
export function buildOfficialBench3D(): THREE.Mesh {
  if (!cachedBenchGeo) {
    const halfL = 0.9;
    const seatY = 0.45;
    const backY = 0.85;
    const frontZ = 0.2;
    const backZ = -0.2;
    const parts: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1]) {
      const x = side * (halfL - 0.07);
      parts.push(
        normalizeForMerge(new THREE.BoxGeometry(0.05, seatY, 0.06).translate(x, seatY / 2, frontZ), '#1F2937'),
        normalizeForMerge(new THREE.BoxGeometry(0.05, backY, 0.06).translate(x, backY / 2, backZ), '#1F2937'),
        normalizeForMerge(new THREE.BoxGeometry(0.06, 0.05, 0.5).translate(x, seatY - 0.04, 0), '#1F2937'),
        normalizeForMerge(new THREE.BoxGeometry(0.05, 0.22, 0.05).translate(x, seatY + 0.11, frontZ), '#1F2937'),
        normalizeForMerge(new THREE.BoxGeometry(0.05, 0.05, 0.46).translate(x, seatY + 0.22, 0), '#1F2937'),
        normalizeForMerge(
          new THREE.BoxGeometry(0.05, 0.16, 0.05).rotateX(-0.6).translate(x, seatY + 0.18, frontZ + 0.07),
          '#1F2937',
        ),
      );
    }
    const slatL = 1.7;
    for (let i = 0; i < 5; i += 1) {
      const z = backZ + 0.02 + (frontZ - backZ - 0.04) * (i / 4);
      parts.push(normalizeForMerge(new THREE.BoxGeometry(slatL, 0.03, 0.07).translate(0, seatY, z), '#925B33'));
    }
    for (let i = 0; i < 3; i += 1) {
      const t = i / 2;
      parts.push(
        normalizeForMerge(
          new THREE.BoxGeometry(slatL, 0.09, 0.025).rotateX(0.18).translate(0, seatY + 0.13 + t * 0.27, backZ + 0.01 - t * 0.06),
          '#85512D',
        ),
      );
    }
    cachedBenchGeo = mergeGeometries(parts);
  }
  const mesh = new THREE.Mesh(cachedBenchGeo, matVertexStandard);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// 3. Official Three.js HydrantGenerator geometry (classic bolted red cast-iron NYC fire hydrant!)
let cachedHydrantGeo: THREE.BufferGeometry | null = null;
export function buildOfficialHydrant3D(): THREE.Mesh {
  if (!cachedHydrantGeo) {
    const r = 0.14;
    const h = 0.56;
    const red = '#B93B27';
    const cap = '#94A3B8';
    cachedHydrantGeo = mergeGeometries([
      normalizeForMerge(new THREE.CylinderGeometry(r * 1.5, r * 1.7, 0.08, 12).translate(0, 0.04, 0), red),
      normalizeForMerge(new THREE.CylinderGeometry(r, r * 1.1, h, 12).translate(0, 0.08 + h / 2, 0), red),
      normalizeForMerge(new THREE.CylinderGeometry(r * 0.65, r, 0.12, 12).translate(0, 0.69, 0), red),
      normalizeForMerge(new THREE.SphereGeometry(r * 0.65, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.75, 0), red),
      normalizeForMerge(new THREE.CylinderGeometry(r * 1.18, r * 1.18, 0.035, 12).translate(0, 0.645, 0), red),
      normalizeForMerge(new THREE.CylinderGeometry(r * 1.28, r * 1.28, 0.04, 12).translate(0, 0.11, 0), red),
      normalizeForMerge(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 8).rotateZ(Math.PI / 2).translate(-(r + 0.03), 0.45, 0), red),
      normalizeForMerge(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 8).rotateZ(Math.PI / 2).translate(r + 0.03, 0.45, 0), red),
      normalizeForMerge(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 8).rotateX(Math.PI / 2).translate(0, 0.4, r + 0.03), red),
      normalizeForMerge(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 8).rotateZ(Math.PI / 2).translate(-(r + 0.102), 0.45, 0), cap),
      normalizeForMerge(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 8).rotateZ(Math.PI / 2).translate(r + 0.102, 0.45, 0), cap),
      normalizeForMerge(new THREE.CylinderGeometry(0.085, 0.085, 0.025, 8).rotateX(Math.PI / 2).translate(0, 0.4, r + 0.102), cap),
      normalizeForMerge(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 6).translate(0, 0.87, 0), cap),
    ]);
  }
  const mesh = new THREE.Mesh(cachedHydrantGeo, matVertexMetal);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// 4. Official Three.js TrashcanGenerator geometry (NYC green wire-mesh litter basket + overflowing trash bag!)
let cachedTrashcanGeo: THREE.BufferGeometry | null = null;
export function buildOfficialTrashcan3D(): THREE.Mesh {
  if (!cachedTrashcanGeo) {
    const r = 0.28;
    const h = 0.8;
    cachedTrashcanGeo = mergeGeometries([
      normalizeForMerge(new THREE.CylinderGeometry(r, r * 0.92, h, 14).translate(0, h / 2, 0), '#3B593D'),
      normalizeForMerge(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.07, 14).translate(0, h, 0), '#4A6E4C'),
      normalizeForMerge(new THREE.CylinderGeometry(r * 0.92, r * 0.86, 0.06, 14).translate(0, 0.03, 0), '#2D442F'),
      normalizeForMerge(new THREE.IcosahedronGeometry(r * 0.82, 1).scale(1, 0.55, 1).translate(0.02, h + 0.02, -0.01), '#27272A'),
    ]);
  }
  const mesh = new THREE.Mesh(cachedTrashcanGeo, matVertexStandard);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// 5. Official Three.js TrafficlightGenerator geometry (NYC cantilever traffic signal with glowing 3-lens head!)
let cachedTrafficGeo: THREE.BufferGeometry | null = null;
const matTrafficRed = new THREE.MeshBasicMaterial({ color: '#EF4444' });
const matTrafficAmber = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
const matTrafficGreen = new THREE.MeshBasicMaterial({ color: '#22C55E' });
const geoLensDisc = new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12).rotateX(Math.PI / 2);

export function buildOfficialTrafficLight3D(): THREE.Group {
  const g = new THREE.Group();
  const h = 6.2;
  const reach = 4.6;
  const armY = h - 0.3;
  const headZ = reach - 0.55;
  const headY = armY - 1.0;

  if (!cachedTrafficGeo) {
    const metal = '#2B3A32';
    cachedTrafficGeo = mergeGeometries([
      normalizeForMerge(new THREE.CylinderGeometry(0.2, 0.26, 0.5, 8).translate(0, 0.25, 0), metal),
      normalizeForMerge(new THREE.CylinderGeometry(0.13, 0.16, h, 8).translate(0, h / 2, 0), metal),
      normalizeForMerge(new THREE.CylinderGeometry(0.07, 0.1, reach, 8).rotateX(Math.PI / 2).translate(0, armY, reach / 2), metal),
      normalizeForMerge(new THREE.BoxGeometry(0.4, 0.42, 0.2).translate(0, 2.5, 0.24), '#1E293B'),
      normalizeForMerge(new THREE.BoxGeometry(0.36, 0.95, 0.32).translate(0, headY, headZ), '#1F2937'),
      normalizeForMerge(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 6).translate(0, armY - 0.28, headZ), metal),
    ]);
  }
  const body = new THREE.Mesh(cachedTrafficGeo, matVertexMetal);
  body.castShadow = true;
  g.add(body);

  const lensZ = headZ - 0.18;
  const red = new THREE.Mesh(geoLensDisc, matTrafficRed);
  red.position.set(0, headY + 0.28, lensZ);
  const amber = new THREE.Mesh(geoLensDisc, matTrafficAmber);
  amber.position.set(0, headY, lensZ);
  const green = new THREE.Mesh(geoLensDisc, matTrafficGreen);
  green.position.set(0, headY - 0.28, lensZ);
  g.add(red, amber, green);

  return g;
}

// =============================================================================
// 6. OFFICIAL THREE.JS NYC COBRA-HEAD STREETLIGHT (Ported from StreetlightGenerator.js)
// =============================================================================
let cachedCobraPoleGeo: THREE.BufferGeometry | null = null;
const geoCobraLens = new THREE.BoxGeometry(0.22, 0.06, 0.54);

function makeStrut(a: THREE.Vector3, b: THREE.Vector3, radius: number): THREE.BufferGeometry {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, 7);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  geo.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return geo;
}

export function buildOfficialCobraStreetlight3D(): {
  group: THREE.Group;
  poolMat: THREE.MeshBasicMaterial;
  bulbMat: THREE.MeshBasicMaterial;
} {
  const h = 6.4;
  const reach = 2.05;
  const armEnd = new THREE.Vector3(0, h + 0.16, reach);

  if (!cachedCobraPoleGeo) {
    const metal = '#3D444E';
    const base = new THREE.CylinderGeometry(0.18, 0.24, 0.55, 8).translate(0, 0.275, 0);
    const pole = new THREE.CylinderGeometry(0.085, 0.14, h, 8).translate(0, h / 2, 0);
    const armBase = new THREE.Vector3(0, h - 0.35, 0);
    const armKnee = new THREE.Vector3(0, h + 0.42, reach * 0.36);
    const head = new THREE.BoxGeometry(0.28, 0.16, 0.72).translate(armEnd.x, armEnd.y - 0.05, armEnd.z + 0.2);
    cachedCobraPoleGeo = mergeGeometries([
      normalizeForMerge(base, '#525B68'),
      normalizeForMerge(pole, metal),
      normalizeForMerge(makeStrut(armBase, armKnee, 0.062), metal),
      normalizeForMerge(makeStrut(armKnee, armEnd, 0.052), metal),
      normalizeForMerge(head, '#2D343E'),
    ]);
  }

  const g = new THREE.Group();
  const body = new THREE.Mesh(cachedCobraPoleGeo, matVertexMetal);
  body.castShadow = true;
  g.add(body);

  const bulbMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });
  const lens = new THREE.Mesh(geoCobraLens, bulbMat);
  lens.position.set(armEnd.x, armEnd.y - 0.14, armEnd.z + 0.2);
  g.add(lens);

  const poolMat = new THREE.MeshBasicMaterial({
    map: getGlowTexture('#F59E0B'),
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 8.8), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.04, reach + 0.2);
  g.add(pool);

  return { group: g, poolMat, bulbMat };
}

// =============================================================================
// 7. OFFICIAL THREE.JS LOFTED CURVED CAR FLEET (Ported from CarGenerator.js + LoftGeometry!)
// =============================================================================
type CurvedCarSpec = {
  body: [number, number, number, number][];
  front: { base: [number, number, number]; roof: [number, number, number] };
  rear: { base: [number, number, number]; roof: [number, number, number] };
  wheelRadius: number;
  wheelZ: number;
  wheelX: number;
  sign: boolean;
  rails: boolean;
};

const CURVED_CAR_SPECS: Record<'sedan' | 'suv' | 'taxi', CurvedCarSpec> = {
  sedan: {
    body: [
      [2.25, 0.79, 0.67, 0.79],
      [2.11, 0.89, 0.78, 0.91],
      [1.38, 0.94, 0.87, 1.0],
      [0.75, 0.92, 0.89, 1.025],
      [-0.45, 0.92, 0.91, 1.04],
      [-1.38, 0.94, 0.88, 1.06],
      [-2.1, 0.89, 0.77, 0.97],
      [-2.25, 0.81, 0.7, 0.85],
    ],
    front: { base: [0.82, 0.99, 0.78], roof: [0.69, 1.45, 0.12] },
    rear: { base: [0.83, 1.02, -1.15], roof: [0.71, 1.47, -0.72] },
    wheelRadius: 0.35,
    wheelZ: 1.38,
    wheelX: 0.83,
    sign: false,
    rails: false,
  },
  suv: {
    body: [
      [2.3, 0.84, 0.84, 0.99],
      [2.15, 0.94, 0.94, 1.1],
      [1.4, 0.98, 1.02, 1.17],
      [0.76, 0.96, 1.04, 1.19],
      [-0.45, 0.96, 1.05, 1.2],
      [-1.4, 0.98, 1.03, 1.21],
      [-2.16, 0.94, 0.94, 1.16],
      [-2.3, 0.84, 0.86, 1.03],
    ],
    front: { base: [0.86, 1.15, 0.78], roof: [0.76, 1.73, 0.18] },
    rear: { base: [0.87, 1.15, -2.12], roof: [0.77, 1.75, -1.66] },
    wheelRadius: 0.39,
    wheelZ: 1.4,
    wheelX: 0.87,
    sign: false,
    rails: true,
  },
  taxi: {
    body: [
      [2.25, 0.79, 0.67, 0.79],
      [2.11, 0.89, 0.78, 0.91],
      [1.38, 0.94, 0.87, 1.0],
      [0.75, 0.92, 0.89, 1.025],
      [-0.45, 0.92, 0.91, 1.04],
      [-1.38, 0.94, 0.88, 1.06],
      [-2.1, 0.89, 0.77, 0.97],
      [-2.25, 0.81, 0.7, 0.85],
    ],
    front: { base: [0.82, 0.99, 0.78], roof: [0.69, 1.45, 0.12] },
    rear: { base: [0.83, 1.02, -1.15], roof: [0.71, 1.47, -0.72] },
    wheelRadius: 0.35,
    wheelZ: 1.38,
    wheelX: 0.83,
    sign: true,
    rails: false,
  },
};

type CachedCarShell = {
  bodyGeo: THREE.BufferGeometry;
  glassGeo: THREE.BufferGeometry;
  detailGeo: THREE.BufferGeometry;
};
const curvedCarCache = new Map<'sedan' | 'suv' | 'taxi', CachedCarShell>();
const matCarGlass = new THREE.MeshStandardMaterial({ color: '#1A2E4C', roughness: 0.12, metalness: 0.9 });
const matCarHeadlight = new THREE.MeshStandardMaterial({ color: '#FEF3C7', emissive: '#FEF08A', emissiveIntensity: 0.85 });
const matCarTaillight = new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#DC2626', emissiveIntensity: 1.1 });

function buildCurvedPanel(corners: THREE.Vector3[], curved = false): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const cols = curved ? 4 : 1;
  const rows = curved ? 2 : 1;
  const positions: number[] = [];
  const indices: number[] = [];
  const normal = corners[1].clone().sub(corners[0]).cross(corners[3].clone().sub(corners[0])).normalize();
  for (let y = 0; y <= rows; y += 1) {
    const v = y / rows;
    for (let x = 0; x <= cols; x += 1) {
      const u = x / cols;
      const p = corners[0].clone().lerp(corners[1], u).lerp(corners[3].clone().lerp(corners[2], u), v);
      if (curved) {
        const arch = 4 * u * (1 - u);
        p.y += arch * v * 0.035;
        p.addScaledVector(normal, arch * 4 * v * (1 - v) * 0.025);
      }
      positions.push(p.x, p.y, p.z);
      if (x < cols && y < rows) {
        const a = y * (cols + 1) + x;
        const b = a + 1;
        const d = a + cols + 1;
        const c = d + 1;
        indices.push(a, b, d, b, c, d);
      }
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function getCurvedCarShell(type: 'sedan' | 'suv' | 'taxi'): CachedCarShell {
  const cached = curvedCarCache.get(type);
  if (cached) return cached;
  const spec = CURVED_CAR_SPECS[type];
  const profile = spec.body;
  const radius = spec.wheelRadius + 0.055;
  const stations = new Set(profile.map((s) => s[0]));
  for (const axle of [-spec.wheelZ, spec.wheelZ]) {
    for (let i = 0; i <= 6; i += 1) stations.add(axle + radius * Math.cos((i / 6) * Math.PI));
  }
  const sections = Array.from(stations)
    .sort((a, b) => b - a)
    .map((z) => {
      let idx = 0;
      while (idx < profile.length - 2 && z < profile[idx + 1][0]) idx += 1;
      const a = profile[idx];
      const b = profile[idx + 1];
      const t = (z - a[0]) / (b[0] - a[0]);
      const w = a[1] + (b[1] - a[1]) * t;
      const shoulder = a[2] + (b[2] - a[2]) * t;
      const deck = a[3] + (b[3] - a[3]) * t;
      const dist = Math.abs(Math.abs(z) - spec.wheelZ);
      const sill = dist <= radius ? spec.wheelRadius + Math.sqrt(Math.max(0, radius * radius - dist * dist)) : 0.28;
      const right = [
        new THREE.Vector3(w * 0.82, sill, z),
        new THREE.Vector3(w * 0.97, sill + (shoulder - sill) * 0.12, z),
        new THREE.Vector3(w, shoulder, z),
        new THREE.Vector3(w * 0.91, deck - 0.025, z),
        new THREE.Vector3(w * 0.52, deck, z),
      ];
      return [...right, ...right.slice().reverse().map((p) => new THREE.Vector3(-p.x, p.y, p.z))].reverse();
    });

  const lowerLoft = new LoftGeometry(sections, { capStart: true, capEnd: true });
  const roofSections = [spec.front.roof, spec.rear.roof].map(([rw, ry, rz]) =>
    Array.from({ length: 5 }, (_, i) => {
      const u = i / 4;
      return new THREE.Vector3((u * 2 - 1) * rw, ry + 4 * u * (1 - u) * 0.035, rz);
    }),
  );
  const roofLoft = new LoftGeometry(roofSections, { closed: false });
  const bodyGeo = mergeGeometries([normalizeForMerge(lowerLoft, '#FFFFFF'), normalizeForMerge(roofLoft, '#FFFFFF')]);

  const corner = (pt: [number, number, number], side: number) => new THREE.Vector3(pt[0] * side, pt[1], pt[2]);
  const fl = corner(spec.front.base, -1);
  const fr = corner(spec.front.base, 1);
  const rl = corner(spec.rear.base, -1);
  const rr = corner(spec.rear.base, 1);
  const tfl = corner(spec.front.roof, -1);
  const tfr = corner(spec.front.roof, 1);
  const trl = corner(spec.rear.roof, -1);
  const trr = corner(spec.rear.roof, 1);
  const glassGeo = mergeGeometries([
    normalizeForMerge(buildCurvedPanel([fl, fr, tfr, tfl], true), '#FFFFFF'),
    normalizeForMerge(buildCurvedPanel([rr, rl, trl, trr], true), '#FFFFFF'),
    normalizeForMerge(buildCurvedPanel([fr, rr, trr, tfr]), '#FFFFFF'),
    normalizeForMerge(buildCurvedPanel([rl, fl, tfl, trl]), '#FFFFFF'),
  ]);

  const details: THREE.BufferGeometry[] = [];
  const r = spec.wheelRadius;
  const rim = r * 0.64;
  const ww = r * 0.68;
  const wheelProf = [
    new THREE.Vector2(r * 0.93, -ww * 0.44),
    new THREE.Vector2(r, -ww * 0.12),
    new THREE.Vector2(r * 0.98, ww * 0.27),
    new THREE.Vector2(rim + 0.014, ww * 0.44),
  ];
  for (const side of [-1, 1]) {
    for (const wz of [-spec.wheelZ, spec.wheelZ]) {
      const wx = side * spec.wheelX;
      const tyre = new THREE.LatheGeometry(wheelProf, 16).rotateZ((-side * Math.PI) / 2).translate(wx, r, wz);
      const hub = new THREE.CircleGeometry(rim, 16).rotateY((side * Math.PI) / 2).translate(wx + side * ww * 0.32, r, wz);
      details.push(normalizeForMerge(tyre, '#111827'), normalizeForMerge(hub, '#CBD5E1'));
    }
    const mirror = new THREE.BoxGeometry(0.16, 0.1, 0.2)
      .rotateY(side * 0.2)
      .translate(side * (spec.body[2][1] + 0.06), spec.front.base[1] + 0.05, spec.front.base[2] - 0.16);
    details.push(normalizeForMerge(mirror, '#1E293B'));
    if (spec.rails) {
      const rail = new THREE.BoxGeometry(0.05, 0.05, 1.55).translate(side * 0.62, spec.front.roof[1] + 0.06, -0.75);
      details.push(normalizeForMerge(rail, '#334155'));
    }
  }
  if (spec.sign) {
    const signBox = new THREE.BoxGeometry(0.44, 0.16, 0.18).translate(0, (tfr.y + trr.y) / 2 + 0.1, -0.2);
    details.push(normalizeForMerge(signBox, '#FEF08A'));
  }
  const detailGeo = mergeGeometries(details);
  const entry = { bodyGeo, glassGeo, detailGeo };
  curvedCarCache.set(type, entry);
  return entry;
}

export function buildOfficialCurvedCar3D(
  type: 'sedan' | 'suv' | 'taxi',
  colorHex: string,
  isPolice = false,
): { group: THREE.Group; blinkers: THREE.Mesh[] } {
  const shell = getCurvedCarShell(type);
  const group = new THREE.Group();
  const blinkers: THREE.Mesh[] = [];

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 5.1),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.72, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  const paintMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.52 });
  const bodyMesh = new THREE.Mesh(shell.bodyGeo, paintMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  const glassMesh = new THREE.Mesh(shell.glassGeo, matCarGlass);
  group.add(glassMesh);

  const detailMesh = new THREE.Mesh(shell.detailGeo, matVertexStandard);
  detailMesh.castShadow = true;
  group.add(detailMesh);

  // Crisp headlights & taillights
  const lampY = type === 'suv' ? 0.9 : 0.72;
  for (const lx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.08), matCarHeadlight);
    hl.position.set(lx, lampY, 2.26);
    group.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.13, 0.08), matCarTaillight);
    tl.position.set(lx, lampY, -2.26);
    group.add(tl);
  }

  if (isPolice) {
    const roofY = type === 'suv' ? 1.82 : 1.54;
    const redBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.14, 0.2),
      new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#EF4444', emissiveIntensity: 2.3 }),
    );
    redBar.position.set(-0.28, roofY, -0.25);
    const blueBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.14, 0.2),
      new THREE.MeshStandardMaterial({ color: '#3B82F6', emissive: '#3B82F6', emissiveIntensity: 2.3 }),
    );
    blueBar.position.set(0.28, roofY, -0.25);
    group.add(redBar, blueBar);
    blinkers.push(redBar, blueBar);
  }

  return { group, blinkers };
}

// =============================================================================
// 8. OFFICIAL THREE.JS PIPE-MODEL ORGANIC DEAD TREE (Ported from TreeGenerator.js!)
// =============================================================================
const pipeTreeCache = new Map<number, THREE.BufferGeometry>();
let sharedPipeBarkMat: THREE.MeshStandardMaterial | null = null;
const PIPE_UP = new THREE.Vector3(0, 1, 0);
const PIPE_AXIS = new THREE.Vector3();
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function buildPipeTreeGeo(seedNum: number): THREE.BufferGeometry {
  const bucket = seedNum % 4;
  const cached = pipeTreeCache.get(bucket);
  if (cached) return cached;

  let s = ((bucket + 1) * 9973 + 313) >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  type Ring = { pos: THREE.Vector3; tangent: THREE.Vector3; normal: THREE.Vector3; radius: number };
  const tubes: { rings: Ring[]; radial: number }[] = [];

  const grow = (base: THREE.Vector3, dir: THREE.Vector3, length: number, baseR: number, level: number) => {
    const sections = level === 0 ? 5 : 3;
    const radial = Math.max(4, 7 - level);
    const step = length / sections;
    const gnarl = [0.07, 0.2, 0.28][level] ?? 0.25;
    let tangent = dir.clone().normalize();
    const perpRef = Math.abs(tangent.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const normal = new THREE.Vector3().crossVectors(tangent, perpRef).normalize();
    const rings: Ring[] = [];
    const pos = base.clone();

    for (let k = 0; k <= sections; k += 1) {
      const t = k / sections;
      let r = baseR * (0.42 + 0.58 * Math.pow(1 - t, 0.72));
      if (level === 0 && t < 0.22) {
        const fl = (0.22 - t) / 0.22;
        r *= 1 + 0.65 * fl * fl * fl;
      }
      rings.push({ pos: pos.clone(), tangent: tangent.clone(), normal: normal.clone(), radius: r });
      if (k < sections) {
        const next = tangent.clone();
        next.x += (rand() * 2 - 1) * gnarl;
        next.y += (rand() * 2 - 1) * gnarl * 0.6;
        next.z += (rand() * 2 - 1) * gnarl;
        if (level > 0) next.y -= 0.06 * step;
        next.normalize();
        PIPE_AXIS.crossVectors(tangent, next);
        const sin = PIPE_AXIS.length();
        if (sin > 1e-5) {
          PIPE_AXIS.divideScalar(sin);
          normal.applyAxisAngle(PIPE_AXIS, Math.atan2(sin, tangent.dot(next)));
        }
        pos.addScaledVector(next, step);
        tangent = next;
      }
    }
    tubes.push({ rings, radial });
    if (level >= 2 || length < 0.7) return;

    const childCount = level === 0 ? 4 : 3;
    const tiltBase = level === 0 ? 0.72 : 0.85;
    for (let c = 0; c < childCount; c += 1) {
      const frac = 0.42 + ((c + 0.5) / childCount) * 0.54;
      const ri = Math.min(rings.length - 1, Math.floor(frac * (rings.length - 1)));
      const ring = rings[ri];
      const tilt = tiltBase + (rand() - 0.5) * 0.24;
      const roll = c * GOLDEN_ANGLE + (rand() - 0.5) * 0.5;
      const cDir = ring.tangent.clone().applyAxisAngle(ring.normal, tilt).applyAxisAngle(ring.tangent, roll);
      cDir.lerp(PIPE_UP, 0.25).normalize();
      grow(ring.pos, cDir, length * 0.6, Math.max(0.032, ring.radius * 0.62), level + 1);
    }
  };

  grow(new THREE.Vector3(0, 0, 0), PIPE_UP, 3.3, 0.26, 0);

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const binorm = new THREE.Vector3();
  const offset = new THREE.Vector3();
  let vertOffset = 0;

  for (const tube of tubes) {
    const { rings, radial } = tube;
    for (let rIdx = 0; rIdx < rings.length; rIdx += 1) {
      const rg = rings[rIdx];
      binorm.crossVectors(rg.tangent, rg.normal).normalize();
      for (let sIdx = 0; sIdx <= radial; sIdx += 1) {
        const theta = (sIdx / radial) * Math.PI * 2;
        const cos = Math.cos(theta);
        const sin = Math.sin(theta);
        offset.set(0, 0, 0).addScaledVector(rg.normal, cos).addScaledVector(binorm, sin).normalize();
        positions.push(rg.pos.x + offset.x * rg.radius, rg.pos.y + offset.y * rg.radius, rg.pos.z + offset.z * rg.radius);
        normals.push(offset.x, offset.y, offset.z);
        uvs.push(sIdx / radial, rIdx / Math.max(1, rings.length - 1));
      }
    }
    const stride = radial + 1;
    for (let rIdx = 0; rIdx < rings.length - 1; rIdx += 1) {
      for (let sIdx = 0; sIdx < radial; sIdx += 1) {
        const a = vertOffset + rIdx * stride + sIdx;
        const b = a + stride;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    vertOffset += rings.length * stride;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  pipeTreeCache.set(bucket, geo);
  return geo;
}

export function buildOfficialPipeDeadTree3D(seedNum: number): THREE.Group {
  if (!sharedPipeBarkMat) {
    sharedPipeBarkMat = new THREE.MeshStandardMaterial({
      map: getBarkTexture(),
      roughness: 0.92,
      metalness: 0.04,
    });
  }
  const g = new THREE.Group();
  const dirt = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.18, 0.08, 10),
    new THREE.MeshStandardMaterial({ color: '#574B40', roughness: 0.95 }),
  );
  dirt.position.y = 0.04;
  dirt.receiveShadow = true;
  g.add(dirt);

  const trunk = new THREE.Mesh(buildPipeTreeGeo(seedNum), sharedPipeBarkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);
  return g;
}

// =============================================================================
// 9. OUTER METROPOLIS SKYSCRAPER SKYLINE RING (Inspired by SkyscraperGenerator.js!)
// =============================================================================
export function buildPerimeterSkyline3D(arenaHalf: number): { group: THREE.Group; blinkers: THREE.Mesh[] } {
  const group = new THREE.Group();
  group.name = 'OuterMetropolisSkyline';
  const blinkers: THREE.Mesh[] = [];

  const facadeMats = [
    new THREE.MeshStandardMaterial({ map: getSkyscraperFacadeTexture('glass'), roughness: 0.32, metalness: 0.62 }),
    new THREE.MeshStandardMaterial({ map: getSkyscraperFacadeTexture('concrete'), roughness: 0.78, metalness: 0.14 }),
    new THREE.MeshStandardMaterial({ map: getSkyscraperFacadeTexture('brick'), roughness: 0.85, metalness: 0.08 }),
  ];
  const roofMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.82, metalness: 0.28 });
  const beaconMat = new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#EF4444', emissiveIntensity: 2.2 });

  let seed = 49157;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const addTower = (x: number, z: number) => {
    const w = 11 + rand() * 11;
    const d = 11 + rand() * 11;
    const h = 18 + rand() * 34;
    const mat = facadeMats[Math.floor(rand() * facadeMats.length)];
    const tGroup = new THREE.Group();

    const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    main.position.y = h / 2;
    main.receiveShadow = true;
    tGroup.add(main);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.5, d + 0.4), roofMat);
    roof.position.y = h + 0.25;
    tGroup.add(roof);

    // Art-Deco stepped upper setback tier on taller towers!
    if (h > 30) {
      const sh = 6 + rand() * 10;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(w * 0.64, sh, d * 0.64), mat);
      tier.position.y = h + sh / 2;
      tGroup.add(tier);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 7.5, 6), roofMat);
      spire.position.y = h + sh + 3.75;
      tGroup.add(spire);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), beaconMat);
      beacon.position.y = h + sh + 7.6;
      tGroup.add(beacon);
      blinkers.push(beacon);
    }

    tGroup.position.set(x, 0, z);
    group.add(tGroup);
  };

  // Ring all 4 perimeter sides cleanly outside arena walls (arenaHalf = 76 -> towers at ±91..±102)
  const dist = arenaHalf + 16;
  const span = arenaHalf + 14;
  for (let p = -span; p <= span; p += 21) {
    addTower(p + (rand() - 0.5) * 3, -dist - rand() * 8);
    addTower(p + (rand() - 0.5) * 3, dist + rand() * 8);
  }
  for (let p = -arenaHalf + 8; p <= arenaHalf - 8; p += 21) {
    addTower(-dist - rand() * 8, p + (rand() - 0.5) * 3);
    addTower(dist + rand() * 8, p + (rand() - 0.5) * 3);
  }

  return { group, blinkers };
}
