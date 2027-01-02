import * as THREE from 'three';

import { WEAPON_MAP, WEAPON_SKIN_MAP, type WeaponId, type WeaponSkinId } from '../data/config';
import {
  getGlowTexture,
  getGunMetalTexture,
  getHazardTexture,
  getSawbladeTexture,
  getWoodGrainTexture,
} from './TextureFactory';

export type Weapon3DModel = {
  group: THREE.Group;
  muzzle: THREE.Object3D;
  spinner?: THREE.Object3D;
  muzzleFlash: THREE.Group;
};

function makeMat(
  color: string,
  opts: {
    metal?: number;
    rough?: number;
    emissive?: string;
    emissiveIntensity?: number;
    map?: THREE.Texture;
  } = {},
) {
  return new THREE.MeshStandardMaterial({
    color: opts.map ? '#FFFFFF' : color,
    map: opts.map ?? null,
    metalness: opts.metal ?? 0.55,
    roughness: opts.rough ?? 0.36,
    ...(opts.emissive ? { emissive: opts.emissive, emissiveIntensity: opts.emissiveIntensity ?? 1.5 } : {}),
  });
}

/**
 * Builds detailed multi-part textured 3D firearms oriented along +Z (forward).
 */
export function buildWeapon3D(
  weaponId: WeaponId,
  masterwork = false,
  skin: WeaponSkinId = 'default',
): Weapon3DModel {
  const spec = WEAPON_MAP[weaponId];
  const skinSpec = skin !== 'default' ? WEAPON_SKIN_MAP[skin] : null;
  const group = new THREE.Group();

  const gunMetalTex = getGunMetalTexture();
  const darkMetal = makeMat(
    skinSpec ? skinSpec.bodyHex : masterwork ? '#292214' : '#1E293B',
    { metal: 0.85, rough: 0.25 },
  );
  const brushedSteel = skinSpec
    ? makeMat(skinSpec.metalHex, { metal: 0.9, rough: 0.2, emissive: skinSpec.emissive, emissiveIntensity: 0.36 })
    : masterwork
      ? makeMat('#F5C451', { metal: 0.94, rough: 0.18, emissive: '#D97706', emissiveIntensity: 0.28 })
      : makeMat('#FFFFFF', { map: gunMetalTex, metal: 0.85, rough: 0.3 });
  const brightSteel = makeMat(
    skinSpec ? skinSpec.metalHex : masterwork ? '#FDE68A' : '#94A3B8',
    { metal: 0.94, rough: 0.18 },
  );
  const bodyMat = makeMat(
    skinSpec ? skinSpec.bodyHex : masterwork ? '#D97706' : spec.bodyColor,
    {
      metal: skinSpec || masterwork ? 0.88 : 0.62,
      rough: skinSpec || masterwork ? 0.22 : 0.36,
      ...(skinSpec
        ? { emissive: skinSpec.emissive, emissiveIntensity: 0.32 }
        : masterwork
          ? { emissive: '#F59E0B', emissiveIntensity: 0.22 }
          : {}),
    },
  );
  const accentGlow = makeMat(
    skinSpec ? skinSpec.color : masterwork ? '#FEF08A' : spec.accentColor,
    {
      metal: 0.2,
      rough: 0.22,
      emissive: skinSpec ? skinSpec.emissive : masterwork ? '#FACC15' : spec.accentColor,
      emissiveIntensity: skinSpec ? 2.4 : masterwork ? 2.2 : 1.8,
    },
  );

  let spinner: THREE.Object3D | undefined;
  let muzzleZ = 1.1;

  if (weaponId === 'rifle') {
    // Detailed M4 Tactical Carbine
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.21, 0.66), brushedSteel);
    receiver.position.set(0, 0.01, 0.24);
    receiver.castShadow = true;
    group.add(receiver);

    // Side brass ejection port + trigger guard
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.06, 0.14), brightSteel);
    port.position.set(0.082, 0.05, 0.28);
    group.add(port);

    // Collapsible tactical stock + rubber buttpad
    const bufferTube = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 8), darkMetal);
    bufferTube.rotation.x = Math.PI / 2;
    bufferTube.position.set(0, 0.03, -0.18);
    group.add(bufferTube);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.26), darkMetal);
    stock.position.set(0, -0.02, -0.25);
    group.add(stock);

    // Curved ribbed magazine + angled foregrip
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.3, 0.14), darkMetal);
    mag.position.set(0, -0.21, 0.3);
    mag.rotation.x = 0.22;
    group.add(mag);

    const foregrip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 8), darkMetal);
    foregrip.position.set(0, -0.15, 0.72);
    group.add(foregrip);

    // Vented rail handguard + barrel + suppressor muzzle brake
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.44), darkMetal);
    handguard.position.set(0, 0.015, 0.76);
    handguard.castShadow = true;
    group.add(handguard);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.46, 10), brightSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.025, 1.06);
    group.add(barrel);

    const brake = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.14, 8), darkMetal);
    brake.rotation.x = Math.PI / 2;
    brake.position.set(0, 0.025, 1.24);
    group.add(brake);

    // Top Picatinny rail + Holographic sight with glowing reticle + side laser box
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.78), darkMetal);
    rail.position.set(0, 0.125, 0.52);
    group.add(rail);

    const optic = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 0.2), darkMetal);
    optic.position.set(0, 0.18, 0.24);
    group.add(optic);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.025), accentGlow);
    lens.position.set(0, 0.18, 0.345);
    group.add(lens);

    const laserBox = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.16), darkMetal);
    laserBox.position.set(0.095, 0.02, 0.8);
    group.add(laserBox);
    const laserLens = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), makeMat('#EF4444', { emissive: '#EF4444', emissiveIntensity: 2 }));
    laserLens.position.set(0.095, 0.02, 0.885);
    group.add(laserLens);

    muzzleZ = 1.32;
  } else if (weaponId === 'shotgun') {
    // Detailed Walnut & Brass Double-Barrel Heavy Shotgun with side shell carrier!
    const woodMat = makeMat('#FFFFFF', { map: getWoodGrainTexture(), metal: 0.08, rough: 0.65 });
    const brassMat = makeMat('#D97706', { metal: 0.88, rough: 0.24 });
    const shellRed = makeMat('#DC2626', { metal: 0.2, rough: 0.45 });

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.23, 0.48), woodMat);
    stock.position.set(0, -0.05, -0.16);
    stock.rotation.x = 0.14;
    stock.castShadow = true;
    group.add(stock);

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.21, 0.4), brassMat);
    receiver.position.set(0, 0.01, 0.22);
    receiver.castShadow = true;
    group.add(receiver);

    // 4 visible red 12-gauge shells strapped to side carrier!
    for (let s = 0; s < 4; s += 1) {
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 6), shellRed);
      sh.position.set(0.125, 0.01, 0.1 + s * 0.068);
      group.add(sh);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 6), brassMat);
      cap.position.set(0.125, 0.065, 0.1 + s * 0.068);
      group.add(cap);
    }

    // Twin heavy parallel steel barrels + front brass bead sight
    for (const bx of [-0.058, 0.058]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.054, 0.84, 12), brushedSteel);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(bx, 0.045, 0.78);
      barrel.castShadow = true;
      group.add(barrel);
    }
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), brassMat);
    bead.position.set(0, 0.11, 1.15);
    group.add(bead);

    // Ribbed wooden pump forend
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.34), woodMat);
    pump.position.set(0, -0.05, 0.74);
    group.add(pump);

    muzzleZ = 1.24;
  } else if (weaponId === 'dual_smg') {
    // Sleek Compact Tactical Submachine Gun (dual-wielded on both hands in CharacterBuilder!)
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.16, 0.52), brushedSteel);
    body.position.set(0, 0.02, 0.2);
    body.castShadow = true;
    group.add(body);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.42), darkMetal);
    rail.position.set(0, 0.11, 0.22);
    group.add(rail);

    const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.28, 10), darkMetal);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.03, 0.58);
    group.add(suppressor);

    const extMag = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.34, 0.09), darkMetal);
    extMag.position.set(0, -0.17, 0.26);
    extMag.rotation.x = 0.16;
    group.add(extMag);

    const reflex = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.06), accentGlow);
    reflex.position.set(0, 0.15, 0.16);
    group.add(reflex);

    muzzleZ = 0.75;
  } else if (weaponId === 'flamethrower') {
    // Heavy Pressurized Industrial Flamethrower with red fuel tank & brass ignition nozzle
    const redTankMat = makeMat('#B91C1C', { metal: 0.5, rough: 0.35 });
    const nozzleBrass = makeMat('#D97706', { metal: 0.85, rough: 0.28 });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.56, 12), redTankMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, -0.08, 0.24);
    tank.castShadow = true;
    group.add(tank);

    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.88, 10), brushedSteel);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(0, 0.05, 0.48);
    pipe.castShadow = true;
    group.add(pipe);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.065, 0.22, 10), nozzleBrass);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 0.05, 0.98);
    group.add(nozzle);

    // Blue pilot flame tip
    const pilot = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.14, 7),
      makeMat('#38BDF8', { emissive: '#38BDF8', emissiveIntensity: 2.2 }),
    );
    pilot.rotation.x = Math.PI / 2;
    pilot.position.set(0, -0.03, 1.08);
    group.add(pilot);

    muzzleZ = 1.12;
  } else if (weaponId === 'minigun') {
    // Detailed 6-Barrel Rotary Minigun with brass ammo belt & glowing muzzle clamp!
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.58), brushedSteel);
    housing.position.set(0, 0, 0.18);
    housing.castShadow = true;
    group.add(housing);

    // Top chainsaw carry bar
    const barTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.055), darkMetal);
    barTop.position.set(0, 0.25, 0.18);
    group.add(barTop);
    for (const px of [-0.11, 0.11]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.05), darkMetal);
      post.position.set(px, 0.19, 0.18);
      group.add(post);
    }

    // Underslung crimson ammo drum + brass bullet feed chute
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.26, 16),
      makeMat('#DC2626', { metal: 0.48, rough: 0.35 }),
    );
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, -0.24, 0.24);
    group.add(drum);

    const chute = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.22, 0.18),
      makeMat('#F59E0B', { metal: 0.85, rough: 0.25 }),
    );
    chute.position.set(0.14, -0.12, 0.24);
    chute.rotation.z = -0.35;
    group.add(chute);

    // 6 real rotating barrels + 3 perforated clamp discs
    const spinGroup = new THREE.Group();
    spinGroup.position.set(0, 0, 0.47);
    const ringRadius = 0.1;
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI * 2 * i) / 6;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.94, 8), brightSteel);
      b.rotation.x = Math.PI / 2;
      b.position.set(Math.cos(a) * ringRadius, Math.sin(a) * ringRadius, 0.47);
      b.castShadow = true;
      spinGroup.add(b);
    }
    const clampMat = makeMat('#F59E0B', { metal: 0.78, rough: 0.3 });
    for (const cz of [0.24, 0.56, 0.84]) {
      const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.065, 14), clampMat);
      clamp.rotation.x = Math.PI / 2;
      clamp.position.set(0, 0, cz);
      spinGroup.add(clamp);
    }
    group.add(spinGroup);
    spinner = spinGroup;
    muzzleZ = 1.44;
  } else if (weaponId === 'railgun') {
    // Detailed Futuristic Twin-Rail Electromagnetic Sniper
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.42), darkMetal);
    stock.position.set(0, -0.02, -0.2);
    group.add(stock);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.24, 0.74), brushedSteel);
    chassis.position.set(0, 0, 0.24);
    chassis.castShadow = true;
    group.add(chassis);

    // Dual parallel magnetic accelerator rails
    for (const ry of [-0.068, 0.075]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.98), brightSteel);
      rail.position.set(0, ry, 1.0);
      rail.castShadow = true;
      group.add(rail);
    }

    // Glowing cyan plasma core spine + 4 capacitor fin rings
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 1.02), accentGlow);
    core.position.set(0, 0.005, 0.94);
    group.add(core);

    for (const cz of [0.66, 0.88, 1.1, 1.32]) {
      const coil = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.055), darkMetal);
      coil.position.set(0, 0.005, cz);
      group.add(coil);
    }

    // High-power sniper optic with glowing front lens
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.48, 12), darkMetal);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.2, 0.28);
    group.add(scope);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12), accentGlow);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.2, 0.525);
    group.add(lens);

    muzzleZ = 1.5;
  } else if (weaponId === 'plasma') {
    // Detailed Shoulder-Mounted Plasma Rocket Launcher
    const hazardMat = makeMat('#FFFFFF', { map: getHazardTexture(), metal: 0.45, rough: 0.45 });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 1.44, 14), bodyMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.05, 0.42);
    tube.castShadow = true;
    group.add(tube);

    const stripeBand = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.178, 0.24, 14), hazardMat);
    stripeBand.rotation.x = Math.PI / 2;
    stripeBand.position.set(0, 0.05, 0.78);
    group.add(stripeBand);

    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.26, 14), darkMetal);
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0, 0.05, -0.34);
    group.add(bell);

    const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.2, 0.16, 14), accentGlow);
    emitter.rotation.x = Math.PI / 2;
    emitter.position.set(0, 0.05, 1.15);
    group.add(emitter);

    // Side optical targeting pod & glowing plasma cell
    const sightPod = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.28), darkMetal);
    sightPod.position.set(-0.2, 0.1, 0.56);
    group.add(sightPod);
    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), accentGlow);
    pod.position.set(0.16, 0.08, 0.42);
    group.add(pod);

    muzzleZ = 1.28;
  } else if (weaponId === 'arc_chainsaw') {
    // Endgame Special: Tesla Arc Storm Cannon with twin copper coils & spinning plasma ring!
    const copperMat = makeMat('#D97706', { metal: 0.9, rough: 0.22 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.78), brushedSteel);
    chassis.position.set(0, 0.02, 0.28);
    chassis.castShadow = true;
    group.add(chassis);

    const coreRod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.04, 10), accentGlow);
    coreRod.rotation.x = Math.PI / 2;
    coreRod.position.set(0, 0.03, 0.88);
    group.add(coreRod);

    for (const cz of [0.68, 0.9, 1.12]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 16), copperMat);
      coil.position.set(0, 0.03, cz);
      group.add(coil);
    }

    const spinArc = new THREE.Group();
    spinArc.position.set(0, 0.03, 1.26);
    for (let i = 0; i < 3; i += 1) {
      const a = (Math.PI * 2 * i) / 3;
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.24), brightSteel);
      prong.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0);
      spinArc.add(prong);
    }
    const tipOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), accentGlow);
    tipOrb.position.set(0, 0, 0.08);
    spinArc.add(tipOrb);
    group.add(spinArc);
    spinner = spinArc;
    muzzleZ = 1.44;
  } else if (weaponId === 'swarm_missile') {
    // Endgame Special: 6-Cell Homing Swarm Missile Pod with crimson seeker warheads!
    const podBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.86), bodyMat);
    podBox.position.set(0, 0.08, 0.42);
    podBox.castShadow = true;
    group.add(podBox);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.33, 0.14), brushedSteel);
    frame.position.set(0, 0.08, 0.82);
    group.add(frame);

    const tipMat = makeMat('#FB7185', { metal: 0.35, rough: 0.25, emissive: '#F43F5E', emissiveIntensity: 1.9 });
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        const mx = (c - 1) * 0.11;
        const my = 0.02 + r * 0.12;
        const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.14, 8), tipMat);
        warhead.rotation.x = Math.PI / 2;
        warhead.position.set(mx, my, 0.91);
        group.add(warhead);
      }
    }

    // Top mini radar scanner
    const radar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.06, 0.06, 12), accentGlow);
    radar.position.set(0, 0.27, 0.35);
    group.add(radar);
    muzzleZ = 1.0;
  } else {
    // Endgame Ultimate: Dark-Matter Singularity Cannon with levitating gyroscopic void core!
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.72), darkMetal);
    receiver.position.set(0, 0.04, 0.24);
    receiver.castShadow = true;
    group.add(receiver);

    // Dual curved magnetic containment prongs
    for (const px of [-0.15, 0.15]) {
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.12, 0.86), brushedSteel);
      prong.position.set(px, 0.04, 0.82);
      prong.castShadow = true;
      group.add(prong);
    }

    // Spinning gravitational singularity orb & gyro ring
    const voidSpin = new THREE.Group();
    voidSpin.position.set(0, 0.04, 1.08);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 12, 10),
      makeMat('#090514', { metal: 0.95, rough: 0.08, emissive: '#7C3AED', emissiveIntensity: 1.6 }),
    );
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 8, 18), accentGlow);
    haloRing.rotation.x = Math.PI / 3;
    const haloRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.018, 8, 16),
      makeMat('#C084FC', { emissive: '#A855F7', emissiveIntensity: 2.0 }),
    );
    haloRing2.rotation.y = Math.PI / 3;
    voidSpin.add(core, haloRing, haloRing2);
    group.add(voidSpin);
    spinner = voidSpin;
    muzzleZ = 1.32;
  }

  if (masterwork) {
    const mwRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.02, 8, 16),
      makeMat('#FACC15', { metal: 0.95, rough: 0.12, emissive: '#F59E0B', emissiveIntensity: 1.8 }),
    );
    mwRing.position.set(0, weaponId === 'plasma' ? 0.05 : 0.03, muzzleZ - 0.18);
    group.add(mwRing);
  }

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, weaponId === 'plasma' ? 0.05 : 0.025, muzzleZ);
  group.add(muzzle);

  // Additive glowing 3D Muzzle Flash Starburst
  const muzzleFlash = new THREE.Group();
  muzzleFlash.position.copy(muzzle.position);
  const flashMat = new THREE.MeshBasicMaterial({
    color: spec.muzzleColor,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 6), flashMat);
  cone.rotation.x = Math.PI / 2;
  cone.position.z = 0.3;
  muzzleFlash.add(cone);

  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getGlowTexture(spec.color),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  glowSprite.scale.set(1.25, 1.25, 1);
  glowSprite.position.z = 0.12;
  muzzleFlash.add(glowSprite);
  muzzleFlash.visible = false;
  group.add(muzzleFlash);

  return { group, muzzle, spinner, muzzleFlash };
}

