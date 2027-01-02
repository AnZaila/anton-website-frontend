import * as THREE from 'three';

import { AURA_MAP, OUTFIT_MAP, type AuraId, type OutfitId, type WeaponId, type WeaponSkinId } from '../data/config';
import { getContactShadowTexture, getOutfitTorsoTexture } from './TextureFactory';
import { buildWeapon3D, type Weapon3DModel } from './WeaponBuilder';

export type SurvivorRig3D = {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  weaponMount: THREE.Group;
  weaponModel: Weapon3DModel;
  offhandMount?: THREE.Group;
  offhandModel?: Weapon3DModel;
  shieldDome: THREE.Mesh;
  auraId: AuraId;
  auraOuter?: THREE.Object3D;
  auraInner?: THREE.Object3D;
  auraElements?: THREE.Object3D[];
  scarfTail?: THREE.Object3D;
  jetFlames: THREE.Mesh[];
  hurtMeshes: THREE.Mesh[];
};

function mat(color: string, opts: { rough?: number; metal?: number; emissive?: string; emissiveIntensity?: number; map?: THREE.Texture } = {}) {
  return new THREE.MeshStandardMaterial({
    color: opts.map ? '#FFFFFF' : color,
    map: opts.map ?? null,
    roughness: opts.rough ?? 0.55,
    metalness: opts.metal ?? 0.15,
    ...(opts.emissive ? { emissive: opts.emissive, emissiveIntensity: opts.emissiveIntensity ?? 1.4 } : {}),
  });
}

/**
 * Builds an articulated stylized low-poly 3D Survivor rig (~1.85 units tall)
 * inspired by Plague Zero / Archero 3D with full outfit headgear, armor, and live weapon mount.
 */
