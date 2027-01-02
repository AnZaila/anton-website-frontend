import * as THREE from 'three';

import type { MapId } from '../data/config';
import {
  getAsphaltBumpTexture,
  getAsphaltTexture,
  getBarkTexture,
  getBarrelTexture,
  getBuildingWallTexture,
  getContactShadowTexture,
  getCrateTexture,
  getGrassTexture,
  getHazardTexture,
  getSandbagTexture,
  getSidewalkTexture,
} from './TextureFactory';
import {
  buildOfficialBench3D,
  buildOfficialCobraStreetlight3D,
  buildOfficialCurvedCar3D,
  buildOfficialHydrant3D,
  buildOfficialPipeDeadTree3D,
  buildOfficialStreetTree3D,
  buildOfficialTrafficLight3D,
  buildOfficialTrashcan3D,
  buildPerimeterSkyline3D,
} from './ThreeOfficialAssets';

export type StaticObstacle = {
  x: number;
  z: number;
  hx: number;
  hz: number;
  kind?: 'building' | 'car' | 'prop';
};

export type GrassZone = {
  x: number;
  z: number;
  w: number;
  d: number;
};

export type ExplosiveBarrelKind = 'fuel' | 'emp' | 'cryo';

export type ExplosiveBarrel3D = {
  id: number;
  kind: ExplosiveBarrelKind;
  x: number;
  z: number;
  r: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  mesh: THREE.Group;
};

export type BuildingOccluder3D = {
  x: number;
  z: number;
  hx: number;
  hz: number;
  h: number;
  materials: THREE.MeshStandardMaterial[];
  faded: boolean;
};

export type InteractiveTrapKind = 'electric_grid' | 'crane_drop' | 'turret_bunker';

export type InteractiveTrap3D = {
  id: string;
  kind: InteractiveTrapKind;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  radius: number;
  cd: number;
  maxCd: number;
  activeTimer: number;
  ring: THREE.Mesh;
  beacon: THREE.Mesh;
  group: THREE.Group;
};

export type SubwayTrain3D = {
  group: THREE.Group;
  trackZ: number;
  dir: 1 | -1;
  x: number;
  active: boolean;
  warnTimer: number;
  cd: number;
  warnStrip: THREE.Mesh;
};

export type CityArena3D = {
  mapId: MapId;
  group: THREE.Group;
  obstacles: StaticObstacle[];
  grassZones: GrassZone[];
  barrels: ExplosiveBarrel3D[];
  blinkers: THREE.Mesh[];
  lampPools: THREE.MeshBasicMaterial[];
  lampBulbs: THREE.MeshBasicMaterial[];
  buildingOccluders: BuildingOccluder3D[];
  traps: InteractiveTrap3D[];
  subwayTrain?: SubwayTrain3D;
};

/**
 * High-detail stylized 3D Abandoned Vehicle (sloped hood, cabin, tinted glass,
 * 4 tires with metallic rims, mirrors, headlights, taillights & police lightbar).
 */
export function buildAbandonedCar3D(
  colorHex: string,
  isPolice = false,
): { group: THREE.Group; blinkers: THREE.Mesh[] } {
  const group = new THREE.Group();
  const blinkers: THREE.Mesh[] = [];

  const paintMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.38, metalness: 0.48 });
  const darkTrim = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.72, metalness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1E3A5F', roughness: 0.12, metalness: 0.9 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.88, roughness: 0.25 });

  // Soft ground contact shadow under car
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 5.1),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.72, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  // Main chassis + tapered hood & trunk
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.56, 4.4), paintMat);
  lowerBody.position.y = 0.56;
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  group.add(lowerBody);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.18, 1.35), paintMat);
  hood.position.set(0, 0.87, 1.35);
  hood.rotation.x = 0.08;
  hood.castShadow = true;
  group.add(hood);

  // Police door stripe accent
  if (isPolice) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.18, 0.22, 2.2),
      new THREE.MeshStandardMaterial({ color: '#1E3A8A', roughness: 0.45, metalness: 0.3 }),
    );
    stripe.position.set(0, 0.58, -0.15);
    group.add(stripe);
  }

  // Sculpted upper cabin + windshields + side pillars
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.62, 2.15), paintMat);
  cabin.position.set(0, 1.15, -0.22);
  cabin.castShadow = true;
  group.add(cabin);

  const frontBackGlass = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.48, 2.22), glassMat);
  frontBackGlass.position.set(0, 1.14, -0.22);
  group.add(frontBackGlass);

  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.44, 1.78), glassMat);
  sideGlass.position.set(0, 1.14, -0.22);
  group.add(sideGlass);

  // Side-view mirrors
  for (const mx of [-1.14, 1.14]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.16), darkTrim);
    mirror.position.set(mx, 0.96, 0.52);
    group.add(mirror);
  }

  // Front grille, headlights, red taillights & bumpers
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.08), darkTrim);
  grille.position.set(0, 0.54, 2.21);
  group.add(grille);

  const headMat = new THREE.MeshStandardMaterial({ color: '#FEF3C7', emissive: '#FEF08A', emissiveIntensity: 0.7 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#DC2626', emissiveIntensity: 1.0 });
  for (const lx of [-0.78, 0.78]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), headMat);
    hl.position.set(lx, 0.64, 2.2);
    group.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.08), tailMat);
    tl.position.set(lx, 0.64, -2.2);
    group.add(tl);
  }

  for (const bz of [-2.26, 2.26]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.22, 0.2), darkTrim);
    bumper.position.set(0, 0.34, bz);
    group.add(bumper);
  }

  // 4 Wheels with metallic silver alloy rims
  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.26, 14);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.28, 10);
  for (const wx of [-1.06, 1.06]) {
    for (const wz of [-1.32, 1.32]) {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.38, wz);
      wheel.castShadow = true;
      group.add(wheel);

      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(wx, 0.38, wz);
      group.add(rim);
    }
  }

  // Police Roof Lightbar OR Broken Amber Hazard Blinker
  if (isPolice) {
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.28), darkTrim);
    barBase.position.set(0, 1.5, -0.22);
    group.add(barBase);
    const redBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.16, 0.24),
      new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#EF4444', emissiveIntensity: 2.2 }),
    );
    redBar.position.set(-0.33, 1.6, -0.22);
    group.add(redBar);
    blinkers.push(redBar);

    const blueBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.16, 0.24),
      new THREE.MeshStandardMaterial({ color: '#3B82F6', emissive: '#3B82F6', emissiveIntensity: 2.2 }),
    );
    blueBar.position.set(0.33, 1.6, -0.22);
    group.add(blueBar);
    blinkers.push(blueBar);
  } else {
    const amber = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.14, 0.1),
      new THREE.MeshStandardMaterial({ color: '#F59E0B', emissive: '#F59E0B', emissiveIntensity: 1.8 }),
    );
    amber.position.set(0.78, 0.64, 2.22);
    group.add(amber);
    blinkers.push(amber);
  }

  return { group, blinkers };
}

/**
 * Sculpted Organic 3D Withered Dead Tree (gnarled bark-textured trunk, root flare,
 * cracked dirt base patch, crooked primary limbs & jagged secondary dry branches!).
 */
export function buildDeadTree3D(seedNum: number): THREE.Group {
  const group = new THREE.Group();
  let s = (seedNum * 9973 + 131) >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const barkMat = new THREE.MeshStandardMaterial({
    map: getBarkTexture(),
    roughness: 0.92,
    metalness: 0.04,
  });

  // Cracked dry dirt & stone planter ring around the roots
  const dirt = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.28, 0.12, 10),
    new THREE.MeshStandardMaterial({ color: '#574B40', roughness: 0.95 }),
  );
  dirt.position.y = 0.06;
  dirt.receiveShadow = true;
  group.add(dirt);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.55, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.024;
  group.add(shadow);

  // Lower flared trunk + upper crooked trunk segment
  const trunkH1 = 1.8 + rand() * 0.65;
  const trunkR = 0.24 + rand() * 0.08;
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(trunkR * 0.72, trunkR * 1.45, trunkH1, 7), barkMat);
  lower.position.y = trunkH1 / 2;
  lower.rotation.z = (rand() - 0.5) * 0.14;
  lower.castShadow = true;
  lower.receiveShadow = true;
  group.add(lower);

  // Exposed surface roots gripping the dirt
  for (let r = 0; r < 4; r += 1) {
    const ra = (Math.PI * 2 * r) / 4 + rand() * 0.5;
    const rootMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.85, 5), barkMat);
    rootMesh.position.set(Math.cos(ra) * 0.36, 0.2, Math.sin(ra) * 0.36);
    rootMesh.rotation.order = 'YXZ';
    rootMesh.rotation.y = -ra;
    rootMesh.rotation.z = Math.PI / 2.7;
    group.add(rootMesh);
  }

  const trunkH2 = 1.3 + rand() * 0.65;
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(trunkR * 0.42, trunkR * 0.74, trunkH2, 7), barkMat);
  upper.position.set((rand() - 0.5) * 0.15, trunkH1 + trunkH2 * 0.45, (rand() - 0.5) * 0.15);
  upper.rotation.z = (rand() - 0.5) * 0.22;
  upper.rotation.x = (rand() - 0.5) * 0.18;
  upper.castShadow = true;
  group.add(upper);

  const crownY = trunkH1 + trunkH2 * 0.78;

  // 4-5 Crooked Primary Limbs + Forked Secondary Twigs
  const branchCount = 4 + Math.floor(rand() * 2);
  for (let b = 0; b < branchCount; b += 1) {
    const az = (Math.PI * 2 * b) / branchCount + (rand() - 0.5) * 0.55;
    const tilt = 0.55 + rand() * 0.45;
    const len = 1.35 + rand() * 0.9;
    const bPivot = new THREE.Group();
    bPivot.position.set(upper.position.x, crownY - rand() * 0.55, upper.position.z);
    bPivot.rotation.y = az;
    bPivot.rotation.z = tilt;

    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.11, len, 5), barkMat);
    limb.position.y = len / 2;
    limb.castShadow = true;
    bPivot.add(limb);

    // Secondary jagged dry twig forking off mid-limb!
    const twigLen = 0.65 + rand() * 0.55;
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.055, twigLen, 5), barkMat);
    twig.position.set(0.08, len * 0.58, 0);
    twig.rotation.z = -0.65 - rand() * 0.35;
    twig.rotation.x = (rand() - 0.5) * 0.7;
    twig.castShadow = true;
    bPivot.add(twig);

    const tipTwig = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.04, twigLen * 0.85, 5), barkMat);
    tipTwig.position.set(-0.05, len * 0.82, 0.06);
    tipTwig.rotation.z = 0.45 + rand() * 0.35;
    tipTwig.castShadow = true;
    bPivot.add(tipTwig);

    group.add(bPivot);
  }

  return group;
}

