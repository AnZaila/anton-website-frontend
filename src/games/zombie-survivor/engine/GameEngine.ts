import * as THREE from 'three';

import {
  DIFFICULTY_MAP,
  OUTFIT_MAP,
  RUN_SKILL_MAP,
  WEAPON_MAP,
  rollThreeSkills,
  type DifficultyId,
  type LightingMood,
  type OutfitId,
  type RunSkillId,
  type RunSkillSpec,
  type WeaponId,
  type ZombieGraphicsSettings,
  type ZombieMetaProgress,
  type ZombieRunCheckpoint,
} from '../data/config';
import { buildSurvivor3D, updateSurvivorRig3D, type SurvivorRig3D } from '../models/CharacterBuilder';
import { buildCityArena3D, type CityArena3D, type ExplosiveBarrel3D } from '../models/EnvironmentBuilder';
import { acquireZombieRig3D, releaseZombieRig3D, updateZombieRig3D, type ZombieKind, type ZombieRig3D } from '../models/ZombieBuilder';
import {
  playBossSiren,
  playExplosionSound,
  playHitImpact,
  playHurtSound,
  playLevelUpFanfare,
  playPickupSound,
  playReviveSound,
  playSawCleave,
  playTeslaSound,
  playWeaponShot,
  playZombieDeath,
  playZombieGroan,
} from './AudioSynth';
import { VFXSystem3D, type PickupKind3D } from './VFXSystem';

const ARENA_HALF = 44;
const ZOMBIE_KINDS: ZombieKind[] = ['walker', 'runner', 'brute', 'bloater', 'boss'];

type ActiveZombie = {
  id: number;
  kind: ZombieKind;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  vx: number;
  vz: number;
  r: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  xpValue: number;
  goldChance: number;
  hitFlash: number;
  hitSquash: number;
  walkPhase: number;
  yaw: number;
  targetYaw: number;
  bossChargeCd: number;
  bossTelegraph: number;
  spitCd: number;
  rig: ZombieRig3D;
};

type EnemyProjectile = {
  x: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  r: number;
  life: number;
  mesh: THREE.Mesh;
};

type ActiveBullet = {
  x: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  crit: boolean;
  pierceLeft: number;
  hitIds: Set<number>;
  knockback: number;
  splashRadius: number;
  life: number;
  cosmetic?: boolean;
  heavy?: boolean;
  isOrb?: boolean;
  mesh: THREE.Mesh;
};

type ActivePickup = {
  id: number;
  kind: PickupKind3D;
  x: number;
  z: number;
  value: number;
  magnetized: boolean;
  phase: number;
  mesh: THREE.Group;
};

type FloatDmg = {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  crit: boolean;
  life: number;
  maxLife: number;
};

type HitMarker = {
  x: number;
  y: number;
  z: number;
  crit: boolean;
  life: number;
  maxLife: number;
};

export type CoopLobbyPeer = {
  id: string;
  slot: number;
  name: string;
  outfit: OutfitId;
  weapon: WeaponId;
  ready: boolean;
};

export type CoopSquadMemberHud = {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  level: number;
  kills: number;
  downed: boolean;
  isSelf?: boolean;
};

export type CoopConfig = {
  selfId: string;
  selfName: string;
  isHost: boolean;
  peers: CoopLobbyPeer[];
};

export type CoopNetPacket =
  | {
      t: 'p_state';
      name: string;
      x: number;
      z: number;
      yaw: number;
      hp: number;
      maxHp: number;
      level: number;
      kills: number;
      weapon: WeaponId;
      outfit: OutfitId;
      moving: boolean;
      firing: boolean;
      downed: boolean;
    }
  | { t: 'p_shot'; x: number; y: number; z: number; yaw: number; weapon: WeaponId }
  | {
      t: 'world_snap';
      sec: number;
      wave: number;
      diff: DifficultyId;
      barrels: number;
      z: [number, number, number, number, number, number, number][];
    }
  | {
      t: 'hit_batch';
      hits: [number, number, number, number, number][];
      barrels?: number[];
    }
  | {
      t: 'kill_evt';
      id: number;
      kind: ZombieKind;
      x: number;
      z: number;
      xp: number;
      drop?: 'gold' | 'medkit' | 'magnet' | 'chest';
      dropVal?: number;
      killerId?: string;
    }
  | { t: 'barrel_boom'; id: number; x: number; z: number }
  | { t: 'revive_evt'; targetId: string; rescuerName: string }
  | { t: 'squad_over'; sec: number; wave: number };

type RemotePeer3D = {
  id: string;
  name: string;
  outfit: OutfitId;
  weapon: WeaponId;
  x: number;
  z: number;
  tx: number;
  tz: number;
  yaw: number;
  tyaw: number;
  hp: number;
  maxHp: number;
  level: number;
  kills: number;
  moving: boolean;
  firing: boolean;
  downed: boolean;
  walkPhase: number;
  muzzleFlash: number;
  recoil: number;
  reviveProgress: number;
  lastSeen: number;
  rig: SurvivorRig3D;
  downRing: THREE.Mesh;
};

export type HudSnapshot = {
  hp: number;
  maxHp: number;
  xp: number;
  xpNext: number;
  level: number;
  elapsedSec: number;
  wave: number;
  kills: number;
  goldEarned: number;
  bossHp: number;
  bossMaxHp: number;
  difficulty: DifficultyId;
  downed: boolean;
  isCoop: boolean;
  spectatingId: string | null;
  spectatingName: string;
  spectatingHp: number;
  spectatingMaxHp: number;
  spectatingKills: number;
  spectatingLevel: number;
  spectatingWeapon: WeaponId | null;
  squad: CoopSquadMemberHud[];
  skills: Partial<Record<RunSkillId, number>>;
};

export type RunEndPayload = {
  elapsedSec: number;
  kills: number;
  wave: number;
  goldEarned: number;
  bonusGold: number;
  difficulty: DifficultyId;
  isCoop: boolean;
  squad: CoopSquadMemberHud[];
};

export type EngineCallbacks = {
  onHudUpdate: (hud: HudSnapshot) => void;
  onLevelUp: (level: number, choices: RunSkillSpec[]) => void;
  onCheckpointAutoSave: (cp: ZombieRunCheckpoint) => void;
  onGameOver: (payload: RunEndPayload) => void;
  onCoopSend?: (packet: CoopNetPacket, mode: 'relay' | 'broadcast') => void;
};

const geoBullet = new THREE.CapsuleGeometry(0.11, 0.56, 4, 6);
const geoPlasmaOrb = new THREE.SphereGeometry(0.28, 10, 10);
const geoAcidOrb = new THREE.SphereGeometry(0.27, 8, 8);
const matAcidOrb = new THREE.MeshBasicMaterial({ color: '#A3E635' });
const matBossOrb = new THREE.MeshBasicMaterial({ color: '#FB923C' });
const bulletMatCache = new Map<string, THREE.MeshBasicMaterial>();

function getBulletMat(colorHex: string): THREE.MeshBasicMaterial {
  let m = bulletMatCache.get(colorHex);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: colorHex });
    bulletMatCache.set(colorHex, m);
  }
  return m;
}

function buildProceduralEnvMap(renderer: THREE.WebGLRenderer, mood: LightingMood): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();

  const palette =
    mood === 'day'
      ? { top: '#E0F2FE', mid: '#CBD5E1', bot: '#475569', sun: '#FFFFFF' }
      : mood === 'night'
        ? { top: '#1E293B', mid: '#334155', bot: '#0F172A', sun: '#60A5FA' }
        : { top: '#7C9CC4', mid: '#FDBA74', bot: '#3B3736', sun: '#FEF08A' };

  const domeCanvas = document.createElement('canvas');
  domeCanvas.width = 64;
  domeCanvas.height = 64;
  const ctx = domeCanvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, palette.top);
  grad.addColorStop(0.52, palette.mid);
  grad.addColorStop(1, palette.bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const domeTex = new THREE.CanvasTexture(domeCanvas);
  domeTex.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(12, 16, 12),
    new THREE.MeshBasicMaterial({ map: domeTex, side: THREE.BackSide }),
  );
  envScene.add(sky);

  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 10, 10),
    new THREE.MeshBasicMaterial({ color: palette.sun }),
  );
  sunDisc.position.set(7, 8, 6);
  envScene.add(sunDisc);

  const rt = pmrem.fromScene(envScene, 0.04);
  domeTex.dispose();
  pmrem.dispose();
  return rt.texture;
}

