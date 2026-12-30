import * as THREE from 'three';

import {
  getAsphaltBumpTexture,
  getAsphaltTexture,
  getBarkTexture,
  getBarrelTexture,
  getContactShadowTexture,
  getCrateTexture,
  getGlowTexture,
  getHazardTexture,
  getSandbagTexture,
  getSidewalkTexture,
} from './TextureFactory';

export type StaticObstacle = {
  x: number;
  z: number;
  hx: number;
  hz: number;
};

export type ExplosiveBarrel3D = {
  id: number;
  x: number;
  z: number;
  r: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  mesh: THREE.Group;
};

export type CityArena3D = {
  group: THREE.Group;
  obstacles: StaticObstacle[];
  barrels: ExplosiveBarrel3D[];
  blinkers: THREE.Mesh[];
  lampPools: THREE.MeshBasicMaterial[];
  lampBulbs: THREE.MeshBasicMaterial[];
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

function buildStreetlamp(): { group: THREE.Group; poolMat: THREE.MeshBasicMaterial; bulbMat: THREE.MeshBasicMaterial } {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.85 });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.78, roughness: 0.34 });

  // Pedestal base
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.55, 8), concreteMat);
  ped.position.y = 0.275;
  ped.castShadow = true;
  g.add(ped);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.2, 8), poleMat);
  pole.position.y = 3.0;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 1.45), poleMat);
  arm.position.set(0, 5.55, 0.62);
  arm.rotation.x = -0.08;
  g.add(arm);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.44), poleMat);
  hood.position.set(0, 5.6, 1.24);
  g.add(hood);

  const bulbMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.34), bulbMat);
  bulb.position.set(0, 5.52, 1.24);
  g.add(bulb);

  const poolMat = new THREE.MeshBasicMaterial({
    map: getGlowTexture('#F59E0B'),
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.032, 1.24);
  g.add(pool);

  return { group: g, poolMat, bulbMat };
}

/**
 * Builds the 88x88 Plague-Zero style 3D apocalyptic city crossroad arena with
 * sun-weathered textured asphalt, crosswalks, raised sidewalk corners, detailed abandoned cars,
 * 16 withered 3D dead trees, sandbag bunkers, supply crates, traffic cones & shootable fuel barrels!
 */