/** Stacked 3D Burlap Sandbag Barricade Bunker with pillowy rounded sacks. */
export function buildSandbagWall3D(): THREE.Group {
  const g = new THREE.Group();
  const bagMat = new THREE.MeshStandardMaterial({ map: getSandbagTexture(), roughness: 0.94, metalness: 0.02 });
  const bagGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.78, 8);
  bagGeo.rotateZ(Math.PI / 2);
  // Bottom row of 4 plump bags + top staggered row of 3 bags
  for (let i = 0; i < 4; i += 1) {
    const b = new THREE.Mesh(bagGeo, bagMat);
    b.scale.set(1, 0.76, 1.32);
    b.position.set((i - 1.5) * 0.76, 0.14, 0);
    b.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.06;
    b.castShadow = true;
    b.receiveShadow = true;
    g.add(b);
  }
  for (let i = 0; i < 3; i += 1) {
    const b = new THREE.Mesh(bagGeo, bagMat);
    b.scale.set(1, 0.76, 1.32);
    b.position.set((i - 1) * 0.76, 0.4, 0.02);
    b.rotation.y = (i % 2 === 0 ? -1 : 1) * 0.07;
    b.castShadow = true;
    b.receiveShadow = true;
    g.add(b);
  }
  return g;
}

/** Orange & white 3D street traffic cone. */
function buildTrafficCone3D(): THREE.Group {
  const g = new THREE.Group();
  const orange = new THREE.MeshStandardMaterial({ color: '#F97316', roughness: 0.55 });
  const white = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.45 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), orange);
  base.position.y = 0.03;
  g.add(base);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 10), orange);
  cone.position.y = 0.34;
  cone.castShadow = true;
  g.add(cone);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.125, 0.14, 10), white);
  band.position.y = 0.38;
  g.add(band);
  return g;
}

// Shared foliage materials & geometries for zero-overhead 3D bushes & grass tufts
const geoBushLobe = new THREE.DodecahedronGeometry(0.55, 0);
const matBushDark = new THREE.MeshStandardMaterial({ color: '#2F4F2B', roughness: 0.92, flatShading: true });
const matBushMid = new THREE.MeshStandardMaterial({ color: '#3F6B36', roughness: 0.88, flatShading: true });
const matBushLight = new THREE.MeshStandardMaterial({ color: '#5A8744', roughness: 0.85, flatShading: true });
const matBushFlower = new THREE.MeshStandardMaterial({ color: '#EAB308', roughness: 0.6 });
const geoTuftBlade = new THREE.ConeGeometry(0.08, 0.42, 4);
const matTuft = new THREE.MeshStandardMaterial({ color: '#4E7A3C', roughness: 0.9 });

/** Multi-lobe low-poly 3D urban shrub / bush with subtle foliage color variation. */
function buildBush3D(seedNum: number): THREE.Group {
  const g = new THREE.Group();
  let s = (seedNum * 48271 + 79) >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const mats = [matBushDark, matBushMid, matBushLight];
  const lobes = 4 + Math.floor(rand() * 2);
  for (let i = 0; i < lobes; i += 1) {
    const sc = 0.62 + rand() * 0.58;
    const m = new THREE.Mesh(geoBushLobe, mats[i % mats.length]);
    const a = (i / lobes) * Math.PI * 2 + rand() * 0.6;
    const r = i === 0 ? 0 : 0.34 + rand() * 0.25;
    m.position.set(Math.cos(a) * r, sc * 0.42, Math.sin(a) * r);
    m.scale.set(sc * 1.15, sc * 0.85, sc * 1.1);
    m.rotation.set(rand() * 2, rand() * 2, rand() * 2);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  if (rand() < 0.45) {
    const dot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), matBushFlower);
    dot.position.set((rand() - 0.5) * 0.6, 0.62, (rand() - 0.5) * 0.6);
    g.add(dot);
  }
  return g;
}

/** Small cluster of wild sidewalk/park grass blades (non-blocking visual detail). */
function buildGrassTuft3D(seedNum: number): THREE.Group {
  const g = new THREE.Group();
  let s = (seedNum * 11939 + 17) >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 5; i += 1) {
    const b = new THREE.Mesh(geoTuftBlade, i % 2 === 0 ? matTuft : matBushLight);
    const a = (i / 5) * Math.PI * 2 + rand() * 0.4;
    b.position.set(Math.cos(a) * 0.16, 0.18, Math.sin(a) * 0.16);
    b.rotation.z = (rand() - 0.5) * 0.45;
    b.rotation.x = (rand() - 0.5) * 0.45;
    b.scale.setScalar(0.75 + rand() * 0.55);
    g.add(b);
  }
  return g;
}

/** Street-side small urban building (shop / cafe / newsstand kiosk / warehouse) with awning, windows & roof AC. */
function buildSmallBuilding3D(
  w: number,
  h: number,
  d: number,
  wallColor: string,
  awningColor: string,
  signColor: string,
  litWindows: boolean,
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: getBuildingWallTexture(wallColor),
    roughness: 0.88,
    metalness: 0.05,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85, metalness: 0.18 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.72, metalness: 0.28 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.6, metalness: 0.4 });
  const winMat = litWindows
    ? new THREE.MeshStandardMaterial({ color: '#FDE68A', emissive: '#D97706', emissiveIntensity: 0.45, roughness: 0.2 })
    : new THREE.MeshStandardMaterial({ color: '#1E3A5F', roughness: 0.18, metalness: 0.75 });
  const awningMat = new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.7 });

  // Main building structure
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Concrete roof slab & raised parapet border
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.28, d + 0.28), roofMat);
  roof.position.y = h + 0.14;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Rooftop AC condenser + vent pipe
  const ac = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.68, 0.82), trimMat);
  ac.position.set(w * 0.22, h + 0.62, -d * 0.18);
  ac.castShadow = true;
  g.add(ac);
  const fanGrill = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 10), doorMat);
  fanGrill.position.set(w * 0.22, h + 0.98, -d * 0.18);
  g.add(fanGrill);

  // Front storefront door + glass windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.05, 0.14), doorMat);
  door.position.set(-w * 0.22, 1.03, d / 2 + 0.03);
  g.add(door);

  const winW = Math.max(1.2, w * 0.36);
  const frontWin = new THREE.Mesh(new THREE.BoxGeometry(winW, 1.35, 0.12), winMat);
  frontWin.position.set(w * 0.2, 1.45, d / 2 + 0.03);
  g.add(frontWin);

  // Sloped fabric storefront awning
  const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.16, 1.05), awningMat);
  awning.position.set(0, 2.38, d / 2 + 0.45);
  awning.rotation.x = 0.26;
  awning.castShadow = true;
  g.add(awning);

  // Roofline signboard
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.62, 0.56, 0.16),
    new THREE.MeshStandardMaterial({ color: signColor, emissive: signColor, emissiveIntensity: 0.28, roughness: 0.4 }),
  );
  sign.position.set(0, h + 0.56, d / 2 + 0.05);
  g.add(sign);

  // Side windows
  if (d >= 4.2) {
    for (const side of [-1, 1]) {
      const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, Math.min(2.2, d * 0.42)), winMat);
      sWin.position.set(side * (w / 2 + 0.03), 1.65, 0);
      g.add(sWin);
    }
  }

  return g;
}

