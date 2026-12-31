import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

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

const loader = new GLTFLoader();
let robotGltf: GLTF | null = null;
let preloadStarted = false;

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