// Cached Extruded 16-Tooth Curved Sawblade Geometry!
let cachedSawToothGeo: THREE.ExtrudeGeometry | null = null;

function getSawToothGeometry(): THREE.ExtrudeGeometry {
  if (cachedSawToothGeo) return cachedSawToothGeo;
  const shape = new THREE.Shape();
  const teeth = 16;
  const innerR = 0.44;
  const outerR = 0.76;
  for (let i = 0; i < teeth; i += 1) {
    const a0 = (Math.PI * 2 * i) / teeth;
    const aTip = a0 + (Math.PI * 2) / (teeth * 2.6);
    const aBack = a0 + (Math.PI * 2) / (teeth * 1.15);
    const x0 = Math.cos(a0) * innerR;
    const y0 = Math.sin(a0) * innerR;
    const xTip = Math.cos(aTip) * outerR;
    const yTip = Math.sin(aTip) * outerR;
    const xBack = Math.cos(aBack) * innerR;
    const yBack = Math.sin(aBack) * innerR;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);
    shape.lineTo(xTip, yTip);
    shape.lineTo(xBack, yBack);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.03, 0);
  cachedSawToothGeo = geo;
  return geo;
}

/**
 * High-detail 16-tooth Curved Metallic Plasma Sawblade with central bolted hub,
 * glowing plasma cutting halo, and translucent spin-blur motion disc!
 */