/** Roadside glass-and-steel bus stop shelter with bench. */
function buildBusShelter3D(): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.72, roughness: 0.35 });
  const glass = new THREE.MeshStandardMaterial({
    color: '#93C5FD',
    transparent: true,
    opacity: 0.35,
    roughness: 0.15,
    metalness: 0.6,
  });
  const wood = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.82 });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.55), metal);
  roof.position.set(0, 2.45, 0);
  roof.castShadow = true;
  g.add(roof);

  for (const px of [-1.75, 1.75]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.45, 0.12), metal);
    post.position.set(px, 1.22, -0.62);
    post.castShadow = true;
    g.add(post);
  }
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.0, 0.08), glass);
  backPanel.position.set(0, 1.35, -0.62);
  g.add(backPanel);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.48), wood);
  bench.position.set(0, 0.56, -0.32);
  bench.castShadow = true;
  g.add(bench);

  return g;
}

/**
 * Builds the expanded 152x152 3D urban wasteland district with crossroad + ring avenues,
 * curbed park lawns, 48 bushes, grass tufts, 12 street-side small buildings, 4 bus shelters,
 * 14 abandoned cars, 32 withered trees, 16 streetlamps, bunkers, crates & 16 fuel barrels!
 */
export function buildCityArena3D(arenaHalf: number): CityArena3D {
  const group = new THREE.Group();
  const obstacles: StaticObstacle[] = [];
  const grassZones: GrassZone[] = [];
  const barrels: ExplosiveBarrel3D[] = [];
  const blinkers: THREE.Mesh[] = [];
  const lampPools: THREE.MeshBasicMaterial[] = [];
  const lampBulbs: THREE.MeshBasicMaterial[] = [];
  const buildingOccluders: BuildingOccluder3D[] = [];
  const traps: InteractiveTrap3D[] = [];
  const size = arenaHalf * 2;

  // 1. Textured Sun-Weathered Urban Asphalt Ground with subtle Bump Relief!
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(size + 48, size + 48),
    new THREE.MeshStandardMaterial({
      map: getAsphaltTexture(),
      bumpMap: getAsphaltBumpTexture(),
      bumpScale: 0.06,
      roughness: 0.88,
      metalness: 0.06,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // 2. Raised Concrete Sidewalk Plazas + Curbed Urban Park Grass Lawns (草地)!
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: getSidewalkTexture(), roughness: 0.86, metalness: 0.04 });
  const grassMat = new THREE.MeshStandardMaterial({ map: getGrassTexture(), roughness: 0.94, metalness: 0.02 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.85 });

  // 4 Inner City Block Sidewalk Plazas (low 0.05m curb height so ground VFX & pickups never clip underneath!)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(31, 0.05, 31), sidewalkMat);
      pad.position.set(sx * 26.5, 0.025, sz * 26.5);
      pad.receiveShadow = true;
      group.add(pad);

      // Inner courtyard park lawn inside each city block!
      const lx = sx * 22.5;
      const lz = sz * 22.5;
      const lw = 15;
      const ld = 15;
      const curb = new THREE.Mesh(new THREE.BoxGeometry(lw + 0.6, 0.08, ld + 0.6), curbMat);
      curb.position.set(lx, 0.04, lz);
      curb.receiveShadow = true;
      group.add(curb);
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.09, ld), grassMat);
      lawn.position.set(lx, 0.045, lz);
      lawn.receiveShadow = true;
      group.add(lawn);
      grassZones.push({ x: lx, z: lz, w: lw, d: ld });

      // 4 Outer Parkland Meadows beyond the ring avenue (x/z around ±62)
      const ox = sx * 61.5;
      const oz = sz * 61.5;
      const ow = 22;
      const od = 22;
      const oCurb = new THREE.Mesh(new THREE.BoxGeometry(ow + 0.7, 0.08, od + 0.7), curbMat);
      oCurb.position.set(ox, 0.04, oz);
      oCurb.receiveShadow = true;
      group.add(oCurb);
      const oLawn = new THREE.Mesh(new THREE.BoxGeometry(ow, 0.09, od), grassMat);
      oLawn.position.set(ox, 0.045, oz);
      oLawn.receiveShadow = true;
      group.add(oLawn);
      grassZones.push({ x: ox, z: oz, w: ow, d: od });
    }
  }

  // Outer cardinal boulevard greenbelts along North/South/East/West borders
  const edgeLawns: [number, number, number, number][] = [
    [0, -63, 44, 15],
    [0, 63, 44, 15],
    [-63, 0, 15, 44],
    [63, 0, 15, 44],
  ];
  for (const [gx, gz, gw, gd] of edgeLawns) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.6, 0.08, gd + 0.6), curbMat);
    curb.position.set(gx, 0.04, gz);
    curb.receiveShadow = true;
    group.add(curb);
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.09, gd), grassMat);
    lawn.position.set(gx, 0.045, gz);
    lawn.receiveShadow = true;
    group.add(lawn);
    grassZones.push({ x: gx, z: gz, w: gw, d: gd });
  }

  // 3. Road Markings (Double Yellow Centerlines + Outer Ring Dashed Lines + Crosswalks)
  const yellowMat = new THREE.MeshBasicMaterial({ color: '#EAB308', transparent: true, opacity: 0.78 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: '#E2E8F0', transparent: true, opacity: 0.68 });

  for (const offset of [-0.28, 0.28]) {
    for (const segZ of [-28, 28]) {
      const lineNS = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 36), yellowMat);
      lineNS.rotation.x = -Math.PI / 2;
      lineNS.position.set(offset, 0.02, segZ);
      group.add(lineNS);
    }
    for (const segX of [-28, 28]) {
      const lineEW = new THREE.Mesh(new THREE.PlaneGeometry(36, 0.18), yellowMat);
      lineEW.rotation.x = -Math.PI / 2;
      lineEW.position.set(segX, 0.02, offset);
      group.add(lineEW);
    }
  }

  // Outer Ring Avenue yellow lane markers at ±46.5
  for (const ringPos of [-46.5, 46.5]) {
    const hLine = new THREE.Mesh(new THREE.PlaneGeometry(92, 0.2), yellowMat);
    hLine.rotation.x = -Math.PI / 2;
    hLine.position.set(0, 0.02, ringPos);
    group.add(hLine);

    const vLine = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 92), yellowMat);
    vLine.rotation.x = -Math.PI / 2;
    vLine.position.set(ringPos, 0.02, 0);
    group.add(vLine);
  }

  for (let i = -3; i <= 3; i += 1) {
    for (const cz of [-8.2, 8.2]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 2.5), whiteMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(i * 1.65, 0.024, cz);
      group.add(strip);
    }
    for (const cx of [-8.2, 8.2]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.78), whiteMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(cx, 0.024, i * 1.65);
      group.add(strip);
    }
  }

  // 4. Perimeter Concrete Hazard Walls
  const hazardMat = new THREE.MeshStandardMaterial({ map: getHazardTexture(), roughness: 0.76 });
  const wallH = 2.0;
  const wallT = 1.4;
  const walls: [number, number, number, number][] = [
    [0, -arenaHalf - wallT / 2, size + wallT * 2, wallT],
    [0, arenaHalf + wallT / 2, size + wallT * 2, wallT],
    [-arenaHalf - wallT / 2, 0, wallT, size],
    [arenaHalf + wallT / 2, 0, wallT, size],
  ];
  for (const [wx, wz, ww, wd] of walls) {
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(ww, wallH, wd), hazardMat);
    wMesh.position.set(wx, wallH / 2, wz);
    wMesh.castShadow = true;
    wMesh.receiveShadow = true;
    group.add(wMesh);
  }

  // 4b. Outer Metropolis Skyscraper Skyline Ringing All 4 Perimeter Walls (True Urban Backdrop!)
  const skyline = buildPerimeterSkyline3D(arenaHalf);
  group.add(skyline.group);
  blinkers.push(...skyline.blinkers);

  // 5. 12 Street-Side Small Buildings (街边小建筑: 便利店/咖啡亭/小仓库/书报亭 — solid cover blocking bullets!)
  const buildingSpecs: {
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    rotY: number;
    wall: string;
    awning: string;
    sign: string;
    lit: boolean;
  }[] = [
    // Inner 4 city block corner shops/cafes
    { x: -34, z: -34, w: 7.4, h: 4.2, d: 5.8, rotY: 0, wall: '#9A6B54', awning: '#DC2626', sign: '#F59E0B', lit: true },
    { x: 34, z: -34, w: 6.8, h: 3.9, d: 5.6, rotY: 0, wall: '#7C8594', awning: '#0284C7', sign: '#38BDF8', lit: true },
    { x: -34, z: 34, w: 7.2, h: 4.1, d: 5.6, rotY: Math.PI, wall: '#8F7E6A', awning: '#16A34A', sign: '#4ADE80', lit: false },
    { x: 34, z: 34, w: 7.4, h: 4.4, d: 6.0, rotY: Math.PI, wall: '#A36D5E', awning: '#D97706', sign: '#FACC15', lit: true },
    // Roadside kiosks facing the main avenues
    { x: -15.5, z: -34, w: 4.6, h: 3.2, d: 3.6, rotY: Math.PI / 2, wall: '#64748B', awning: '#E11D48', sign: '#FB7185', lit: true },
    { x: 15.5, z: 34, w: 4.6, h: 3.2, d: 3.6, rotY: -Math.PI / 2, wall: '#78716C', awning: '#2563EB', sign: '#60A5FA', lit: false },
    { x: -34, z: 15.5, w: 4.6, h: 3.2, d: 3.6, rotY: 0, wall: '#8B6F5C', awning: '#CA8A04', sign: '#FDE047', lit: true },
    { x: 34, z: -15.5, w: 4.6, h: 3.2, d: 3.6, rotY: Math.PI, wall: '#6B7280', awning: '#0D9488', sign: '#2DD4BF', lit: false },
    // Outer district small warehouses & shops along the outer greenbelts
    { x: -58, z: -35, w: 8.2, h: 4.6, d: 5.6, rotY: Math.PI / 2, wall: '#64748B', awning: '#B91C1C', sign: '#F97316', lit: false },
    { x: 58, z: 35, w: 8.2, h: 4.6, d: 5.6, rotY: -Math.PI / 2, wall: '#7C6D5F', awning: '#0369A1', sign: '#38BDF8', lit: true },
    { x: 32, z: -61, w: 7.6, h: 4.0, d: 5.4, rotY: 0, wall: '#8C6250', awning: '#15803D', sign: '#4ADE80', lit: true },
    { x: -32, z: 61, w: 7.6, h: 4.0, d: 5.4, rotY: Math.PI, wall: '#71717A', awning: '#B45309', sign: '#FACC15', lit: false },
  ];
  for (const b of buildingSpecs) {
    const bldg = buildSmallBuilding3D(b.w, b.h, b.d, b.wall, b.awning, b.sign, b.lit);
    bldg.position.set(b.x, 0.05, b.z);
    bldg.rotation.y = b.rotY;
    group.add(bldg);
    const swap = Math.abs(Math.sin(b.rotY)) > 0.7;
    const hx = (swap ? b.d : b.w) / 2 + 0.1;
    const hz = (swap ? b.w : b.d) / 2 + 0.1;
    obstacles.push({ x: b.x, z: b.z, hx, hz, kind: 'building' });
    const mats: THREE.MeshStandardMaterial[] = [];
    bldg.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        if (!mats.includes(obj.material)) mats.push(obj.material);
      }
    });
    buildingOccluders.push({ x: b.x, z: b.z, hx, hz, h: b.h, materials: mats, faded: false });
  }

  // 4 Roadside Bus Shelters along the main crossroad
  const shelterSpots: [number, number, number][] = [
    [-11.8, -23, Math.PI / 2],
    [11.8, 23, -Math.PI / 2],
    [-23, 11.8, Math.PI],
    [23, -11.8, 0],
  ];
  for (const [bx, bz, rot] of shelterSpots) {
    const sh = buildBusShelter3D();
    sh.position.set(bx, 0.05, bz);
    sh.rotation.y = rot;
    group.add(sh);
    const swap = Math.abs(Math.sin(rot)) > 0.7;
    obstacles.push({ x: bx, z: bz, hx: swap ? 0.85 : 1.95, hz: swap ? 1.95 : 0.85, kind: 'prop' });
  }

  // 6. 48 Sculpted 3D Bushes & Shrubs (灌木) + Scattered Grass Tufts (草丛) across lawns & street planters!
  const bushSpots: [number, number, number][] = [
    // Inner park lawn corners & borders
    [-16.5, -16.5, 1.15],
    [-19.5, -16.2, 0.9],
    [-16.2, -26.5, 1.05],
    [-28.5, -17.5, 1.2],
    [-26.5, -28.5, 0.95],
    [16.5, -16.5, 1.1],
    [20.0, -16.2, 0.88],
    [28.5, -18.0, 1.18],
    [16.8, -28.0, 1.0],
    [27.5, -27.5, 1.05],
    [-16.5, 16.5, 1.12],
    [-20.2, 16.2, 0.92],
    [-28.2, 17.8, 1.15],
    [-17.2, 27.8, 0.98],
    [-27.8, 27.2, 1.08],
    [16.5, 16.5, 1.16],
    [20.5, 16.5, 0.86],
    [28.4, 18.2, 1.1],
    [16.5, 28.0, 1.02],
    [27.6, 27.6, 1.04],
    // Outer park meadows & edge greenbelts
    [-53, -53, 1.35],
    [-64, -55, 1.2],
    [-56, -66, 1.25],
    [-68, -64, 1.3],
    [53, -53, 1.3],
    [65, -56, 1.15],
    [57, -67, 1.28],
    [68, -63, 1.22],
    [-53, 53, 1.32],
    [-65, 55, 1.18],
    [-57, 67, 1.26],
    [-68, 63, 1.2],
    [53, 53, 1.34],
    [64, 56, 1.22],
    [56, 67, 1.2],
    [68, 64, 1.28],
    // Cardinal greenbelt hedges
    [-16, -58, 1.2],
    [-6, -61, 1.1],
    [9, -58, 1.25],
    [19, -63, 1.15],
    [-18, 59, 1.18],
    [-4, 62, 1.22],
    [11, 58, 1.12],
    [20, 62, 1.2],
    [-59, -15, 1.22],
    [-62, 12, 1.15],
    [59, -14, 1.2],
    [62, 14, 1.18],
  ];
  bushSpots.forEach(([bx, bz, sc], idx) => {
    const bush = buildBush3D(idx + 3);
    bush.position.set(bx, 0.08, bz);
    bush.scale.setScalar(sc);
    group.add(bush);
    obstacles.push({ x: bx, z: bz, hx: 0.72 * sc, hz: 0.72 * sc, kind: 'prop' });
  });

  // 40 Non-blocking wild grass tufts along park borders & curb cracks
  for (let i = 0; i < 40; i += 1) {
    const a = i * 2.39996;
    const rad = 14 + (i % 6) * 9.5;
    const gx = Math.cos(a) * rad;
    const gz = Math.sin(a) * rad;
    if (Math.abs(gx) < 9 || Math.abs(gz) < 9) continue;
    const tuft = buildGrassTuft3D(i + 19);
    tuft.position.set(gx, 0.14, gz);
    group.add(tuft);
  }

  // 7. 14 Official Three.js Lofted Curved Vehicles (Sedans, SUVs, NYC Taxis & Police Cruisers!)
  const carSpots: { x: number; z: number; rotY: number; color: string; type: 'sedan' | 'suv' | 'taxi'; police?: boolean }[] = [
    { x: -14.5, z: -12.5, rotY: 0.28, color: '#F1F5F9', type: 'sedan', police: true },
    { x: 16, z: -14.5, rotY: -0.5, color: '#DC2626', type: 'sedan' },
    { x: -17.5, z: 14.5, rotY: 1.35, color: '#F5C518', type: 'taxi' },
    { x: 15, z: 14, rotY: -1.25, color: '#0284C7', type: 'suv' },
    { x: -34, z: -2, rotY: 0.1, color: '#64748B', type: 'suv' },
    { x: 34, z: 3.5, rotY: Math.PI - 0.15, color: '#F1F5F9', type: 'suv', police: true },
    { x: 3.5, z: -34, rotY: Math.PI / 2 + 0.12, color: '#F5C518', type: 'taxi' },
    { x: -4.5, z: 35, rotY: Math.PI / 2 - 0.18, color: '#0F766E', type: 'sedan' },
    { x: -46.5, z: -22, rotY: 0.08, color: '#E11D48', type: 'sedan' },
    { x: 46.5, z: 22, rotY: Math.PI - 0.1, color: '#F1F5F9', type: 'sedan', police: true },
    { x: -24, z: -46.5, rotY: Math.PI / 2 + 0.1, color: '#2563EB', type: 'suv' },
    { x: 24, z: 46.5, rotY: -Math.PI / 2 - 0.1, color: '#F5C518', type: 'taxi' },
    { x: -46.5, z: 30, rotY: 0.22, color: '#475569', type: 'suv' },
    { x: 46.5, z: -28, rotY: -0.18, color: '#16A34A', type: 'sedan' },
  ];
  for (const spot of carSpots) {
    const built = buildOfficialCurvedCar3D(spot.type, spot.color, spot.police);
    built.group.position.set(spot.x, 0, spot.z);
    built.group.rotation.y = spot.rotY;
    group.add(built.group);
    blinkers.push(...built.blinkers);
    const swap = Math.abs(Math.sin(spot.rotY)) > 0.7;
    obstacles.push({ x: spot.x, z: spot.z, hx: swap ? 2.15 : 1.15, hz: swap ? 1.15 : 2.15, kind: 'car' });
  }

  // 8. 30 Sculpted 3D Withered Dead Trees (枯树) across inner parks & outer wasteland meadows!
  const treeSpots: [number, number, number][] = [
    [-12.2, -16.2, 1.05],
    [13.4, -12.6, 1.08],
    [-15.2, 12.2, 1.02],
    [13.8, 11.6, 1.1],
    [-22.5, -22.5, 1.18],
    [22.5, -22.5, 1.14],
    [-22.5, 22.5, 1.12],
    [22.5, 22.5, 1.16],
    [-26.5, -14.5, 1.05],
    [26.5, -14.5, 1.0],
    [-26.5, 14.5, 1.08],
    [26.5, 14.5, 1.04],
    [-56, -58, 1.3],
    [-66, -61, 1.2],
    [57, -59, 1.26],
    [66, -55, 1.18],
    [-57, 58, 1.25],
    [-66, 65, 1.16],
    [58, 59, 1.28],
    [66, 56, 1.2],
    [-14, -64, 1.22],
    [14, -64, 1.16],
    [-14, 64, 1.2],
    [14, 64, 1.24],
    [-64, -10, 1.18],
    [-64, 18, 1.14],
    [64, -18, 1.22],
    [64, 10, 1.16],
    [-40, -58, 1.1],
    [40, 58, 1.12],
  ];
  treeSpots.forEach(([tx, tz, sc], idx) => {
    const tree = buildOfficialPipeDeadTree3D(idx + 11);
    tree.position.set(tx, 0.08, tz);
    tree.scale.setScalar(sc);
    tree.rotation.y = idx * 1.47;
    group.add(tree);
    obstacles.push({ x: tx, z: tz, hx: 0.45 * sc, hz: 0.45 * sc, kind: 'prop' });
  });

  // 9. 16 Streetlamps lining the main intersection & ring avenue
  const lampSpots: [number, number, number][] = [
    [-10.5, -10.5, Math.PI * 0.25],
    [10.5, -10.5, -Math.PI * 0.25],
    [-10.5, 10.5, Math.PI * 0.75],
    [10.5, 10.5, -Math.PI * 0.75],
    [-28, -10.5, 0],
    [28, -10.5, 0],
    [-28, 10.5, Math.PI],
    [28, 10.5, Math.PI],
    [-10.5, -28, Math.PI / 2],
    [10.5, -28, -Math.PI / 2],
    [-10.5, 28, Math.PI / 2],
    [10.5, 28, -Math.PI / 2],
    [-42, -42, Math.PI * 0.25],
    [42, -42, -Math.PI * 0.25],
    [-42, 42, Math.PI * 0.75],
    [42, 42, -Math.PI * 0.75],
  ];
  for (const [lx, lz, rot] of lampSpots) {
    const lamp = buildOfficialCobraStreetlight3D();
    lamp.group.position.set(lx, 0, lz);
    lamp.group.rotation.y = rot;
    group.add(lamp.group);
    lampPools.push(lamp.poolMat);
    lampBulbs.push(lamp.bulbMat);
    obstacles.push({ x: lx, z: lz, hx: 0.35, hz: 0.35, kind: 'prop' });
  }

  // 10. Stacked Military Supply Crates, Sandbag Bunkers & Traffic Cones
  const crateMat = new THREE.MeshStandardMaterial({ map: getCrateTexture(), roughness: 0.78 });
  const crateSpots: [number, number, number, boolean][] = [
    [-11.5, 2.8, 1.45, true],
    [12.2, -3.5, 1.45, true],
    [-39, -20, 1.65, false],
    [39, 20, 1.65, true],
    [-41, 46, 1.55, false],
    [41, -46, 1.55, true],
    [0, -49, 1.6, true],
    [0, 49, 1.6, false],
  ];
  for (const [cx, cz, sz, stacked] of crateSpots) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), crateMat);
    crate.position.set(cx, sz / 2, cz);
    crate.castShadow = true;
    crate.receiveShadow = true;
    group.add(crate);
    if (stacked) {
      const topCrate = new THREE.Mesh(new THREE.BoxGeometry(sz * 0.72, sz * 0.72, sz * 0.72), crateMat);
      topCrate.position.set(cx + 0.08, sz + sz * 0.36, cz - 0.06);
      topCrate.rotation.y = 0.32;
      topCrate.castShadow = true;
      group.add(topCrate);
    }
    obstacles.push({ x: cx, z: cz, hx: sz / 2, hz: sz / 2, kind: 'prop' });
  }

  // Sandbag Bunkers
  const sandSpots: [number, number, number][] = [
    [-14.5, 7.6, 0.1],
    [14.5, -7.6, -0.1],
    [-7.6, -18.5, Math.PI / 2],
    [7.6, 18.5, Math.PI / 2],
    [-46.5, 4, 0],
    [46.5, -4, 0],
    [-5, -46.5, Math.PI / 2],
    [5, 46.5, Math.PI / 2],
  ];
  for (const [sx, sz, rot] of sandSpots) {
    const bunker = buildSandbagWall3D();
    bunker.position.set(sx, 0, sz);
    bunker.rotation.y = rot;
    group.add(bunker);
    const swap = Math.abs(Math.sin(rot)) > 0.7;
    obstacles.push({ x: sx, z: sz, hx: swap ? 0.38 : 1.65, hz: swap ? 1.65 : 0.38, kind: 'prop' });
  }

  // Traffic Cones for street storytelling (non-blocking visual polish)
  const coneSpots: [number, number][] = [
    [-8.5, -4.2],
    [-8.5, -2.6],
    [8.6, 3.8],
    [8.6, 5.2],
    [-4.2, 9.2],
    [4.4, -9.2],
    [-42, -4.5],
    [42, 4.5],
  ];
  for (const [kx, kz] of coneSpots) {
    const cone = buildTrafficCone3D();
    cone.position.set(kx, 0, kz);
    group.add(cone);
  }

  // 10b. Official Three.js City Scene Props (StreetTrees, TrafficLights, Benches, Hydrants, Trashcans!)
  // 4 NYC Cantilever Traffic Lights framing the central intersection
  const trafficSpots: [number, number, number][] = [
    [-11.4, -11.4, 0],
    [11.4, 11.4, Math.PI],
    [-11.4, 11.4, Math.PI / 2],
    [11.4, -11.4, -Math.PI / 2],
  ];
  for (const [tx, tz, rot] of trafficSpots) {
    const tl = buildOfficialTrafficLight3D();
    tl.position.set(tx, 0.14, tz);
    tl.rotation.y = rot;
    group.add(tl);
    obstacles.push({ x: tx, z: tz, hx: 0.35, hz: 0.35, kind: 'prop' });
  }

  // 16 Lush Official Three.js Street Trees with cast-iron pit grates along park boulevards
  const lushTreeSpots: [number, number, number][] = [
    [-19, -12.2, 0.96],
    [19, -12.2, 1.02],
    [-19, 12.2, 1.0],
    [19, 12.2, 0.94],
    [-12.2, -29, 1.04],
    [12.2, -29, 0.98],
    [-12.2, 29, 0.95],
    [12.2, 29, 1.05],
    [-53, -40, 1.12],
    [53, -40, 1.08],
    [-53, 40, 1.1],
    [53, 40, 1.14],
    [-38, -55, 1.08],
    [38, -55, 1.12],
    [-38, 55, 1.06],
    [38, 55, 1.1],
  ];
  for (const [lx, lz, sc] of lushTreeSpots) {
    const st = buildOfficialStreetTree3D();
    st.position.set(lx, 0.14, lz);
    st.scale.setScalar(sc);
    st.rotation.y = (lx * 1.7 + lz * 2.3) % (Math.PI * 2);
    group.add(st);
    obstacles.push({ x: lx, z: lz, hx: 0.42 * sc, hz: 0.42 * sc, kind: 'prop' });
  }

  // 12 Official Three.js Slatted Timber Park Benches around the 4 urban park lawns
  const benchSpots: [number, number, number][] = [
    [-22.5, -13.9, 0],
    [-13.9, -22.5, Math.PI / 2],
    [22.5, -13.9, 0],
    [13.9, -22.5, -Math.PI / 2],
    [-22.5, 13.9, Math.PI],
    [-13.9, 22.5, Math.PI / 2],
    [22.5, 13.9, Math.PI],
    [13.9, 22.5, -Math.PI / 2],
    [-52, -12, Math.PI / 2],
    [52, 12, -Math.PI / 2],
    [-12, -55, 0],
    [12, 55, Math.PI],
  ];
  for (const [bx, bz, rot] of benchSpots) {
    const bench = buildOfficialBench3D();
    bench.position.set(bx, 0.14, bz);
    bench.rotation.y = rot;
    group.add(bench);
    const swap = Math.abs(Math.sin(rot)) > 0.7;
    obstacles.push({ x: bx, z: bz, hx: swap ? 0.35 : 0.92, hz: swap ? 0.92 : 0.35, kind: 'prop' });
  }

  // 12 Official Three.js Cast-Iron Fire Hydrants & 12 Wire-Mesh Street Trashcans along curbs
  const hydrantSpots: [number, number][] = [
    [-11.8, -16],
    [11.8, -16],
    [-11.8, 16],
    [11.8, 16],
    [-29, -11.5],
    [29, -11.5],
    [-29, 11.5],
    [29, 11.5],
    [-42, -26],
    [42, 26],
    [-26, 42],
    [26, -42],
  ];
  for (const [hx, hz] of hydrantSpots) {
    const hy = buildOfficialHydrant3D();
    hy.position.set(hx, 0.14, hz);
    group.add(hy);
    obstacles.push({ x: hx, z: hz, hx: 0.25, hz: 0.25, kind: 'prop' });
  }

  const trashSpots: [number, number][] = [
    [-12.5, -19.5],
    [12.5, 19.5],
    [-19.5, 12.5],
    [19.5, -12.5],
    [-30, -32],
    [30, -32],
    [-30, 32],
    [30, 32],
    [-13.5, -32.5],
    [13.5, 32.5],
    [-32.5, 13.5],
    [32.5, -13.5],
  ];
  for (const [tx, tz] of trashSpots) {
    const tc = buildOfficialTrashcan3D();
    tc.position.set(tx, 0.14, tz);
    group.add(tc);
    obstacles.push({ x: tx, z: tz, hx: 0.34, hz: 0.34, kind: 'prop' });
  }

  // 11. 16 Interactive Shootable Tactical Street Props (Fuel Barrels / EMP Transformers / Cryo Tanks!)
  const barrelMat = new THREE.MeshStandardMaterial({ map: getBarrelTexture(), roughness: 0.38, metalness: 0.5 });
  const barrelCapMat = new THREE.MeshStandardMaterial({ color: '#991B1B', metalness: 0.6, roughness: 0.35 });
  const empBodyMat = new THREE.MeshStandardMaterial({ color: '#1E3A8A', metalness: 0.72, roughness: 0.3 });
  const empCoilMat = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    emissive: '#38BDF8',
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const empWarnMat = new THREE.MeshBasicMaterial({ color: '#FACC15' });
  const cryoBodyMat = new THREE.MeshStandardMaterial({ color: '#E0F2FE', metalness: 0.55, roughness: 0.22 });
  const cryoBandMat = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    emissive: '#0284C7',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const barrelSpots: [number, number][] = [
    [-8.5, -14],
    [10, -11.5],
    [-12, 12],
    [11, 10.5],
    [-25, 0],
    [25, 0],
    [0, -24],
    [0, 24],
    [-41, -12],
    [41, 12],
    [-12, -42],
    [12, 42],
    [-46, -46],
    [46, -46],
    [-46, 46],
    [46, 46],
  ];
  barrelSpots.forEach(([bx, bz], idx) => {
    const kind: ExplosiveBarrelKind = idx % 3 === 1 ? 'emp' : idx % 3 === 2 ? 'cryo' : 'fuel';
    const bg = new THREE.Group();
    if (kind === 'emp') {
      // High-Voltage EMP Transformer Box with twin glowing insulators
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.24, 0.88), empBodyMat);
      box.position.y = 0.62;
      box.castShadow = true;
      box.receiveShadow = true;
      bg.add(box);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.14, 0.9), empWarnMat);
      stripe.position.y = 0.86;
      bg.add(stripe);
      for (const sx of [-0.26, 0.26]) {
        const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.42, 8), empCoilMat);
        coil.position.set(sx, 1.42, 0);
        bg.add(coil);
      }
    } else if (kind === 'cryo') {
      // Industrial Pressurized Liquid-Nitrogen Cryo Tank
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.46, 14), cryoBodyMat);
      tank.position.y = 0.73;
      tank.castShadow = true;
      tank.receiveShadow = true;
      bg.add(tank);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.28, 14), cryoBandMat);
      ring.position.y = 0.95;
      bg.add(ring);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), cryoBandMat);
      dome.position.y = 1.45;
      bg.add(dome);
    } else {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.38, 16), [barrelMat, barrelCapMat, barrelCapMat]);
      cyl.position.y = 0.69;
      cyl.castShadow = true;
      cyl.receiveShadow = true;
      bg.add(cyl);
    }
    bg.position.set(bx, 0, bz);
    group.add(bg);
    barrels.push({
      id: idx + 1,
      kind,
      x: bx,
      z: bz,
      r: 0.65,
      hp: 30,
      maxHp: 30,
      alive: true,
      respawnTimer: 0,
      mesh: bg,
    });
  });

  // 12. Interactive Tactical Traps (High-Voltage Shock Grid Switch & Heavy Auto-Turret Bunker!)
  const makeTrapTerminal = (
    id: string,
    kind: InteractiveTrapKind,
    x: number,
    z: number,
    targetX: number,
    targetZ: number,
    radius: number,
    maxCd: number,
    colHex: string,
  ): InteractiveTrap3D => {
    const tg = new THREE.Group();
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.8, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.72, roughness: 0.28 }),
    );
    plinth.position.y = 0.45;
    plinth.castShadow = true;
    tg.add(plinth);
    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: colHex, emissive: colHex, emissiveIntensity: 2.0, roughness: 0.15 }),
    );
    beacon.position.y = 1.38;
    tg.add(beacon);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.0, 2.35, 28),
      new THREE.MeshBasicMaterial({
        color: colHex,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    tg.add(ring);
    tg.position.set(x, 0, z);
    group.add(tg);
    return { id, kind, x, z, targetX, targetZ, radius, cd: 0, maxCd, activeTimer: 0, ring, beacon, group: tg };
  };

  traps.push(
    makeTrapTerminal('city_grid_w', 'electric_grid', -16, 0, -16, 0, 9.5, 18, '#38BDF8'),
    makeTrapTerminal('city_bunker_e', 'turret_bunker', 16, 0, 16, 0, 14.0, 20, '#FACC15'),
  );

  return {
    mapId: 'city',
    group,
    obstacles,
    grassZones,
    barrels,
    blinkers,
    lampPools,
    lampBulbs,
    buildingOccluders,
    traps,
  };
}