function makeDownedRing(): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.4, 28),
    new THREE.MeshBasicMaterial({
      color: '#E5A93C',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.06;
  m.visible = false;
  return m;
}

export class ZombieGameEngine3D {
  private readonly hudCanvas: HTMLCanvasElement;
  private readonly hudCtx: CanvasRenderingContext2D;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly lobbySpotLight: THREE.SpotLight;
  private readonly lobbyPad: THREE.Group;
  private readonly arena: CityArena3D;
  private readonly vfx: VFXSystem3D;
  private readonly callbacks: EngineCallbacks;

  private envTex: THREE.Texture | null = null;
  private currentMood: LightingMood | null = null;
  private settings: ZombieGraphicsSettings;
  private viewportW = 960;
  private viewportH = 540;

  private playerRig: SurvivorRig3D | null = null;
  private selfDownRing: THREE.Mesh;
  private zombies: ActiveZombie[] = [];
  private bullets: ActiveBullet[] = [];
  private bulletPool: THREE.Mesh[] = [];
  private orbPool: THREE.Mesh[] = [];
  private enemyBullets: EnemyProjectile[] = [];
  private enemyOrbPool: THREE.Mesh[] = [];
  private pickups: ActivePickup[] = [];
  private floatDmgs: FloatDmg[] = [];
  private hitMarkers: HitMarker[] = [];
  private ashMotes: THREE.Points;

  // Lobby & Combat Co-op Teammate 3D Rigs
  private lobbyPeerRigs: { id: string; name: string; outfit: OutfitId; weapon: WeaponId; rig: SurvivorRig3D }[] = [];
  private remotePeers = new Map<string, RemotePeer3D>();
  private coop: CoopConfig | null = null;
  private pendingClientHits: [number, number, number, number, number][] = [];
  private pendingClientBarrels: number[] = [];
  private netStateCd = 0;
  private netSnapCd = 0;
  private netHitCd = 0;
  private squadOverSent = false;

  private rafId = 0;
  private lastTs = 0;
  private disposed = false;
  private mode: 'lobby' | 'combat' = 'lobby';
  private paused = false;
  private running = false;
  private hudTick = 0;

  private camBlend = 0;
  private lobbyYaw = 0.42;
  private lobbyAutoSpin = true;

  private meta: ZombieMetaProgress;
  private keys = new Set<string>();
  public joystick = { active: false, ox: 0, oy: 0, cx: 0, cy: 0, dx: 0, dy: 0 };

  // Core run state
  private difficulty: DifficultyId = 'normal';
  private time = 0;
  private elapsedSec = 0;
  private wave = 1;
  private kills = 0;
  private goldEarned = 0;
  private level = 1;
  private xp = 0;
  private xpNext = 30;
  private nextId = 1;
  private weapon: WeaponId = 'rifle';
  private outfit: OutfitId = 'agent';
  private skills: Partial<Record<RunSkillId, number>> = {};

  private px = 0;
  private pz = 0;
  private hp = 100;
  private maxHp = 100;
  private downed = false;
  private spectateTargetId: string | null = null;
  private spectateSelfLock = false;
  private yaw = 0;
  private walkPhase = 0;
  private moving = false;
  private recoil = 0;
  private muzzleFlash = 0;
  private hurtFlash = 0;
  private invuln = 0;
  private fireCd = 0;
  private droneCd = 0.5;
  private molotovCd = 2;
  private teslaCd = 1.6;
  private sawAngle = 0;
  private droneAngle = 0;
  private camX = 0;
  private camZ = 0;
  private shakeMag = 0;
  private hitstopTimer = 0;
  private hitstopCd = 0;
  private spawnCd = 0.4;
  private surgeCd = 10;
  private groanCd = 1.8;
  private nextBossAt = 60;
  private bossBannerTimer = 0;
  private statusBanner = '';
  private statusBannerTimer = 0;
  private firingNow = false;

  private tmpProj = new THREE.Vector3();
  private tmpMuzzle = new THREE.Vector3();

  constructor(
    glCanvas: HTMLCanvasElement,
    hudCanvas: HTMLCanvasElement,
    meta: ZombieMetaProgress,
    settings: ZombieGraphicsSettings,
    callbacks: EngineCallbacks,
  ) {
    this.hudCanvas = hudCanvas;
    this.hudCtx = hudCanvas.getContext('2d')!;
    this.meta = meta;
    this.settings = settings;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.4, 150);
    this.camera.position.set(0, 2.45, 5.4);
    this.camera.lookAt(0, 1.0, 0);

    // 3-Point Natural Wasteland Lighting Rig
    this.hemiLight = new THREE.HemisphereLight('#CBD5E1', '#4A423A', 1.25);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFE4B5', 2.25);
    this.keyLight.position.set(18, 26, 15);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 78;
    const d = 24;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0006;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight('#93C5FD', 0.65);
    this.rimLight.position.set(-18, 12, -16);
    this.scene.add(this.rimLight);

    this.lobbySpotLight = new THREE.SpotLight('#FFF7ED', 5.2, 18, Math.PI / 4.2, 0.55);
    this.lobbySpotLight.position.set(2.2, 7.6, 4.0);
    this.scene.add(this.lobbySpotLight);
    this.scene.add(this.lobbySpotLight.target);

    // Subtle ground staging ring in Lobby
    this.lobbyPad = new THREE.Group();
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.38, 1.5, 40),
      new THREE.MeshBasicMaterial({ color: '#E5A93C', transparent: true, opacity: 0.62, side: THREE.DoubleSide }),
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.04;
    this.lobbyPad.add(outerRing);
    this.scene.add(this.lobbyPad);

    this.selfDownRing = makeDownedRing();
    this.scene.add(this.selfDownRing);

    // Atmospheric drifting ash motes
    const moteCount = 100;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i += 1) {
      motePositions[i * 3] = (Math.random() - 0.5) * 34;
      motePositions[i * 3 + 1] = 0.4 + Math.random() * 7;
      motePositions[i * 3 + 2] = (Math.random() - 0.5) * 34;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    this.ashMotes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ color: '#FDE68A', size: 0.13, transparent: true, opacity: 0.48 }),
    );
    this.scene.add(this.ashMotes);

    this.arena = buildCityArena3D(ARENA_HALF);
    this.scene.add(this.arena.group);

    this.vfx = new VFXSystem3D(this.scene);

    this.applyGraphicsSettings(settings);
    this.syncLobbyLoadout(meta.selectedOutfit, meta.selectedWeapon, false);
    this.resize(glCanvas.clientWidth || 960, glCanvas.clientHeight || 540);

    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  public applyGraphicsSettings(next: ZombieGraphicsSettings) {
    this.settings = next;
    this.vfx.setDensity(next.vfxDensity);

    const dpr = Math.min(window.devicePixelRatio || 1, 2) * (next.renderScale / 1.5);
    this.renderer.setPixelRatio(Math.max(0.65, Math.min(2.2, dpr)));
    this.renderer.setSize(this.viewportW, this.viewportH, false);

    const shadowsOn = next.shadows !== 'off';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.keyLight.castShadow = shadowsOn;
    const targetMapSz = next.shadows === 'high' ? 2048 : 1024;
    if (this.keyLight.shadow.mapSize.width !== targetMapSz) {
      this.keyLight.shadow.mapSize.set(targetMapSz, targetMapSz);
      this.keyLight.shadow.map?.dispose();
      this.keyLight.shadow.map = null;
    }

    if (this.currentMood !== next.lightingMood) {
      this.currentMood = next.lightingMood;
      this.envTex?.dispose();
      this.envTex = buildProceduralEnvMap(this.renderer, next.lightingMood);
      this.scene.environment = this.envTex;

      if (next.lightingMood === 'day') {
        this.scene.background = new THREE.Color('#6F8299');
        this.scene.fog = new THREE.FogExp2('#6F8299', 0.011);
        this.hemiLight.color.set('#E0F2FE');
        this.hemiLight.groundColor.set('#64748B');
        this.hemiLight.intensity = 1.45;
        this.keyLight.color.set('#FFFBEB');
        this.keyLight.intensity = 2.45;
        this.rimLight.color.set('#BAE6FD');
        this.rimLight.intensity = 0.65;
        this.renderer.toneMappingExposure = 1.12;
        for (const p of this.arena.lampPools) p.opacity = 0.04;
        for (const b of this.arena.lampBulbs) b.color.set('#CBD5E1');
      } else if (next.lightingMood === 'night') {
        this.scene.background = new THREE.Color('#131C2B');
        this.scene.fog = new THREE.FogExp2('#131C2B', 0.016);
        this.hemiLight.color.set('#60A5FA');
        this.hemiLight.groundColor.set('#1E293B');
        this.hemiLight.intensity = 0.95;
        this.keyLight.color.set('#BFDBFE');
        this.keyLight.intensity = 1.45;
        this.rimLight.color.set('#38BDF8');
        this.rimLight.intensity = 0.85;
        this.renderer.toneMappingExposure = 1.18;
        for (const p of this.arena.lampPools) p.opacity = 0.44;
        for (const b of this.arena.lampBulbs) b.color.set('#FEF08A');
      } else {
        this.scene.background = new THREE.Color('#384457');
        this.scene.fog = new THREE.FogExp2('#384457', 0.0125);
        this.hemiLight.color.set('#B9D2EB');
        this.hemiLight.groundColor.set('#5C4A3D');
        this.hemiLight.intensity = 1.28;
        this.keyLight.color.set('#FFD89B');
        this.keyLight.intensity = 2.35;
        this.rimLight.color.set('#7DD3FC');
        this.rimLight.intensity = 0.7;
        this.renderer.toneMappingExposure = 1.18;
        for (const p of this.arena.lampPools) p.opacity = 0.24;
        for (const b of this.arena.lampBulbs) b.color.set('#FDE047');
      }
    }
  }

  public setMeta(meta: ZombieMetaProgress) {
    this.meta = meta;
    if (this.mode === 'lobby') {
      this.syncLobbyLoadout(meta.selectedOutfit, meta.selectedWeapon, true);
    }
  }

  /** Renders connected co-op teammates standing beside your survivor in the live 3D lobby! */
  public setCoopLobbyPeers(peers: CoopLobbyPeer[]) {
    for (const lp of this.lobbyPeerRigs) this.scene.remove(lp.rig.root);
    this.lobbyPeerRigs = [];
    if (this.mode !== 'lobby') return;

    const offsets = [
      [-1.75, -0.55],
      [1.75, -0.55],
      [-3.15, -1.2],
    ];
    peers.slice(0, 3).forEach((p, idx) => {
      const rig = buildSurvivor3D(p.outfit, p.weapon);
      const [ox, oz] = offsets[idx] ?? [2.9, -1.1];
      rig.root.position.set(ox, 0, oz);
      rig.root.rotation.y = ox < 0 ? 0.35 : -0.35;
      this.scene.add(rig.root);
      this.lobbyPeerRigs.push({ id: p.id, name: p.name, outfit: p.outfit, weapon: p.weapon, rig });
    });
  }

  public syncLobbyLoadout(outfitId: OutfitId, weaponId: WeaponId, withSpark = false) {
    if (this.mode !== 'lobby') return;
    if (this.outfit === outfitId && this.weapon === weaponId && this.playerRig) return;
    this.outfit = outfitId;
    this.weapon = weaponId;
    if (this.playerRig) this.scene.remove(this.playerRig.root);
    this.playerRig = buildSurvivor3D(outfitId, weaponId);
    this.playerRig.root.position.set(0, 0, 0);
    this.playerRig.root.rotation.y = this.lobbyYaw;
    this.scene.add(this.playerRig.root);
    if (withSpark) {
      this.vfx.spawnShockwave(0, 0, 2.0, '#E5A93C', 0.32);
      this.vfx.spawnBurst(0, 1.0, 0, '#FACC15', 12, 4.8, 0.85);
    }
  }

  public dragLobbyRotate(deltaX: number) {
    if (this.mode !== 'lobby') return;
    this.lobbyAutoSpin = false;
    this.lobbyYaw += deltaX * 0.012;
  }

  public resumeLobbySpin() {
    this.lobbyAutoSpin = true;
  }

  private clearRemotePeers() {
    for (const rp of this.remotePeers.values()) {
      this.scene.remove(rp.rig.root);
      this.scene.remove(rp.downRing);
    }
    this.remotePeers.clear();
  }

  private acquireBulletMesh(colorHex: string, isOrb: boolean): THREE.Mesh {
    const mat = getBulletMat(colorHex);
    const pool = isOrb ? this.orbPool : this.bulletPool;
    const mesh = pool.pop() ?? new THREE.Mesh(isOrb ? geoPlasmaOrb : geoBullet, mat);
    mesh.material = mat;
    mesh.visible = true;
    if (!mesh.parent) this.scene.add(mesh);
    return mesh;
  }

  private releaseBulletMesh(mesh: THREE.Mesh, isOrb = false) {
    mesh.visible = false;
    const pool = isOrb ? this.orbPool : this.bulletPool;
    if (pool.length < 180) pool.push(mesh);
    else this.scene.remove(mesh);
  }

  private spawnEnemyProjectile(x: number, z: number, vx: number, vz: number, damage: number, isBoss = false) {
    if (this.enemyBullets.length >= 42) return;
    const mat = isBoss ? matBossOrb : matAcidOrb;
    const mesh = this.enemyOrbPool.pop() ?? new THREE.Mesh(geoAcidOrb, mat);
    mesh.material = mat;
    mesh.scale.setScalar(isBoss ? 1.35 : 1.0);
    mesh.position.set(x, 1.05, z);
    mesh.visible = true;
    if (!mesh.parent) this.scene.add(mesh);
    this.enemyBullets.push({ x, z, vx, vz, damage, r: isBoss ? 0.46 : 0.34, life: 3.4, mesh });
  }

  private releaseEnemyProjectile(ep: EnemyProjectile) {
    ep.mesh.visible = false;
    if (this.enemyOrbPool.length < 48) this.enemyOrbPool.push(ep.mesh);
    else this.scene.remove(ep.mesh);
  }

  private applySelfDamage(amount: number) {
    if (this.downed || this.invuln > 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.hurtFlash = 0.55;
    this.invuln = this.difficulty === 'nightmare' ? 0.24 : this.difficulty === 'hard' ? 0.32 : 0.42;
    this.addShake(0.45);
    playHurtSound();

    if (this.hp <= 0) {
      if (this.coop && this.remotePeers.size > 0) {
        this.downed = true;
        this.spectateSelfLock = false;
        this.selfDownRing.visible = true;
        const spec = this.resolveSpectatePeer();
        this.statusBanner = spec
          ? `已倒地 · 正在观战 ${spec.name}（Q/E 切换视角）`
          : '你已倒地，等待队友靠近救援！';
        this.statusBannerTimer = 3.2;
        this.emitHud();
      } else {
        this.finishRun();
      }
    }
  }

  public returnToLobby() {
    this.running = false;
    this.paused = false;
    this.downed = false;
    this.spectateTargetId = null;
    this.spectateSelfLock = false;
    this.coop = null;
    this.mode = 'lobby';
    for (const z of this.zombies) {
      this.scene.remove(z.rig.root);
      releaseZombieRig3D(z.rig);
    }
    this.zombies = [];
    for (const b of this.bullets) this.releaseBulletMesh(b.mesh, b.isOrb);
    this.bullets = [];
    for (const ep of this.enemyBullets) this.releaseEnemyProjectile(ep);
    this.enemyBullets = [];
    for (const pk of this.pickups) this.vfx.releasePickupMesh(pk.kind, pk.mesh);
    this.pickups = [];
    this.clearRemotePeers();
    this.floatDmgs = [];
    this.hitMarkers = [];
    this.pendingClientHits = [];
    this.pendingClientBarrels = [];
    this.vfx.clearAll();
    this.selfDownRing.visible = false;
    this.lobbyPad.visible = true;
    this.lobbySpotLight.intensity = 5.2;
    this.px = 0;
    this.pz = 0;
    this.camX = 0;
    this.camZ = 0;
    this.outfit = this.meta.selectedOutfit;
    this.weapon = this.meta.selectedWeapon;
    if (this.playerRig) this.scene.remove(this.playerRig.root);
    this.playerRig = buildSurvivor3D(this.outfit, this.weapon);
    this.playerRig.root.position.set(0, 0, 0);
    this.scene.add(this.playerRig.root);
  }

  public setPaused(p: boolean) {
    // In co-op, never pause the live simulation loop globally — only solo pauses freeze time.
    if (this.coop) {
      this.paused = false;
      return;
    }
    this.paused = p;
  }

  public setKey(k: string, down: boolean) {
    if (down) this.keys.add(k);
    else this.keys.delete(k);
  }

  public clearKeys() {
    this.keys.clear();
  }

  public resize(width: number, height: number) {
    const w = Math.max(320, Math.floor(width));
    const h = Math.max(240, Math.floor(height));
    this.viewportW = w;
    this.viewportH = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.hudCanvas.width = w * dpr;
    this.hudCanvas.height = h * dpr;
  }

  private computeMaxHp(outfitId: OutfitId, skills: Partial<Record<RunSkillId, number>>): number {
    const ob = OUTFIT_MAP[outfitId].bonus.hp ?? 0;
    const mh = (this.meta.metaLevels.armor ?? 0) * 20;
    const vh = (skills.vitality ?? 0) * 25;
    return 100 + ob + mh + vh;
  }

  public updateCoopHost(isHost: boolean, remainingPeerIds: Set<string>) {
    if (!this.coop) return;
    this.coop.isHost = isHost;
    for (const [id, rp] of this.remotePeers.entries()) {
      if (!remainingPeerIds.has(id)) {
        this.scene.remove(rp.rig.root);
        this.scene.remove(rp.downRing);
        this.remotePeers.delete(id);
      }
    }
  }

  public startRun(
    checkpoint?: ZombieRunCheckpoint | null,
    difficulty: DifficultyId = 'normal',
    coopConfig: CoopConfig | null = null,
  ) {
    for (const lp of this.lobbyPeerRigs) this.scene.remove(lp.rig.root);
    this.lobbyPeerRigs = [];
    for (const z of this.zombies) {
      this.scene.remove(z.rig.root);
      releaseZombieRig3D(z.rig);
    }
    this.zombies = [];
    for (const b of this.bullets) this.releaseBulletMesh(b.mesh, b.isOrb);
    this.bullets = [];
    for (const ep of this.enemyBullets) this.releaseEnemyProjectile(ep);
    this.enemyBullets = [];
    for (const pk of this.pickups) this.vfx.releasePickupMesh(pk.kind, pk.mesh);
    this.pickups = [];
    this.clearRemotePeers();
    this.floatDmgs = [];
    this.hitMarkers = [];
    this.pendingClientHits = [];
    this.pendingClientBarrels = [];
    this.vfx.clearAll();

    for (const br of this.arena.barrels) {
      br.alive = true;
      br.hp = br.maxHp;
      br.respawnTimer = 0;
      br.mesh.visible = true;
    }

    this.coop = coopConfig;
    this.squadOverSent = false;
    this.difficulty = checkpoint?.difficulty ?? difficulty;
    const diffSpec = DIFFICULTY_MAP[this.difficulty];

    this.weapon = checkpoint ? checkpoint.weapon : this.meta.selectedWeapon;
    this.outfit = checkpoint ? checkpoint.outfit : this.meta.selectedOutfit;
    this.skills = checkpoint ? { ...checkpoint.skills } : {};
    this.elapsedSec = checkpoint ? checkpoint.elapsedSec : 0;
    this.wave = checkpoint ? checkpoint.wave : 1;
    this.kills = checkpoint ? checkpoint.kills : 0;
    this.goldEarned = checkpoint ? checkpoint.goldEarned : 0;
    this.level = checkpoint ? checkpoint.level : 1;
    this.xp = checkpoint ? checkpoint.xp : 0;
    this.xpNext = checkpoint ? checkpoint.xpNext : 30;
    this.maxHp = this.computeMaxHp(this.outfit, this.skills);
    this.hp = checkpoint ? Math.min(this.maxHp, Math.max(20, checkpoint.hp)) : this.maxHp;
    this.downed = false;
    this.spectateTargetId = null;
    this.spectateSelfLock = false;
    this.selfDownRing.visible = false;

    // Spawn slightly offset in co-op so squadmates don't stack on top of each other
    let spawnX = 0;
    let spawnZ = 0;
    if (coopConfig) {
      const idx = coopConfig.isHost ? 0 : 1 + (coopConfig.selfId.charCodeAt(0) % 3);
      const ringAngle = (idx / 4) * Math.PI * 2;
      spawnX = Math.cos(ringAngle) * 2.2;
      spawnZ = Math.sin(ringAngle) * 2.2;

      for (const peer of coopConfig.peers) {
        if (peer.id === coopConfig.selfId) continue;
        this.ensureRemotePeer(peer.id, peer.name, peer.outfit, peer.weapon);
      }
    }

    this.px = spawnX;
    this.pz = spawnZ;
    this.camX = spawnX;
    this.camZ = spawnZ;
    this.yaw = 0;
    this.walkPhase = 0;
    this.recoil = 0;
    this.muzzleFlash = 0;
    this.hurtFlash = 0;
    this.invuln = 1.4;
    this.fireCd = 0.1;
    this.droneCd = 0.4;
    this.molotovCd = 1.8;
    this.teslaCd = 1.4;
    this.spawnCd = 0.2;
    this.surgeCd = this.difficulty === 'nightmare' ? 6.5 : this.difficulty === 'hard' ? 9.5 : 13.5;
    this.groanCd = 1.5;
    this.hitstopTimer = 0;
    this.hitstopCd = 0;
    this.nextBossAt = Math.floor(this.elapsedSec / diffSpec.bossIntervalSec + 1) * diffSpec.bossIntervalSec;
    this.bossBannerTimer = 0;
    this.statusBanner = '';
    this.statusBannerTimer = 0;
    this.shakeMag = 0;
    this.netStateCd = 0;
    this.netSnapCd = 0;
    this.netHitCd = 0;

    if (this.playerRig) this.scene.remove(this.playerRig.root);
    this.playerRig = buildSurvivor3D(this.outfit, this.weapon);
    this.playerRig.root.position.set(this.px, 0, this.pz);
    this.scene.add(this.playerRig.root);

    this.lobbyPad.visible = false;
    this.lobbySpotLight.intensity = 0;
    this.mode = 'combat';
    this.running = true;
    this.paused = false;

    // Immediate opening surround pack so Hard/Nightmare apply real pressure right away!
    if (this.isHostOrSolo()) {
      const openingCount = this.difficulty === 'nightmare' ? 10 : this.difficulty === 'hard' ? 7 : 4;
      for (let i = 0; i < openingCount; i += 1) {
        const a = (i / openingCount) * Math.PI * 2 + Math.random() * 0.25;
        const kind: ZombieKind =
          this.difficulty === 'nightmare' && i % 3 === 0
            ? 'runner'
            : this.difficulty === 'nightmare' && i === 1
              ? 'bloater'
              : this.difficulty === 'hard' && i % 3 === 0
                ? 'runner'
                : 'walker';
        this.spawnZombie(kind, a, 14.5 + Math.random() * 3.5);
      }
    }
    this.emitHud();
  }

  private ensureRemotePeer(id: string, name: string, outfit: OutfitId, weapon: WeaponId): RemotePeer3D {
    const existing = this.remotePeers.get(id);
    if (existing) {
      if (existing.outfit !== outfit || existing.weapon !== weapon) {
        this.scene.remove(existing.rig.root);
        existing.rig = buildSurvivor3D(outfit, weapon);
        existing.rig.root.position.set(existing.x, 0, existing.z);
        this.scene.add(existing.rig.root);
        existing.outfit = outfit;
        existing.weapon = weapon;
      }
      existing.name = name;
      return existing;
    }
    const rig = buildSurvivor3D(outfit, weapon);
    rig.root.position.set(2, 0, 0);
    this.scene.add(rig.root);
    const downRing = makeDownedRing();
    this.scene.add(downRing);
    const peer: RemotePeer3D = {
      id,
      name,
      outfit,
      weapon,
      x: 2,
      z: 0,
      tx: 2,
      tz: 0,
      yaw: 0,
      tyaw: 0,
      hp: 100,
      maxHp: 100,
      level: 1,
      kills: 0,
      moving: false,
      firing: false,
      downed: false,
      walkPhase: 0,
      muzzleFlash: 0,
      recoil: 0,
      reviveProgress: 0,
      lastSeen: performance.now(),
      rig,
      downRing,
    };
    this.remotePeers.set(id, peer);
    return peer;
  }

  /** Handles incoming real-time Co-op packets from teammates or Host. */
  public handleCoopMessage(fromId: string, raw: unknown) {
    if (!this.coop || !this.running || !raw || typeof raw !== 'object') return;
    const pkt = raw as CoopNetPacket;

    if (pkt.t === 'p_state') {
      if (fromId === this.coop.selfId) return;
      const peer = this.ensureRemotePeer(fromId, pkt.name, pkt.outfit, pkt.weapon);
      peer.tx = pkt.x;
      peer.tz = pkt.z;
      peer.tyaw = pkt.yaw;
      peer.hp = pkt.hp;
      peer.maxHp = pkt.maxHp;
      peer.level = pkt.level;
      peer.kills = pkt.kills;
      peer.moving = pkt.moving;
      peer.firing = pkt.firing;
      peer.downed = pkt.downed;
      peer.lastSeen = performance.now();
      return;
    }

    if (pkt.t === 'p_shot') {
      if (fromId === this.coop.selfId) return;
      const peer = this.remotePeers.get(fromId);
      if (peer) {
        peer.muzzleFlash = 1;
        peer.recoil = 1;
      }
      const spec = WEAPON_MAP[pkt.weapon] ?? WEAPON_MAP.rifle;
      playWeaponShot(spec.id, 0.32);
      const ux = Math.sin(pkt.yaw);
      const uz = Math.cos(pkt.yaw);
      if (spec.isBeam) {
        this.vfx.spawnBeam(pkt.x, pkt.y, pkt.z, pkt.x + ux * spec.range, pkt.y, pkt.z + uz * spec.range, spec.color, true, 0.18);
      } else {
        const count = Math.min(3, spec.pellets);
        for (let i = 0; i < count; i += 1) {
          const fan = count > 1 ? (i - (count - 1) / 2) * 0.16 : 0;
          const a = pkt.yaw + fan;
          const isOrb = spec.splashRadius > 0;
          const bMesh = this.acquireBulletMesh(spec.color, isOrb);
          bMesh.position.set(pkt.x, pkt.y, pkt.z);
          bMesh.rotation.set(Math.PI / 2, 0, -a);
          this.bullets.push({
            x: pkt.x,
            z: pkt.z,
            vx: Math.sin(a) * spec.bulletSpeed,
            vz: Math.cos(a) * spec.bulletSpeed,
            damage: 0,
            crit: false,
            pierceLeft: 0,
            hitIds: new Set(),
            knockback: 0,
            splashRadius: 0,
            life: Math.min(0.65, spec.range / spec.bulletSpeed),
            cosmetic: true,
            isOrb,
            mesh: bMesh,
          });
        }
      }
      return;
    }

    if (pkt.t === 'world_snap' && !this.coop.isHost) {
      this.elapsedSec = pkt.sec;
      this.wave = pkt.wave;
      this.difficulty = pkt.diff;
      for (let i = 0; i < this.arena.barrels.length; i += 1) {
        const br = this.arena.barrels[i];
        const alive = Boolean(pkt.barrels & (1 << i));
        br.alive = alive;
        br.mesh.visible = alive;
      }

      const seen = new Set<number>();
      const byId = new Map<number, ActiveZombie>();
      for (const z of this.zombies) byId.set(z.id, z);

      for (const row of pkt.z) {
        const [id, kindIdx, x10, z10, yaw100, hp, maxHp] = row;
        seen.add(id);
        const kind = ZOMBIE_KINDS[kindIdx] ?? 'walker';
        const wx = x10 / 10;
        const wz = z10 / 10;
        const wyaw = yaw100 / 100;
        const existing = byId.get(id);
        if (existing) {
          existing.targetX = wx;
          existing.targetZ = wz;
          existing.targetYaw = wyaw;
          existing.hp = hp;
          existing.maxHp = maxHp;
        } else {
          const rig = acquireZombieRig3D(kind);
          rig.root.position.set(wx, 0, wz);
          rig.root.rotation.y = wyaw;
          this.scene.add(rig.root);
          const rMap: Record<ZombieKind, number> = { walker: 0.65, runner: 0.56, brute: 1.05, bloater: 0.85, boss: 1.55 };
          const dmgMap: Record<ZombieKind, number> = { walker: 14, runner: 13, brute: 24, bloater: 20, boss: 34 };
          const diffSpec = DIFFICULTY_MAP[this.difficulty];
          if (kind === 'boss') {
            this.bossBannerTimer = 3.2;
            playBossSiren();
          }
          this.zombies.push({
            id,
            kind,
            x: wx,
            z: wz,
            targetX: wx,
            targetZ: wz,
            vx: 0,
            vz: 0,
            r: rMap[kind],
            hp,
            maxHp,
            speed: 3.5,
            damage: Math.round(dmgMap[kind] * diffSpec.dmgMult * (1 + (this.wave - 1) * 0.14)),
            xpValue: 10,
            goldChance: 0.25,
            hitFlash: 0,
            hitSquash: 0,
            walkPhase: Math.random() * Math.PI * 2,
            yaw: wyaw,
            targetYaw: wyaw,
            bossChargeCd: 5,
            bossTelegraph: 0,
            spitCd: 3.0,
            rig,
          });
        }
      }

      for (let i = this.zombies.length - 1; i >= 0; i -= 1) {
        if (!seen.has(this.zombies[i].id)) {
          this.scene.remove(this.zombies[i].rig.root);
          releaseZombieRig3D(this.zombies[i].rig);
          this.zombies.splice(i, 1);
        }
      }
      return;
    }

    if (pkt.t === 'hit_batch' && this.coop.isHost) {
      const byId = new Map<number, ActiveZombie>();
      for (const z of this.zombies) byId.set(z.id, z);
      for (const [zid, dmg, critFlag, kbX, kbZ] of pkt.hits) {
        const z = byId.get(zid);
        if (z && z.hp > 0) {
          this.damageZombie(z, dmg, critFlag === 1, kbX, kbZ, fromId, false);
        }
      }
      if (pkt.barrels) {
        for (const bid of pkt.barrels) {
          const br = this.arena.barrels.find((b) => b.id === bid && b.alive);
          if (br) this.detonateBarrel(br);
        }
      }
      return;
    }

    if (pkt.t === 'kill_evt' && !this.coop.isHost) {
      const idx = this.zombies.findIndex((z) => z.id === pkt.id);
      if (idx >= 0) {
        this.scene.remove(this.zombies[idx].rig.root);
        releaseZombieRig3D(this.zombies[idx].rig);
        this.zombies.splice(idx, 1);
      }
      if (pkt.killerId === this.coop.selfId) {
        this.kills += 1;
      }
      this.spawnDeathEffects(pkt.kind, pkt.x, pkt.z);
      if (pkt.xp > 0) {
        this.spawnPickup(pkt.xp >= 18 ? 'xpBig' : 'xp', pkt.x, pkt.z, pkt.xp);
      }
      if (pkt.drop) {
        this.spawnPickup(pkt.drop, pkt.x + 0.5, pkt.z - 0.3, pkt.dropVal ?? 10);
      }
      return;
    }

    if (pkt.t === 'barrel_boom' && !this.coop.isHost) {
      const br = this.arena.barrels.find((b) => b.id === pkt.id);
      if (br) {
        br.alive = false;
        br.mesh.visible = false;
      }
      this.vfx.spawnShockwave(pkt.x, pkt.z, 6.2, '#FB923C', 0.38);
      this.vfx.spawnBurst(pkt.x, 0.8, pkt.z, '#FB923C', 24, 11, 1.35);
      this.vfx.spawnDecal(pkt.x, pkt.z, 2.8, '#09090B');
      this.vfx.flashBlastLight(pkt.x, 2.2, pkt.z, '#FB923C', 10);
      this.vfx.spawnFirePool(pkt.x, pkt.z, 3.8, 0, 2.5);
      this.addShake(0.5);
      playExplosionSound();
      return;
    }

    if (pkt.t === 'revive_evt') {
      if (pkt.targetId === this.coop.selfId && this.downed) {
        this.downed = false;
        this.spectateTargetId = null;
        this.spectateSelfLock = false;
        this.hp = Math.max(30, Math.round(this.maxHp * 0.5));
        this.invuln = 2.0;
        this.selfDownRing.visible = false;
        this.vfx.spawnShockwave(this.px, this.pz, 4.2, '#22C55E', 0.4);
        this.statusBanner = `${pkt.rescuerName} 扶起了你！`;
        this.statusBannerTimer = 2.4;
        playReviveSound();
        this.emitHud();
      }
      return;
    }

    if (pkt.t === 'squad_over') {
      this.elapsedSec = Math.max(this.elapsedSec, pkt.sec);
      this.wave = Math.max(this.wave, pkt.wave);
      this.finishRun();
    }
  }

  public applySkillChoice(skillId: RunSkillId) {
    const prev = this.skills[skillId] ?? 0;
    const next = Math.min(RUN_SKILL_MAP[skillId].maxLevel, prev + 1);
    this.skills[skillId] = next;
    if (skillId === 'vitality') {
      this.maxHp = this.computeMaxHp(this.outfit, this.skills);
      this.hp = Math.min(this.maxHp, this.hp + 35);
    }
    this.vfx.spawnShockwave(this.px, this.pz, 5.5, '#E5A93C', 0.45);
    this.vfx.spawnBurst(this.px, 1.0, this.pz, '#FACC15', 16, 7.2);
    playLevelUpFanfare();
    this.paused = false;
    this.emitHud();
    if (!this.coop) {
      this.callbacks.onCheckpointAutoSave(this.exportCheckpoint());
    }
  }

  public exportCheckpoint(): ZombieRunCheckpoint {
    return {
      savedAt: new Date().toISOString(),
      difficulty: this.difficulty,
      weapon: this.weapon,
      outfit: this.outfit,
      elapsedSec: Math.floor(this.elapsedSec),
      wave: this.wave,
      kills: this.kills,
      goldEarned: this.goldEarned,
      level: this.level,
      xp: Math.floor(this.xp),
      xpNext: Math.floor(this.xpNext),
      hp: Math.max(1, Math.ceil(this.hp)),
      maxHp: Math.ceil(this.maxHp),
      skills: { ...this.skills },
    };
  }

  private buildSquadSnapshot(): CoopSquadMemberHud[] {
    if (!this.coop) return [];
    const list: CoopSquadMemberHud[] = [
      {
        id: this.coop.selfId,
        name: this.coop.selfName,
        hp: Math.ceil(this.hp),
        maxHp: Math.ceil(this.maxHp),
        level: this.level,
        kills: this.kills,
        downed: this.downed,
        isSelf: true,
      },
    ];
    for (const rp of this.remotePeers.values()) {
      list.push({
        id: rp.id,
        name: rp.name,
        hp: Math.ceil(rp.hp),
        maxHp: Math.ceil(rp.maxHp),
        level: rp.level,
        kills: rp.kills,
        downed: rp.downed,
      });
    }
    return list;
  }

  /** Resolves the active spectate teammate when downed in Co-op, auto-switching if they go down or leave. */
  private resolveSpectatePeer(): RemotePeer3D | null {
    if (!this.downed || !this.coop) {
      this.spectateTargetId = null;
      this.spectateSelfLock = false;
      return null;
    }
    if (this.spectateSelfLock) return null;

    if (this.spectateTargetId) {
      const cur = this.remotePeers.get(this.spectateTargetId);
      if (cur && !cur.downed) return cur;
    }
    for (const rp of this.remotePeers.values()) {
      if (!rp.downed) {
        this.spectateTargetId = rp.id;
        return rp;
      }
    }
    this.spectateTargetId = null;
    return null;
  }

  /** Directly focuses the spectator camera on a teammate (or null to view own downed position). */
  public setSpectateTarget(peerId: string | null) {
    if (!this.downed || !this.coop) return;
    if (peerId === null) {
      this.spectateTargetId = null;
      this.spectateSelfLock = true;
    } else if (this.remotePeers.has(peerId)) {
      this.spectateTargetId = peerId;
      this.spectateSelfLock = false;
    }
    this.emitHud();
  }

  /** Cycles spectator camera across alive teammates (and own downed spot). */
  public cycleSpectateTarget(delta: 1 | -1) {
    if (!this.downed || !this.coop) return;
    const aliveIds = [...this.remotePeers.values()].filter((p) => !p.downed).map((p) => p.id);
    if (aliveIds.length === 0) return;
    const options: (string | null)[] = [...aliveIds, null];
    const current: string | null = this.spectateSelfLock ? null : this.spectateTargetId;
    const curIdx = options.indexOf(current);
    const nextIdx = curIdx === -1 ? 0 : (curIdx + delta + options.length) % options.length;
    this.setSpectateTarget(options[nextIdx]);
  }

  private emitHud() {
    const activeBoss = this.zombies.find((z) => z.kind === 'boss' && z.hp > 0);
    const specPeer = this.resolveSpectatePeer();
    this.callbacks.onHudUpdate({
      hp: Math.ceil(this.hp),
      maxHp: Math.ceil(this.maxHp),
      xp: Math.floor(this.xp),
      xpNext: Math.floor(this.xpNext),
      level: this.level,
      elapsedSec: this.elapsedSec,
      wave: this.wave,
      kills: this.kills,
      goldEarned: this.goldEarned,
      bossHp: activeBoss ? Math.ceil(activeBoss.hp) : 0,
      bossMaxHp: activeBoss ? Math.ceil(activeBoss.maxHp) : 0,
      difficulty: this.difficulty,
      downed: this.downed,
      isCoop: Boolean(this.coop),
      spectatingId: specPeer ? specPeer.id : null,
      spectatingName: specPeer ? specPeer.name : '',
      spectatingHp: specPeer ? Math.ceil(specPeer.hp) : 0,
      spectatingMaxHp: specPeer ? Math.ceil(specPeer.maxHp) : 0,
      spectatingKills: specPeer ? specPeer.kills : 0,
      spectatingLevel: specPeer ? specPeer.level : 1,
      spectatingWeapon: specPeer ? specPeer.weapon : null,
      squad: this.buildSquadSnapshot(),
      skills: { ...this.skills },
    });
  }

  private finishRun() {
    if (!this.running) return;
    this.running = false;
    const diffSpec = DIFFICULTY_MAP[this.difficulty];
    const bonusGold = Math.floor((this.elapsedSec * 0.45 + this.kills * 0.42) * diffSpec.goldMult);
    this.emitHud();
    this.callbacks.onGameOver({
      elapsedSec: Math.floor(this.elapsedSec),
      kills: this.kills,
      wave: this.wave,
      goldEarned: this.goldEarned,
      bonusGold,
      difficulty: this.difficulty,
      isCoop: Boolean(this.coop),
      squad: this.buildSquadSnapshot(),
    });
  }

  private pushOutOfObstacles(x: number, z: number, r: number): [number, number] {
    let nx = Math.max(-ARENA_HALF + r, Math.min(ARENA_HALF - r, x));
    let nz = Math.max(-ARENA_HALF + r, Math.min(ARENA_HALF - r, z));
    for (const ob of this.arena.obstacles) {
      const clampedX = Math.max(ob.x - ob.hx, Math.min(ob.x + ob.hx, nx));
      const clampedZ = Math.max(ob.z - ob.hz, Math.min(ob.z + ob.hz, nz));
      const dx = nx - clampedX;
      const dz = nz - clampedZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < r * r) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.001) {
          nx = clampedX + (dx / dist) * r;
          nz = clampedZ + (dz / dist) * r;
        } else {
          const penX = ob.hx + r - Math.abs(nx - ob.x);
          const penZ = ob.hz + r - Math.abs(nz - ob.z);
          if (penX < penZ) nx += nx >= ob.x ? penX : -penX;
          else nz += nz >= ob.z ? penZ : -penZ;
        }
      }
    }
    return [nx, nz];
  }

  private spawnPickup(kind: PickupKind3D, x: number, z: number, value: number) {
    if (this.pickups.length > 105 && kind === 'xp') {
      this.pickups[0].value += value;
      return;
    }
    const mesh = this.vfx.acquirePickupMesh(kind);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);
    this.pickups.push({
      id: this.nextId++,
      kind,
      x,
      z,
      value,
      magnetized: false,
      phase: Math.random() * Math.PI * 2,
      mesh,
    });
  }

  private addShake(mag: number) {
    if (!this.settings.screenShake) return;
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  /** Rate-limited micro-hitstop reserved ONLY for big explosions & Boss kills (never gunfire crits!). */
  private triggerHitstop(sec: number) {
    if (this.coop || this.hitstopCd > 0) return;
    this.hitstopTimer = Math.max(this.hitstopTimer, sec);
    this.hitstopCd = 0.95;
  }

  private explodeAt(x: number, z: number, radius: number, damage: number, colorHex: string, leaveFire = true) {
    this.vfx.spawnShockwave(x, z, radius, colorHex, 0.38);
    this.vfx.spawnBurst(x, 0.8, z, colorHex, 26, 11.5, 1.4);
    this.vfx.spawnBurst(x, 0.6, z, '#FEF08A', 12, 8.5, 1.15);
    this.vfx.spawnDecal(x, z, radius * 0.48, '#09090B');
    this.vfx.flashBlastLight(x, 2.2, z, colorHex, 10);
    if (leaveFire) {
      this.vfx.spawnFirePool(x, z, radius * 0.62, damage * 0.35, 2.5);
    }
    this.addShake(0.58);
    this.triggerHitstop(0.036);
    playExplosionSound();

    if (this.isHostOrSolo()) {
      for (const zmb of this.zombies) {
        if (zmb.hp <= 0) continue;
        const d = Math.hypot(zmb.x - x, zmb.z - z);
        if (d <= radius + zmb.r) {
          const ang = Math.atan2(zmb.z - z, zmb.x - x);
          this.damageZombie(zmb, damage, false, Math.cos(ang) * 10, Math.sin(ang) * 10, this.coop?.selfId, true);
        }
      }
      for (const br of this.arena.barrels) {
        if (!br.alive) continue;
        if (Math.hypot(br.x - x, br.z - z) <= radius + br.r) {
          this.detonateBarrel(br);
        }
      }
    } else {
      for (const zmb of this.zombies) {
        if (zmb.hp <= 0) continue;
        const d = Math.hypot(zmb.x - x, zmb.z - z);
        if (d <= radius + zmb.r) {
          const ang = Math.atan2(zmb.z - z, zmb.x - x);
          this.queueClientHit(zmb, damage, false, Math.cos(ang) * 10, Math.sin(ang) * 10);
        }
      }
    }
  }

  private detonateBarrel(br: ExplosiveBarrel3D) {
    if (!br.alive) return;
    br.alive = false;
    br.respawnTimer = 28;
    br.mesh.visible = false;
    if (this.coop?.isHost) {
      this.callbacks.onCoopSend?.({ t: 'barrel_boom', id: br.id, x: br.x, z: br.z }, 'relay');
    }
    this.explodeAt(br.x, br.z, 6.2, 145 + this.wave * 25, '#FB923C', true);
  }

  private isHostOrSolo(): boolean {
    return !this.coop || this.coop.isHost;
  }

  private spawnDeathEffects(kind: ZombieKind, x: number, z: number) {
    this.vfx.spawnDecal(
      x,
      z,
      kind === 'boss' ? 2.4 : kind === 'brute' ? 1.45 : 0.92,
      kind === 'bloater' ? '#4D7C0F' : '#450A0A',
    );
    this.vfx.spawnBurst(x, 1.0, z, kind === 'bloater' ? '#A3E635' : '#DC2626', kind === 'boss' ? 30 : 10, 8.8, 1.15);
    playZombieDeath(kind);
    if (kind === 'bloater') {
      this.vfx.spawnShockwave(x, z, 3.8, '#A3E635', 0.34);
      playExplosionSound();
      if (!this.downed && Math.hypot(this.px - x, this.pz - z) < 3.6) {
        const blastDmg = Math.round(18 * DIFFICULTY_MAP[this.difficulty].dmgMult);
        this.applySelfDamage(blastDmg);
      }
    } else if (kind === 'boss') {
      this.addShake(0.75);
      this.triggerHitstop(0.045);
      playLevelUpFanfare();
    }
  }

  private queueClientHit(z: ActiveZombie, rawDmg: number, isCrit: boolean, kbX: number, kbZ: number, heavy = false) {
    const dmg = Math.max(1, Math.round(rawDmg * (isCrit ? 2 : 1)));
    z.hitFlash = 0.1;
    z.hitSquash = isCrit ? 1 : 0.72;
    this.showLocalHitFeedback(z, dmg, isCrit, kbX, kbZ, heavy);
    this.pendingClientHits.push([z.id, Math.round(rawDmg), isCrit ? 1 : 0, Math.round(kbX * 10) / 10, Math.round(kbZ * 10) / 10]);
  }

  private showLocalHitFeedback(z: ActiveZombie, dmg: number, isCrit: boolean, kbX: number, kbZ: number, heavy = false) {
    playHitImpact(isCrit, heavy);

    if (this.hitMarkers.length < 18) {
      this.hitMarkers.push({
        x: z.x,
        y: z.kind === 'boss' ? 2.4 : 1.15,
        z: z.z,
        crit: isCrit,
        life: isCrit ? 0.18 : 0.12,
        maxLife: isCrit ? 0.18 : 0.12,
      });
    }

    if (this.settings.damageNumbers && this.floatDmgs.length < 44) {
      this.floatDmgs.push({
        x: z.x + (Math.random() - 0.5) * 0.55,
        y: z.kind === 'boss' ? 3.8 : 2.1,
        z: z.z,
        text: isCrit ? `${dmg}!` : `${dmg}`,
        color: isCrit ? '#FACC15' : '#FFFFFF',
        crit: isCrit,
        life: 0.54,
        maxLife: 0.54,
      });
    }

    const kbLen = Math.hypot(kbX, kbZ);
    const bloodCol = z.kind === 'bloater' ? '#BEF264' : '#EF4444';
    if (kbLen > 0.2) {
      this.vfx.spawnDirectionalBurst(
        z.x,
        1.05,
        z.z,
        kbX / kbLen,
        kbZ / kbLen,
        bloodCol,
        isCrit ? 8 : 4,
        isCrit ? 8.2 : 6.0,
        isCrit ? 1.08 : 0.85,
      );
      if (isCrit) {
        this.vfx.spawnDirectionalBurst(z.x, 1.2, z.z, kbX / kbLen, kbZ / kbLen, '#FDE047', 4, 9.5, 0.75);
      }
    } else {
      this.vfx.spawnBurst(z.x, 1.0, z.z, bloodCol, isCrit ? 7 : 3, 5.8, 0.9);
    }
  }

  private damageZombie(
    z: ActiveZombie,
    rawDmg: number,
    isCrit: boolean,
    kbX = 0,
    kbZ = 0,
    attackerId?: string,
    localFeedback = true,
    heavy = false,
  ) {
    if (!this.isHostOrSolo()) {
      this.queueClientHit(z, rawDmg, isCrit, kbX, kbZ, heavy);
      return;
    }

    const dmg = Math.max(1, Math.round(rawDmg * (isCrit ? 2 : 1)));
    z.hp -= dmg;
    z.hitFlash = 0.105;
    z.hitSquash = isCrit || heavy ? 1.0 : 0.75;
    // Realistic anti-stunlock knockback resistance scaling with difficulty!
    const diffKb = this.difficulty === 'nightmare' ? 0.42 : this.difficulty === 'hard' ? 0.65 : 0.92;
    const baseKb =
      z.kind === 'boss' ? 0.05 : z.kind === 'brute' ? 0.16 : z.kind === 'bloater' ? 0.28 : z.kind === 'runner' ? 0.36 : 0.55;
    const kbMult = baseKb * diffKb;
    z.vx += kbX * kbMult;
    z.vz += kbZ * kbMult;

    if (localFeedback) {
      this.showLocalHitFeedback(z, dmg, isCrit, kbX, kbZ, heavy);
    } else {
      this.vfx.spawnBurst(z.x, 1.0, z.z, z.kind === 'bloater' ? '#BEF264' : '#EF4444', 3, 5, 0.8);
    }

    if (z.hp <= 0) {
      if (!attackerId || attackerId === this.coop?.selfId) {
        this.kills += 1;
      }
      this.scene.remove(z.rig.root);
      releaseZombieRig3D(z.rig);
      this.spawnDeathEffects(z.kind, z.x, z.z);

      let dropKind: 'gold' | 'medkit' | 'magnet' | 'chest' | undefined;
      let dropVal = 0;

      if (z.kind === 'boss') {
        dropKind = 'chest';
        dropVal = 130;
        this.spawnPickup('chest', z.x, z.z, 130);
        this.spawnPickup('medkit', z.x + 1.4, z.z + 0.8, 45);
      } else {
        this.spawnPickup(z.xpValue >= 18 ? 'xpBig' : 'xp', z.x, z.z, z.xpValue);
        if (Math.random() < z.goldChance) {
          dropKind = 'gold';
          dropVal = z.kind === 'brute' ? 16 : 6;
          this.spawnPickup('gold', z.x + 0.65, z.z - 0.3, dropVal);
        } else if (Math.random() < 0.022) {
          dropKind = 'medkit';
          dropVal = 30;
          this.spawnPickup('medkit', z.x - 0.5, z.z + 0.5, 30);
        } else if (Math.random() < 0.012) {
          dropKind = 'magnet';
          dropVal = 1;
          this.spawnPickup('magnet', z.x + 0.4, z.z + 0.6, 1);
        }
      }

      if (this.coop?.isHost) {
        this.callbacks.onCoopSend?.(
          {
            t: 'kill_evt',
            id: z.id,
            kind: z.kind,
            x: Math.round(z.x * 10) / 10,
            z: Math.round(z.z * 10) / 10,
            xp: z.kind === 'boss' ? 0 : z.xpValue,
            drop: dropKind,
            dropVal,
            killerId: attackerId,
          },
          'relay',
        );
      }
    }
  }

  private getAlivePlayers(): { x: number; z: number; id: string }[] {
    const out: { x: number; z: number; id: string }[] = [];
    if (!this.downed) out.push({ x: this.px, z: this.pz, id: this.coop?.selfId ?? 'self' });
    for (const rp of this.remotePeers.values()) {
      if (!rp.downed) out.push({ x: rp.x, z: rp.z, id: rp.id });
    }
    return out;
  }

  private spawnZombie(forceKind?: ZombieKind, forceAngle?: number, forceDist?: number) {
    const alive = this.getAlivePlayers();
    const anchor = alive.length > 0 ? alive[Math.floor(Math.random() * alive.length)] : { x: this.px, z: this.pz };
    const angle = forceAngle ?? Math.random() * Math.PI * 2;
    const dist = forceDist ?? (14.5 + Math.random() * 5.5);
    const [x, z] = this.pushOutOfObstacles(anchor.x + Math.cos(angle) * dist, anchor.z + Math.sin(angle) * dist, 1.0);

    const diffSpec = DIFFICULTY_MAP[this.difficulty];
    const coopScale = this.coop ? 1 + this.remotePeers.size * 0.4 : 1;
    const wIdx = Math.max(0, this.wave - 1);
    const waveScale = (1 + wIdx * 0.44 + wIdx * wIdx * 0.085) * diffSpec.hpMult * coopScale;

    let kind: ZombieKind = forceKind ?? 'walker';
    if (!forceKind) {
      const r = Math.random();
      const allowBloater = this.wave >= 2 || this.difficulty !== 'normal';
      const allowBrute = this.wave >= 2 || this.difficulty === 'nightmare';
      const allowRunner = this.wave >= 2 || this.difficulty !== 'normal' || this.elapsedSec > 10;
      if (allowBloater && r < (this.difficulty === 'nightmare' ? 0.2 : 0.14)) kind = 'bloater';
      else if (allowBrute && r < (this.difficulty === 'nightmare' ? 0.38 : 0.28)) kind = 'brute';
      else if (allowRunner && r < (this.difficulty === 'nightmare' ? 0.72 : 0.56)) kind = 'runner';
      else kind = 'walker';
    }

    const cfgMap: Record<ZombieKind, { r: number; hp: number; speed: number; dmg: number; xp: number; gold: number }> = {
      walker: { r: 0.65, hp: 58, speed: 3.5, dmg: 14, xp: 9, gold: 0.22 },
      runner: { r: 0.56, hp: 44, speed: 6.1, dmg: 13, xp: 11, gold: 0.25 },
      brute: { r: 1.05, hp: 255, speed: 2.75, dmg: 24, xp: 28, gold: 0.55 },
      bloater: { r: 0.85, hp: 120, speed: 3.15, dmg: 20, xp: 20, gold: 0.38 },
      boss: { r: 1.55, hp: 2200, speed: 3.85, dmg: 34, xp: 100, gold: 1 },
    };
    const cfg = cfgMap[kind];
    const rig = acquireZombieRig3D(kind);
    rig.root.position.set(x, 0, z);
    this.scene.add(rig.root);

    const maxHp = Math.round(cfg.hp * waveScale);
    this.zombies.push({
      id: this.nextId++,
      kind,
      x,
      z,
      targetX: x,
      targetZ: z,
      vx: 0,
      vz: 0,
      r: cfg.r,
      hp: maxHp,
      maxHp,
      speed: (cfg.speed + Math.min(2.2, wIdx * 0.2)) * diffSpec.speedMult,
      damage: Math.round(cfg.dmg * diffSpec.dmgMult * (1 + wIdx * 0.14)),
      xpValue: cfg.xp,
      goldChance: cfg.gold,
      hitFlash: 0,
      hitSquash: 0,
      walkPhase: Math.random() * Math.PI * 2,
      yaw: 0,
      targetYaw: 0,
      bossChargeCd: 4.0,
      bossTelegraph: 0,
      spitCd: 2.2 + Math.random() * 1.6,
      rig,
    });
  }

  private stepSimulation(dt: number) {
    const diffSpec = DIFFICULTY_MAP[this.difficulty];
    if (this.isHostOrSolo()) {
      this.elapsedSec += dt;
      this.wave = 1 + Math.floor(this.elapsedSec / 25);
    }

    const outfitSpec = OUTFIT_MAP[this.outfit];
    const weaponSpec = WEAPON_MAP[this.weapon];
    const sk = this.skills;

    const dmgMult = 1 + (this.meta.metaLevels.attack ?? 0) * 0.1 + (outfitSpec.bonus.damage ?? 0) + (sk.damage ?? 0) * 0.24;
    const speedMult = 1 + (this.meta.metaLevels.agility ?? 0) * 0.06 + (outfitSpec.bonus.speed ?? 0) + (sk.boots ?? 0) * 0.14;
    const critChance = Math.min(0.75, 0.08 + (outfitSpec.bonus.crit ?? 0) + (sk.crit ?? 0) * 0.12);
    const pickupRadius = 4.2 * (1 + (this.meta.metaLevels.greed ?? 0) * 0.2 + (outfitSpec.bonus.pickup ?? 0) + (sk.magnet ?? 0) * 0.45);
    const goldMult = (1 + (this.meta.metaLevels.greed ?? 0) * 0.2) * diffSpec.goldMult;

    // 1. Player Movement (disabled while downed in co-op)
    let mx = 0;
    let mz = 0;
    if (!this.downed) {
      if (this.keys.has('w') || this.keys.has('arrowup')) mz -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) mz += 1;
      if (this.keys.has('a') || this.keys.has('arrowleft')) mx -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) mx += 1;
      if (this.joystick.active) {
        mx += this.joystick.dx;
        mz += this.joystick.dy;
      }
    }
    const mLen = Math.hypot(mx, mz);
    if (mLen > 0.01) {
      const spd = 8.4 * speedMult;
      const [nx, nz] = this.pushOutOfObstacles(this.px + (mx / mLen) * spd * dt, this.pz + (mz / mLen) * spd * dt, 0.65);
      this.px = nx;
      this.pz = nz;
      this.walkPhase += dt * 13.5;
      this.moving = true;
    } else {
      this.moving = false;
    }

    this.recoil = Math.max(0, this.recoil - dt * 6.8);
    this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 15);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 4);
    this.invuln = Math.max(0, this.invuln - dt);
    this.hitstopCd = Math.max(0, this.hitstopCd - dt);
    this.shakeMag = Math.max(0, this.shakeMag - dt * 2.4);
    this.bossBannerTimer = Math.max(0, this.bossBannerTimer - dt);
    this.statusBannerTimer = Math.max(0, this.statusBannerTimer - dt);
    if (!this.downed && (sk.vitality ?? 0) > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + (sk.vitality ?? 0) * 1.4 * dt);
    }

    // Update downed ring pulse
    this.selfDownRing.visible = this.downed;
    if (this.downed) {
      this.selfDownRing.position.set(this.px, 0.06, this.pz);
      this.selfDownRing.scale.setScalar(1 + Math.sin(this.time * 7) * 0.12);
    }

    // Update Remote Teammates (3D interpolation + Co-op Rescue!)
    for (const rp of this.remotePeers.values()) {
      rp.x += (rp.tx - rp.x) * Math.min(1, dt * 12);
      rp.z += (rp.tz - rp.z) * Math.min(1, dt * 12);
      let dyaw = rp.tyaw - rp.yaw;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      rp.yaw += dyaw * Math.min(1, dt * 14);
      rp.muzzleFlash = Math.max(0, rp.muzzleFlash - dt * 14);
      rp.recoil = Math.max(0, rp.recoil - dt * 7);
      if (rp.moving && !rp.downed) rp.walkPhase += dt * 13;

      rp.rig.root.position.set(rp.x, rp.downed ? -0.35 : 0, rp.z);
      rp.rig.root.rotation.y = rp.yaw;
      rp.rig.root.rotation.x = rp.downed ? -Math.PI * 0.42 : 0;
      updateSurvivorRig3D(rp.rig, {
        time: this.time,
        walkPhase: rp.walkPhase,
        moving: rp.moving && !rp.downed,
        recoil: rp.recoil,
        muzzleFlash: rp.muzzleFlash,
        hurtFlash: 0,
        firing: rp.firing && !rp.downed,
      });

      rp.downRing.visible = rp.downed;
      if (rp.downed) {
        rp.downRing.position.set(rp.x, 0.06, rp.z);
        rp.downRing.scale.setScalar(1 + Math.sin(this.time * 7) * 0.12);
        // Stand close to revive downed ally!
        if (!this.downed && Math.hypot(rp.x - this.px, rp.z - this.pz) < 2.7) {
          rp.reviveProgress += dt;
          if (rp.reviveProgress >= 2.2) {
            rp.reviveProgress = 0;
            rp.downed = false;
            rp.hp = Math.round(rp.maxHp * 0.5);
            this.vfx.spawnShockwave(rp.x, rp.z, 4.0, '#22C55E', 0.4);
            playReviveSound();
            this.statusBanner = `已扶起队友 ${rp.name}！`;
            this.statusBannerTimer = 2.2;
            this.callbacks.onCoopSend?.(
              { t: 'revive_evt', targetId: rp.id, rescuerName: this.coop?.selfName ?? '队友' },
              'relay',
            );
          }
        } else {
          rp.reviveProgress = Math.max(0, rp.reviveProgress - dt * 0.8);
        }
      } else {
        rp.reviveProgress = 0;
      }
    }

    // Host checks if ALL squadmates are downed -> Squad Wipe Game Over!
    if (this.coop?.isHost && !this.squadOverSent) {
      const anyAlive = !this.downed || [...this.remotePeers.values()].some((p) => !p.downed);
      if (!anyAlive) {
        this.squadOverSent = true;
        this.callbacks.onCoopSend?.({ t: 'squad_over', sec: Math.floor(this.elapsedSec), wave: this.wave }, 'broadcast');
        this.finishRun();
        return;
      }
    }

    if (this.isHostOrSolo()) {
      for (const br of this.arena.barrels) {
        if (!br.alive) {
          br.respawnTimer -= dt;
          if (br.respawnTimer <= 0 && Math.hypot(br.x - this.px, br.z - this.pz) > 8) {
            br.alive = true;
            br.hp = br.maxHp;
            br.mesh.visible = true;
          }
        }
      }

      // 2. Host/Solo Spawns Zombies, 360° Encirclement Surges & Periodic Boss
      this.spawnCd -= dt;
      const coopCapBoost = this.coop ? this.remotePeers.size * 12 : 0;
      const maxZombies = Math.min(92, Math.round((26 + this.wave * 9) * diffSpec.spawnMult) + coopCapBoost);
      if (this.spawnCd <= 0 && this.zombies.length < maxZombies) {
        const batch = Math.min(6, Math.max(1, Math.round((1.5 + Math.floor(this.wave / 2)) * diffSpec.spawnMult)));
        for (let b = 0; b < batch; b += 1) {
          if (this.zombies.length >= maxZombies) break;
          this.spawnZombie();
        }
        this.spawnCd = Math.max(0.22, (0.95 - this.wave * 0.07) / diffSpec.spawnMult);
      }

      // 360° Anti-AFK Encirclement Surge: spawns a coordinated ring from all directions!
      this.surgeCd -= dt;
      if (this.surgeCd <= 0) {
        this.surgeCd = this.difficulty === 'nightmare' ? 7.5 : this.difficulty === 'hard' ? 10.5 : 14.5;
        const ringCount = Math.min(12, Math.round((5 + this.wave) * (this.difficulty === 'nightmare' ? 1.35 : 1)));
        const baseA = Math.random() * Math.PI * 2;
        for (let r = 0; r < ringCount; r += 1) {
          if (this.zombies.length >= maxZombies + 6) break;
          const ang = baseA + (r / ringCount) * Math.PI * 2;
          const rk: ZombieKind = r % 3 === 0 ? 'runner' : r % 5 === 0 ? 'bloater' : 'walker';
          this.spawnZombie(rk, ang, 14.5 + (r % 2) * 1.5);
        }
      }

      if (this.elapsedSec >= this.nextBossAt) {
        this.nextBossAt += diffSpec.bossIntervalSec;
        this.bossBannerTimer = 3.4;
        this.spawnZombie('boss');
        playBossSiren();
      }
    }

    // Periodic ambient zombie groans & growls near active camera (works while spectating too!)
    this.groanCd -= dt;
    if (this.groanCd <= 0 && this.zombies.length > 0) {
      this.groanCd = 2.0 + Math.random() * 2.2;
      const nearby = this.zombies.filter((z) => z.hp > 0 && Math.hypot(z.x - this.camX, z.z - this.camZ) < 19);
      if (nearby.length > 0) {
        const picked = nearby[Math.floor(Math.random() * nearby.length)];
        playZombieGroan(picked.kind);
      }
    }

    // 3. Auto-Aim & Main Weapon Fire
    let nearest: ActiveZombie | null = null;
    let nearestDist = weaponSpec.range + 4;
    if (!this.downed) {
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const d = Math.hypot(z.x - this.px, z.z - this.pz);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = z;
        }
      }
    }
    if (nearest) {
      const targetYaw = Math.atan2(nearest.x - this.px, nearest.z - this.pz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 18);
    } else if (mLen > 0.01) {
      const targetYaw = Math.atan2(mx, mz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 12);
    }

    if (this.playerRig) {
      this.playerRig.root.position.set(this.px, this.downed ? -0.35 : 0, this.pz);
      this.playerRig.root.rotation.y = this.yaw;
      this.playerRig.root.rotation.x = this.downed ? -Math.PI * 0.42 : 0;
    }

    this.fireCd -= dt;
    this.firingNow = Boolean(nearest) && !this.downed;
    if (this.fireCd <= 0 && nearest && this.playerRig && !this.downed) {
      const rof = weaponSpec.fireRate * (1 + (sk.rapidfire ?? 0) * 0.22);
      this.fireCd = 1 / rof;
      this.recoil = 1;
      this.muzzleFlash = 1;

      this.playerRig.root.updateMatrixWorld(true);
      this.playerRig.weaponModel.muzzle.getWorldPosition(this.tmpMuzzle);
      const mx0 = this.tmpMuzzle.x;
      const my0 = this.tmpMuzzle.y;
      const mz0 = this.tmpMuzzle.z;

      const aimX = Math.sin(this.yaw);
      const aimZ = Math.cos(this.yaw);
      const totalPellets = weaponSpec.pellets + (sk.multishot ?? 0);
      const totalPierce = weaponSpec.pierce + (sk.pierce ?? 0);
      const isHeavyGun = weaponSpec.id === 'shotgun' || weaponSpec.id === 'railgun' || weaponSpec.id === 'plasma';

      this.vfx.flashMuzzleLight(mx0, my0 + 0.3, mz0, weaponSpec.color, weaponSpec.id === 'shotgun' ? 8.5 : 5.8);
      if (!weaponSpec.isBeam && weaponSpec.id !== 'plasma') {
        this.vfx.spawnShellCasing(this.px, 1.15, this.pz, aimX, aimZ);
      }
      playWeaponShot(this.weapon);

      if (this.coop) {
        this.callbacks.onCoopSend?.(
          {
            t: 'p_shot',
            x: Math.round(mx0 * 10) / 10,
            y: Math.round(my0 * 10) / 10,
            z: Math.round(mz0 * 10) / 10,
            yaw: Math.round(this.yaw * 100) / 100,
            weapon: this.weapon,
          },
          'relay',
        );
      }

      if (weaponSpec.isBeam) {
        for (let i = 0; i < totalPellets; i += 1) {
          const off = totalPellets > 1 ? (i - (totalPellets - 1) / 2) * 0.08 : 0;
          const a = this.yaw + off;
          const ux = Math.sin(a);
          const uz = Math.cos(a);
          this.vfx.spawnBeam(mx0, my0, mz0, mx0 + ux * weaponSpec.range, my0, mz0 + uz * weaponSpec.range, weaponSpec.color, true, 0.22);

          let hits = 0;
          const sorted = [...this.zombies]
            .filter((z) => z.hp > 0)
            .sort((z1, z2) => Math.hypot(z1.x - this.px, z1.z - this.pz) - Math.hypot(z2.x - this.px, z2.z - this.pz));
          for (const z of sorted) {
            const dx = z.x - mx0;
            const dz = z.z - mz0;
            const proj = dx * ux + dz * uz;
            if (proj < 0 || proj > weaponSpec.range) continue;
            if (Math.abs(dx * -uz + dz * ux) <= z.r + 0.45) {
              this.damageZombie(
                z,
                weaponSpec.damage * dmgMult,
                Math.random() < critChance,
                ux * weaponSpec.knockback,
                uz * weaponSpec.knockback,
                this.coop?.selfId,
                true,
                true,
              );
              hits += 1;
              if (hits > totalPierce) break;
            }
          }
          for (const br of this.arena.barrels) {
            if (!br.alive) continue;
            const dx = br.x - mx0;
            const dz = br.z - mz0;
            const proj = dx * ux + dz * uz;
            if (proj > 0 && proj < weaponSpec.range && Math.abs(dx * -uz + dz * ux) <= br.r + 0.3) {
              if (this.isHostOrSolo()) this.detonateBarrel(br);
              else this.pendingClientBarrels.push(br.id);
            }
          }
        }
      } else {
        for (let i = 0; i < totalPellets; i += 1) {
          const fan =
            totalPellets > 1
              ? (i - (totalPellets - 1) / 2) * (weaponSpec.spread / Math.max(1, totalPellets - 1) + 0.035)
              : (Math.random() - 0.5) * weaponSpec.spread;
          const a = this.yaw + fan;
          const ux = Math.sin(a);
          const uz = Math.cos(a);
          const isOrb = weaponSpec.splashRadius > 0;
          const bMesh = this.acquireBulletMesh(weaponSpec.color, isOrb);
          bMesh.position.set(mx0, my0, mz0);
          bMesh.rotation.set(Math.PI / 2, 0, -a);

          this.bullets.push({
            x: mx0,
            z: mz0,
            vx: ux * weaponSpec.bulletSpeed,
            vz: uz * weaponSpec.bulletSpeed,
            damage: weaponSpec.damage * dmgMult,
            crit: Math.random() < critChance,
            pierceLeft: totalPierce,
            hitIds: new Set(),
            knockback: weaponSpec.knockback,
            splashRadius: weaponSpec.splashRadius,
            life: weaponSpec.range / weaponSpec.bulletSpeed,
            heavy: isHeavyGun,
            isOrb,
            mesh: bMesh,
          });
        }
      }
    }

    // 4. 3D Roguelite Gadgets (active while alive)
    const sawLv = this.downed ? 0 : sk.sawblade ?? 0;
    const sawCount = sawLv > 0 ? sawLv + 1 : 0;
    if (sawCount > 0) {
      this.sawAngle += dt * (3.6 + sawLv * 0.45);
      const sawR = 3.25;
      for (let i = 0; i < sawCount; i += 1) {
        const a = this.sawAngle + (Math.PI * 2 * i) / sawCount;
        const sx = this.px + Math.cos(a) * sawR;
        const sz = this.pz + Math.sin(a) * sawR;
        for (const z of this.zombies) {
          if (z.hp <= 0 || z.hitFlash > 0) continue;
          if (Math.hypot(z.x - sx, z.z - sz) <= z.r + 0.9) {
            const ang = Math.atan2(z.z - this.pz, z.x - this.px);
            playSawCleave();
            this.damageZombie(
              z,
              (22 + sawLv * 7) * dmgMult,
              Math.random() < critChance,
              Math.cos(ang) * 6.5,
              Math.sin(ang) * 6.5,
              this.coop?.selfId,
              true,
              true,
            );
          }
        }
      }
    }

    const droneLv = this.downed ? 0 : sk.drone ?? 0;
    const droneCount = droneLv > 0 ? Math.min(3, Math.ceil(droneLv / 1.5)) : 0;
    if (droneCount > 0) {
      this.droneAngle += dt * 1.9;
      this.droneCd -= dt;
      if (this.droneCd <= 0 && nearest) {
        this.droneCd = Math.max(0.24, 0.72 - droneLv * 0.09);
        for (const dp of this.vfx.getDronePositions()) {
          const dx = nearest.x - dp.x;
          const dz = nearest.z - dp.z;
          const dLen = Math.hypot(dx, dz) || 1;
          const bMesh = this.acquireBulletMesh('#22D3EE', false);
          bMesh.position.set(dp.x, dp.y, dp.z);
          bMesh.rotation.set(Math.PI / 2, 0, -Math.atan2(dx, dz));
          this.bullets.push({
            x: dp.x,
            z: dp.z,
            vx: (dx / dLen) * 32,
            vz: (dz / dLen) * 32,
            damage: (17 + droneLv * 5) * dmgMult,
            crit: Math.random() < critChance,
            pierceLeft: 0,
            hitIds: new Set(),
            knockback: 2.5,
            splashRadius: 0,
            life: 0.75,
            isOrb: false,
            mesh: bMesh,
          });
        }
      }
    }

    this.vfx.syncOrbitalGadgets(this.px, this.pz, sawCount, this.sawAngle, droneCount, this.droneAngle, this.time);

    const moloLv = this.downed ? 0 : sk.molotov ?? 0;
    if (moloLv > 0) {
      this.molotovCd -= dt;
      if (this.molotovCd <= 0 && this.zombies.length > 0) {
        this.molotovCd = Math.max(1.8, 3.9 - moloLv * 0.35);
        const throws = Math.min(3, Math.ceil(moloLv / 2));
        for (let t = 0; t < throws; t += 1) {
          const target = this.zombies[Math.floor(Math.random() * this.zombies.length)];
          if (!target) continue;
          const r = 2.8 + moloLv * 0.35;
          this.vfx.spawnFirePool(target.x, target.z, r, (26 + moloLv * 12) * dmgMult, 3.8);
          this.vfx.spawnShockwave(target.x, target.z, r, '#FB923C', 0.32);
        }
      }
    }

    const teslaLv = this.downed ? 0 : sk.tesla ?? 0;
    if (teslaLv > 0) {
      this.teslaCd -= dt;
      if (this.teslaCd <= 0 && nearest && nearestDist < 18) {
        this.teslaCd = Math.max(1.2, 2.9 - teslaLv * 0.3);
        const chains = teslaLv + 2;
        const visited = new Set<number>();
        let cx = this.px;
        let cz = this.pz;
        for (let c = 0; c < chains; c += 1) {
          let bestZ: ActiveZombie | null = null;
          let bestD = 12;
          for (const z of this.zombies) {
            if (z.hp <= 0 || visited.has(z.id)) continue;
            const d = Math.hypot(z.x - cx, z.z - cz);
            if (d < bestD) {
              bestD = d;
              bestZ = z;
            }
          }
          if (!bestZ) break;
          visited.add(bestZ.id);
          this.vfx.spawnBeam(cx, 1.35, cz, bestZ.x, 1.25, bestZ.z, '#C084FC', true, 0.26);
          this.damageZombie(bestZ, (36 + teslaLv * 14) * dmgMult, Math.random() < critChance, 0, 0, this.coop?.selfId, true, true);
          cx = bestZ.x;
          cz = bestZ.z;
        }
        playTeslaSound();
      }
    }

    // 5. Fire Pool DPS
    for (const fp of this.vfx.firePools) {
      if (fp.dps <= 0) continue;
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        if (Math.hypot(z.x - fp.x, z.z - fp.z) <= fp.r + z.r * 0.5) {
          if (this.isHostOrSolo()) {
            z.hp -= fp.dps * dt;
            if (Math.random() < 0.08) z.hitFlash = 0.05;
            if (z.hp <= 0) this.damageZombie(z, 1, false, 0, 0, this.coop?.selfId, false);
          } else if (Math.random() < dt * 4) {
            this.queueClientHit(z, fp.dps * 0.25, false, 0, 0);
          }
        }
      }
    }

    // 6. Bullets & Collisions
    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      b.mesh.position.x = b.x;
      b.mesh.position.z = b.z;

      let remove = b.life <= 0 || Math.abs(b.x) > ARENA_HALF || Math.abs(b.z) > ARENA_HALF;

      if (!remove && !b.cosmetic) {
        for (const br of this.arena.barrels) {
          if (!br.alive) continue;
          if (Math.hypot(br.x - b.x, br.z - b.z) <= br.r + 0.3) {
            br.hp -= b.damage;
            this.vfx.spawnBurst(b.x, 0.8, b.z, '#FACC15', 5, 5);
            if (br.hp <= 0) {
              if (this.isHostOrSolo()) this.detonateBarrel(br);
              else this.pendingClientBarrels.push(br.id);
            }
            remove = true;
            break;
          }
        }
      }

      if (!remove && !b.cosmetic) {
        for (const z of this.zombies) {
          if (z.hp <= 0 || b.hitIds.has(z.id)) continue;
          if (Math.hypot(z.x - b.x, z.z - b.z) <= z.r + 0.38) {
            b.hitIds.add(z.id);
            const blen = Math.hypot(b.vx, b.vz) || 1;
            if (b.splashRadius > 0) {
              this.explodeAt(b.x, b.z, b.splashRadius, b.damage, '#E879F9', true);
              remove = true;
              break;
            }
            this.damageZombie(
              z,
              b.damage,
              b.crit,
              (b.vx / blen) * b.knockback,
              (b.vz / blen) * b.knockback,
              this.coop?.selfId,
              true,
              Boolean(b.heavy),
            );
            if (b.pierceLeft > 0) b.pierceLeft -= 1;
            else {
              remove = true;
              break;
            }
          }
        }
      }

      if (remove) {
        this.releaseBulletMesh(b.mesh, b.isOrb);
        this.bullets.splice(i, 1);
      }
    }

    // 6b. Enemy Ranged Acid / Boss Projectiles (punishes standing still!)
    for (let i = this.enemyBullets.length - 1; i >= 0; i -= 1) {
      const ep = this.enemyBullets[i];
      ep.x += ep.vx * dt;
      ep.z += ep.vz * dt;
      ep.life -= dt;
      ep.mesh.position.x = ep.x;
      ep.mesh.position.z = ep.z;

      let rm = ep.life <= 0 || Math.abs(ep.x) > ARENA_HALF || Math.abs(ep.z) > ARENA_HALF;
      if (!rm && !this.downed && Math.hypot(this.px - ep.x, this.pz - ep.z) <= ep.r + 0.6) {
        this.vfx.spawnBurst(ep.x, 1.0, ep.z, '#A3E635', 6, 6, 0.9);
        this.applySelfDamage(ep.damage);
        rm = true;
      }
      if (rm) {
        this.releaseEnemyProjectile(ep);
        this.enemyBullets.splice(i, 1);
      }
    }

    // 7. Zombies Movement (Host simulates AI chasing nearest alive player; Client smoothly interpolates!)
    if (this.isHostOrSolo()) {
      this.zombies = this.zombies.filter((z) => z.hp > 0);
      const aliveTargets = this.getAlivePlayers();
      for (let i = 0; i < this.zombies.length; i += 1) {
        const z = this.zombies[i];
        z.hitFlash = Math.max(0, z.hitFlash - dt);
        z.hitSquash = Math.max(0, z.hitSquash - dt * 7.5);

        // Chase nearest alive player in the squad!
        let tx = this.px;
        let tz = this.pz;
        let bestD = Infinity;
        for (const t of aliveTargets) {
          const td = Math.hypot(t.x - z.x, t.z - z.z);
          if (td < bestD) {
            bestD = td;
            tx = t.x;
            tz = t.z;
          }
        }

        const dx = tx - z.x;
        const dz = tz - z.z;
        const dist = Math.hypot(dx, dz) || 1;
        z.yaw = Math.atan2(dx, dz);

        let spd = z.speed;
        if (z.kind === 'boss') {
          z.bossChargeCd -= dt;
          z.spitCd -= dt;
          if (z.bossTelegraph > 0) {
            z.bossTelegraph -= dt;
            spd = z.speed * 0.2;
            if (z.bossTelegraph <= 0) {
              z.vx += (dx / dist) * 18;
              z.vz += (dz / dist) * 18;
              this.vfx.spawnShockwave(z.x, z.z, 4.5, '#EF4444', 0.36);
              this.addShake(0.4);
              playZombieGroan('boss');
            }
          } else if (z.bossChargeCd <= 0 && dist < 16) {
            z.bossTelegraph = 0.75;
            z.bossChargeCd = 4.6;
          } else if (z.spitCd <= 0 && dist < 18) {
            z.spitCd = this.difficulty === 'nightmare' ? 2.1 : 2.8;
            const baseA = Math.atan2(dz, dx);
            for (const spread of [-0.24, 0, 0.24]) {
              const a = baseA + spread;
              const pSpd = 10.5 * diffSpec.speedMult;
              this.spawnEnemyProjectile(z.x, z.z, Math.cos(a) * pSpd, Math.sin(a) * pSpd, Math.round(z.damage * 0.75), true);
            }
          }
        } else if (z.kind === 'bloater') {
          z.spitCd -= dt;
          if (z.spitCd <= 0 && dist < 16 && dist > 3.5) {
            z.spitCd = this.difficulty === 'nightmare' ? 2.4 : this.difficulty === 'hard' ? 3.1 : 3.9;
            const pSpd = 9.2 * diffSpec.speedMult;
            this.spawnEnemyProjectile(z.x, z.z, (dx / dist) * pSpd, (dz / dist) * pSpd, Math.round(z.damage * 0.8), false);
          }
        }

        const [nx, nz] = this.pushOutOfObstacles(z.x + ((dx / dist) * spd + z.vx) * dt, z.z + ((dz / dist) * spd + z.vz) * dt, z.r * 0.85);
        z.x = nx;
        z.z = nz;
        z.vx *= Math.pow(0.05, dt);
        z.vz *= Math.pow(0.05, dt);
        z.walkPhase += dt * (z.kind === 'runner' ? 14 : 7.5);

        for (let j = i + 1; j < Math.min(this.zombies.length, i + 9); j += 1) {
          const o = this.zombies[j];
          const sx = z.x - o.x;
          const sz = z.z - o.z;
          const sd = Math.hypot(sx, sz);
          const minD = (z.r + o.r) * 0.82;
          if (sd > 0.01 && sd < minD) {
            const push = (minD - sd) * 0.32;
            z.x += (sx / sd) * push;
            z.z += (sz / sd) * push;
            o.x -= (sx / sd) * push;
            o.z -= (sz / sd) * push;
          }
        }

        z.rig.root.position.set(z.x, 0, z.z);
        z.rig.root.rotation.y = z.yaw;
        updateZombieRig3D(z.rig, {
          time: this.time,
          walkPhase: z.walkPhase,
          hitFlash: z.hitFlash,
          hitSquash: z.hitSquash,
          telegraph: z.bossTelegraph,
        });
      }
    } else {
      // Client smooth zombie interpolation
      for (const z of this.zombies) {
        z.hitFlash = Math.max(0, z.hitFlash - dt);
        z.hitSquash = Math.max(0, z.hitSquash - dt * 7.5);
        z.x += (z.targetX - z.x) * Math.min(1, dt * 11);
        z.z += (z.targetZ - z.z) * Math.min(1, dt * 11);
        let dy = z.targetYaw - z.yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        z.yaw += dy * Math.min(1, dt * 12);
        z.walkPhase += dt * (z.kind === 'runner' ? 14 : 7.5);
        z.rig.root.position.set(z.x, 0, z.z);
        z.rig.root.rotation.y = z.yaw;
        updateZombieRig3D(z.rig, {
          time: this.time,
          walkPhase: z.walkPhase,
          hitFlash: z.hitFlash,
          hitSquash: z.hitSquash,
          telegraph: z.bossTelegraph,
        });
      }
    }

    // Contact Damage to local player
    if (!this.downed && this.invuln <= 0) {
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        if (Math.hypot(this.px - z.x, this.pz - z.z) < z.r + 0.65) {
          this.applySelfDamage(z.damage);
          if (!this.running) return;
          break;
        }
      }
    }

    // 8. Pickups & Level-Up
    let leveledUp = false;
    for (let i = this.pickups.length - 1; i >= 0; i -= 1) {
      const pk = this.pickups[i];
      pk.mesh.rotation.y += dt * 3.2;
      pk.mesh.position.y = Math.sin(this.time * 4.5 + pk.phase) * 0.14;

      if (!this.downed) {
        const dx = this.px - pk.x;
        const dz = this.pz - pk.z;
        const dist = Math.hypot(dx, dz) || 1;
        if (dist < pickupRadius || pk.magnetized) {
          pk.magnetized = true;
          pk.x += (dx / dist) * 20 * dt;
          pk.z += (dz / dist) * 20 * dt;
          pk.mesh.position.x = pk.x;
          pk.mesh.position.z = pk.z;
        }

        if (dist < 1.1) {
          if (pk.kind === 'xp' || pk.kind === 'xpBig') {
            this.xp += pk.value;
            playPickupSound('xp');
            if (this.xp >= this.xpNext) {
              this.xp -= this.xpNext;
              this.level += 1;
              this.xpNext = Math.round(30 + this.level * 18 + Math.pow(this.level, 1.38) * 6);
              leveledUp = true;
            }
          } else if (pk.kind === 'gold') {
            this.goldEarned += Math.round(pk.value * goldMult);
            playPickupSound('gold');
          } else if (pk.kind === 'medkit') {
            this.hp = Math.min(this.maxHp, this.hp + pk.value);
            this.vfx.spawnBurst(this.px, 1.1, this.pz, '#4ADE80', 12, 6);
            playPickupSound('medkit');
          } else if (pk.kind === 'magnet') {
            for (const o of this.pickups) {
              if (o.kind === 'xp' || o.kind === 'xpBig' || o.kind === 'gold') o.magnetized = true;
            }
            this.vfx.spawnShockwave(this.px, this.pz, 10, '#38BDF8', 0.45);
            playPickupSound('magnet');
          } else if (pk.kind === 'chest') {
            this.goldEarned += Math.round(pk.value * goldMult);
            this.level += 1;
            this.xpNext = Math.round(30 + this.level * 18 + Math.pow(this.level, 1.38) * 6);
            leveledUp = true;
            playPickupSound('chest');
          }
          this.vfx.releasePickupMesh(pk.kind, pk.mesh);
          this.pickups.splice(i, 1);
        }
      }
    }

    if (leveledUp) {
      const choices = rollThreeSkills(this.skills);
      if (choices.length > 0) {
        if (!this.coop) this.paused = true;
        else this.invuln = Math.max(this.invuln, 2.5);
        playLevelUpFanfare();
        this.emitHud();
        this.callbacks.onLevelUp(this.level, choices);
      }
    }

    if (this.playerRig) {
      updateSurvivorRig3D(this.playerRig, {
        time: this.time,
        walkPhase: this.walkPhase,
        moving: this.moving && !this.downed,
        recoil: this.recoil,
        muzzleFlash: this.muzzleFlash,
        hurtFlash: this.hurtFlash,
        firing: this.firingNow,
      });
    }

    // 9. Outgoing Co-op Network Sync
    if (this.coop) {
      this.netStateCd -= dt;
      if (this.netStateCd <= 0) {
        this.netStateCd = 0.068;
        this.callbacks.onCoopSend?.(
          {
            t: 'p_state',
            name: this.coop.selfName,
            x: Math.round(this.px * 10) / 10,
            z: Math.round(this.pz * 10) / 10,
            yaw: Math.round(this.yaw * 100) / 100,
            hp: Math.ceil(this.hp),
            maxHp: Math.ceil(this.maxHp),
            level: this.level,
            kills: this.kills,
            weapon: this.weapon,
            outfit: this.outfit,
            moving: this.moving,
            firing: this.firingNow,
            downed: this.downed,
          },
          'relay',
        );
      }

      if (this.coop.isHost) {
        this.netSnapCd -= dt;
        if (this.netSnapCd <= 0) {
          this.netSnapCd = 0.085;
          let bMask = 0;
          for (let i = 0; i < this.arena.barrels.length; i += 1) {
            if (this.arena.barrels[i].alive) bMask |= 1 << i;
          }
          const zList: [number, number, number, number, number, number, number][] = [];
          for (let i = 0; i < Math.min(this.zombies.length, 70); i += 1) {
            const z = this.zombies[i];
            if (z.hp <= 0) continue;
            zList.push([
              z.id,
              ZOMBIE_KINDS.indexOf(z.kind),
              Math.round(z.x * 10),
              Math.round(z.z * 10),
              Math.round(z.yaw * 100),
              Math.ceil(z.hp),
              Math.ceil(z.maxHp),
            ]);
          }
          this.callbacks.onCoopSend?.(
            {
              t: 'world_snap',
              sec: Math.round(this.elapsedSec * 10) / 10,
              wave: this.wave,
              diff: this.difficulty,
              barrels: bMask,
              z: zList,
            },
            'relay',
          );
        }
      } else {
        this.netHitCd -= dt;
        if (this.netHitCd <= 0 && (this.pendingClientHits.length > 0 || this.pendingClientBarrels.length > 0)) {
          this.netHitCd = 0.055;
          this.callbacks.onCoopSend?.(
            {
              t: 'hit_batch',
              hits: this.pendingClientHits.splice(0, 32),
              ...(this.pendingClientBarrels.length > 0
                ? { barrels: this.pendingClientBarrels.splice(0, 8) }
                : {}),
            },
            'relay',
          );
        }
      }
    }

    const specPeer = this.resolveSpectatePeer();
    const camTargetX = specPeer ? specPeer.x : this.px;
    const camTargetZ = specPeer ? specPeer.z : this.pz;
    this.camX += (camTargetX - this.camX) * Math.min(1, dt * 7.5);
    this.camZ += (camTargetZ - this.camZ) * Math.min(1, dt * 7.5);

    this.floatDmgs = this.floatDmgs.filter((f) => {
      f.life -= dt;
      f.y += dt * 1.5;
      return f.life > 0;
    });
    this.hitMarkers = this.hitMarkers.filter((hm) => {
      hm.life -= dt;
      return hm.life > 0;
    });

    this.hudTick += dt;
    if (this.hudTick >= 0.12) {
      this.hudTick = 0;
      this.emitHud();
    }
  }

  private renderHudOverlay() {
    const ctx = this.hudCtx;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.hudCanvas.width / dpr;
    const h = this.hudCanvas.height / dpr;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const project = (wx: number, wy: number, wz: number): [number, number, boolean] => {
      this.tmpProj.set(wx, wy, wz).project(this.camera);
      const visible = this.tmpProj.z < 1;
      return [(this.tmpProj.x * 0.5 + 0.5) * w, (-this.tmpProj.y * 0.5 + 0.5) * h, visible];
    };

    // Lobby teammate name tags over 3D models
    if (this.mode === 'lobby') {
      for (const lp of this.lobbyPeerRigs) {
        const [sx, sy, vis] = project(lp.rig.root.position.x, 2.2, lp.rig.root.position.z);
        if (!vis) continue;
        ctx.font = '700 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(15, 18, 24, 0.72)';
        const tw = ctx.measureText(lp.name).width + 14;
        ctx.fillRect(sx - tw / 2, sy - 10, tw, 20);
        ctx.fillStyle = '#F1F5F9';
        ctx.fillText(lp.name, sx, sy);
      }
      ctx.restore();
      return;
    }

    // 1. Under-Foot Player HP Bar
    const [psx, psy, pvis] = project(this.px, -0.1, this.pz + 0.85);
    if (pvis) {
      const bw = 48;
      const bh = 6;
      ctx.fillStyle = 'rgba(12, 15, 20, 0.85)';
      ctx.fillRect(psx - bw / 2 - 1, psy - 1, bw + 2, bh + 2);
      const ratio = Math.max(0, Math.min(1, this.hp / Math.max(1, this.maxHp)));
      ctx.fillStyle = this.downed ? '#E5A93C' : ratio > 0.35 ? '#22C55E' : '#EF4444';
      ctx.fillRect(psx - bw / 2, psy, bw * ratio, bh);
    }

    // 2. Co-op Teammate Overhead Nameplates, HP Bars & Revive Progress!
    for (const rp of this.remotePeers.values()) {
      const [sx, sy, vis] = project(rp.x, 2.25, rp.z);
      if (!vis) continue;
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 3;
      const label = rp.downed ? `${rp.name} [倒地待救]` : rp.name;
      ctx.strokeText(label, sx, sy - 7);
      ctx.fillStyle = rp.downed ? '#FCD34D' : '#E2E8F0';
      ctx.fillText(label, sx, sy - 7);

      const bw = 46;
      const bh = 5;
      ctx.fillStyle = 'rgba(12, 15, 20, 0.85)';
      ctx.fillRect(sx - bw / 2 - 1, sy - 5, bw + 2, bh + 2);
      if (rp.downed && rp.reviveProgress > 0) {
        ctx.fillStyle = '#E5A93C';
        ctx.fillRect(sx - bw / 2, sy - 4, bw * Math.min(1, rp.reviveProgress / 2.2), bh);
      } else {
        ctx.fillStyle = rp.downed ? '#EF4444' : '#38BDF8';
        ctx.fillRect(sx - bw / 2, sy - 4, bw * Math.max(0, Math.min(1, rp.hp / Math.max(1, rp.maxHp))), bh);
      }
    }

    // 3. Zombie Health Bars + Offscreen Boss Edge Indicator
    for (const z of this.zombies) {
      if (z.hp <= 0) continue;
      if (z.kind !== 'boss' && z.kind !== 'brute' && z.hp >= z.maxHp) continue;
      const barY = z.kind === 'boss' ? 4.4 : z.kind === 'brute' ? 2.8 : 2.1;
      const [sx, sy, vis] = project(z.x, barY, z.z);
      if (vis && sx >= -20 && sx <= w + 20 && sy >= -20 && sy <= h + 20) {
        const bw = z.kind === 'boss' ? 78 : z.kind === 'brute' ? 42 : 28;
        const bh = z.kind === 'boss' ? 7 : 4.5;
        ctx.fillStyle = 'rgba(12, 15, 20, 0.82)';
        ctx.fillRect(sx - bw / 2 - 1, sy - bh / 2 - 1, bw + 2, bh + 2);
        ctx.fillStyle = z.kind === 'boss' ? '#E5A93C' : '#DC2626';
        ctx.fillRect(sx - bw / 2, sy - bh / 2, bw * Math.max(0, z.hp / z.maxHp), bh);
      } else if (z.kind === 'boss') {
        const ang = Math.atan2(z.z - this.pz, z.x - this.px);
        const ix = Math.max(36, Math.min(w - 36, w / 2 + Math.cos(ang) * (w * 0.44)));
        const iy = Math.max(66, Math.min(h - 36, h / 2 + Math.sin(ang) * (h * 0.44)));
        ctx.fillStyle = '#B91C1C';
        ctx.beginPath();
        ctx.arc(ix, iy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FCD34D';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.font = '900 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BOSS', ix, iy);
      }
    }

    // 4. Crisp Impact Hitmarkers (white cross on normal hit, bold gold X on crits!)
    for (const hm of this.hitMarkers) {
      const [sx, sy, vis] = project(hm.x, hm.y, hm.z);
      if (!vis) continue;
      const t = hm.life / hm.maxLife;
      const r0 = hm.crit ? 4 : 3;
      const r1 = (hm.crit ? 12 : 8) + (1 - t) * 4;
      ctx.save();
      ctx.globalAlpha = t;
      ctx.strokeStyle = hm.crit ? '#FACC15' : '#FFFFFF';
      ctx.lineWidth = hm.crit ? 2.4 : 1.7;
      ctx.beginPath();
      ctx.moveTo(sx - r1, sy - r1);
      ctx.lineTo(sx - r0, sy - r0);
      ctx.moveTo(sx + r1, sy - r1);
      ctx.lineTo(sx + r0, sy - r0);
      ctx.moveTo(sx - r1, sy + r1);
      ctx.lineTo(sx - r0, sy + r0);
      ctx.moveTo(sx + r1, sy + r1);
      ctx.lineTo(sx + r0, sy + r0);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Crisp Floating Damage Numbers
    if (this.settings.damageNumbers) {
      for (const f of this.floatDmgs) {
        const [sx, sy, vis] = project(f.x, f.y, f.z);
        if (!vis) continue;
        const alpha = Math.min(1, (f.life / f.maxLife) * 2.2);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = f.crit ? '900 18px var(--font-mono), sans-serif' : '700 13px var(--font-mono), sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = 'rgba(0,0,0,0.88)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(f.text, sx, sy);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, sx, sy);
        ctx.restore();
      }
    }

    // 6. Low-HP / Hurt Red Vignette (keep view clear while actively spectating a teammate!)
    const spectatingAlly = this.downed && this.resolveSpectatePeer() !== null;
    const lowHp = !this.downed && this.hp / Math.max(1, this.maxHp) < 0.32 ? 0.24 + 0.12 * Math.sin(this.time * 8) : 0;
    const hurtAmt = Math.min(0.45, this.hurtFlash * 0.9 + lowHp + (this.downed && !spectatingAlly ? 0.22 : 0));
    if (hurtAmt > 0.04) {
      const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, `rgba(210, 35, 35, ${hurtAmt})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    // 7. Boss Incoming / Co-op Status Banner
    if (this.bossBannerTimer > 0) {
      const pulse = 0.74 + 0.26 * Math.sin(this.time * 14);
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.bossBannerTimer) * pulse;
      ctx.fillStyle = 'rgba(127, 29, 29, 0.88)';
      ctx.fillRect(0, 74, w, 36);
      ctx.fillStyle = '#FEF08A';
      ctx.font = '800 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('尸潮领主出现 · BOSS', w / 2, 92);
      ctx.restore();
    } else if (this.statusBannerTimer > 0 && this.statusBanner) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.statusBannerTimer);
      ctx.fillStyle = 'rgba(18, 22, 28, 0.86)';
      ctx.fillRect(w / 2 - 150, 74, 300, 32);
      ctx.fillStyle = '#E5A93C';
      ctx.font = '700 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.statusBanner, w / 2, 90);
      ctx.restore();
    }

    // 8. Virtual Touch / Drag Joystick
    if (this.joystick.active) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.joystick.ox, this.joystick.oy, 44, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(this.joystick.cx, this.joystick.cy, 17, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(229, 169, 60, 0.78)';
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    const dt = Math.min(0.05, (now - this.lastTs) / 1000);
    this.lastTs = now;
    this.time += dt;

    this.ashMotes.position.set(this.camX, 0, this.camZ);
    this.ashMotes.rotation.y = this.time * 0.035;
    for (let i = 0; i < this.arena.blinkers.length; i += 1) {
      const on = Math.sin(this.time * 7 + i * 2.1) > 0;
      (this.arena.blinkers[i].material as THREE.MeshStandardMaterial).emissiveIntensity = on ? 2.6 : 0.2;
    }

    if (this.mode === 'lobby') {
      if (this.lobbyAutoSpin) this.lobbyYaw += dt * 0.36;
      this.lobbyPad.rotation.y = -this.time * 0.3;
      if (this.playerRig) {
        this.playerRig.root.position.set(0, 0, 0);
        this.playerRig.root.rotation.y = this.lobbyYaw;
        this.playerRig.root.rotation.x = 0;
        const demoFlash = (this.time % 3.6) < 0.06 ? 0.8 : 0;
        updateSurvivorRig3D(this.playerRig, {
          time: this.time,
          walkPhase: 0,
          moving: false,
          recoil: demoFlash * 0.5,
          muzzleFlash: demoFlash,
          hurtFlash: 0,
          firing: true,
        });
      }
      for (const lp of this.lobbyPeerRigs) {
        updateSurvivorRig3D(lp.rig, {
          time: this.time,
          walkPhase: 0,
          moving: false,
          recoil: 0,
          muzzleFlash: 0,
          hurtFlash: 0,
          firing: false,
        });
      }
      this.vfx.update(dt);
    } else if (this.running && !this.paused) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
        this.vfx.update(dt * 0.35);
      } else {
        this.stepSimulation(dt);
        this.vfx.update(dt);
      }
    }

    const targetBlend = this.mode === 'combat' ? 1 : 0;
    this.camBlend += (targetBlend - this.camBlend) * Math.min(1, dt * 4.5);
    const t = this.camBlend;
    const ease = t * t * (3 - 2 * t);

    const sx = this.mode === 'combat' ? (Math.random() - 0.5) * this.shakeMag : 0;
    const sz = this.mode === 'combat' ? (Math.random() - 0.5) * this.shakeMag : 0;

    // Centered Hero Lobby framing (widens slightly when Co-op squadmates stand beside you!)
    const hasSquad = this.lobbyPeerRigs.length > 0;
    const lobbyCamX = 0;
    const lobbyCamY = hasSquad ? 2.75 : 2.4;
    const lobbyCamZ = hasSquad ? 6.8 : 5.2;
    const combatCamX = this.camX + sx;
    const combatCamY = 20.5;
    const combatCamZ = this.camZ + 17.5 + sz;

    this.camera.position.set(
      THREE.MathUtils.lerp(lobbyCamX, combatCamX, ease),
      THREE.MathUtils.lerp(lobbyCamY, combatCamY, ease),
      THREE.MathUtils.lerp(lobbyCamZ, combatCamZ, ease),
    );
    this.camera.lookAt(
      THREE.MathUtils.lerp(0, this.camX + sx * 0.4, ease),
      THREE.MathUtils.lerp(1.0, 0.5, ease),
      THREE.MathUtils.lerp(0, this.camZ + sz * 0.4, ease),
    );

    this.keyLight.position.set(this.camX + 18, 26, this.camZ + 15);
    this.keyLight.target.position.set(this.camX, 0, this.camZ);

    this.renderer.render(this.scene, this.camera);
    this.renderHudOverlay();
    this.rafId = window.requestAnimationFrame(this.loop);
  };

  public dispose() {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    this.envTex?.dispose();
    this.vfx.clearAll();
    this.renderer.dispose();
  }
}