export function buildSawblade3D(evolved = false): THREE.Group {
  const group = new THREE.Group();

  // Real 16-tooth curved metallic saw blade
  const teethMat = new THREE.MeshStandardMaterial({
    color: evolved ? '#FDA4AF' : '#CBD5E1',
    metalness: 0.92,
    roughness: 0.2,
    emissive: evolved ? '#E11D48' : '#F43F5E',
    emissiveIntensity: evolved ? 1.25 : 0.45,
  });
  const teethMesh = new THREE.Mesh(getSawToothGeometry(), teethMat);
  teethMesh.castShadow = true;
  group.add(teethMesh);

  // Textured inner brushed steel disc with cooling vents
  const innerDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.085, 20),
    new THREE.MeshStandardMaterial({
      map: getSawbladeTexture(),
      metalness: 0.82,
      roughness: 0.28,
    }),
  );
  group.add(innerDisc);

  // Central bolted crimson-and-gold axle hub
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.19, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.85, roughness: 0.3 }),
  );
  group.add(hub);
  const coreCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.19, 8),
    new THREE.MeshStandardMaterial({ color: '#FACC15', emissive: '#F59E0B', emissiveIntensity: 1.2, metalness: 0.8 }),
  );
  group.add(coreCap);

  // Additive glowing plasma edge blur ring
  const blurRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.88, 28),
    new THREE.MeshBasicMaterial({
      color: evolved ? '#F43F5E' : '#FB7185',
      transparent: true,
      opacity: evolved ? 0.62 : 0.42,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  blurRing.rotation.x = -Math.PI / 2;
  blurRing.position.y = 0.01;
  group.add(blurRing);

  if (evolved) group.scale.setScalar(1.38);
  return group;
}

/**
 * High-detail Quad-Rotor Armed Combat Drone with 4 spinning rotor discs,
 * glowing cyan targeting sensor, and dual underslung micro-barrels!
 */
export function buildCombatDrone3D(evolved = false): THREE.Group {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: evolved ? '#F59E0B' : '#FFFFFF',
    map: getGunMetalTexture(),
    metalness: 0.78,
    roughness: 0.3,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0F172A', metalness: 0.8, roughness: 0.35 });
  const glowMat = new THREE.MeshBasicMaterial({ color: evolved ? '#F97316' : '#22D3EE' });
  const rotorMat = new THREE.MeshBasicMaterial({
    color: evolved ? '#FDBA74' : '#67E8F9',
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Armored fuselage body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.5), hullMat);
  body.castShadow = true;
  group.add(body);

  // Glowing cyan sensor eye
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), glowMat);
  eye.position.set(0, -0.02, 0.25);
  group.add(eye);

  // Dual underslung micro-barrels
  for (const bx of [-0.12, 0.12]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 6), darkMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(bx, -0.14, 0.22);
    group.add(barrel);
  }

  // 4 Quad-Rotor Outrigger Arms + Spinning Translucent Rotor Discs
  for (const ax of [-1, 1]) {
    for (const az of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.06), darkMat);
      arm.position.set(ax * 0.28, 0.06, az * 0.26);
      arm.rotation.y = (ax * az > 0 ? -1 : 1) * (Math.PI / 4);
      group.add(arm);

      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.09, 8), darkMat);
      pod.position.set(ax * 0.4, 0.08, az * 0.36);
      group.add(pod);

      const rotor = new THREE.Mesh(new THREE.CircleGeometry(0.22, 14), rotorMat);
      rotor.rotation.x = -Math.PI / 2;
      rotor.position.set(ax * 0.4, 0.14, az * 0.36);
      group.add(rotor);
    }
  }

  return group;
}