/**
 * Builds any of the 3 distinct 3D Battle Maps:
 * - 'city': Neon Wasteland City (crossroad avenues, parks, buildings, Electric Grid + Turret Bunker)
 * - 'subway': Underground Metro Hub (dual rail tracks, support pillars, passing 3D Subway Train!)
 * - 'harbor': Cargo Container Harbor (colorful corrugated container maze + Gantry Crane Drop!)
 */
export function buildArena3D(arenaHalf: number, mapId: MapId = 'city'): CityArena3D {
  if (mapId === 'city') return buildCityArena3D(arenaHalf);

  const group = new THREE.Group();
  const obstacles: StaticObstacle[] = [];
  const grassZones: GrassZone[] = [];
  const barrels: ExplosiveBarrel3D[] = [];
  const blinkers: THREE.Mesh[] = [];
  const lampPools: THREE.MeshBasicMaterial[] = [];
  const lampBulbs: THREE.MeshBasicMaterial[] = [];
  const buildingOccluders: BuildingOccluder3D[] = [];
  const traps: InteractiveTrap3D[] = [];
  const size = arenaHalf * 2;

  const isSubway = mapId === 'subway';

  // Base floor
  const floorMat = new THREE.MeshStandardMaterial({
    map: isSubway ? getSidewalkTexture() : getAsphaltTexture(),
    color: isSubway ? '#475569' : '#64748B',
    roughness: isSubway ? 0.62 : 0.86,
    metalness: isSubway ? 0.18 : 0.1,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size + 40, size + 40), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Outer perimeter walls
  const borderMat = new THREE.MeshStandardMaterial({
    color: isSubway ? '#1E293B' : '#0F172A',
    roughness: 0.75,
    metalness: 0.35,
  });
  const wallN = new THREE.Mesh(new THREE.BoxGeometry(size + 6, 4.5, 2.2), borderMat);
  wallN.position.set(0, 2.25, -arenaHalf - 1.1);
  const wallS = wallN.clone();
  wallS.position.set(0, 2.25, arenaHalf + 1.1);
  const wallE = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.5, size + 6), borderMat);
  wallE.position.set(arenaHalf + 1.1, 2.25, 0);
  const wallW = wallE.clone();
  wallW.position.set(-arenaHalf - 1.1, 2.25, 0);
  group.add(wallN, wallS, wallE, wallW);

  const makeTrap = (
    id: string,
    kind: InteractiveTrapKind,
    x: number,
    z: number,
    targetX: number,
    targetZ: number,
    radius: number,
    maxCd: number,
    colHex: string,
  ): InteractiveTrap3D => {
    const tg = new THREE.Group();
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.82, 0.95, 8),
      new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.75, roughness: 0.25 }),
    );
    plinth.position.y = 0.48;
    plinth.castShadow = true;
    tg.add(plinth);
    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.34, 0),
      new THREE.MeshStandardMaterial({ color: colHex, emissive: colHex, emissiveIntensity: 2.1, roughness: 0.15 }),
    );
    beacon.position.y = 1.42;
    tg.add(beacon);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.1, 2.45, 28),
      new THREE.MeshBasicMaterial({
        color: colHex,
        transparent: true,
        opacity: 0.76,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    tg.add(ring);
    tg.position.set(x, 0, z);
    group.add(tg);
    return { id, kind, x, z, targetX, targetZ, radius, cd: 0, maxCd, activeTimer: 0, ring, beacon, group: tg };
  };

  let subwayTrain: SubwayTrain3D | undefined;

  if (isSubway) {
    // SUBWAY HUB: Dual East-West recessed rail corridor at z = -12 and z = +12 + yellow platform safety edges + tiled support pillars!
    const railBedMat = new THREE.MeshStandardMaterial({ color: '#0B1120', roughness: 0.95 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.9, roughness: 0.22 });
    const warnYellowMat = new THREE.MeshBasicMaterial({ color: '#FACC15' });
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55, metalness: 0.25 });
    const neonStripMat = new THREE.MeshBasicMaterial({ color: '#A855F7' });

    for (const tz of [-12, 12]) {
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(size, 5.2), railBedMat);
      bed.rotation.x = -Math.PI / 2;
      bed.position.set(0, 0.025, tz);
      group.add(bed);
      for (const roff of [-1.2, 1.2]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(size, 0.12, 0.18), steelMat);
        rail.position.set(0, 0.06, tz + roff);
        group.add(rail);
      }
      for (const soff of [-2.85, 2.85]) {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(size, 0.34), warnYellowMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(0, 0.04, tz + soff);
        group.add(line);
      }
    }

    // Concrete Metro Support Pillars along platform edges
    const pillarXs = [-48, -32, -16, 16, 32, 48];
    const pillarZs = [-24, -4.5, 4.5, 24];
    for (const px of pillarXs) {
      for (const pz of pillarZs) {
        if (Math.abs(px) < 18 && Math.abs(pz) < 6) continue;
        const pMat = pillarMat.clone();
        const pg = new THREE.Group();
        const col = new THREE.Mesh(new THREE.BoxGeometry(2.1, 5.4, 2.1), pMat);
        col.position.y = 2.7;
        col.castShadow = true;
        col.receiveShadow = true;
        const band = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 2.2), neonStripMat);
        band.position.y = 3.6;
        pg.add(col, band);
        pg.position.set(px, 0, pz);
        group.add(pg);
        obstacles.push({ x: px, z: pz, hx: 1.15, hz: 1.15, kind: 'building' });
        buildingOccluders.push({ x: px, z: pz, hx: 1.15, hz: 1.15, h: 5.4, materials: [pMat], faded: false });
      }
    }

    // Passing 3-Car Illuminated 3D Subway Train!
    const trainGroup = new THREE.Group();
    const carMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.72, roughness: 0.25 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#7C3AED', emissive: '#A855F7', emissiveIntensity: 0.9 });
    const winMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });
    for (let c = -1; c <= 1; c += 1) {
      const car = new THREE.Mesh(new THREE.BoxGeometry(11.5, 3.1, 3.3), carMat);
      car.position.set(c * 12.2, 1.65, 0);
      car.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.42, 3.38), stripeMat);
      stripe.position.set(c * 12.2, 1.25, 0);
      const win = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.85, 3.36), winMat);
      win.position.set(c * 12.2, 2.15, 0);
      trainGroup.add(car, stripe, win);
    }
    trainGroup.visible = false;
    group.add(trainGroup);

    const warnStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(size, 4.8),
      new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    warnStrip.rotation.x = -Math.PI / 2;
    warnStrip.position.set(0, 0.09, -12);
    warnStrip.visible = false;
    group.add(warnStrip);

    subwayTrain = {
      group: trainGroup,
      trackZ: -12,
      dir: 1,
      x: -arenaHalf - 25,
      active: false,
      warnTimer: 0,
      cd: 11,
      warnStrip,
    };

    traps.push(
      makeTrap('sub_grid_n', 'electric_grid', 0, -20, 0, -12, 10.5, 16, '#C084FC'),
      makeTrap('sub_grid_s', 'electric_grid', 0, 20, 0, 12, 10.5, 16, '#38BDF8'),
    );
  } else {
    // CARGO HARBOR: Waterfront water strip + Colorful 3D Shipping Containers + Gantry Crane Drop Terminals!
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#0369A1',
      emissive: '#0C4A6E',
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.72,
    });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(size + 60, 24), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.05, -arenaHalf - 12);
    group.add(water);

    const containerColors = ['#DC2626', '#0284C7', '#D97706', '#16A34A', '#4F46E5', '#EA580C'];
    const containerSpots: { x: number; z: number; rotY: number; h: number }[] = [
      { x: -24, z: -18, rotY: 0, h: 3.4 },
      { x: 24, z: -18, rotY: 0, h: 3.4 },
      { x: -24, z: 18, rotY: 0, h: 3.4 },
      { x: 24, z: 18, rotY: 0, h: 3.4 },
      { x: -40, z: 0, rotY: Math.PI / 2, h: 4.8 },
      { x: 40, z: 0, rotY: Math.PI / 2, h: 4.8 },
      { x: 0, z: -34, rotY: 0, h: 4.6 },
      { x: 0, z: 34, rotY: 0, h: 4.6 },
      { x: -46, z: -36, rotY: 0, h: 3.4 },
      { x: 46, z: -36, rotY: 0, h: 3.4 },
      { x: -46, z: 36, rotY: 0, h: 3.4 },
      { x: 46, z: 36, rotY: 0, h: 3.4 },
      { x: -12, z: -46, rotY: Math.PI / 2, h: 3.4 },
      { x: 12, z: 46, rotY: Math.PI / 2, h: 3.4 },
    ];
    containerSpots.forEach((c, idx) => {
      const cMat = new THREE.MeshStandardMaterial({
        color: containerColors[idx % containerColors.length],
        roughness: 0.52,
        metalness: 0.45,
      });
      const cg = new THREE.Group();
      const w = 9.2;
      const d = 3.2;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, c.h, d), cMat);
      body.position.y = c.h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      cg.add(body);
      // Hazard stripe rim
      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.08, 0.25, d + 0.08),
        new THREE.MeshBasicMaterial({ color: '#FACC15' }),
      );
      rim.position.y = 0.2;
      cg.add(rim);
      cg.position.set(c.x, 0, c.z);
      cg.rotation.y = c.rotY;
      group.add(cg);
      const swap = Math.abs(Math.sin(c.rotY)) > 0.7;
      const hx = (swap ? d : w) / 2 + 0.15;
      const hz = (swap ? w : d) / 2 + 0.15;
      obstacles.push({ x: c.x, z: c.z, hx, hz, kind: 'building' });
      buildingOccluders.push({ x: c.x, z: c.z, hx, hz, h: c.h, materials: [cMat], faded: false });
    });

    // Overhead Gantry Crane Drop Terminals + High-Voltage Dock Switch!
    traps.push(
      makeTrap('harbor_crane_w', 'crane_drop', -12, -8, -12, -16, 8.2, 16, '#F97316'),
      makeTrap('harbor_crane_e', 'crane_drop', 12, 8, 12, 16, 8.2, 16, '#FACC15'),
      makeTrap('harbor_grid_c', 'electric_grid', 0, 16, 0, 16, 9.5, 18, '#38BDF8'),
    );
  }

  // Interactive Shootable Barrels across Subway & Harbor
  const barrelMat = new THREE.MeshStandardMaterial({ map: getBarrelTexture(), roughness: 0.38, metalness: 0.5 });
  const empMat = new THREE.MeshStandardMaterial({ color: '#1E3A8A', emissive: '#38BDF8', emissiveIntensity: 0.65, metalness: 0.7 });
  const cryoMat = new THREE.MeshStandardMaterial({ color: '#E0F2FE', emissive: '#0284C7', emissiveIntensity: 0.55, metalness: 0.5 });
  const barrelPts: [number, number][] = [
    [-10, -10], [10, -10], [-10, 10], [10, 10],
    [-26, 0], [26, 0], [0, -26], [0, 26],
    [-36, -24], [36, 24], [-36, 24], [36, -24],
  ];
  barrelPts.forEach(([bx, bz], idx) => {
    const kind: ExplosiveBarrelKind = idx % 3 === 1 ? 'emp' : idx % 3 === 2 ? 'cryo' : 'fuel';
    const bg = new THREE.Group();
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.48, 1.2, 12),
      kind === 'emp' ? empMat : kind === 'cryo' ? cryoMat : barrelMat,
    );
    cyl.position.y = 0.6;
    cyl.castShadow = true;
    bg.add(cyl);
    bg.position.set(bx, 0, bz);
    group.add(bg);
    barrels.push({
      id: idx + 1,
      kind,
      x: bx,
      z: bz,
      r: 0.65,
      hp: 30,
      maxHp: 30,
      alive: true,
      respawnTimer: 0,
      mesh: bg,
    });
  });

  return {
    mapId,
    group,
    obstacles,
    grassZones,
    barrels,
    blinkers,
    lampPools,
    lampBulbs,
    buildingOccluders,
    traps,
    subwayTrain,
  };
}

