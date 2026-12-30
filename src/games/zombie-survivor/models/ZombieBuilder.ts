import * as THREE from 'three';

import { getContactShadowTexture, getZombieFaceTexture } from './TextureFactory';

export type ZombieKind = 'walker' | 'runner' | 'brute' | 'bloater' | 'boss';

export type ZombieRig3D = {
  root: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  flashMaterials: THREE.MeshStandardMaterial[];
  pustules?: THREE.Mesh[];
  telegraphRing?: THREE.Mesh;
};

// Shared cached geometries for smooth 100+ zombie horde framerate
const geoBoxLeg = new THREE.BoxGeometry(0.22, 0.44, 0.22);
const geoBoxTorso = new THREE.BoxGeometry(0.66, 0.68, 0.4);
const geoBoxHead = new THREE.BoxGeometry(0.52, 0.5, 0.5);
const geoBoxArm = new THREE.BoxGeometry(0.18, 0.54, 0.18);

/**
 * Builds articulated stylized low-poly 3D Zombies & Giant Boss with painted expressive faces.
 */
export function buildZombie3D(kind: ZombieKind): ZombieRig3D {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.4),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
  );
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
  const sc = scaleMap[kind];
  root.scale.setScalar(sc);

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
  const coatMat = new THREE.MeshStandardMaterial({ color: coatMap[kind], roughness: 0.75, metalness: kind === 'boss' || kind === 'brute' ? 0.35 : 0.05 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsMap[kind], roughness: 0.8 });
  const faceMat = new THREE.MeshStandardMaterial({
    map: getZombieFaceTexture(kind),
    roughness: 0.65,
  });
  const flashMaterials = [skinMat, coatMat, faceMat];

  // Legs
  const makeLeg = (xSign: number) => {
    const g = new THREE.Group();
    g.position.set(xSign * 0.19, 0.46, 0);
    const m = new THREE.Mesh(geoBoxLeg, pantsMat);
    m.position.y = -0.22;
    m.castShadow = true;
    g.add(m);
    return g;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  // Torso (Bloater gets wide bulbous torso!)
  const torso = new THREE.Mesh(geoBoxTorso, coatMat);
  torso.position.y = 0.82;
  if (kind === 'bloater') torso.scale.set(1.38, 1.05, 1.35);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Head with painted face strictly on +Z front side
  const headMats = [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat];
  const head = new THREE.Mesh(geoBoxHead, headMats);
  head.position.set(0, 1.42, kind === 'runner' ? 0.1 : 0);
  head.castShadow = true;
  body.add(head);

  // Outstretched grabbing zombie arms (+Z forward)
  const makeArm = (xSign: number) => {
    const g = new THREE.Group();
    g.position.set(xSign * (kind === 'bloater' ? 0.56 : 0.44), 1.06, 0.05);
    const m = new THREE.Mesh(geoBoxArm, skinMat);
    m.position.set(0, 0, 0.24);
    m.rotation.x = Math.PI / 2;
    m.castShadow = true;
    g.add(m);
    return g;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  // Archetype-specific 3D accessories!
  let pustules: THREE.Mesh[] | undefined;
  let telegraphRing: THREE.Mesh | undefined;

  if (kind === 'brute') {
    // Heavy metallic shoulder pads
    const armorMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.72, roughness: 0.35 });
    for (const sx of [-0.46, 0.46]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.38), armorMat);
      pad.position.set(sx, 1.12, 0);
      pad.castShadow = true;
      body.add(pad);
    }
  } else if (kind === 'bloater') {
    // Glowing pulsating toxic-lime pustules!
    pustules = [];
    const pusMat = new THREE.MeshStandardMaterial({
      color: '#BEF264',
      emissive: '#84CC16',
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });
    const locs: [number, number, number, number][] = [
      [-0.32, 0.9, 0.26, 0.17],
      [0.3, 0.76, 0.28, 0.15],
      [0.05, 1.02, -0.28, 0.19],
      [-0.28, 0.7, -0.24, 0.14],
      [0.34, 1.02, 0.08, 0.13],
    ];
    for (const [px, py, pz, pr] of locs) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(pr, 8, 8), pusMat);
      sp.position.set(px, py, pz);
      body.add(sp);
      pustules.push(sp);
    }
  } else if (kind === 'boss') {
    // Giant Horned Juggernaut Boss with volcanic spikes & giant cleaver!
    const hornMat = new THREE.MeshStandardMaterial({
      color: '#F59E0B',
      emissive: '#D97706',
      emissiveIntensity: 0.85,
      metalness: 0.5,
      roughness: 0.3,
    });
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44, 7), hornMat);
      horn.position.set(sx * 0.26, 1.78, 0.02);
      horn.rotation.z = -sx * 0.42;
      horn.castShadow = true;
      body.add(horn);

      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.4), new THREE.MeshStandardMaterial({ color: '#7F1D1D', metalness: 0.65, roughness: 0.35 }));
      pauldron.position.set(sx * 0.5, 1.12, 0);
      body.add(pauldron);
    }

    // Giant Meat Cleaver in right hand
    const cleaver = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.36, 0.85),
      new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.9, roughness: 0.2 }),
    );
    cleaver.position.set(0, 0.06, 0.72);
    rightArm.add(cleaver);

    // Ground danger telegraph ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 1.65, 28),
      new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    ring.visible = false;
    root.add(ring);
    telegraphRing = ring;
  }

  return {
    root,
    body,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    flashMaterials,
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
  // Physical impact recoil tilt & squash-stretch jolt when hit!
  rig.body.rotation.x = -sq * 0.36;
  rig.body.scale.set(1 + sq * 0.18, 1 - sq * 0.16, 1 + sq * 0.18);

  // Shuffling zombie arm reach bob
  rig.leftArm.rotation.x = Math.sin(opts.walkPhase + 0.5) * 0.18 - sq * 0.35;
  rig.rightArm.rotation.x = -Math.sin(opts.walkPhase + 0.5) * 0.18 - sq * 0.35;

  // Hit white-hot flash!
  for (const m of rig.flashMaterials) {
    if (opts.hitFlash > 0) {
      m.emissive.set('#FFE4E6');
      m.emissiveIntensity = 1.65;
    } else if (m.emissiveIntensity > 0) {
      m.emissive.set('#000000');
      m.emissiveIntensity = 0;
    }
  }

  if (rig.pustules) {
    const p = 1 + Math.sin(opts.time * 8) * 0.16;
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