/** Deployable 3D Twin-Barrel Auto Sentry Turret! */
export function buildTurret3D(): { root: THREE.Group; head: THREE.Group } {
  const root = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.75, roughness: 0.38 });
  const steelMat = new THREE.MeshStandardMaterial({ map: getGunMetalTexture(), metalness: 0.8, roughness: 0.32 });
  const accentMat = new THREE.MeshBasicMaterial({ color: '#22D3EE' });

  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.11), darkMat);
    leg.position.set(Math.cos(a) * 0.28, 0.24, Math.sin(a) * 0.28);
    leg.rotation.z = Math.cos(a) * 0.38;
    leg.rotation.x = -Math.sin(a) * 0.38;
    root.add(leg);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.35, 10), darkMat);
  hub.position.y = 0.42;
  root.add(hub);

  const head = new THREE.Group();
  head.position.y = 0.78;
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.58), steelMat);
  housing.castShadow = true;
  head.add(housing);

  const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.1), accentMat);
  sensor.position.set(0, 0.16, 0.24);
  head.add(sensor);

  for (const bx of [-0.12, 0.12]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.68, 8), darkMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(bx, 0, 0.54);
    head.add(barrel);
  }
  root.add(head);

  return { root, head };
}

/** 3D Military Tactical Supply Drop Crate with tall emerald signal beam & capture ring! */
export function buildSupplyDrop3D(): { root: THREE.Group; ring: THREE.Mesh; beam: THREE.Mesh } {
  const root = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({ color: '#3F6212', roughness: 0.62, metalness: 0.25 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#E5A93C', metalness: 0.7, roughness: 0.3 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.82, 0.88), crateMat);
  box.position.y = 0.42;
  box.castShadow = true;
  root.add(box);

  const band = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 0.92), trimMat);
  band.position.y = 0.54;
  root.add(band);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.55, 16, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#22C55E',
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 8.2;
  root.add(beam);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.95, 3.25, 36),
    new THREE.MeshBasicMaterial({
      color: '#22C55E',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.14;
  root.add(ring);

  return { root, ring, beam };
}