export type DefenseTower3D = {
  root: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
};

/** Central 3D Extraction Relay Tower for Defense / Evacuation Mode! */
export function buildDefenseTower3D(): DefenseTower3D {
  const root = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.78, roughness: 0.25 });
  const plateMat = new THREE.MeshStandardMaterial({ color: '#0284C7', metalness: 0.65, roughness: 0.3 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: '#7DD3FC',
    emissive: '#38BDF8',
    emissiveIntensity: 2.2,
    roughness: 0.12,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.2, 1.0, 8), baseMat);
  plinth.position.y = 0.5;
  plinth.castShadow = true;
  root.add(plinth);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 4.2, 8), plateMat);
  mast.position.y = 2.8;
  mast.castShadow = true;
  root.add(mast);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), coreMat);
  core.position.y = 5.4;
  root.add(core);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 3.65, 36),
    new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  root.add(ring);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.9, 26, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  beam.position.y = 13;
  root.add(beam);

  root.visible = false;
  return { root, core, ring, beam };
}

export type StagePortal3D = {
  root: THREE.Group;
  vortex: THREE.Mesh;
  outerRing: THREE.Mesh;
  groundZone: THREE.Mesh;
  beam: THREE.Mesh;
};

/**
 * Soul Knight–inspired glowing 3D Intermission Warp Portal that activates in the
 * central plaza when a Stage floor is cleared (supports Solo & Co-op squad entry!).
 */