export function buildCityArena3D(arenaHalf: number): CityArena3D {
  const group = new THREE.Group();
  const obstacles: StaticObstacle[] = [];
  const barrels: ExplosiveBarrel3D[] = [];
  const blinkers: THREE.Mesh[] = [];
  const lampPools: THREE.MeshBasicMaterial[] = [];
  const lampBulbs: THREE.MeshBasicMaterial[] = [];
  const size = arenaHalf * 2;

  // 1. Textured Sun-Weathered Urban Asphalt Ground with subtle Bump Relief!
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(size + 36, size + 36),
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

  // 2. Raised Concrete Sidewalk Corner Plazas in the 4 Outer Quadrants (natural urban depth!)
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: getSidewalkTexture(), roughness: 0.86, metalness: 0.04 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(28, 0.14, 28), sidewalkMat);
      pad.position.set(sx * 26, 0.07, sz * 26);
      pad.receiveShadow = true;
      group.add(pad);
    }
  }

  // 3. Road Markings (Double Yellow Centerlines + White Zebra Crosswalks)
  const yellowMat = new THREE.MeshBasicMaterial({ color: '#EAB308', transparent: true, opacity: 0.78 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: '#E2E8F0', transparent: true, opacity: 0.68 });

  for (const offset of [-0.28, 0.28]) {
    for (const segZ of [-24, 24]) {
      const lineNS = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 33), yellowMat);
      lineNS.rotation.x = -Math.PI / 2;
      lineNS.position.set(offset, 0.02, segZ);
      group.add(lineNS);
    }
    for (const segX of [-24, 24]) {
      const lineEW = new THREE.Mesh(new THREE.PlaneGeometry(33, 0.18), yellowMat);
      lineEW.rotation.x = -Math.PI / 2;
      lineEW.position.set(segX, 0.02, offset);
      group.add(lineEW);
    }
  }

  for (let i = -3; i <= 3; i += 1) {
    for (const cz of [-7.8, 7.8]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 2.5), whiteMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(i * 1.65, 0.024, cz);
      group.add(strip);
    }
    for (const cx of [-7.8, 7.8]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.78), whiteMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(cx, 0.024, i * 1.65);
      group.add(strip);
    }
  }

  // 4. Perimeter Concrete Hazard Walls
  const hazardMat = new THREE.MeshStandardMaterial({ map: getHazardTexture(), roughness: 0.76 });
  const wallH = 1.75;
  const wallT = 1.25;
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

  // 5. High-Detail 3D Abandoned Vehicles
  const carSpots: { x: number; z: number; rotY: number; color: string; police?: boolean }[] = [
    { x: -14.5, z: -12.5, rotY: 0.28, color: '#F1F5F9', police: true },
    { x: 16, z: -15.5, rotY: -0.5, color: '#DC2626' },
    { x: -17.5, z: 15.5, rotY: 1.35, color: '#EAB308' },
    { x: 15, z: 14, rotY: -1.25, color: '#0284C7' },
    { x: -30, z: -2, rotY: 0.1, color: '#64748B' },
    { x: 30, z: 4, rotY: Math.PI - 0.15, color: '#F1F5F9', police: true },
    { x: 3, z: -30, rotY: Math.PI / 2 + 0.12, color: '#B45309' },
    { x: -5, z: 31, rotY: Math.PI / 2 - 0.18, color: '#0F766E' },
  ];
  for (const spot of carSpots) {
    const built = buildAbandonedCar3D(spot.color, spot.police);
    built.group.position.set(spot.x, 0, spot.z);
    built.group.rotation.y = spot.rotY;
    group.add(built.group);
    blinkers.push(...built.blinkers);
    const swap = Math.abs(Math.sin(spot.rotY)) > 0.7;
    obstacles.push({ x: spot.x, z: spot.z, hx: swap ? 2.15 : 1.15, hz: swap ? 1.15 : 2.15 });
  }

  // 6. 20 Sculpted 3D Withered Dead Trees (枯树) framing both central sidewalk corners & outer wasteland!
  const treeSpots: [number, number, number][] = [
    [-11.2, -15.2, 1.05],
    [13.4, -11.6, 1.08],
    [-15.0, 11.2, 1.02],
    [13.8, 10.6, 1.1],
    [-12.5, -18.5, 1.1],
    [13.5, -21, 1.0],
    [-21, -13, 1.15],
    [22.5, -12, 0.95],
    [-13.5, 20.5, 1.08],
    [13, 21.5, 1.12],
    [-22.5, 13, 0.92],
    [23, 13.5, 1.05],
    [-33, -24, 1.25],
    [33, -25, 1.18],
    [-34, 24, 1.2],
    [34, 26, 1.15],
    [-26, -34, 1.1],
    [26, -33, 1.22],
    [-27, 34, 1.06],
    [25, 34, 1.16],
  ];
  treeSpots.forEach(([tx, tz, sc], idx) => {
    const tree = buildDeadTree3D(idx + 11);
    tree.position.set(tx, 0.12, tz);
    tree.scale.setScalar(sc);
    group.add(tree);
    obstacles.push({ x: tx, z: tz, hx: 0.45 * sc, hz: 0.45 * sc });
  });

  // 7. Streetlamps lining the main intersection
  const lampSpots: [number, number, number][] = [
    [-10, -10, Math.PI * 0.25],
    [10, -10, -Math.PI * 0.25],
    [-10, 10, Math.PI * 0.75],
    [10, 10, -Math.PI * 0.75],
    [-25, -10, 0],
    [25, -10, 0],
    [-25, 10, Math.PI],
    [25, 10, Math.PI],
  ];
  for (const [lx, lz, rot] of lampSpots) {
    const lamp = buildStreetlamp();
    lamp.group.position.set(lx, 0, lz);
    lamp.group.rotation.y = rot;
    group.add(lamp.group);
    lampPools.push(lamp.poolMat);
    lampBulbs.push(lamp.bulbMat);
    obstacles.push({ x: lx, z: lz, hx: 0.35, hz: 0.35 });
  }

  // 8. Stacked Military Supply Crates, Sandbag Bunkers, Hazard Barriers & Traffic Cones
  const crateMat = new THREE.MeshStandardMaterial({ map: getCrateTexture(), roughness: 0.78 });
  const crateSpots: [number, number, number, boolean][] = [
    [-11, 2.8, 1.45, true],
    [12, -3.5, 1.45, true],
    [-22, -22, 1.65, false],
    [23, 22, 1.65, true],
    [-24, 26, 1.5, false],
    [26, -24, 1.5, false],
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
    obstacles.push({ x: cx, z: cz, hx: sz / 2, hz: sz / 2 });
  }

  // Sandbag Bunkers
  const sandSpots: [number, number, number][] = [
    [-14.5, 7.6, 0.1],
    [14.5, -7.6, -0.1],
    [-7.6, -17.5, Math.PI / 2],
    [7.6, 17.5, Math.PI / 2],
  ];
  for (const [sx, sz, rot] of sandSpots) {
    const bunker = buildSandbagWall3D();
    bunker.position.set(sx, 0, sz);
    bunker.rotation.y = rot;
    group.add(bunker);
    const swap = Math.abs(Math.sin(rot)) > 0.7;
    obstacles.push({ x: sx, z: sz, hx: swap ? 0.38 : 1.65, hz: swap ? 1.65 : 0.38 });
  }

  // Traffic Cones for street storytelling (non-blocking visual polish)
  const coneSpots: [number, number][] = [
    [-8.5, -4.2],
    [-8.5, -2.6],
    [8.6, 3.8],
    [8.6, 5.2],
    [-4.2, 9.2],
    [4.4, -9.2],
  ];
  for (const [kx, kz] of coneSpots) {
    const cone = buildTrafficCone3D();
    cone.position.set(kx, 0, kz);
    group.add(cone);
  }

  // 9. Interactive Shootable Explosive Red Fuel Barrels!
  const barrelMat = new THREE.MeshStandardMaterial({ map: getBarrelTexture(), roughness: 0.38, metalness: 0.5 });
  const barrelCapMat = new THREE.MeshStandardMaterial({ color: '#991B1B', metalness: 0.6, roughness: 0.35 });
  const barrelSpots: [number, number][] = [
    [-8, -14],
    [10, -11],
    [-12, 12],
    [11, 10],
    [-22, 0],
    [22, 0],
    [0, -21],
    [0, 21],
    [-27, -18],
    [27, 19],
  ];
  barrelSpots.forEach(([bx, bz], idx) => {
    const bg = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.38, 16), [barrelMat, barrelCapMat, barrelCapMat]);
    cyl.position.y = 0.69;
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    bg.add(cyl);
    bg.position.set(bx, 0, bz);
    group.add(bg);
    barrels.push({
      id: idx + 1,
      x: bx,
      z: bz,
      r: 0.62,
      hp: 30,
      maxHp: 30,
      alive: true,
      respawnTimer: 0,
      mesh: bg,
    });
  });

  return { group, obstacles, barrels, blinkers, lampPools, lampBulbs };
}