export function buildSurvivor3D(
  outfitId: OutfitId,
  weaponId: WeaponId,
  opts?: { auraId?: AuraId; masterwork?: boolean; weaponSkin?: WeaponSkinId },
): SurvivorRig3D {
  const spec = OUTFIT_MAP[outfitId];
  const auraId: AuraId = opts?.auraId ?? 'none';
  const masterwork = Boolean(opts?.masterwork);
  const weaponSkin: WeaponSkinId = opts?.weaponSkin ?? 'default';
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Soft contact grounding shadow under feet (always grounds character naturally even if sun shadows are off)
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const hurtMeshes: THREE.Mesh[] = [];
  const jetFlames: THREE.Mesh[] = [];
  let scarfTail: THREE.Object3D | undefined;

  const primaryMat = mat(spec.primary, { rough: 0.52, metal: outfitId === 'marine' || outfitId === 'riot' ? 0.45 : 0.15 });
  const secondaryMat = mat(spec.secondary, { rough: 0.6, metal: 0.25 });
  const skinMat = mat(spec.skin, { rough: 0.68, metal: 0.05 });
  const accentMat = mat(spec.accent, {
    rough: 0.35,
    metal: 0.3,
    ...(outfitId === 'ninja' || outfitId === 'marine' ? { emissive: spec.accent, emissiveIntensity: 0.9 } : {}),
  });
  const visorMat = mat(spec.visor, {
    rough: 0.15,
    metal: 0.6,
    emissive: spec.visor,
    emissiveIntensity: 1.5,
  });
  const bootMat = mat('#0F172A', { rough: 0.6, metal: 0.2 });

  // 1. Articulated Legs
  const makeLeg = (xSign: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xSign * 0.21, 0.52, 0);

    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.26), secondaryMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    pivot.add(thigh);
    hurtMeshes.push(thigh);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.34), bootMat);
    boot.position.set(0, -0.42, 0.04);
    boot.castShadow = true;
    pivot.add(boot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  // 2. Textured 3D Torso
  const torsoTex = getOutfitTorsoTexture(outfitId);
  const torsoMat = mat('#FFFFFF', { map: torsoTex, rough: 0.5, metal: outfitId === 'marine' ? 0.35 : 0.12 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.68, 0.44), torsoMat);
  torso.position.y = 0.88;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);
  hurtMeshes.push(torso);

  // 3. Outfit Backpacks / Armor Pauldrons / Capes
  if (outfitId === 'agent') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.22), secondaryMat);
    pack.position.set(0, 0.9, -0.31);
    pack.castShadow = true;
    body.add(pack);
  } else if (outfitId === 'hazmat') {
    const tankMat = mat('#15803D', { metal: 0.5, rough: 0.35 });
    for (const tx of [-0.14, 0.14]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.54, 10), tankMat);
      tank.position.set(tx, 0.92, -0.31);
      tank.castShadow = true;
      body.add(tank);
    }
  } else if (outfitId === 'cowboy') {
    // Red poncho cape draped over shoulders & back!
    const capePivot = new THREE.Group();
    capePivot.position.set(0, 1.15, -0.22);
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.64, 0.08), accentMat);
    cape.position.set(0, -0.3, -0.06);
    cape.rotation.x = 0.22;
    cape.castShadow = true;
    capePivot.add(cape);
    body.add(capePivot);
    scarfTail = capePivot;
  } else if (outfitId === 'ninja') {
    // Crossed Twin 3D Katanas on back + glowing flowing cyber-scarf!
    const scabbardMat = mat('#09090B', { metal: 0.6, rough: 0.3 });
    const guardMat = mat('#F59E0B', { metal: 0.85, rough: 0.25 });
    for (const dir of [-1, 1]) {
      const sword = new THREE.Group();
      sword.position.set(0, 0.95, -0.27);
      sword.rotation.z = dir * 0.58;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.98, 0.04), scabbardMat);
      sword.add(blade);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.1), guardMat);
      guard.position.y = 0.34;
      sword.add(guard);
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 6), accentMat);
      hilt.position.y = 0.48;
      sword.add(hilt);
      body.add(sword);
    }
    const scarfPivot = new THREE.Group();
    scarfPivot.position.set(0, 1.18, -0.24);
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.72), accentMat);
    ribbon.position.set(0, -0.08, -0.34);
    scarfPivot.add(ribbon);
    body.add(scarfPivot);
    scarfTail = scarfPivot;
  } else if (outfitId === 'riot') {
    // Bulky Armored Shoulder Pauldrons + Radio Antenna
    for (const sx of [-0.46, 0.46]) {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.34), primaryMat);
      pauldron.position.set(sx, 1.12, 0);
      pauldron.castShadow = true;
      body.add(pauldron);
    }
    const radio = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.24), secondaryMat);
    radio.position.set(0, 0.9, -0.32);
    body.add(radio);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 6), mat('#94A3B8', { metal: 0.8 }));
    antenna.position.set(-0.18, 1.32, -0.32);
    body.add(antenna);
  } else if (outfitId === 'marine') {
    // Exo-Armor Pauldrons + Twin Plasma Jetpack Thrusters!
    for (const sx of [-0.45, 0.45]) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), secondaryMat);
      p.position.set(sx, 1.14, 0);
      p.castShadow = true;
      body.add(p);
    }
    const jetpack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.26), secondaryMat);
    jetpack.position.set(0, 0.94, -0.34);
    jetpack.castShadow = true;
    body.add(jetpack);

    const flameMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    for (const nx of [-0.16, 0.16]) {
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.16, 8), mat('#334155', { metal: 0.8 }));
      nozzle.position.set(nx, 0.64, -0.36);
      body.add(nozzle);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 8), flameMat);
      flame.rotation.x = Math.PI;
      flame.position.set(nx, 0.42, -0.36);
      body.add(flame);
      jetFlames.push(flame);
    }
  }

  // 4. Articulated Head + Iconic 3D Outfit Headgear
  const head = new THREE.Group();
  head.position.set(0, 1.48, 0);

  const headColor = outfitId === 'hazmat' || outfitId === 'marine' ? primaryMat : outfitId === 'ninja' ? secondaryMat : skinMat;
  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.52), headColor);
  cranium.castShadow = true;
  head.add(cranium);
  hurtMeshes.push(cranium);

  if (outfitId === 'agent') {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.56), secondaryMat);
    cap.position.y = 0.24;
    head.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.24), secondaryMat);
    brim.position.set(0, 0.18, 0.34);
    head.add(brim);
    const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.12), visorMat);
    goggles.position.set(0, 0.04, 0.26);
    head.add(goggles);
  } else if (outfitId === 'hazmat') {
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.1), visorMat);
    shield.position.set(0, 0.04, 0.24);
    head.add(shield);
    // Twin side gas canisters
    const filterMat = mat('#16A34A', { metal: 0.35, rough: 0.4 });
    for (const fx of [-0.2, 0.2]) {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 8), filterMat);
      f.rotation.x = Math.PI / 2;
      f.position.set(fx, -0.14, 0.28);
      head.add(f);
    }
  } else if (outfitId === 'cowboy') {
    // Expressive eyes
    const eyeMat = mat('#0F172A');
    for (const ex of [-0.12, 0.12]) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.04), eyeMat);
      e.position.set(ex, 0.02, 0.26);
      head.add(e);
    }
    // Sculpted 3D Wide-Brim Cowboy Hat!
    const hatMat = mat('#78350F', { rough: 0.72 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.06, 14), hatMat);
    brim.position.y = 0.24;
    brim.castShadow = true;
    head.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 0.28, 12), hatMat);
    crown.position.y = 0.38;
    crown.castShadow = true;
    head.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.07, 12), accentMat);
    band.position.y = 0.28;
    head.add(band);
  } else if (outfitId === 'ninja') {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.13, 0.08), visorMat);
    visor.position.set(0, 0.04, 0.25);
    head.add(visor);
    const headband = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.56), accentMat);
    headband.position.y = 0.18;
    head.add(headband);
  } else if (outfitId === 'riot') {
    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.62), secondaryMat);
    helmet.position.y = 0.14;
    helmet.castShadow = true;
    head.add(helmet);
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.1), visorMat);
    shield.position.set(0, -0.02, 0.29);
    head.add(shield);
  } else {
    // Space Marine Crested Helmet
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.56), secondaryMat);
    crest.position.y = 0.3;
    head.add(crest);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.19, 0.1), visorMat);
    visor.position.set(0, 0.04, 0.25);
    head.add(visor);
  }

  body.add(head);

  // 5. Articulated Arms + Weapon Mount (supports Dual-Wield SMGs!)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.46, 1.06, 0.08);
  const lMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.48, 0.2), primaryMat);
  lMesh.position.set(0, -0.14, 0.16);
  lMesh.rotation.x = weaponId === 'dual_smg' ? -Math.PI / 2.2 : -Math.PI / 2.6;
  lMesh.castShadow = true;
  leftArm.add(lMesh);

  let offhandMount: THREE.Group | undefined;
  let offhandModel: Weapon3DModel | undefined;
  if (weaponId === 'dual_smg') {
    offhandMount = new THREE.Group();
    offhandMount.position.set(0.08, -0.08, 0.34);
    offhandModel = buildWeapon3D('dual_smg', masterwork, weaponSkin);
    offhandMount.add(offhandModel.group);
    leftArm.add(offhandMount);
  }
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.46, 1.06, 0.08);
  const rMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.48, 0.2), primaryMat);
  rMesh.position.set(0, -0.12, 0.18);
  rMesh.rotation.x = -Math.PI / 2.2;
  rMesh.castShadow = true;
  rightArm.add(rMesh);

  // Weapon attached to right hand/mount pointing along +Z
  const weaponMount = new THREE.Group();
  weaponMount.position.set(-0.08, -0.08, 0.34);
  const weaponModel = buildWeapon3D(weaponId, masterwork, weaponSkin);
  weaponMount.add(weaponModel.group);
  rightArm.add(weaponMount);
  body.add(rightArm);

  // Optional 3D Cosmetic Foot Aura Rig — 5 completely distinct 3D silhouettes & animations!
  let auraOuter: THREE.Object3D | undefined;
  let auraInner: THREE.Object3D | undefined;
  const auraElements: THREE.Object3D[] = [];
  if (auraId !== 'none' && AURA_MAP[auraId]) {
    const auraSpec = AURA_MAP[auraId];
    const outerGroup = new THREE.Group();
    outerGroup.position.y = 0.06;

    const addMat = (color: string, opacity = 0.8) =>
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

    if (auraId === 'gold_halo') {
      // 1. Gilded Astrolabe: Dual beveled golden rings + 4 floating golden winged octahedrons!
      const r1 = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.06, 32), addMat('#F59E0B', 0.85));
      r1.rotation.x = -Math.PI / 2;
      outerGroup.add(r1);
      const tickGeo = new THREE.BoxGeometry(0.06, 0.02, 0.22);
      const tickMat = addMat('#FEF08A', 0.9);
      for (let i = 0; i < 8; i += 1) {
        const a = (Math.PI * 2 * i) / 8;
        const tk = new THREE.Mesh(tickGeo, tickMat);
        tk.position.set(Math.cos(a) * 0.98, 0.02, Math.sin(a) * 0.98);
        tk.rotation.y = -a + Math.PI / 2;
        outerGroup.add(tk);
      }
      const gemGeo = new THREE.OctahedronGeometry(0.11, 0);
      for (let i = 0; i < 4; i += 1) {
        const a = (Math.PI * 2 * i) / 4;
        const gem = new THREE.Mesh(gemGeo, addMat('#FDE047', 0.95));
        gem.position.set(Math.cos(a) * 1.08, 0.22, Math.sin(a) * 1.08);
        gem.scale.set(0.75, 1.5, 0.75);
        outerGroup.add(gem);
        auraElements.push(gem);
      }
      const inner = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.65, 24), addMat('#FEF08A', 0.7));
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.055;
      root.add(inner);
      auraInner = inner;
    } else if (auraId === 'cyber_ring') {
      // 2. Cyber Pulse: Octagonal neon tech grid + vertical sweeping holo-scan cylinder + 4 brackets!
      const oct = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.04, 8), addMat('#06B6D4', 0.85));
      oct.rotation.x = -Math.PI / 2;
      outerGroup.add(oct);
      const scanWall = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.55, 8, 1, true), addMat('#22D3EE', 0.24));
      scanWall.position.y = 0.28;
      outerGroup.add(scanWall);
      auraElements.push(scanWall);
      const brGeo = new THREE.BoxGeometry(0.32, 0.08, 0.06);
      for (let i = 0; i < 4; i += 1) {
        const a = (Math.PI * 2 * i) / 4 + Math.PI / 4;
        const br = new THREE.Mesh(brGeo, addMat('#67E8F9', 0.95));
        br.position.set(Math.cos(a) * 1.12, 0.18, Math.sin(a) * 1.12);
        br.rotation.y = -a + Math.PI / 2;
        outerGroup.add(br);
        auraElements.push(br);
      }
      const inner = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.54, 4), addMat('#67E8F9', 0.78));
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.055;
      root.add(inner);
      auraInner = inner;
    } else if (auraId === 'crimson_flame') {
      // 3. Inferno Sigil: 6 dancing 3D flame tongues erupting in a ring + fiery scorch glow + embers!
      const lavaRing = new THREE.Mesh(new THREE.RingGeometry(0.74, 1.05, 24), addMat('#DC2626', 0.72));
      lavaRing.rotation.x = -Math.PI / 2;
      outerGroup.add(lavaRing);
      const flameGeo = new THREE.ConeGeometry(0.16, 0.58, 5);
      const coreFlameGeo = new THREE.ConeGeometry(0.08, 0.36, 5);
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI * 2 * i) / 6;
        const flamePivot = new THREE.Group();
        flamePivot.position.set(Math.cos(a) * 0.94, 0.02, Math.sin(a) * 0.94);
        const outerFlame = new THREE.Mesh(flameGeo, addMat('#EF4444', 0.85));
        outerFlame.position.y = 0.28;
        const innerFlame = new THREE.Mesh(coreFlameGeo, addMat('#FDE047', 0.95));
        innerFlame.position.y = 0.2;
        flamePivot.add(outerFlame, innerFlame);
        outerGroup.add(flamePivot);
        auraElements.push(flamePivot);
      }
      const inner = new THREE.Mesh(new THREE.CircleGeometry(0.72, 20), addMat('#F97316', 0.3));
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.05;
      root.add(inner);
      auraInner = inner;
    } else if (auraId === 'frost_crown') {
      // 4. Frost Crown: Rotating 6-Pointed Star of David Snowflake + 6 tilted crystal ice shards!
      const tri1 = new THREE.Mesh(new THREE.RingGeometry(0.84, 0.98, 3), addMat('#38BDF8', 0.88));
      tri1.rotation.x = -Math.PI / 2;
      const tri2 = new THREE.Mesh(new THREE.RingGeometry(0.84, 0.98, 3), addMat('#E0F2FE', 0.85));
      tri2.rotation.x = -Math.PI / 2;
      tri2.rotation.z = Math.PI;
      outerGroup.add(tri1, tri2);
      const shardGeo = new THREE.OctahedronGeometry(0.11, 0);
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI * 2 * i) / 6;
        const shard = new THREE.Mesh(shardGeo, addMat(i % 2 === 0 ? '#7DD3FC' : '#FFFFFF', 0.94));
        shard.position.set(Math.cos(a) * 1.06, 0.28, Math.sin(a) * 1.06);
        shard.scale.set(0.55, 2.0, 0.55);
        shard.rotation.z = 0.32;
        shard.rotation.y = -a;
        outerGroup.add(shard);
        auraElements.push(shard);
      }
      const inner = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.54, 6), addMat('#BAE6FD', 0.8));
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.055;
      root.add(inner);
      auraInner = inner;
    } else {
      // 5. Void Galaxy: Tilted Saturn-style gravitational orbit + 2 spiral galaxy star arms + dark core!
      const darkCore = new THREE.Mesh(
        new THREE.CircleGeometry(0.76, 24),
        new THREE.MeshBasicMaterial({ color: '#090514', transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }),
      );
      darkCore.rotation.x = -Math.PI / 2;
      outerGroup.add(darkCore);

      const saturnRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.045, 8, 32), addMat('#A855F7', 0.9));
      saturnRing.rotation.x = Math.PI / 2 - 0.38;
      saturnRing.position.y = 0.28;
      outerGroup.add(saturnRing);
      auraElements.push(saturnRing);

      // 2 Spiral Galaxy Arms (12 orbiting star particles!)
      const starGeo = new THREE.SphereGeometry(0.055, 6, 6);
      for (let arm = 0; arm < 2; arm += 1) {
        for (let k = 0; k < 6; k += 1) {
          const t = k / 5;
          const ang = arm * Math.PI + t * 2.3;
          const rad = 0.48 + t * 0.78;
          const star = new THREE.Mesh(starGeo, addMat(k % 2 === 0 ? '#FACC15' : '#D8B4FE', 0.95));
          star.position.set(Math.cos(ang) * rad, 0.09 + t * 0.24, Math.sin(ang) * rad);
          star.scale.setScalar(1.25 - t * 0.45);
          outerGroup.add(star);
          auraElements.push(star);
        }
      }
      const inner = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.86, 28), addMat(auraSpec.accent, 0.85));
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.055;
      root.add(inner);
      auraInner = inner;
    }

    root.add(outerGroup);
    auraOuter = outerGroup;
  }

  // Translucent 3D Energy Shield Dome (visible when Energy Shield skill is charged!)
  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.18, 16, 12),
    new THREE.MeshBasicMaterial({
      color: '#2DD4BF',
      transparent: true,
      opacity: 0.22,
      wireframe: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  shieldDome.position.y = 0.98;
  shieldDome.visible = false;
  root.add(shieldDome);

  return {
    root,
    body,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    weaponMount,
    weaponModel,
    offhandMount,
    offhandModel,
    shieldDome,
    auraId,
    auraOuter,
    auraInner,
    auraElements,
    scarfTail,
    jetFlames,
    hurtMeshes,
  };
}

/** Updates articulated walk-cycle, recoil, spinning barrels, cape/scarf & thruster animation. */
export function updateSurvivorRig3D(
  rig: SurvivorRig3D,
  opts: {
    time: number;
    dt?: number;
    walkPhase: number;
    moving: boolean;
    recoil: number;
    muzzleFlash: number;
    hurtFlash: number;
    firing: boolean;
    shieldActive?: boolean;
  },
) {
  const stride = opts.moving ? Math.sin(opts.walkPhase) * 0.75 : 0;
  const bob = opts.moving ? Math.abs(Math.sin(opts.walkPhase)) * 0.12 : Math.sin(opts.time * 3) * 0.025;

  rig.body.position.y = bob;
  rig.leftLeg.rotation.x = stride;
  rig.rightLeg.rotation.x = -stride;
  rig.leftArm.rotation.x = rig.offhandModel ? -opts.recoil * 0.18 : -stride * 0.25;

  // Crisp recoil kickback along -Z (both hands when dual-wielding!)
  rig.weaponMount.position.z = 0.34 - opts.recoil * 0.22;
  rig.rightArm.rotation.x = -opts.recoil * 0.2;
  if (rig.offhandMount) {
    rig.offhandMount.position.z = 0.34 - opts.recoil * 0.22;
  }

  // Muzzle flash visibility & random spin (plus off-hand SMG flash!)
  rig.weaponModel.muzzleFlash.visible = opts.muzzleFlash > 0.02;
  if (opts.muzzleFlash > 0.02) {
    const s = 0.8 + opts.muzzleFlash * 0.9;
    rig.weaponModel.muzzleFlash.scale.set(s, s, s);
    rig.weaponModel.muzzleFlash.rotation.z = opts.time * 35;
  }
  if (rig.offhandModel) {
    rig.offhandModel.muzzleFlash.visible = opts.muzzleFlash > 0.02;
    if (opts.muzzleFlash > 0.02) {
      const s = 0.75 + opts.muzzleFlash * 0.85;
      rig.offhandModel.muzzleFlash.scale.set(s, s, s);
      rig.offhandModel.muzzleFlash.rotation.z = -opts.time * 35;
    }
  }

  // Energy Shield Dome visibility & gentle pulse
  rig.shieldDome.visible = Boolean(opts.shieldActive);
  if (opts.shieldActive) {
    const p = 1 + Math.sin(opts.time * 5.5) * 0.04;
    rig.shieldDome.scale.setScalar(p);
  }

  // Bespoke 3D Cosmetic Foot Aura animations per aura type!
  if (rig.auraOuter) {
    const speed = rig.auraId === 'void_galaxy' ? 1.5 : rig.auraId === 'cyber_ring' ? 0.75 : 1.05;
    rig.auraOuter.rotation.y = opts.time * speed;
    const elems = rig.auraElements ?? [];
    if (rig.auraId === 'crimson_flame') {
      for (let i = 0; i < elems.length; i += 1) {
        const flicker = 0.65 + 0.55 * Math.abs(Math.sin(opts.time * 12 + i * 1.4));
        elems[i].scale.set(1, flicker, 1);
      }
    } else if (rig.auraId === 'cyber_ring' && elems.length > 0) {
      // Sweeping holographic scan wall rises & fades cyclically
      const wave = (opts.time * 1.4) % 1;
      elems[0].position.y = 0.14 + wave * 0.55;
      elems[0].scale.setScalar(1 + wave * 0.12);
      for (let i = 1; i < elems.length; i += 1) {
        elems[i].position.y = 0.18 + Math.sin(opts.time * 6 + i * 1.5) * 0.1;
      }
    } else if (rig.auraId === 'frost_crown' || rig.auraId === 'gold_halo') {
      for (let i = 0; i < elems.length; i += 1) {
        elems[i].position.y = 0.24 + Math.sin(opts.time * 4.8 + i * 1.1) * 0.12;
        elems[i].rotation.y = opts.time * 2.4 + i;
      }
    } else if (rig.auraId === 'void_galaxy' && elems.length > 0) {
      elems[0].rotation.z = opts.time * 1.6;
      elems[0].rotation.x = Math.PI / 2 - 0.36 + Math.sin(opts.time * 2.2) * 0.14;
    }
  }
  if (rig.auraInner) {
    rig.auraInner.rotation.z = -opts.time * 1.65;
  }

  // Minigun / Arc / Singularity spinner rotation!
  if (rig.weaponModel.spinner) {
    const fast = opts.firing || opts.recoil > 0.05;
    rig.weaponModel.spinner.rotation.z += fast ? 0.45 : 0.06;
  }

  // Cape / scarf flutter
  if (rig.scarfTail) {
    rig.scarfTail.rotation.x = (opts.moving ? 0.35 : 0.08) + Math.sin(opts.time * 11) * 0.16;
  }

  // Space Marine jetpack flame pulse
  for (const flame of rig.jetFlames) {
    const pulse = 0.8 + Math.sin(opts.time * 28) * 0.35;
    flame.scale.set(1, pulse, 1);
  }

  // Hurt white emissive flash
  for (const m of rig.hurtMeshes) {
    const material = m.material as THREE.MeshStandardMaterial;
    if (opts.hurtFlash > 0) {
      material.emissive.set('#EF4444');
      material.emissiveIntensity = opts.hurtFlash * 2.5;
    } else if (material.emissiveIntensity > 0) {
      material.emissive.set('#000000');
      material.emissiveIntensity = 0;
    }
  }
}