export function buildStagePortal3D(): StagePortal3D {
  const root = new THREE.Group();

  // Wide interactive ground entry circle (radius ~3.4m)
  const groundZone = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 3.45, 36),
    new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  groundZone.rotation.x = -Math.PI / 2;
  groundZone.position.y = 0.08;
  root.add(groundZone);

  const floorGlow = new THREE.Mesh(
    new THREE.CircleGeometry(2.8, 32),
    new THREE.MeshBasicMaterial({
      color: '#6366F1',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = 0.06;
  root.add(floorGlow);

  // Heavy metallic Stargate pedestal + standing arch ring
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.72, roughness: 0.34 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 0.32, 16), stoneMat);
  base.position.y = 0.16;
  base.receiveShadow = true;
  root.add(base);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.18, 12, 28),
    new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      metalness: 0.65,
      roughness: 0.2,
      emissive: '#38BDF8',
      emissiveIntensity: 1.5,
    }),
  );
  outerRing.position.y = 2.15;
  root.add(outerRing);

  // Swirling violet-cyan warp disc inside the ring
  const vortex = new THREE.Mesh(
    new THREE.CircleGeometry(1.6, 24),
    new THREE.MeshBasicMaterial({
      color: '#818CF8',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  vortex.position.y = 2.15;
  root.add(vortex);

  // Tall translucent sky-beacon pillar visible across the entire 3D arena
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.55, 22, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  beam.position.y = 11;
  root.add(beam);

  root.visible = false;
  return { root, vortex, outerRing, groundZone, beam };
}

export type StageBiomeSets3D = {
  root: THREE.Group;
  ch1Neon: THREE.Group;
  ch2Forge: THREE.Group;
  ch3Cryo: THREE.Group;
  animatedParts: THREE.Object3D[];
};

/**
 * Distinct 3D Architectural Biome Overlays for the 3 Stage Mode Chapters so every chapter
 * physically transforms the arena (NOT just lighting/fog!):
 * - Ch1 (Neon Ruins): Glowing cyber holo-pylons & neon street beacons
 * - Ch2 (Crimson Forge): Molten lava fissures, magma pools & towering volcanic obsidian spires
 * - Ch3 (Cryo Citadel): Shimmering glacial ice sheets, towering faceted ice crystal clusters & frost runes
 */
export function buildStageBiomeSets3D(): StageBiomeSets3D {
  const root = new THREE.Group();
  const animatedParts: THREE.Object3D[] = [];

  // CHAPTER 1: NEON RUINS — Glowing holographic cyber street pylons & neon lane strips
  const ch1Neon = new THREE.Group();
  const neonCyanMat = new THREE.MeshBasicMaterial({
    color: '#38BDF8',
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const neonPinkMat = new THREE.MeshBasicMaterial({
    color: '#F472B6',
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pylonBaseMat = new THREE.MeshStandardMaterial({ color: '#0F172A', metalness: 0.8, roughness: 0.25 });
  const ch1Spots: [number, number][] = [
    [-11, -11],
    [11, -11],
    [-11, 11],
    [11, 11],
    [-26, -12],
    [26, 12],
    [-12, 26],
    [12, -26],
  ];
  ch1Spots.forEach(([x, z], i) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.6, 0.9), pylonBaseMat);
    base.position.y = 1.8;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.4, 0.18), i % 2 === 0 ? neonCyanMat : neonPinkMat);
    strip.position.y = 2.0;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.05, 6, 16), i % 2 === 0 ? neonCyanMat : neonPinkMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 3.8;
    g.add(base, strip, ring);
    g.position.set(x, 0, z);
    ch1Neon.add(g);
    animatedParts.push(ring);
  });
  ch1Neon.visible = false;
  root.add(ch1Neon);

  // CHAPTER 2: CRIMSON FORGE — Molten lava cracks, magma pools & volcanic obsidian smelter spires!
  const ch2Forge = new THREE.Group();
  const lavaPoolMat = new THREE.MeshBasicMaterial({
    color: '#F97316',
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lavaCoreMat = new THREE.MeshBasicMaterial({
    color: '#FEF08A',
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: '#1C1917',
    roughness: 0.78,
    metalness: 0.35,
    emissive: '#7C2D12',
    emissiveIntensity: 0.45,
  });
  // Glowing lava ground fissures running along avenues
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const fissure = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 18), lavaPoolMat);
    fissure.rotation.x = -Math.PI / 2;
    fissure.rotation.z = a;
    fissure.position.set(Math.cos(a) * 18, 0.06, Math.sin(a) * 18);
    ch2Forge.add(fissure);
    const core = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 16), lavaCoreMat);
    core.rotation.x = -Math.PI / 2;
    core.rotation.z = a;
    core.position.set(Math.cos(a) * 18, 0.07, Math.sin(a) * 18);
    ch2Forge.add(core);
  }
  // 8 Towering Volcanic Obsidian Spires with glowing magma vents!
  const spireSpots: [number, number][] = [
    [-14, -14],
    [14, -14],
    [-14, 14],
    [14, 14],
    [-30, 0],
    [30, 0],
    [0, -30],
    [0, 30],
  ];
  spireSpots.forEach(([x, z], idx) => {
    const sg = new THREE.Group();
    const h = 4.6 + (idx % 3) * 1.4;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.45, h, 6), obsidianMat);
    spire.position.y = h / 2;
    spire.castShadow = true;
    const vent = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.14, 6, 14), lavaPoolMat);
    vent.rotation.x = Math.PI / 2;
    vent.position.y = 0.2;
    const embers = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), lavaCoreMat);
    embers.position.y = h + 0.55;
    sg.add(spire, vent, embers);
    sg.position.set(x, 0, z);
    ch2Forge.add(sg);
    animatedParts.push(embers);
  });
  ch2Forge.visible = false;
  root.add(ch2Forge);

  // CHAPTER 3: CRYO CITADEL — Glacial ice floor sheets, towering ice crystals & runic frost circles!
  const ch3Cryo = new THREE.Group();
  const iceSheetMat = new THREE.MeshBasicMaterial({
    color: '#38BDF8',
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const iceCrystalMat = new THREE.MeshStandardMaterial({
    color: '#7DD3FC',
    roughness: 0.12,
    metalness: 0.35,
    emissive: '#38BDF8',
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0.86,
  });
  const frostRuneMat = new THREE.MeshBasicMaterial({
    color: '#A5F3FC',
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  // Shimmering glacial ice floor patches
  const iceFloor = new THREE.Mesh(new THREE.CircleGeometry(36, 36), iceSheetMat);
  iceFloor.rotation.x = -Math.PI / 2;
  iceFloor.position.y = 0.045;
  ch3Cryo.add(iceFloor);
  // 10 Towering Faceted Ice Crystal Clusters + Glowing Frost Rune Rings!
  const cryoSpots: [number, number][] = [
    [-13, -13],
    [13, -13],
    [-13, 13],
    [13, 13],
    [-28, -9],
    [28, 9],
    [-9, 28],
    [9, -28],
    [-24, 24],
    [24, -24],
  ];
  cryoSpots.forEach(([x, z], idx) => {
    const cg = new THREE.Group();
    for (let k = 0; k < 3; k += 1) {
      const h = (k === 0 ? 4.4 : 2.6) + (idx % 2) * 0.8;
      const crystal = new THREE.Mesh(new THREE.ConeGeometry(k === 0 ? 0.72 : 0.48, h, 5), iceCrystalMat);
      crystal.position.set(k === 0 ? 0 : (k === 1 ? 0.68 : -0.62), h / 2, k === 0 ? 0 : (k === 1 ? 0.45 : -0.35));
      crystal.rotation.z = k === 0 ? 0 : (k === 1 ? -0.28 : 0.25);
      cg.add(crystal);
    }
    const rune = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.65, 6), frostRuneMat);
    rune.rotation.x = -Math.PI / 2;
    rune.position.y = 0.07;
    cg.add(rune);
    cg.position.set(x, 0, z);
    ch3Cryo.add(cg);
    animatedParts.push(rune);
  });
  ch3Cryo.visible = false;
  root.add(ch3Cryo);

  return { root, ch1Neon, ch2Forge, ch3Cryo, animatedParts };
}

export type StageShrine3D = {
  root: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
};

/** Soul Knight–style glowing 3D Tactical Encounter Altar / Mystery Merchant pedestal! */
export function buildStageShrine3D(): StageShrine3D {
  const root = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.7, roughness: 0.3 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    emissive: '#D97706',
    emissiveIntensity: 0.85,
    metalness: 0.8,
    roughness: 0.2,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: '#FDE047',
    emissive: '#A855F7',
    emissiveIntensity: 1.9,
    roughness: 0.14,
    metalness: 0.3,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#FACC15',
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.35, 0.75, 8), baseMat);
  plinth.position.y = 0.38;
  plinth.castShadow = true;
  root.add(plinth);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 24), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.76;
  root.add(collar);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crystalMat);
  crystal.position.y = 1.95;
  root.add(crystal);

  const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.95, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  root.add(ring);

  root.visible = false;
  return { root, crystal, ring };
}
