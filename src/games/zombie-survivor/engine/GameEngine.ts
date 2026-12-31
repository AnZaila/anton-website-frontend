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
import {
  loadCirclingStorks,
  loadFerrariLandmark,
  loadForestHouseLandmarks,
  loadInstancedParkFlowers,
  loadLittlestTokyoLandmark,
  preloadOfficialModels,
  type CirclingStorkFlock,
} from '../models/ThreeOfficialAssets';
import { buildCombatDrone3D, buildSawblade3D, buildSupplyDrop3D, buildTurret3D } from '../models/WeaponBuilder';
import { acquireZombieRig3D, releaseZombieRig3D, updateZombieRig3D, type ZombieKind, type ZombieRig3D } from '../models/ZombieBuilder';
import {
  playBossSiren,
  playCryoShatter,
  playDashSound,
  playExplosionSound,
  playHitImpact,
  playHurtSound,
  playLaserCharge,
  playLaserFire,
  playLevelUpFanfare,
  playMortarLaunch,
  playOrbitalStrike,
  playPickupSound,
  playReviveSound,
  playSawCleave,
  playShieldBreak,
  playSupplyOpen,
  playTeslaSound,
  playUltimateSound,
  playWeaponShot,
  playZombieDeath,
  playZombieGroan,
} from './AudioSynth';
import { VFXSystem3D, type PickupKind3D } from './VFXSystem';

const ARENA_HALF = 76;
const ZOMBIE_KINDS: ZombieKind[] = ['walker', 'runner', 'brute', 'bloater', 'boss'];
const BOSS_NAMES = ['重装屠夫', '激光暴君', '炮火巨兽'];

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
  slowTimer: number;
  brittleMult: number;
  burnTimer: number;
  burnDps: number;
  bossVariant: number;
  bossEnraged: boolean;
  bossSkillCd: number;
  bossLaserPhase: 'none' | 'warn' | 'fire';
  bossLaserTimer: number;
  bossLaserAngle: number;
  bossLaserSweepDir: number;
  bossSpiralLeft: number;
  bossSpiralCd: number;
  rig: ZombieRig3D;
};

type MortarZone = {
  startX: number;
  startZ: number;
  x: number;
  z: number;
  r: number;
  life: number;
  maxLife: number;
  dmg: number;
  group: THREE.Group;
  fill: THREE.Mesh;
  shell: THREE.Mesh;
};

type ActiveTurret = {
  x: number;
  z: number;
  life: number;
  fireCd: number;
  yaw: number;
  cosmetic?: boolean;
  rig: { root: THREE.Group; head: THREE.Group };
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
  ignites?: boolean;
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
      shield?: boolean;
      saw?: number;
      sawE?: boolean;
      drn?: number;
      drnE?: boolean;
    }
  | { t: 'p_shot'; x: number; y: number; z: number; yaw: number; weapon: WeaponId }
  | {
      t: 'p_fx';
      k:
        | 'molotov'
        | 'cryo'
        | 'tesla'
        | 'orbital'
        | 'turret'
        | 'drone_shot'
        | 'dash'
        | 'shield_break'
        | 'levelup'
        | 'ult';
      x?: number;
      y?: number;
      z?: number;
      x1?: number;
      z1?: number;
      vx?: number;
      vz?: number;
      r?: number;
      life?: number;
      evo?: boolean;
      outfit?: OutfitId;
      who?: string;
      pts?: number[];
    }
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
  shield: boolean;
  sawCount: number;
  sawEvolved: boolean;
  droneCount: number;
  droneEvolved: boolean;
  sawGroup: THREE.Group;
  sawMeshes: THREE.Group[];
  sawBuiltEvolved: boolean;
  sawAngle: number;
  droneGroup: THREE.Group;
  droneMeshes: THREE.Group[];
  droneBuiltEvolved: boolean;
  droneAngle: number;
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
  bossName: string;
  bossEnraged: boolean;
  dashCd: number;
  dashMaxCd: number;
  outfit: OutfitId;
  ultCharge: number;
  ultActiveTimer: number;
  shieldActive: boolean;
  supplyProgress: number;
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
const geoMortarRing = new THREE.RingGeometry(2.35, 2.6, 28);
const geoMortarFill = new THREE.CircleGeometry(2.5, 28);
const geoMortarShell = new THREE.SphereGeometry(0.32, 8, 8);
const matAcidOrb = new THREE.MeshBasicMaterial({ color: '#A3E635' });
const matBossOrb = new THREE.MeshBasicMaterial({ color: '#FB923C' });
const matMortarShell = new THREE.MeshBasicMaterial({ color: '#FDE047' });
const matMortarRing = new THREE.MeshBasicMaterial({
  color: '#EF4444',
  transparent: true,
  opacity: 0.92,
  side: THREE.DoubleSide,
});
const matMortarFill = new THREE.MeshBasicMaterial({
  color: '#DC2626',
  transparent: true,
  opacity: 0.34,
  side: THREE.DoubleSide,
});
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
  m.position.y = 0.14;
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
  private baseFogDensity = 0.013;
  private settings: ZombieGraphicsSettings;
  private viewportW = 960;
  private viewportH = 540;
  private portraitFactor = 0;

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

  // Pooled Boss Laser, Mortar Danger Circles + Arcing Shells, Deployable Turrets & Tactical Supply Drop
  private bossLaserWarnGroup: THREE.Group;
  private bossLaserBeamGroup: THREE.Group;
  private bossLaserOrb: THREE.Mesh;
  private mortarZones: MortarZone[] = [];
  private mortarPool: { group: THREE.Group; fill: THREE.Mesh; shell: THREE.Mesh }[] = [];
  private turrets: ActiveTurret[] = [];
  private turretPool: { root: THREE.Group; head: THREE.Group }[] = [];
  private supplyDropRig: { root: THREE.Group; ring: THREE.Mesh; beam: THREE.Mesh };
  private supplyState = { active: false, x: 0, z: 0, progress: 0, reqTime: 2.4 };
  private tokyoGroup: THREE.Group | null = null;
  private tokyoMixer: THREE.AnimationMixer | null = null;
  private ferrariGroup: THREE.Group | null = null;
  private forestHouseGroups: THREE.Group[] = [];
  private flowersGroup: THREE.Group | null = null;
  private storkFlock: CirclingStorkFlock | null = null;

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
  private choosingSkill = false;
  private pendingLevelUps = 0;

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
  private turretCd = 2.0;
  private cryoCd = 2.5;
  private orbitalCd = 3.0;
  private shieldActive = false;
  private shieldCd = 0;
  private dashCd = 0;
  private readonly dashMaxCd = 3.2;
  private dashTimer = 0;
  private dashDirX = 0;
  private dashDirZ = 1;
  private ultCharge = 50;
  private ultBuffTimer = 0;
  private ultBuffKind: 'cowboy' | 'riot' | null = null;
  private ultTasks: { delay: number; run: () => void }[] = [];
  private supplyCd = 36;
  private bossSpawnCount = 0;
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

    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.4, 240);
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

    // Reusable Boss Laser Telegraph & Blazing Sweep Beam (Zero WebGL leaks)
    this.bossLaserWarnGroup = new THREE.Group();
    const warnLine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 22, 6),
      new THREE.MeshBasicMaterial({ color: '#FCA5A5', transparent: true, opacity: 0.72 }),
    );
    warnLine.rotation.x = Math.PI / 2;
    warnLine.position.set(0, 0, 11);
    this.bossLaserWarnGroup.add(warnLine);
    const warnStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 22),
      new THREE.MeshBasicMaterial({ color: '#EF4444', transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
    );
    warnStrip.rotation.x = -Math.PI / 2;
    warnStrip.position.set(0, -1.25, 11);
    this.bossLaserWarnGroup.add(warnStrip);
    this.bossLaserWarnGroup.visible = false;
    this.scene.add(this.bossLaserWarnGroup);

    this.bossLaserBeamGroup = new THREE.Group();
    const outerBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 22, 12),
      new THREE.MeshBasicMaterial({ color: '#DC2626', transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    outerBeam.rotation.x = Math.PI / 2;
    outerBeam.position.set(0, 0, 11);
    this.bossLaserBeamGroup.add(outerBeam);
    const innerBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 22, 8),
      new THREE.MeshBasicMaterial({ color: '#FEF9C3' }),
    );
    innerBeam.rotation.x = Math.PI / 2;
    innerBeam.position.set(0, 0, 11);
    this.bossLaserBeamGroup.add(innerBeam);
    // Glowing plasma focus rings spaced along the laser beam
    const ringGeo = new THREE.TorusGeometry(0.56, 0.06, 6, 14);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#F97316', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending });
    for (let r = 1; r <= 4; r += 1) {
      const pr = new THREE.Mesh(ringGeo, ringMat);
      pr.position.set(0, 0, r * 4.4);
      this.bossLaserBeamGroup.add(pr);
    }
    this.bossLaserBeamGroup.visible = false;
    this.scene.add(this.bossLaserBeamGroup);

    // Pulsing Crimson-Gold Plasma Charge Orb at the Boss Cannon Origin
    this.bossLaserOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 10),
      new THREE.MeshBasicMaterial({ color: '#FEF08A', transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending }),
    );
    this.bossLaserOrb.visible = false;
    this.scene.add(this.bossLaserOrb);

    this.supplyDropRig = buildSupplyDrop3D();
    this.supplyDropRig.root.visible = false;
    this.scene.add(this.supplyDropRig.root);

    // Atmospheric drifting ash motes
    const moteCount = 100;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i += 1) {
      motePositions[i * 3] = (Math.random() - 0.5) * 44;
      motePositions[i * 3 + 1] = 0.4 + Math.random() * 7;
      motePositions[i * 3 + 2] = (Math.random() - 0.5) * 44;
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

    // Preload official Three.js RobotExpressive.glb for Mech Boss + LittlestTokyo animated street landmark!
    preloadOfficialModels();
    loadLittlestTokyoLandmark(14.2, ({ group, mixer, hx, hz }) => {
      if (this.disposed) return;
      // Place cleanly on the open NE paved plaza (x=20.0, z=-37.2) with ZERO overlap on existing props & visible from Lobby!
      const lx = 20.0;
      const lz = -37.2;
      group.position.set(lx, 0.05, lz);
      group.rotation.y = -0.22;
      this.scene.add(group);
      this.tokyoGroup = group;
      this.tokyoMixer = mixer;
      this.arena.obstacles.push({
        x: lx,
        z: lz,
        hx: Math.min(7.2, hx * 0.92),
        hz: Math.min(6.4, hz * 0.92),
        kind: 'building',
      });
    });

    // Official Ferrari 458 abandoned supercar showcase parked heroically on NW central avenue!
    loadFerrariLandmark(({ group, hx, hz }) => {
      if (this.disposed) return;
      const fx = -5.2;
      const fz = -14.2;
      group.position.set(fx, 0.02, fz);
      group.rotation.y = 0.42;
      this.scene.add(group);
      this.ferrariGroup = group;
      this.arena.obstacles.push({
        x: fx,
        z: fz,
        hx: Math.max(1.2, hx * 0.95),
        hz: Math.max(2.1, hz * 0.95),
        kind: 'car',
      });
    });

    // 180+ Official Instanced 3D Wildflowers across all urban park lawns & meadows!
    loadInstancedParkFlowers(this.arena.grassZones, (group) => {
      if (this.disposed) return;
      this.scene.add(group);
      this.flowersGroup = group;
    });

    // 4 Soaring Animated Storks circling high above the city skyline!
    loadCirclingStorks((flock) => {
      if (this.disposed) return;
      this.scene.add(flock.group);
      this.storkFlock = flock;
    });

    // 3 Official Three.js AVIF Forest House Cottages (forest_house.glb) nestled in SW plaza, North & East parks!
    loadForestHouseLandmarks(
      [
        { x: -20.2, y: 0.05, z: 36.8, rotY: 0.45, targetSpan: 9.0 },
        { x: 2.5, y: 0.09, z: -63.0, rotY: -0.18, targetSpan: 9.6 },
        { x: 62.5, y: 0.09, z: -2.5, rotY: -Math.PI / 2 + 0.16, targetSpan: 9.4 },
      ],
      (instances) => {
        if (this.disposed) return;
        for (const inst of instances) {
          this.scene.add(inst.group);
          this.forestHouseGroups.push(inst.group);
          this.arena.obstacles.push({
            x: inst.x,
            z: inst.z,
            hx: inst.hx,
            hz: inst.hz,
            kind: 'building',
          });
        }
      },
    );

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
        this.baseFogDensity = 0.0085;
        this.scene.background = new THREE.Color('#6F8299');
        this.scene.fog = new THREE.FogExp2('#6F8299', this.baseFogDensity);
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
        this.baseFogDensity = 0.013;
        this.scene.background = new THREE.Color('#131C2B');
        this.scene.fog = new THREE.FogExp2('#131C2B', this.baseFogDensity);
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
        this.baseFogDensity = 0.0098;
        this.scene.background = new THREE.Color('#384457');
        this.scene.fog = new THREE.FogExp2('#384457', this.baseFogDensity);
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
      this.syncViewportProjection();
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

  public setLobbyAutoSpin(enabled: boolean) {
    this.lobbyAutoSpin = enabled;
  }

  private removeRemotePeerMeshes(rp: RemotePeer3D) {
    this.scene.remove(rp.rig.root);
    this.scene.remove(rp.downRing);
    this.scene.remove(rp.sawGroup);
    this.scene.remove(rp.droneGroup);
  }

  private clearRemotePeers() {
    for (const rp of this.remotePeers.values()) {
      this.removeRemotePeerMeshes(rp);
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

  private spawnMortarZone(startX: number, startZ: number, x: number, z: number, dmg: number) {
    if (this.mortarZones.length >= 16) return;
    let entry = this.mortarPool.pop();
    if (!entry) {
      const group = new THREE.Group();
      const ring = new THREE.Mesh(geoMortarRing, matMortarRing);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.14;
      const fill = new THREE.Mesh(geoMortarFill, matMortarFill);
      fill.rotation.x = -Math.PI / 2;
      fill.position.y = 0.125;
      group.add(ring, fill);
      const shell = new THREE.Mesh(geoMortarShell, matMortarShell);
      this.scene.add(shell);
      entry = { group, fill, shell };
    }
    entry.group.position.set(x, 0, z);
    entry.group.visible = true;
    entry.fill.scale.setScalar(0.06);
    entry.shell.visible = true;
    entry.shell.position.set(startX, 3.2, startZ);
    if (!entry.group.parent) this.scene.add(entry.group);
    if (!entry.shell.parent) this.scene.add(entry.shell);
    this.mortarZones.push({
      startX,
      startZ,
      x,
      z,
      r: 2.6,
      life: 1.15,
      maxLife: 1.15,
      dmg,
      group: entry.group,
      fill: entry.fill,
      shell: entry.shell,
    });
  }

  private clearMortarsAndTurrets() {
    for (const mz of this.mortarZones) {
      mz.group.visible = false;
      mz.shell.visible = false;
      if (this.mortarPool.length < 18) this.mortarPool.push({ group: mz.group, fill: mz.fill, shell: mz.shell });
      else {
        this.scene.remove(mz.group);
        this.scene.remove(mz.shell);
      }
    }
    this.mortarZones = [];
    for (const tr of this.turrets) {
      tr.rig.root.visible = false;
      if (this.turretPool.length < 6) this.turretPool.push(tr.rig);
      else this.scene.remove(tr.rig.root);
    }
    this.turrets = [];
    this.bossLaserWarnGroup.visible = false;
    this.bossLaserBeamGroup.visible = false;
    this.bossLaserOrb.visible = false;
    this.supplyDropRig.root.visible = false;
    this.supplyState.active = false;
    this.supplyState.progress = 0;
  }

  public triggerDash() {
    if (!this.running || this.paused || this.downed || this.dashCd > 0) return;
    let dx = 0;
    let dz = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) dz -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dz += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;
    if (this.joystick.active && Math.hypot(this.joystick.dx, this.joystick.dy) > 0.1) {
      dx += this.joystick.dx;
      dz += this.joystick.dy;
    }
    const len = Math.hypot(dx, dz);
    if (len > 0.05) {
      this.dashDirX = dx / len;
      this.dashDirZ = dz / len;
    } else {
      this.dashDirX = Math.sin(this.yaw);
      this.dashDirZ = Math.cos(this.yaw);
    }
    this.dashTimer = 0.22;
    this.dashCd = this.dashMaxCd;
    this.invuln = Math.max(this.invuln, 0.36);
    this.vfx.spawnShockwave(this.px, this.pz, 2.2, '#38BDF8', 0.24);
    this.vfx.spawnBurst(this.px, 0.9, this.pz, '#38BDF8', 10, 6.2, 0.8);
    if (this.coop) {
      this.callbacks.onCoopSend?.(
        { t: 'p_fx', k: 'dash', x: Math.round(this.px * 10) / 10, z: Math.round(this.pz * 10) / 10 },
        'relay',
      );
    }
    playDashSound();
    this.emitHud();
  }

  /** Triggers the active Outfit's signature 3D Ultimate Ability when ultCharge reaches 100%! */
  public triggerUltimate() {
    if (!this.running || this.paused || this.downed || this.ultCharge < 100) return;

    this.ultCharge = 0;
    this.invuln = Math.max(this.invuln, 1.25);

    const outfitSpec = OUTFIT_MAP[this.outfit];
    const dmgMult =
      1 +
      (this.meta.metaLevels.attack ?? 0) * 0.1 +
      (outfitSpec.bonus.damage ?? 0) +
      (this.skills.damage ?? 0) * 0.24;
    const waveDmgScale = 1 + Math.max(0, this.wave - 1) * 0.28;

    this.statusBanner = `释放超级技能【${outfitSpec.ultNameZh}】！`;
    this.statusBannerTimer = 2.6;
    this.addShake(0.65);

    const broadcastPts: number[] = [];

    if (this.outfit === 'agent') {
      // 天基核脉冲: 5 staggered Orbital Sky Beams targeting highest-HP zombies + clear enemy bullets!
      playUltimateSound('orbital');
      this.vfx.spawnShockwave(this.px, this.pz, 10.5, '#38BDF8', 0.5);
      for (const ep of this.enemyBullets) this.releaseEnemyProjectile(ep);
      this.enemyBullets = [];

      const ranked = [...this.zombies]
        .filter((z) => z.hp > 0 && Math.hypot(z.x - this.px, z.z - this.pz) < 24)
        .sort((a, b) => {
          const sa = a.hp + (a.kind === 'boss' ? 99999 : a.kind === 'brute' ? 800 : 0);
          const sb = b.hp + (b.kind === 'boss' ? 99999 : b.kind === 'brute' ? 800 : 0);
          return sb - sa;
        });

      for (let i = 0; i < 5; i += 1) {
        const zt = ranked[i];
        const ang = (i / 5) * Math.PI * 2 + 0.3;
        const tx = zt ? zt.x : this.px + Math.cos(ang) * 7.5;
        const tz = zt ? zt.z : this.pz + Math.sin(ang) * 7.5;
        broadcastPts.push(Math.round(tx * 10) / 10, Math.round(tz * 10) / 10);
        this.ultTasks.push({
          delay: i * 0.16,
          run: () => {
            if (!this.running) return;
            const strikeR = 3.8;
            this.vfx.spawnSkyBeam(tx, tz, strikeR, '#38BDF8', 0.65);
            this.vfx.spawnShockwave(tx, tz, strikeR * 1.45, '#FACC15', 0.42);
            this.vfx.flashBlastLight(tx, 3.0, tz, '#38BDF8', 11);
            this.addShake(0.45);
            playOrbitalStrike();
            for (const z of this.zombies) {
              if (z.hp <= 0) continue;
              if (Math.hypot(z.x - tx, z.z - tz) <= strikeR + z.r) {
                this.damageZombie(z, 210 * dmgMult * waveDmgScale, true, 0, 0, this.coop?.selfId, true, true);
              }
            }
          },
        });
      }
    } else if (this.outfit === 'hazmat') {
      // 绝对零度领域: 11m giant 3D frost-spike dome freezing & applying +45% brittle for 5.2s!
      playUltimateSound('cryo');
      playCryoShatter();
      const domeR = 11.2;
      this.vfx.spawnFrostPool(this.px, this.pz, domeR, 5.2);
      this.vfx.spawnShockwave(this.px, this.pz, domeR * 1.12, '#7DD3FC', 0.55);
      this.vfx.spawnBurst(this.px, 1.3, this.pz, '#BAE6FD', 32, 11.5, 1.35);
      this.vfx.flashBlastLight(this.px, 3.2, this.pz, '#38BDF8', 12);
      for (const ep of this.enemyBullets) {
        if (Math.hypot(ep.x - this.px, ep.z - this.pz) <= domeR) {
          this.releaseEnemyProjectile(ep);
          ep.life = 0;
        }
      }
      this.enemyBullets = this.enemyBullets.filter((ep) => ep.life > 0);
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const d = Math.hypot(z.x - this.px, z.z - this.pz);
        if (d <= domeR + z.r) {
          z.slowTimer = Math.max(z.slowTimer, 5.2);
          z.brittleMult = Math.max(z.brittleMult, 1.45);
          this.damageZombie(z, 155 * dmgMult * waveDmgScale, false, 0, 0, this.coop?.selfId, true, true);
        }
      }
    } else if (this.outfit === 'cowboy') {
      // 午时死神齐射: 4.0s High Noon Overdrive (100% crit, 2.4x fire rate, +4 pierce)
      playUltimateSound('overdrive');
      this.ultBuffTimer = 4.0;
      this.ultBuffKind = 'cowboy';
      this.vfx.spawnShockwave(this.px, this.pz, 7.2, '#F97316', 0.48);
      this.vfx.spawnBurst(this.px, 1.2, this.pz, '#FACC15', 26, 9.5, 1.2);
      this.vfx.flashBlastLight(this.px, 2.5, this.pz, '#F97316', 10);
    } else if (this.outfit === 'ninja') {
      // 雷霆影刃乱舞: 5 rapid invulnerable teleporting neon lightning slashes across nearby zombies!
      playUltimateSound('slash');
      this.invuln = Math.max(this.invuln, 1.5);
      const targets = [...this.zombies]
        .filter((z) => z.hp > 0 && Math.hypot(z.x - this.px, z.z - this.pz) < 20)
        .sort((a, b) => Math.hypot(a.x - this.px, a.z - this.pz) - Math.hypot(b.x - this.px, b.z - this.pz))
        .slice(0, 5);

      let prevX = this.px;
      let prevZ = this.pz;
      broadcastPts.push(Math.round(prevX * 10) / 10, Math.round(prevZ * 10) / 10);

      for (let i = 0; i < 5; i += 1) {
        const zt = targets[i % Math.max(1, targets.length)];
        const ang = (i / 5) * Math.PI * 2;
        const rawTx = zt ? zt.x : this.px + Math.cos(ang) * 6.5;
        const rawTz = zt ? zt.z : this.pz + Math.sin(ang) * 6.5;
        const [tx, tz] = this.pushOutOfObstacles(rawTx, rawTz, 0.7);
        const sx = prevX;
        const sz = prevZ;
        prevX = tx;
        prevZ = tz;
        broadcastPts.push(Math.round(tx * 10) / 10, Math.round(tz * 10) / 10);

        this.ultTasks.push({
          delay: i * 0.11,
          run: () => {
            if (!this.running || this.downed) return;
            this.px = tx;
            this.pz = tz;
            this.yaw = Math.atan2(tx - sx, tz - sz);
            this.invuln = Math.max(this.invuln, 0.45);
            this.vfx.spawnBeam(sx, 1.15, sz, tx, 1.15, tz, '#EC4899', true, 0.34);
            this.vfx.spawnBeam(sx, 1.32, sz, tx, 1.32, tz, '#22D3EE', true, 0.28);
            this.vfx.spawnShockwave(tx, tz, 4.4, '#EC4899', 0.32);
            this.vfx.spawnBurst(tx, 1.1, tz, '#F472B6', 14, 9.2, 1.05);
            playTeslaSound();
            playSawCleave();
            for (const z of this.zombies) {
              if (z.hp <= 0) continue;
              if (Math.hypot(z.x - tx, z.z - tz) <= 4.6 + z.r) {
                this.damageZombie(z, 195 * dmgMult * waveDmgScale, true, 0, 0, this.coop?.selfId, true, true);
              }
            }
          },
        });
      }
    } else if (this.outfit === 'riot') {
      // 堡垒神盾震击: Heal 35% HP + 6s Aegis Dome + 11m golden knockback shockwave clearing bullets!
      playUltimateSound('aegis');
      this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.35));
      this.ultBuffTimer = 6.0;
      this.ultBuffKind = 'riot';
      this.shieldActive = true;
      this.shieldCd = 0;
      const blastR = 11.2;
      this.vfx.spawnShockwave(this.px, this.pz, blastR, '#F59E0B', 0.55);
      this.vfx.spawnShockwave(this.px, this.pz, blastR * 0.72, '#38BDF8', 0.45);
      this.vfx.spawnBurst(this.px, 1.2, this.pz, '#FDE047', 30, 10.5, 1.25);
      this.vfx.flashBlastLight(this.px, 2.8, this.pz, '#F59E0B', 11);
      for (const ep of this.enemyBullets) this.releaseEnemyProjectile(ep);
      this.enemyBullets = [];
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const dx = z.x - this.px;
        const dz = z.z - this.pz;
        const d = Math.hypot(dx, dz) || 0.1;
        if (d <= blastR + z.r) {
          z.slowTimer = Math.max(z.slowTimer, 2.5);
          this.damageZombie(
            z,
            145 * dmgMult * waveDmgScale,
            false,
            (dx / d) * 18,
            (dz / d) * 18,
            this.coop?.selfId,
            true,
            true,
          );
        }
      }
    } else {
      // marine: 地狱火地毯空袭 — 8 staggered cluster bombs with cinematic 3D explosions + fire pools!
      playUltimateSound('carpet');
      const nearby = [...this.zombies]
        .filter((z) => z.hp > 0 && Math.hypot(z.x - this.px, z.z - this.pz) < 22)
        .sort((a, b) => Math.hypot(a.x - this.px, a.z - this.pz) - Math.hypot(b.x - this.px, b.z - this.pz));

      const fx = Math.sin(this.yaw);
      const fz = Math.cos(this.yaw);
      for (let i = 0; i < 8; i += 1) {
        const zt = nearby[i];
        const ringA = (i / 8) * Math.PI * 2 + 0.4;
        const tx = zt ? zt.x : this.px + fx * (4 + i * 1.4) + Math.cos(ringA) * 4.5;
        const tz = zt ? zt.z : this.pz + fz * (4 + i * 1.4) + Math.sin(ringA) * 4.5;
        broadcastPts.push(Math.round(tx * 10) / 10, Math.round(tz * 10) / 10);
        this.ultTasks.push({
          delay: i * 0.13,
          run: () => {
            if (!this.running) return;
            const blastR = 4.6;
            const fireDps = 42 * dmgMult * waveDmgScale;
            this.vfx.spawnCinematicExplosion(tx, tz, blastR, '#FB923C');
            this.vfx.spawnFirePool(tx, tz, 3.4, fireDps, 4.5);
            this.addShake(0.45);
            playExplosionSound();
            for (const z of this.zombies) {
              if (z.hp <= 0) continue;
              if (Math.hypot(z.x - tx, z.z - tz) <= blastR + z.r) {
                z.burnTimer = Math.max(z.burnTimer, 3.2);
                z.burnDps = Math.max(z.burnDps, fireDps * 0.6);
                this.damageZombie(z, 175 * dmgMult * waveDmgScale, true, 0, 0, this.coop?.selfId, true, true);
              }
            }
          },
        });
      }
    }

    if (this.coop) {
      this.callbacks.onCoopSend?.(
        {
          t: 'p_fx',
          k: 'ult',
          outfit: this.outfit,
          who: this.coop.selfName,
          x: Math.round(this.px * 10) / 10,
          z: Math.round(this.pz * 10) / 10,
          ...(broadcastPts.length > 0 ? { pts: broadcastPts } : {}),
        },
        'relay',
      );
    }

    this.emitHud();
  }

  private applySelfDamage(amount: number) {
    if (this.downed || this.invuln > 0) return;
    if (this.ultBuffKind === 'riot' && this.ultBuffTimer > 0) {
      amount = Math.max(1, Math.round(amount * 0.5));
    }
    if (this.shieldActive) {
      this.shieldActive = false;
      const shLv = this.skills.shield ?? 1;
      this.shieldCd = Math.max(5.5, 16 - shLv * 2.4);
      this.invuln = 0.65;
      this.vfx.spawnShockwave(this.px, this.pz, 5.8, '#38BDF8', 0.42);
      this.vfx.spawnBurst(this.px, 1.1, this.pz, '#7DD3FC', 18, 8.5, 1.0);
      if (this.coop) {
        this.callbacks.onCoopSend?.(
          { t: 'p_fx', k: 'shield_break', x: Math.round(this.px * 10) / 10, z: Math.round(this.pz * 10) / 10 },
          'relay',
        );
      }
      playShieldBreak();
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const d = Math.hypot(z.x - this.px, z.z - this.pz);
        if (d < 5.8) {
          const ang = Math.atan2(z.z - this.pz, z.x - this.px);
          this.damageZombie(z, 28 + shLv * 12, false, Math.cos(ang) * 14, Math.sin(ang) * 14, this.coop?.selfId, false);
        }
      }
      this.emitHud();
      return;
    }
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
    this.choosingSkill = false;
    this.pendingLevelUps = 0;
    this.ultCharge = 50;
    this.ultBuffTimer = 0;
    this.ultBuffKind = null;
    this.ultTasks = [];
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
    this.clearMortarsAndTurrets();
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

  private syncViewportProjection() {
    const aspect = this.viewportW / Math.max(1, this.viewportH);
    // 0 on landscape (>= 1.18), ramps to 1.0 on ~9:19.5 portrait phones (0.46), up to 1.12 on ultra-tall 9:21 screens
    const pf = THREE.MathUtils.clamp((1.18 - aspect) / (1.18 - 0.46), 0, 1.12);
    this.portraitFactor = pf;
    const clampedPf = Math.min(1, pf);

    this.camera.aspect = aspect;
    this.camera.fov = THREE.MathUtils.lerp(42, 55, clampedPf);
    this.camera.far = Math.round(THREE.MathUtils.lerp(240, 270, clampedPf));
    this.camera.updateProjectionMatrix();

    // Expand directional shadow frustum to cover the wider/taller portrait battlefield cleanly
    const shadowD = Math.round(THREE.MathUtils.lerp(24, 34, clampedPf));
    const shadowFar = Math.round(THREE.MathUtils.lerp(78, 98, clampedPf));
    if (this.keyLight.shadow.camera.right !== shadowD || this.keyLight.shadow.camera.far !== shadowFar) {
      this.keyLight.shadow.camera.left = -shadowD;
      this.keyLight.shadow.camera.right = shadowD;
      this.keyLight.shadow.camera.top = shadowD;
      this.keyLight.shadow.camera.bottom = -shadowD;
      this.keyLight.shadow.camera.far = shadowFar;
      this.keyLight.shadow.camera.updateProjectionMatrix();
    }

    // Soften exponential fog density proportionally to the pulled-back portrait camera distance
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = this.baseFogDensity * THREE.MathUtils.lerp(1, 0.64, clampedPf);
    }
  }

  public resize(width: number, height: number) {
    const w = Math.max(320, Math.floor(width));
    const h = Math.max(240, Math.floor(height));
    this.viewportW = w;
    this.viewportH = h;
    this.renderer.setSize(w, h, false);
    this.syncViewportProjection();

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

  private hydrateHostSimulationState() {
    const diffSpec = DIFFICULTY_MAP[this.difficulty];
    const wIdx = Math.max(0, this.wave - 1);
    const statMap: Record<ZombieKind, { speed: number; dmg: number; xp: number; gold: number }> = {
      walker: { speed: 3.5, dmg: 14, xp: 9, gold: 0.22 },
      runner: { speed: 6.1, dmg: 13, xp: 11, gold: 0.25 },
      brute: { speed: 2.75, dmg: 24, xp: 28, gold: 0.55 },
      bloater: { speed: 3.15, dmg: 20, xp: 20, gold: 0.38 },
      boss: { speed: 3.85, dmg: 34, xp: 100, gold: 1 },
    };

    let maxZid = this.nextId;
    for (const z of this.zombies) {
      if (z.id >= maxZid) maxZid = z.id + 1;
      const cfg = statMap[z.kind] ?? statMap.walker;
      z.speed = (cfg.speed + Math.min(2.2, wIdx * 0.2)) * diffSpec.speedMult;
      z.damage = Math.round(cfg.dmg * diffSpec.dmgMult * (1 + wIdx * 0.14));
      z.xpValue = cfg.xp;
      z.goldChance = cfg.gold;
      z.targetX = z.x;
      z.targetZ = z.z;
      if (z.kind === 'boss' && z.bossSkillCd <= 0) {
        z.bossSkillCd = 2.6;
      }
    }
    this.nextId = maxZid + 10;

    // Prevent an instant Boss storm if the new host takes over late in the match
    const bossInterval = Math.max(20, diffSpec.bossIntervalSec);
    if (this.nextBossAt <= this.elapsedSec + 8) {
      const steps = Math.floor((this.elapsedSec + 12) / bossInterval) + 1;
      this.nextBossAt = Math.max(this.elapsedSec + 16, steps * bossInterval);
    }

    this.spawnCd = 0.45;
    this.surgeCd = 7.5;
    this.supplyCd = Math.min(this.supplyCd, 22);
    this.netSnapCd = 0;

    // Flush any queued client hits locally so zero damage is lost during handover
    if (this.pendingClientHits.length > 0) {
      const byId = new Map<number, ActiveZombie>();
      for (const z of this.zombies) byId.set(z.id, z);
      for (const [zid, dmg, critFlag, kbX, kbZ] of this.pendingClientHits.splice(0)) {
        const z = byId.get(zid);
        if (z && z.hp > 0) {
          this.damageZombie(z, dmg, critFlag === 1, kbX, kbZ, this.coop?.selfId, false);
        }
      }
    }
    if (this.pendingClientBarrels.length > 0) {
      for (const bid of this.pendingClientBarrels.splice(0)) {
        const br = this.arena.barrels.find((b) => b.id === bid && b.alive);
        if (br) this.detonateBarrel(br);
      }
    }
  }

  public updateCoopHost(isHost: boolean, remainingPeerIds: Set<string>, departedHost = false) {
    if (!this.coop) return;
    const wasHost = this.coop.isHost;
    this.coop.isHost = isHost;

    let removedCount = 0;
    for (const [id, rp] of this.remotePeers.entries()) {
      if (!remainingPeerIds.has(id)) {
        this.removeRemotePeerMeshes(rp);
        this.remotePeers.delete(id);
        removedCount += 1;
      }
    }

    if (!wasHost && isHost) {
      this.hydrateHostSimulationState();
      this.statusBanner =
        this.remotePeers.size > 0
          ? '原房主已退出 · 你已自动接管主机，战斗继续！'
          : '房主已退出 · 你已无缝切换单人继续战斗！';
      this.statusBannerTimer = 3.4;
    } else if (departedHost) {
      this.statusBanner = '原房主已退出 · 主机已自动切换，战斗继续！';
      this.statusBannerTimer = 3.0;
    } else if (removedCount > 0) {
      this.statusBanner = '有队友离开了对局 · 战斗继续';
      this.statusBannerTimer = 2.4;
    }

    // If local player was downed waiting for rescue and all teammates have left, conclude cleanly
    if (this.downed && this.remotePeers.size === 0 && !this.squadOverSent) {
      this.squadOverSent = true;
      this.finishRun();
      return;
    }
    this.emitHud();
  }

  /** Seamless fallback if the WebSocket drops mid-match so the local player can keep playing uninterrupted! */
  public promoteToSoloFallback() {
    if (!this.coop || !this.running) return;
    const wasHost = this.coop.isHost;
    this.coop.isHost = true;
    this.clearRemotePeers();
    if (!wasHost) {
      this.hydrateHostSimulationState();
    }
    this.statusBanner = '联机连接已断开 · 已自动切为本地主机继续游玩';
    this.statusBannerTimer = 3.4;
    if (this.downed && !this.squadOverSent) {
      this.squadOverSent = true;
      this.finishRun();
      return;
    }
    this.emitHud();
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
    this.clearMortarsAndTurrets();

    for (const br of this.arena.barrels) {
      br.alive = true;
      br.hp = br.maxHp;
      br.respawnTimer = 0;
      br.mesh.visible = true;
    }

    this.coop = coopConfig;
    this.squadOverSent = false;
    this.choosingSkill = false;
    this.pendingLevelUps = 0;
    this.ultCharge = checkpoint?.ultCharge !== undefined ? Math.max(0, Math.min(100, checkpoint.ultCharge)) : 50;
    this.ultBuffTimer = 0;
    this.ultBuffKind = null;
    this.ultTasks = [];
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
    this.turretCd = 1.8;
    this.cryoCd = 2.0;
    this.orbitalCd = 2.6;
    this.shieldActive = (this.skills.shield ?? 0) > 0;
    this.shieldCd = 0;
    this.dashCd = 0;
    this.dashTimer = 0;
    this.supplyCd = 34;
    this.bossSpawnCount = 0;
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
    const sawGroup = new THREE.Group();
    this.scene.add(sawGroup);
    const droneGroup = new THREE.Group();
    this.scene.add(droneGroup);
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
      shield: false,
      sawCount: 0,
      sawEvolved: false,
      droneCount: 0,
      droneEvolved: false,
      sawGroup,
      sawMeshes: [],
      sawBuiltEvolved: false,
      sawAngle: 0,
      droneGroup,
      droneMeshes: [],
      droneBuiltEvolved: false,
      droneAngle: 0,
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
      peer.shield = Boolean(pkt.shield);
      peer.sawCount = Math.max(0, Math.min(6, pkt.saw ?? 0));
      peer.sawEvolved = Boolean(pkt.sawE);
      peer.droneCount = Math.max(0, Math.min(3, pkt.drn ?? 0));
      peer.droneEvolved = Boolean(pkt.drnE);
      peer.lastSeen = performance.now();
      return;
    }

    if (pkt.t === 'p_fx') {
      if (fromId === this.coop.selfId) return;
      const x = pkt.x ?? 0;
      const z = pkt.z ?? 0;
      if (pkt.k === 'molotov') {
        const tx = pkt.x1 ?? x;
        const tz = pkt.z1 ?? z;
        const r = pkt.r ?? 3.4;
        this.vfx.spawnThrownProjectile('molotov', x, z, tx, tz, 0.34, () => {
          if (!this.running) return;
          this.vfx.spawnFirePool(tx, tz, r, 0, 4.2);
          this.vfx.spawnShockwave(tx, tz, r * 1.1, '#F97316', 0.36);
          this.vfx.spawnBurst(tx, 0.6, tz, '#FEF08A', 8, 7.0, 0.95);
          this.vfx.flashBlastLight(tx, 2.0, tz, '#F97316', 6.5);
          playExplosionSound();
        });
      } else if (pkt.k === 'cryo') {
        const tx = pkt.x1 ?? x;
        const tz = pkt.z1 ?? z;
        const r = pkt.r ?? 4.2;
        this.vfx.spawnThrownProjectile('cryo', x, z, tx, tz, 0.34, () => {
          if (!this.running) return;
          this.vfx.spawnFrostPool(tx, tz, r, 3.6);
          this.vfx.spawnShockwave(tx, tz, r * 1.15, '#7DD3FC', 0.44);
          this.vfx.spawnBurst(tx, 0.9, tz, '#BAE6FD', 14, 7.6, 1.05);
          this.vfx.flashBlastLight(tx, 2.2, tz, '#38BDF8', 7.5);
          playCryoShatter();
        });
      } else if (pkt.k === 'tesla' && pkt.pts && pkt.pts.length >= 4) {
        const evo = Boolean(pkt.evo);
        for (let i = 0; i + 3 < pkt.pts.length; i += 2) {
          const x1 = pkt.pts[i];
          const z1 = pkt.pts[i + 1];
          const x2 = pkt.pts[i + 2];
          const z2 = pkt.pts[i + 3];
          this.vfx.spawnBeam(x1, 1.35, z1, x2, 1.25, z2, evo ? '#FACC15' : '#C084FC', true, 0.28);
          this.vfx.spawnBeam(x1, 1.48, z1, x2, 1.38, z2, evo ? '#A855F7' : '#E0E7FF', true, 0.22);
          this.vfx.spawnBurst(x2, 1.25, z2, evo ? '#FACC15' : '#C084FC', 5, 7.0, 0.85);
        }
        playTeslaSound();
      } else if (pkt.k === 'orbital') {
        const r = pkt.r ?? 2.8;
        this.vfx.spawnSkyBeam(x, z, r, '#38BDF8', 0.58);
        playOrbitalStrike();
      } else if (pkt.k === 'turret') {
        if (this.turrets.length < 12) {
          const rig = this.turretPool.pop() ?? buildTurret3D();
          rig.root.position.set(x, 0, z);
          rig.root.visible = true;
          if (!rig.root.parent) this.scene.add(rig.root);
          this.vfx.spawnShockwave(x, z, 2.2, '#22D3EE', 0.3);
          this.turrets.push({ x, z, life: pkt.life ?? 18, fireCd: 0.25, yaw: 0, cosmetic: true, rig });
        }
      } else if (pkt.k === 'drone_shot') {
        const vx = pkt.vx ?? 0;
        const vz = pkt.vz ?? 24;
        const isMissile = Boolean(pkt.evo);
        const bMesh = this.acquireBulletMesh(isMissile ? '#FB923C' : '#22D3EE', isMissile);
        bMesh.position.set(x, pkt.y ?? 2.4, z);
        bMesh.rotation.set(Math.PI / 2, 0, -Math.atan2(vx, vz));
        this.bullets.push({
          x,
          z,
          vx,
          vz,
          damage: 0,
          crit: false,
          pierceLeft: 0,
          hitIds: new Set(),
          knockback: 0,
          splashRadius: 0,
          life: 0.75,
          cosmetic: true,
          heavy: isMissile,
          isOrb: isMissile,
          mesh: bMesh,
        });
      } else if (pkt.k === 'dash') {
        this.vfx.spawnShockwave(x, z, 2.2, '#38BDF8', 0.24);
        this.vfx.spawnBurst(x, 0.9, z, '#38BDF8', 8, 5.8, 0.78);
      } else if (pkt.k === 'shield_break') {
        this.vfx.spawnShockwave(x, z, 5.4, '#38BDF8', 0.42);
        this.vfx.spawnBurst(x, 1.1, z, '#7DD3FC', 14, 8.0, 0.95);
        playShieldBreak();
      } else if (pkt.k === 'levelup') {
        this.vfx.spawnShockwave(x, z, 5.2, '#E5A93C', 0.42);
        this.vfx.spawnBurst(x, 1.0, z, '#FACC15', 12, 6.8, 0.95);
      } else if (pkt.k === 'ult') {
        const oid: OutfitId = pkt.outfit ?? 'agent';
        const oSpec = OUTFIT_MAP[oid] ?? OUTFIT_MAP.agent;
        this.statusBanner = `「${pkt.who ?? '队友'}」释放了【${oSpec.ultNameZh}】！`;
        this.statusBannerTimer = 2.8;
        const pts = pkt.pts ?? [];
        if (oid === 'agent') {
          playUltimateSound('orbital');
          this.vfx.spawnShockwave(x, z, 10.0, '#38BDF8', 0.5);
          for (let i = 0; i + 1 < pts.length; i += 2) {
            const tx = pts[i];
            const tz = pts[i + 1];
            this.ultTasks.push({
              delay: (i / 2) * 0.16,
              run: () => {
                if (!this.running) return;
                this.vfx.spawnSkyBeam(tx, tz, 3.8, '#38BDF8', 0.65);
                this.vfx.spawnShockwave(tx, tz, 5.2, '#FACC15', 0.42);
                playOrbitalStrike();
              },
            });
          }
        } else if (oid === 'hazmat') {
          playUltimateSound('cryo');
          this.vfx.spawnFrostPool(x, z, 11.0, 5.2);
          this.vfx.spawnShockwave(x, z, 12.2, '#7DD3FC', 0.55);
          this.vfx.spawnBurst(x, 1.3, z, '#BAE6FD', 24, 10.5, 1.25);
        } else if (oid === 'cowboy') {
          playUltimateSound('overdrive');
          this.vfx.spawnShockwave(x, z, 7.0, '#F97316', 0.48);
          this.vfx.spawnBurst(x, 1.2, z, '#FACC15', 22, 9.0, 1.15);
        } else if (oid === 'ninja') {
          playUltimateSound('slash');
          for (let i = 0; i + 3 < pts.length; i += 2) {
            const sx = pts[i];
            const sz = pts[i + 1];
            const tx = pts[i + 2];
            const tz = pts[i + 3];
            this.ultTasks.push({
              delay: (i / 2) * 0.11,
              run: () => {
                if (!this.running) return;
                this.vfx.spawnBeam(sx, 1.15, sz, tx, 1.15, tz, '#EC4899', true, 0.34);
                this.vfx.spawnBeam(sx, 1.32, sz, tx, 1.32, tz, '#22D3EE', true, 0.28);
                this.vfx.spawnShockwave(tx, tz, 4.4, '#EC4899', 0.32);
                this.vfx.spawnBurst(tx, 1.1, tz, '#F472B6', 10, 8.5, 1.0);
                playTeslaSound();
              },
            });
          }
        } else if (oid === 'riot') {
          playUltimateSound('aegis');
          this.vfx.spawnShockwave(x, z, 11.2, '#F59E0B', 0.55);
          this.vfx.spawnShockwave(x, z, 8.0, '#38BDF8', 0.45);
          this.vfx.spawnBurst(x, 1.2, z, '#FDE047', 24, 9.5, 1.2);
        } else {
          playUltimateSound('carpet');
          for (let i = 0; i + 1 < pts.length; i += 2) {
            const tx = pts[i];
            const tz = pts[i + 1];
            this.ultTasks.push({
              delay: (i / 2) * 0.13,
              run: () => {
                if (!this.running) return;
                this.vfx.spawnCinematicExplosion(tx, tz, 4.6, '#FB923C');
                this.vfx.spawnFirePool(tx, tz, 3.4, 0, 4.5);
                playExplosionSound();
              },
            });
          }
        }
      }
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
      } else if (spec.isFlame) {
        const fLen = Math.max(1.8, this.raycastObstacleDist(pkt.x, pkt.z, ux, uz, spec.range));
        this.vfx.spawnFlameJet(pkt.x, pkt.y, pkt.z, ux, uz, fLen);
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
            slowTimer: 0,
            brittleMult: 1,
            burnTimer: 0,
            burnDps: 0,
            bossVariant: 0,
            bossEnraged: false,
            bossSkillCd: 3.5,
            bossLaserPhase: 'none',
            bossLaserTimer: 0,
            bossLaserAngle: 0,
            bossLaserSweepDir: 1,
            bossSpiralLeft: 0,
            bossSpiralCd: 0,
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
      this.vfx.spawnCinematicExplosion(pkt.x, pkt.z, 6.2, '#FB923C');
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
    } else if (skillId === 'shield') {
      this.shieldActive = true;
      this.shieldCd = 0;
    } else if (skillId === 'turret') {
      this.turretCd = 0.2;
    }
    this.vfx.spawnShockwave(this.px, this.pz, 5.5, '#E5A93C', 0.45);
    this.vfx.spawnBurst(this.px, 1.0, this.pz, '#FACC15', 16, 7.2);
    if (this.coop) {
      this.callbacks.onCoopSend?.(
        { t: 'p_fx', k: 'levelup', x: Math.round(this.px * 10) / 10, z: Math.round(this.pz * 10) / 10 },
        'relay',
      );
    }
    playLevelUpFanfare();
    this.paused = false;
    this.choosingSkill = false;
    this.emitHud();
    if (!this.coop) {
      this.callbacks.onCheckpointAutoSave(this.exportCheckpoint());
    }
    if (this.pendingLevelUps > 0) {
      this.pendingLevelUps -= 1;
      const nextChoices = rollThreeSkills(this.skills);
      if (nextChoices.length > 0) {
        this.choosingSkill = true;
        this.callbacks.onLevelUp(this.level, nextChoices);
      }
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
      ultCharge: Math.round(this.ultCharge),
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
      bossName: activeBoss ? BOSS_NAMES[activeBoss.bossVariant % BOSS_NAMES.length] : '',
      bossEnraged: activeBoss ? activeBoss.bossEnraged : false,
      dashCd: Math.max(0, Math.round(this.dashCd * 10) / 10),
      dashMaxCd: this.dashMaxCd,
      outfit: this.outfit,
      ultCharge: Math.min(100, Math.floor(this.ultCharge)),
      ultActiveTimer: Math.max(0, Math.round(this.ultBuffTimer * 10) / 10),
      shieldActive: this.shieldActive || (this.ultBuffKind === 'riot' && this.ultBuffTimer > 0),
      supplyProgress: this.supplyState.active ? Math.min(1, this.supplyState.progress / this.supplyState.reqTime) : 0,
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

  /** Returns true if a projectile circle (x, z, r) overlaps any solid arena obstacle (buildings, cars, crates, etc.). */
  private hitsObstacle(x: number, z: number, r = 0.16): boolean {
    for (const ob of this.arena.obstacles) {
      if (Math.abs(x - ob.x) <= ob.hx + r && Math.abs(z - ob.z) <= ob.hz + r) {
        return true;
      }
    }
    return false;
  }

  /** 2D slab-method raycast returning distance to the first solid obstacle along (ux, uz), clamped to maxDist. */
  private raycastObstacleDist(x0: number, z0: number, ux: number, uz: number, maxDist: number): number {
    let best = maxDist;
    const invX = Math.abs(ux) > 1e-6 ? 1 / ux : Infinity;
    const invZ = Math.abs(uz) > 1e-6 ? 1 / uz : Infinity;
    for (const ob of this.arena.obstacles) {
      const minX = ob.x - ob.hx;
      const maxX = ob.x + ob.hx;
      const minZ = ob.z - ob.hz;
      const maxZ = ob.z + ob.hz;
      let tmin = 0;
      let tmax = best;
      if (Number.isFinite(invX)) {
        const tx1 = (minX - x0) * invX;
        const tx2 = (maxX - x0) * invX;
        tmin = Math.max(tmin, Math.min(tx1, tx2));
        tmax = Math.min(tmax, Math.max(tx1, tx2));
      } else if (x0 < minX || x0 > maxX) {
        continue;
      }
      if (Number.isFinite(invZ)) {
        const tz1 = (minZ - z0) * invZ;
        const tz2 = (maxZ - z0) * invZ;
        tmin = Math.max(tmin, Math.min(tz1, tz2));
        tmax = Math.min(tmax, Math.max(tz1, tz2));
      } else if (z0 < minZ || z0 > maxZ) {
        continue;
      }
      if (tmax >= tmin && tmin >= 0 && tmin < best) {
        best = tmin;
      }
    }
    return best;
  }

  private spawnPickup(kind: PickupKind3D, x: number, z: number, value: number) {
    // Push drop cleanly outside solid buildings/cars/bushes so XP & Gold never hide inside geometry!
    const [px, pz] = this.pushOutOfObstacles(x, z, 0.55);
    if (this.pickups.length >= 140 && kind === 'xp') {
      // Recycle the farthest off-screen XP orb into this new drop so nearby kills ALWAYS show visible drops!
      let farIdx = -1;
      let farDist = -1;
      for (let i = 0; i < this.pickups.length; i += 1) {
        const o = this.pickups[i];
        if (o.kind !== 'xp' || o.magnetized) continue;
        const d = Math.hypot(o.x - this.px, o.z - this.pz);
        if (d > farDist) {
          farDist = d;
          farIdx = i;
        }
      }
      if (farIdx >= 0) {
        const recycled = this.pickups[farIdx];
        recycled.x = px;
        recycled.z = pz;
        recycled.value += value;
        recycled.mesh.position.set(px, 0.08, pz);
        recycled.mesh.visible = true;
        return;
      }
    }
    const mesh = this.vfx.acquirePickupMesh(kind);
    mesh.position.set(px, 0.08, pz);
    mesh.visible = true;
    this.scene.add(mesh);
    this.pickups.push({
      id: this.nextId++,
      kind,
      x: px,
      z: pz,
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
    this.vfx.spawnCinematicExplosion(x, z, radius, colorHex);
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

    const brittle = z.slowTimer > 0 ? z.brittleMult : 1;
    const dmg = Math.max(1, Math.round(rawDmg * brittle * (isCrit ? 2 : 1)));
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
      if (z.kind === 'boss') {
        this.bossLaserWarnGroup.visible = false;
        this.bossLaserBeamGroup.visible = false;
        this.bossLaserOrb.visible = false;
        this.vfx.spawnCinematicExplosion(z.x, z.z, 6.8, '#EF4444');
      }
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
    const portraitEdgeBoost = Math.abs(Math.sin(angle)) * Math.min(1, this.portraitFactor) * 6.0;
    const dist = forceDist ?? (14.5 + portraitEdgeBoost + Math.random() * 5.5);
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
    const bossVariant = kind === 'boss' ? this.bossSpawnCount++ % BOSS_NAMES.length : 0;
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
      slowTimer: 0,
      brittleMult: 1,
      burnTimer: 0,
      burnDps: 0,
      bossVariant,
      bossEnraged: false,
      bossSkillCd: 2.6,
      bossLaserPhase: 'none',
      bossLaserTimer: 0,
      bossLaserAngle: 0,
      bossLaserSweepDir: 1,
      bossSpiralLeft: 0,
      bossSpiralCd: 0,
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
    const speedMult =
      1 +
      (this.meta.metaLevels.agility ?? 0) * 0.06 +
      (outfitSpec.bonus.speed ?? 0) +
      (sk.boots ?? 0) * 0.14 +
      (weaponSpec.moveSpeedBonus ?? 0);
    const critChance = Math.min(0.75, 0.08 + (outfitSpec.bonus.crit ?? 0) + (sk.crit ?? 0) * 0.12);
    const pickupRadius = 4.2 * (1 + (this.meta.metaLevels.greed ?? 0) * 0.2 + (outfitSpec.bonus.pickup ?? 0) + (sk.magnet ?? 0) * 0.45);
    const goldMult = (1 + (this.meta.metaLevels.greed ?? 0) * 0.2) * diffSpec.goldMult;

    // 1. Player Movement & Active Tactical Dash (disabled while downed in co-op)
    this.dashCd = Math.max(0, this.dashCd - dt);

    // Tick staggered Ultimate sequences & active Ultimate buff duration
    for (let i = this.ultTasks.length - 1; i >= 0; i -= 1) {
      this.ultTasks[i].delay -= dt;
      if (this.ultTasks[i].delay <= 0) {
        const task = this.ultTasks.splice(i, 1)[0];
        task.run();
      }
    }
    if (this.ultBuffTimer > 0) {
      this.ultBuffTimer = Math.max(0, this.ultBuffTimer - dt);
      if (this.ultBuffKind === 'cowboy' && !this.downed && Math.random() < dt * 16) {
        this.vfx.spawnBurst(this.px, 0.35, this.pz, '#F97316', 2, 3.6, 0.72);
      } else if (this.ultBuffKind === 'riot' && !this.downed && Math.random() < dt * 10) {
        this.vfx.spawnBurst(this.px, 0.9, this.pz, '#FACC15', 1, 2.6, 0.65);
      }
      if (this.ultBuffTimer <= 0) this.ultBuffKind = null;
    } else if (!this.downed && this.ultTasks.length === 0 && this.ultCharge < 100) {
      // Ultimate Passive Time Weight (40%): ~1.42%/sec guarantees recovery even during low-XP Boss kiting!
      this.ultCharge = Math.min(100, this.ultCharge + dt * 1.42);
    }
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
    if (this.dashTimer > 0 && !this.downed) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      const [nx, nz] = this.pushOutOfObstacles(this.px + this.dashDirX * 27 * dt, this.pz + this.dashDirZ * 27 * dt, 0.65);
      this.px = nx;
      this.pz = nz;
      this.walkPhase += dt * 22;
      this.moving = true;
      this.vfx.spawnBurst(this.px, 0.85, this.pz, '#38BDF8', 2, 2.5, 0.72);
    } else if (mLen > 0.01) {
      const spd = 8.4 * speedMult;
      const [nx, nz] = this.pushOutOfObstacles(this.px + (mx / mLen) * spd * dt, this.pz + (mz / mLen) * spd * dt, 0.65);
      this.px = nx;
      this.pz = nz;
      this.walkPhase += dt * 13.5;
      this.moving = true;
    } else if (this.choosingSkill && !this.downed) {
      // Unified Smart Auto-Kite (Solo & Co-op, Mobile & PC): if player lifts hands briefly
      // while picking an upgrade, automatically evade nearby zombies instead of standing still!
      let ax = 0;
      let az = 0;
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const dx = this.px - z.x;
        const dz = this.pz - z.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.05 && d < 9.5) {
          const weight = ((9.5 - d) / 9.5) ** 2 * (z.kind === 'boss' ? 2.6 : 1.0);
          ax += (dx / d) * weight;
          az += (dz / d) * weight;
        }
      }
      // Gentle boundary push so auto-kite steers along open lanes instead of hugging walls
      const edgeLimit = ARENA_HALF - 7;
      if (this.px > edgeLimit) ax -= (this.px - edgeLimit) * 0.45;
      else if (this.px < -edgeLimit) ax += (-edgeLimit - this.px) * 0.45;
      if (this.pz > edgeLimit) az -= (this.pz - edgeLimit) * 0.45;
      else if (this.pz < -edgeLimit) az += (-edgeLimit - this.pz) * 0.45;

      const aLen = Math.hypot(ax, az);
      if (aLen > 0.08) {
        const autoSpd = 8.4 * speedMult * 0.8;
        const [nx, nz] = this.pushOutOfObstacles(this.px + (ax / aLen) * autoSpd * dt, this.pz + (az / aLen) * autoSpd * dt, 0.65);
        this.px = nx;
        this.pz = nz;
        this.walkPhase += dt * 11.5;
        this.moving = true;
      } else {
        this.moving = false;
      }
    } else {
      this.moving = false;
    }

    // Energy Shield Dome Recharge
    const shieldLv = this.downed ? 0 : sk.shield ?? 0;
    if (shieldLv > 0 && !this.shieldActive) {
      this.shieldCd -= dt;
      if (this.shieldCd <= 0) {
        this.shieldActive = true;
        this.vfx.spawnShockwave(this.px, this.pz, 2.6, '#38BDF8', 0.34);
      }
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
        dt,
        walkPhase: rp.walkPhase,
        moving: rp.moving && !rp.downed,
        recoil: rp.recoil,
        muzzleFlash: rp.muzzleFlash,
        hurtFlash: 0,
        firing: rp.firing && !rp.downed,
        shieldActive: rp.shield && !rp.downed,
      });

      // Sync remote teammate's orbiting 3D Sawblades & Combat Drones!
      const targetSaws = rp.downed ? 0 : rp.sawCount;
      if (rp.sawBuiltEvolved !== rp.sawEvolved) {
        for (const m of rp.sawMeshes) rp.sawGroup.remove(m);
        rp.sawMeshes = [];
        rp.sawBuiltEvolved = rp.sawEvolved;
      }
      while (rp.sawMeshes.length < targetSaws) {
        const blade = buildSawblade3D(rp.sawEvolved);
        rp.sawGroup.add(blade);
        rp.sawMeshes.push(blade);
      }
      while (rp.sawMeshes.length > targetSaws) {
        const b = rp.sawMeshes.pop()!;
        rp.sawGroup.remove(b);
      }
      if (rp.sawMeshes.length > 0) {
        rp.sawAngle += dt * (rp.sawEvolved ? 6.4 : 4.2);
        const sawR = rp.sawEvolved ? 3.85 : 3.25;
        for (let i = 0; i < rp.sawMeshes.length; i += 1) {
          const a = rp.sawAngle + (Math.PI * 2 * i) / rp.sawMeshes.length;
          const m = rp.sawMeshes[i];
          m.position.set(rp.x + Math.cos(a) * sawR, 0.76, rp.z + Math.sin(a) * sawR);
          m.rotation.y = -this.time * (rp.sawEvolved ? 30 : 22);
        }
      }

      const targetDrones = rp.downed ? 0 : rp.droneCount;
      if (rp.droneBuiltEvolved !== rp.droneEvolved) {
        for (const d of rp.droneMeshes) rp.droneGroup.remove(d);
        rp.droneMeshes = [];
        rp.droneBuiltEvolved = rp.droneEvolved;
      }
      while (rp.droneMeshes.length < targetDrones) {
        const dg = buildCombatDrone3D(rp.droneEvolved);
        rp.droneGroup.add(dg);
        rp.droneMeshes.push(dg);
      }
      while (rp.droneMeshes.length > targetDrones) {
        const d = rp.droneMeshes.pop()!;
        rp.droneGroup.remove(d);
      }
      if (rp.droneMeshes.length > 0) {
        rp.droneAngle += dt * (rp.droneEvolved ? 2.5 : 1.9);
        for (let i = 0; i < rp.droneMeshes.length; i += 1) {
          const a = rp.droneAngle + (Math.PI * 2 * i) / rp.droneMeshes.length;
          const d = rp.droneMeshes[i];
          d.position.set(
            rp.x + Math.cos(a) * 2.35,
            2.45 + Math.sin(this.time * 5 + i) * 0.16,
            rp.z + Math.sin(a) * 2.35,
          );
          d.rotation.y = a + Math.PI / 2;
        }
      }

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

    // 3. Auto-Aim & Main Weapon Fire (prefer zombies with clear line of sight around buildings/cars!)
    let nearest: ActiveZombie | null = null;
    let nearestDist = weaponSpec.range + 4;
    let nearestClear: ActiveZombie | null = null;
    let nearestClearDist = weaponSpec.range + 4;
    if (!this.downed) {
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const dx = z.x - this.px;
        const dz = z.z - this.pz;
        const d = Math.hypot(dx, dz);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = z;
        }
        if (d < nearestClearDist && d > 0.05) {
          const hitD = this.raycastObstacleDist(this.px, this.pz, dx / d, dz / d, d);
          if (hitD >= d - z.r) {
            nearestClearDist = d;
            nearestClear = z;
          }
        }
      }
    }
    if (nearestClear) {
      nearest = nearestClear;
      nearestDist = nearestClearDist;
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
    const isHighNoon = this.ultBuffKind === 'cowboy' && this.ultBuffTimer > 0;
    const activeCritChance = isHighNoon ? 1.0 : critChance;
    if (this.fireCd <= 0 && nearest && this.playerRig && !this.downed) {
      const rof = weaponSpec.fireRate * (1 + (sk.rapidfire ?? 0) * 0.22) * (isHighNoon ? 2.4 : 1);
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
      const totalPierce = weaponSpec.pierce + (sk.pierce ?? 0) + (isHighNoon ? 4 : 0);
      const isHeavyGun = weaponSpec.id === 'shotgun' || weaponSpec.id === 'railgun' || weaponSpec.id === 'plasma';

      this.vfx.flashMuzzleLight(mx0, my0 + 0.3, mz0, weaponSpec.color, weaponSpec.id === 'shotgun' ? 8.5 : weaponSpec.isFlame ? 7.2 : 5.8);
      if (!weaponSpec.isBeam && !weaponSpec.isFlame && weaponSpec.id !== 'plasma') {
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
          const beamLen = this.raycastObstacleDist(mx0, mz0, ux, uz, weaponSpec.range);
          this.vfx.spawnBeam(mx0, my0, mz0, mx0 + ux * beamLen, my0, mz0 + uz * beamLen, weaponSpec.color, true, 0.22);
          if (beamLen < weaponSpec.range - 0.1) {
            this.vfx.spawnBurst(mx0 + ux * beamLen, my0, mz0 + uz * beamLen, '#FDE68A', 5, 5.5, 0.85);
          }

          let hits = 0;
          const sorted = [...this.zombies]
            .filter((z) => z.hp > 0)
            .sort((z1, z2) => Math.hypot(z1.x - this.px, z1.z - this.pz) - Math.hypot(z2.x - this.px, z2.z - this.pz));
          for (const z of sorted) {
            const dx = z.x - mx0;
            const dz = z.z - mz0;
            const proj = dx * ux + dz * uz;
            if (proj < 0 || proj > beamLen) continue;
            if (Math.abs(dx * -uz + dz * ux) <= z.r + 0.45) {
              this.damageZombie(
                z,
                weaponSpec.damage * dmgMult,
                Math.random() < activeCritChance,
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
            if (proj > 0 && proj < beamLen && Math.abs(dx * -uz + dz * ux) <= br.r + 0.3) {
              if (this.isHostOrSolo()) this.detonateBarrel(br);
              else this.pendingClientBarrels.push(br.id);
            }
          }
        }
      } else if (weaponSpec.isFlame) {
        // True Volumetric 3D Flame Cone Stream (ZERO solid bullet spheres — billowing flames blocked by solid cover!)
        const coneRange = weaponSpec.range + (sk.pierce ?? 0) * 0.7;
        const centerObst = Math.max(1.6, this.raycastObstacleDist(mx0, mz0, aimX, aimZ, coneRange));
        this.vfx.spawnFlameJet(mx0, my0, mz0, aimX, aimZ, centerObst);
        const coneHalfCos = Math.cos(0.42 + (sk.multishot ?? 0) * 0.05);
        const flameDmg = weaponSpec.damage * (1 + (sk.multishot ?? 0) * 0.25) * dmgMult;

        for (const z of this.zombies) {
          if (z.hp <= 0) continue;
          const dx = z.x - mx0;
          const dz = z.z - mz0;
          const dist = Math.hypot(dx, dz);
          if (dist > coneRange + z.r || dist < 0.01) continue;
          const dot = (dx / dist) * aimX + (dz / dist) * aimZ;
          if (dot < coneHalfCos && dist > 1.8) continue;
          // Ensure flame does not burn through buildings/cars!
          if (this.raycastObstacleDist(mx0, mz0, dx / dist, dz / dist, dist) < dist - z.r) continue;
          z.burnTimer = 2.8;
          z.burnDps = Math.max(z.burnDps, flameDmg * 0.65);
          this.damageZombie(
            z,
            flameDmg,
            Math.random() < activeCritChance,
            (dx / dist) * weaponSpec.knockback,
            (dz / dist) * weaponSpec.knockback,
            this.coop?.selfId,
            true,
            false,
          );
        }
        for (const br of this.arena.barrels) {
          if (!br.alive) continue;
          const dx = br.x - mx0;
          const dz = br.z - mz0;
          const dist = Math.hypot(dx, dz);
          if (dist <= coneRange + br.r && dist > 0.01 && (dx / dist) * aimX + (dz / dist) * aimZ >= coneHalfCos) {
            if (this.raycastObstacleDist(mx0, mz0, dx / dist, dz / dist, dist) >= dist - br.r) {
              br.hp -= flameDmg * 1.4;
              if (br.hp <= 0) {
                if (this.isHostOrSolo()) this.detonateBarrel(br);
                else this.pendingClientBarrels.push(br.id);
              }
            }
          }
        }
      } else {
        const rightSideX = -aimZ;
        const rightSideZ = aimX;
        for (let i = 0; i < totalPellets; i += 1) {
          const fan =
            totalPellets > 1
              ? (i - (totalPellets - 1) / 2) * (weaponSpec.spread / Math.max(1, totalPellets - 1) + 0.035)
              : (Math.random() - 0.5) * weaponSpec.spread;
          const a = this.yaw + fan;
          const ux = Math.sin(a);
          const uz = Math.cos(a);
          const isOrb = weaponSpec.splashRadius > 0 || Boolean(weaponSpec.isFlame);
          const dualOff = weaponSpec.id === 'dual_smg' ? (i % 2 === 0 ? 0.24 : -0.24) : 0;
          const sx0 = mx0 + rightSideX * dualOff;
          const sz0 = mz0 + rightSideZ * dualOff;
          const bMesh = this.acquireBulletMesh(weaponSpec.color, isOrb);
          bMesh.position.set(sx0, my0, sz0);
          bMesh.rotation.set(Math.PI / 2, 0, -a);

          this.bullets.push({
            x: sx0,
            z: sz0,
            vx: ux * weaponSpec.bulletSpeed,
            vz: uz * weaponSpec.bulletSpeed,
            damage: weaponSpec.damage * dmgMult,
            crit: Math.random() < activeCritChance,
            pierceLeft: totalPierce,
            hitIds: new Set(),
            knockback: weaponSpec.knockback,
            splashRadius: weaponSpec.splashRadius,
            life: weaponSpec.range / weaponSpec.bulletSpeed,
            heavy: isHeavyGun,
            isOrb,
            ignites: Boolean(weaponSpec.isFlame),
            mesh: bMesh,
          });
        }
      }
    }

    // 4. 3D Roguelite Gadgets & Super-Weapon Evolutions (active while alive)
    const sawLv = this.downed ? 0 : sk.sawblade ?? 0;
    const sawEvolved = !this.downed && (sk.evo_sawblade ?? 0) > 0;
    const sawCount = sawEvolved ? 6 : sawLv > 0 ? sawLv + 1 : 0;
    if (sawCount > 0) {
      this.sawAngle += dt * (sawEvolved ? 6.4 : 3.6 + sawLv * 0.45);
      const sawR = sawEvolved ? 3.85 : 3.25;
      const sawDmg = (sawEvolved ? 52 + sawLv * 14 : 22 + sawLv * 7) * dmgMult;
      for (let i = 0; i < sawCount; i += 1) {
        const a = this.sawAngle + (Math.PI * 2 * i) / sawCount;
        const sx = this.px + Math.cos(a) * sawR;
        const sz = this.pz + Math.sin(a) * sawR;
        for (const z of this.zombies) {
          if (z.hp <= 0 || z.hitFlash > 0) continue;
          if (Math.hypot(z.x - sx, z.z - sz) <= z.r + (sawEvolved ? 1.15 : 0.9)) {
            const ang = Math.atan2(z.z - this.pz, z.x - this.px);
            playSawCleave();
            this.damageZombie(
              z,
              sawDmg,
              Math.random() < critChance,
              Math.cos(ang) * (sawEvolved ? 9.5 : 6.5),
              Math.sin(ang) * (sawEvolved ? 9.5 : 6.5),
              this.coop?.selfId,
              true,
              true,
            );
          }
        }
      }
    }

    const droneLv = this.downed ? 0 : sk.drone ?? 0;
    const droneEvolved = !this.downed && (sk.evo_drone ?? 0) > 0;
    const droneCount = droneEvolved ? 3 : droneLv > 0 ? Math.min(3, Math.ceil(droneLv / 1.5)) : 0;
    if (droneCount > 0) {
      this.droneAngle += dt * (droneEvolved ? 2.5 : 1.9);
      this.droneCd -= dt;
      if (this.droneCd <= 0 && nearest) {
        this.droneCd = droneEvolved ? 0.34 : Math.max(0.24, 0.72 - droneLv * 0.09);
        for (const dp of this.vfx.getDronePositions()) {
          const dx = nearest.x - dp.x;
          const dz = nearest.z - dp.z;
          const dLen = Math.hypot(dx, dz) || 1;
          const isMissile = droneEvolved;
          const bMesh = this.acquireBulletMesh(isMissile ? '#FB923C' : '#22D3EE', isMissile);
          bMesh.position.set(dp.x, dp.y, dp.z);
          bMesh.rotation.set(Math.PI / 2, 0, -Math.atan2(dx, dz));
          const vx = (dx / dLen) * (isMissile ? 26 : 32);
          const vz = (dz / dLen) * (isMissile ? 26 : 32);
          this.bullets.push({
            x: dp.x,
            z: dp.z,
            vx,
            vz,
            damage: (isMissile ? 44 + droneLv * 11 : 17 + droneLv * 5) * dmgMult,
            crit: Math.random() < critChance,
            pierceLeft: 0,
            hitIds: new Set(),
            knockback: isMissile ? 7 : 2.5,
            splashRadius: isMissile ? 2.8 : 0,
            life: 0.85,
            heavy: isMissile,
            isOrb: isMissile,
            mesh: bMesh,
          });
          if (this.coop) {
            this.callbacks.onCoopSend?.(
              {
                t: 'p_fx',
                k: 'drone_shot',
                x: Math.round(dp.x * 10) / 10,
                y: Math.round(dp.y * 10) / 10,
                z: Math.round(dp.z * 10) / 10,
                vx: Math.round(vx * 10) / 10,
                vz: Math.round(vz * 10) / 10,
                evo: isMissile,
              },
              'relay',
            );
          }
        }
      }
    }

    this.vfx.syncOrbitalGadgets(
      this.px,
      this.pz,
      sawCount,
      this.sawAngle,
      droneCount,
      this.droneAngle,
      this.time,
      sawEvolved,
      droneEvolved,
    );

    const moloLv = this.downed ? 0 : sk.molotov ?? 0;
    if (moloLv > 0) {
      this.molotovCd -= dt;
      if (this.molotovCd <= 0 && this.zombies.length > 0) {
        this.molotovCd = Math.max(1.8, 3.9 - moloLv * 0.35);
        const throws = Math.min(3, Math.ceil(moloLv / 2));
        const nearby = this.zombies.filter((z) => z.hp > 0 && Math.hypot(z.x - this.px, z.z - this.pz) < 18);
        const pool = nearby.length > 0 ? nearby : this.zombies;
        for (let t = 0; t < throws; t += 1) {
          const target = pool[Math.floor(Math.random() * pool.length)];
          if (!target) continue;
          const tx = target.x;
          const tz = target.z;
          const r = 3.0 + moloLv * 0.38;
          const fireDps = (28 + moloLv * 13) * dmgMult;
          if (this.coop) {
            this.callbacks.onCoopSend?.(
              {
                t: 'p_fx',
                k: 'molotov',
                x: Math.round(this.px * 10) / 10,
                z: Math.round(this.pz * 10) / 10,
                x1: Math.round(tx * 10) / 10,
                z1: Math.round(tz * 10) / 10,
                r: Math.round(r * 10) / 10,
              },
              'relay',
            );
          }
          this.vfx.spawnThrownProjectile('molotov', this.px, this.pz, tx, tz, 0.34, () => {
            if (!this.running) return;
            this.vfx.spawnFirePool(tx, tz, r, fireDps, 4.2);
            this.vfx.spawnShockwave(tx, tz, r * 1.1, '#F97316', 0.36);
            this.vfx.spawnBurst(tx, 0.6, tz, '#FEF08A', 10, 7.5, 1.0);
            this.vfx.flashBlastLight(tx, 2.0, tz, '#F97316', 7.5);
            playExplosionSound();
            for (const z of this.zombies) {
              if (z.hp <= 0) continue;
              if (Math.hypot(z.x - tx, z.z - tz) <= r + z.r) {
                z.burnTimer = Math.max(z.burnTimer, 2.6);
                z.burnDps = Math.max(z.burnDps, fireDps * 0.55);
              }
            }
          });
        }
      }
    }

    const teslaLv = this.downed ? 0 : sk.tesla ?? 0;
    const teslaEvolved = !this.downed && (sk.evo_tesla ?? 0) > 0;
    if (teslaLv > 0 || teslaEvolved) {
      this.teslaCd -= dt;
      if (this.teslaCd <= 0 && nearest && nearestDist < 19) {
        this.teslaCd = teslaEvolved ? 0.8 : Math.max(1.2, 2.9 - teslaLv * 0.3);
        const chains = teslaEvolved ? 10 : teslaLv + 2;
        const visited = new Set<number>();
        let cx = this.px;
        let cz = this.pz;
        const chainPts: number[] = [Math.round(cx * 10) / 10, Math.round(cz * 10) / 10];
        for (let c = 0; c < chains; c += 1) {
          let bestZ: ActiveZombie | null = null;
          let bestD = teslaEvolved ? 15 : 12;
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
          this.vfx.spawnBeam(cx, 1.35, cz, bestZ.x, 1.25, bestZ.z, teslaEvolved ? '#FACC15' : '#C084FC', true, 0.28);
          this.vfx.spawnBeam(cx, 1.48, cz, bestZ.x, 1.38, bestZ.z, teslaEvolved ? '#A855F7' : '#E0E7FF', true, 0.22);
          this.vfx.spawnBurst(bestZ.x, 1.25, bestZ.z, teslaEvolved ? '#FACC15' : '#C084FC', 6, 7.5, 0.9);
          const tDmg = (teslaEvolved ? 72 + teslaLv * 18 : 36 + teslaLv * 14) * dmgMult;
          this.damageZombie(bestZ, tDmg, Math.random() < critChance, 0, 0, this.coop?.selfId, true, true);
          cx = bestZ.x;
          cz = bestZ.z;
          chainPts.push(Math.round(cx * 10) / 10, Math.round(cz * 10) / 10);
        }
        if (this.coop && chainPts.length >= 4) {
          this.callbacks.onCoopSend?.({ t: 'p_fx', k: 'tesla', pts: chainPts, evo: teslaEvolved }, 'relay');
        }
        playTeslaSound();
      }
    }

    // 4b. Deployable 3D Auto-Turret (local + synced cosmetic teammate turrets!)
    const turretLv = this.downed ? 0 : sk.turret ?? 0;
    const ownedTurrets = this.turrets.reduce((n, tr) => n + (tr.cosmetic ? 0 : 1), 0);
    if (turretLv > 0) {
      const maxTurrets = Math.min(3, 1 + Math.floor(turretLv / 2));
      this.turretCd -= dt;
      if (this.turretCd <= 0 && ownedTurrets < maxTurrets) {
        this.turretCd = Math.max(5.5, 11.5 - turretLv * 1.1);
        const rig = this.turretPool.pop() ?? buildTurret3D();
        rig.root.position.set(this.px, 0, this.pz);
        rig.root.visible = true;
        if (!rig.root.parent) this.scene.add(rig.root);
        this.vfx.spawnShockwave(this.px, this.pz, 2.2, '#22D3EE', 0.3);
        this.turrets.push({ x: this.px, z: this.pz, life: 18, fireCd: 0.2, yaw: this.yaw, rig });
        if (this.coop) {
          this.callbacks.onCoopSend?.(
            { t: 'p_fx', k: 'turret', x: Math.round(this.px * 10) / 10, z: Math.round(this.pz * 10) / 10, life: 18 },
            'relay',
          );
        }
      }
    }
    for (let i = this.turrets.length - 1; i >= 0; i -= 1) {
      const tr = this.turrets[i];
      tr.life -= dt;
      tr.fireCd -= dt;
      if (tr.life <= 0) {
        tr.rig.root.visible = false;
        if (this.turretPool.length < 10) this.turretPool.push(tr.rig);
        else this.scene.remove(tr.rig.root);
        this.turrets.splice(i, 1);
        continue;
      }
      let bestZ: ActiveZombie | null = null;
      let bestD = 17;
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const d = Math.hypot(z.x - tr.x, z.z - tr.z);
        if (d < bestD) {
          bestD = d;
          bestZ = z;
        }
      }
      if (bestZ) {
        const dx = bestZ.x - tr.x;
        const dz = bestZ.z - tr.z;
        tr.yaw = Math.atan2(dx, dz);
        tr.rig.head.rotation.y = tr.yaw;
        if (tr.fireCd <= 0) {
          tr.fireCd = tr.cosmetic ? 0.3 : Math.max(0.18, 0.36 - Math.max(1, turretLv) * 0.032);
          const dLen = Math.hypot(dx, dz) || 1;
          const bMesh = this.acquireBulletMesh('#38BDF8', false);
          bMesh.position.set(tr.x, 1.0, tr.z);
          bMesh.rotation.set(Math.PI / 2, 0, -tr.yaw);
          this.vfx.spawnDirectionalBurst(tr.x + (dx / dLen) * 0.6, 1.02, tr.z + (dz / dLen) * 0.6, dx / dLen, dz / dLen, '#7DD3FC', 2, 7.5, 0.65);
          this.bullets.push({
            x: tr.x,
            z: tr.z,
            vx: (dx / dLen) * 34,
            vz: (dz / dLen) * 34,
            damage: tr.cosmetic ? 0 : (20 + Math.max(1, turretLv) * 7) * dmgMult,
            crit: tr.cosmetic ? false : Math.random() < critChance,
            pierceLeft: 0,
            hitIds: new Set(),
            knockback: tr.cosmetic ? 0 : 2.5,
            splashRadius: 0,
            life: 0.65,
            cosmetic: Boolean(tr.cosmetic),
            isOrb: false,
            mesh: bMesh,
          });
        }
      }
    }

    // 4c. Cryo Liquid-Nitrogen Grenade (Arcing Canister -> Persistent 3D Frost Spike Zone + Slow + Brittle!)
    const cryoLv = this.downed ? 0 : sk.cryo ?? 0;
    if (cryoLv > 0) {
      this.cryoCd -= dt;
      if (this.cryoCd <= 0 && this.zombies.length > 0) {
        this.cryoCd = Math.max(2.4, 4.9 - cryoLv * 0.45);
        const candidates = this.zombies.filter((z) => z.hp > 0 && Math.hypot(z.x - this.px, z.z - this.pz) < 17);
        const target = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : null;
        if (target) {
          const tx = target.x;
          const tz = target.z;
          const r = 3.8 + cryoLv * 0.45;
          const brittle = 1.2 + cryoLv * 0.07;
          const cryoDmg = (34 + cryoLv * 15) * dmgMult;
          if (this.coop) {
            this.callbacks.onCoopSend?.(
              {
                t: 'p_fx',
                k: 'cryo',
                x: Math.round(this.px * 10) / 10,
                z: Math.round(this.pz * 10) / 10,
                x1: Math.round(tx * 10) / 10,
                z1: Math.round(tz * 10) / 10,
                r: Math.round(r * 10) / 10,
              },
              'relay',
            );
          }
          this.vfx.spawnThrownProjectile('cryo', this.px, this.pz, tx, tz, 0.34, () => {
            if (!this.running) return;
            this.vfx.spawnFrostPool(tx, tz, r, 3.6);
            this.vfx.spawnShockwave(tx, tz, r * 1.15, '#7DD3FC', 0.44);
            this.vfx.spawnBurst(tx, 0.9, tz, '#BAE6FD', 18, 8.2, 1.15);
            this.vfx.flashBlastLight(tx, 2.2, tz, '#38BDF8', 8.5);
            playCryoShatter();
            for (const z of this.zombies) {
              if (z.hp <= 0) continue;
              if (Math.hypot(z.x - tx, z.z - tz) <= r + z.r) {
                z.slowTimer = Math.max(z.slowTimer, 3.8);
                z.brittleMult = Math.max(z.brittleMult, brittle);
                this.damageZombie(z, cryoDmg, false, 0, 0, this.coop?.selfId, true, false);
              }
            }
          });
        }
      }
    }

    // 4d. Orbital Satellite Sky Laser (Locks Boss / Highest-HP Zombie!)
    const orbitalLv = this.downed ? 0 : sk.orbital ?? 0;
    if (orbitalLv > 0) {
      this.orbitalCd -= dt;
      if (this.orbitalCd <= 0 && this.zombies.length > 0) {
        let bestTarget: ActiveZombie | null = null;
        let bestScore = -1;
        for (const z of this.zombies) {
          if (z.hp <= 0) continue;
          const d = Math.hypot(z.x - this.px, z.z - this.pz);
          if (d > 22) continue;
          const score = z.hp + (z.kind === 'boss' ? 99999 : z.kind === 'brute' ? 500 : 0);
          if (score > bestScore) {
            bestScore = score;
            bestTarget = z;
          }
        }
        if (bestTarget) {
          this.orbitalCd = Math.max(2.5, 5.5 - orbitalLv * 0.52);
          const strikeR = 2.4 + orbitalLv * 0.28;
          this.vfx.spawnSkyBeam(bestTarget.x, bestTarget.z, strikeR, '#38BDF8', 0.58);
          if (this.coop) {
            this.callbacks.onCoopSend?.(
              {
                t: 'p_fx',
                k: 'orbital',
                x: Math.round(bestTarget.x * 10) / 10,
                z: Math.round(bestTarget.z * 10) / 10,
                r: Math.round(strikeR * 10) / 10,
              },
              'relay',
            );
          }
          playOrbitalStrike();
          this.addShake(0.42);
          for (const z of this.zombies) {
            if (z.hp <= 0) continue;
            if (Math.hypot(z.x - bestTarget.x, z.z - bestTarget.z) <= strikeR + z.r) {
              this.damageZombie(
                z,
                (130 + orbitalLv * 48) * dmgMult,
                Math.random() < critChance,
                0,
                0,
                this.coop?.selfId,
                true,
                true,
              );
            }
          }
        }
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

    // 6. Bullets & Collisions (strictly blocked by solid obstacles — zero pass-through!)
    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const b = this.bullets[i];
      const prevX = b.x;
      const prevZ = b.z;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      b.mesh.position.x = b.x;
      b.mesh.position.z = b.z;

      let remove = b.life <= 0 || Math.abs(b.x) > ARENA_HALF || Math.abs(b.z) > ARENA_HALF;

      if (!remove) {
        const midX = (prevX + b.x) * 0.5;
        const midZ = (prevZ + b.z) * 0.5;
        if (this.hitsObstacle(midX, midZ, 0.14) || this.hitsObstacle(b.x, b.z, 0.14)) {
          if (!b.cosmetic && b.splashRadius > 0) {
            this.explodeAt(prevX, prevZ, b.splashRadius, b.damage, '#E879F9', true);
          } else {
            this.vfx.spawnBurst(prevX, 0.95, prevZ, '#FDE68A', 3, 4.5, 0.7);
          }
          remove = true;
        }
      }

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
            if (b.ignites) {
              z.burnTimer = 2.6;
              z.burnDps = Math.max(z.burnDps, b.damage * 0.55);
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
      if (!rm && this.hitsObstacle(ep.x, ep.z, ep.r * 0.55)) {
        this.vfx.spawnBurst(ep.x, 1.0, ep.z, '#A3E635', 5, 4.8, 0.75);
        rm = true;
      }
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

    // 6c. Boss Mortar Danger Zones + Arcing Fiery Shells -> Cinematic Shell Detonation!
    for (let i = this.mortarZones.length - 1; i >= 0; i -= 1) {
      const mz = this.mortarZones[i];
      mz.life -= dt;
      const pct = Math.max(0.02, Math.min(1, 1 - mz.life / mz.maxLife));
      mz.fill.scale.setScalar(pct);
      // Parabolic fiery artillery shell arc from Boss shoulder mortars to target ring!
      const sx = mz.startX + (mz.x - mz.startX) * pct;
      const sz = mz.startZ + (mz.z - mz.startZ) * pct;
      const sy = 3.2 * (1 - pct) + 4 * 10.5 * pct * (1 - pct);
      mz.shell.position.set(sx, sy, sz);
      if (Math.random() < dt * 26) {
        this.vfx.spawnVolumetricPuff({
          x: sx,
          y: sy,
          z: sz,
          vy: 0.4,
          startScale: 0.45,
          endScale: 1.1,
          duration: 0.28,
          isSmoke: Math.random() < 0.45,
          colorHex: '#FEF08A',
          opacity: 0.72,
          colorShiftFlame: true,
        });
      }
      if (mz.life <= 0) {
        this.vfx.spawnCinematicExplosion(mz.x, mz.z, mz.r * 1.35, '#F97316');
        this.vfx.spawnFirePool(mz.x, mz.z, 1.85, 0, 2.4);
        this.addShake(0.38);
        playExplosionSound();
        if (!this.downed && Math.hypot(this.px - mz.x, this.pz - mz.z) <= mz.r) {
          this.applySelfDamage(mz.dmg);
        }
        mz.group.visible = false;
        mz.shell.visible = false;
        if (this.mortarPool.length < 18) this.mortarPool.push({ group: mz.group, fill: mz.fill, shell: mz.shell });
        else {
          this.scene.remove(mz.group);
          this.scene.remove(mz.shell);
        }
        this.mortarZones.splice(i, 1);
      }
    }

    // 7. Zombies Movement (Host simulates AI chasing nearest alive player; Client smoothly interpolates!)
    let anyBossLaserActive = false;
    if (this.isHostOrSolo()) {
      this.zombies = this.zombies.filter((z) => z.hp > 0);
      const aliveTargets = this.getAlivePlayers();
      for (let i = 0; i < this.zombies.length; i += 1) {
        const z = this.zombies[i];
        z.hitFlash = Math.max(0, z.hitFlash - dt);
        z.hitSquash = Math.max(0, z.hitSquash - dt * 7.5);
        if (z.slowTimer > 0) {
          z.slowTimer = Math.max(0, z.slowTimer - dt);
          if (Math.random() < dt * 6) {
            this.vfx.spawnVolumetricPuff({
              x: z.x + (Math.random() - 0.5) * 0.5,
              y: 0.75 + Math.random() * 0.5,
              z: z.z + (Math.random() - 0.5) * 0.5,
              vy: 0.85,
              startScale: 0.36,
              endScale: 1.05,
              duration: 0.36,
              isSmoke: false,
              colorHex: '#BAE6FD',
              opacity: 0.62,
            });
          }
          if (z.slowTimer <= 0) z.brittleMult = 1;
        }
        if (z.burnTimer > 0) {
          z.burnTimer = Math.max(0, z.burnTimer - dt);
          z.hp -= z.burnDps * dt;
          if (Math.random() < dt * 7) {
            this.vfx.spawnVolumetricPuff({
              x: z.x + (Math.random() - 0.5) * 0.45,
              y: 0.9 + Math.random() * 0.45,
              z: z.z + (Math.random() - 0.5) * 0.45,
              vy: 1.4,
              startScale: 0.34,
              endScale: 0.88,
              duration: 0.28,
              isSmoke: false,
              colorHex: '#FEF08A',
              opacity: 0.78,
              colorShiftFlame: true,
            });
          }
          if (z.hp <= 0) {
            this.damageZombie(z, 1, false, 0, 0, this.coop?.selfId, false);
            continue;
          }
        }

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

        let spd = z.speed * (z.slowTimer > 0 ? 0.5 : 1);
        if (z.kind === 'boss') {
          // 50% HP Enrage Phase + Summon Roar!
          if (!z.bossEnraged && z.hp < z.maxHp * 0.5) {
            z.bossEnraged = true;
            z.speed *= 1.15;
            this.vfx.spawnSkyBeam(z.x, z.z, 2.4, '#EF4444', 0.65);
            this.vfx.spawnCinematicExplosion(z.x, z.z, 6.2, '#EF4444');
            this.addShake(0.6);
            playZombieGroan('boss');
            const bName = BOSS_NAMES[z.bossVariant % BOSS_NAMES.length];
            this.statusBanner = `${bName} 狂暴！召唤尸潮！`;
            this.statusBannerTimer = 3.0;
            for (let s = 0; s < 6; s += 1) {
              const sa = (s / 6) * Math.PI * 2 + Math.random() * 0.3;
              this.spawnZombie('runner', sa, 9 + Math.random() * 3);
            }
          }
          if (z.bossEnraged && Math.random() < dt * 8) {
            this.vfx.spawnVolumetricPuff({
              x: z.x + (Math.random() - 0.5) * 1.4,
              y: 0.8 + Math.random() * 1.4,
              z: z.z + (Math.random() - 0.5) * 1.4,
              vy: 2.2,
              startScale: 0.45,
              endScale: 1.25,
              duration: 0.42,
              isSmoke: false,
              colorHex: '#EF4444',
              opacity: 0.72,
              colorShiftFlame: true,
            });
          }

          // Active Sweeping Crimson Laser (blocked by solid buildings & cars!)
          if (z.bossLaserPhase !== 'none') {
            anyBossLaserActive = true;
            spd *= 0.14;
            z.bossLaserTimer -= dt;
            const ux = Math.sin(z.bossLaserAngle);
            const uz = Math.cos(z.bossLaserAngle);
            const emitterX = z.x + ux * 1.2;
            const emitterZ = z.z + uz * 1.2;
            this.bossLaserOrb.visible = true;
            this.bossLaserOrb.position.set(emitterX, 1.45, emitterZ);
            if (z.bossLaserPhase === 'warn') {
              const laserLen = Math.max(0.8, this.raycastObstacleDist(z.x, z.z, ux, uz, 22));
              const chargePct = 1 - Math.max(0, z.bossLaserTimer / 0.9);
              this.bossLaserOrb.scale.setScalar(0.35 + chargePct * 1.15);
              this.bossLaserWarnGroup.visible = true;
              this.bossLaserBeamGroup.visible = false;
              this.bossLaserWarnGroup.position.set(z.x, 1.45, z.z);
              this.bossLaserWarnGroup.rotation.y = z.bossLaserAngle;
              this.bossLaserWarnGroup.scale.set(1, 1, laserLen / 22);
              z.yaw = z.bossLaserAngle;
              if (z.bossLaserTimer <= 0) {
                z.bossLaserPhase = 'fire';
                z.bossLaserTimer = 1.35;
                this.bossLaserWarnGroup.visible = false;
                this.bossLaserBeamGroup.visible = true;
                playLaserFire();
                this.addShake(0.32);
              }
            } else {
              z.bossLaserAngle += z.bossLaserSweepDir * (1.24 / 1.35) * dt;
              z.yaw = z.bossLaserAngle;
              const fux = Math.sin(z.bossLaserAngle);
              const fuz = Math.cos(z.bossLaserAngle);
              const laserLen = Math.max(0.8, this.raycastObstacleDist(z.x, z.z, fux, fuz, 22));
              this.bossLaserOrb.position.set(z.x + fux * 1.2, 1.45, z.z + fuz * 1.2);
              this.bossLaserOrb.scale.setScalar(1.3 + Math.sin(this.time * 40) * 0.25);
              this.bossLaserWarnGroup.visible = false;
              this.bossLaserBeamGroup.visible = true;
              this.bossLaserBeamGroup.position.set(z.x, 1.45, z.z);
              this.bossLaserBeamGroup.rotation.y = z.bossLaserAngle;
              this.bossLaserBeamGroup.scale.set(1, 1, laserLen / 22);
              // Continuous scorching flames & sparks at laser impact tip!
              const tipX = z.x + fux * laserLen;
              const tipZ = z.z + fuz * laserLen;
              if (Math.random() < dt * 28) {
                this.vfx.spawnVolumetricPuff({
                  x: tipX,
                  y: 0.7,
                  z: tipZ,
                  vy: 1.8,
                  startScale: 0.5,
                  endScale: 1.5,
                  duration: 0.3,
                  isSmoke: false,
                  colorHex: '#FEF08A',
                  opacity: 0.85,
                  colorShiftFlame: true,
                });
                this.vfx.spawnBurst(tipX, 0.85, tipZ, '#FDE047', 2, 7.5, 0.8);
              }
              // Segment collision check against local player (clamped by obstacle cover & bypassed by Dash i-frames!)
              if (!this.downed) {
                const pxRel = this.px - z.x;
                const pzRel = this.pz - z.z;
                const proj = Math.max(0, Math.min(laserLen, pxRel * fux + pzRel * fuz));
                const perp = Math.hypot(pxRel - fux * proj, pzRel - fuz * proj);
                if (perp <= 0.92) {
                  this.applySelfDamage(Math.round(z.damage * 0.95));
                }
              }
              if (z.bossLaserTimer <= 0) {
                z.bossLaserPhase = 'none';
                this.bossLaserBeamGroup.visible = false;
                this.bossLaserOrb.visible = false;
              }
            }
          } else if (z.bossSpiralLeft > 0) {
            // Spiral Bullet Hell Rings
            spd *= 0.35;
            z.bossSpiralCd -= dt;
            if (z.bossSpiralCd <= 0) {
              const count = z.bossEnraged ? 16 : 12;
              const offset = z.bossSpiralLeft * 0.24;
              const pSpd = 9.2 * diffSpec.speedMult;
              for (let k = 0; k < count; k += 1) {
                const a = offset + (k / count) * Math.PI * 2;
                this.spawnEnemyProjectile(z.x, z.z, Math.cos(a) * pSpd, Math.sin(a) * pSpd, Math.round(z.damage * 0.65), true);
              }
              z.bossSpiralLeft -= 1;
              z.bossSpiralCd = 0.48;
            }
          } else if (z.bossTelegraph > 0) {
            // Heavy Charge Telegraph -> High-Speed Rush
            z.bossTelegraph -= dt;
            spd *= 0.18;
            if (z.bossTelegraph <= 0) {
              z.vx += (dx / dist) * 19;
              z.vz += (dz / dist) * 19;
              this.vfx.spawnShockwave(z.x, z.z, 4.8, '#EF4444', 0.36);
              this.addShake(0.4);
              playZombieGroan('boss');
            }
          } else {
            // 5-Skill Boss Selector biased by Boss Variant
            z.bossSkillCd -= dt;
            if (z.bossSkillCd <= 0 && dist < 21) {
              z.bossSkillCd = (z.bossEnraged ? 2.85 : 3.95);
              const roll = Math.random();
              const v = z.bossVariant % 3;
              // 0: Butcher (Charge/Mortar/Spiral/Laser), 1: Laser Tyrant (Laser/Spiral/Mortar/Charge), 2: Artillery Juggernaut (Mortar/Spiral/Laser/Charge)
              const pick =
                v === 1
                  ? roll < 0.42
                    ? 'laser'
                    : roll < 0.7
                      ? 'spiral'
                      : roll < 0.88
                        ? 'mortar'
                        : 'charge'
                  : v === 2
                    ? roll < 0.42
                      ? 'mortar'
                      : roll < 0.72
                        ? 'spiral'
                        : roll < 0.9
                          ? 'laser'
                          : 'charge'
                    : roll < 0.34
                      ? 'charge'
                      : roll < 0.6
                        ? 'mortar'
                        : roll < 0.82
                          ? 'laser'
                          : 'spiral';

              if (pick === 'laser') {
                const sweepDir = Math.random() < 0.5 ? 1 : -1;
                z.bossLaserPhase = 'warn';
                z.bossLaserTimer = 0.9;
                z.bossLaserSweepDir = sweepDir;
                z.bossLaserAngle = Math.atan2(dx, dz) - sweepDir * 0.58;
                playLaserCharge();
              } else if (pick === 'mortar') {
                const shells = z.bossEnraged ? 6 : 4;
                playMortarLaunch();
                this.vfx.spawnBurst(z.x, 3.1, z.z, '#FB923C', 10, 7, 1.0);
                for (let m = 0; m < shells; m += 1) {
                  const spread = m === 0 ? 0.6 : 3.0 + Math.random() * 4.5;
                  const ma = Math.random() * Math.PI * 2;
                  const mxPos = Math.max(-ARENA_HALF + 3, Math.min(ARENA_HALF - 3, tx + Math.cos(ma) * spread));
                  const mzPos = Math.max(-ARENA_HALF + 3, Math.min(ARENA_HALF - 3, tz + Math.sin(ma) * spread));
                  this.spawnMortarZone(z.x, z.z, mxPos, mzPos, Math.round(z.damage * 0.9));
                }
              } else if (pick === 'spiral') {
                z.bossSpiralLeft = z.bossEnraged ? 3 : 2;
                z.bossSpiralCd = 0.05;
                playZombieGroan('boss');
              } else {
                z.bossTelegraph = 0.78;
              }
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
          dt,
          walkPhase: z.walkPhase,
          hitFlash: z.hitFlash,
          hitSquash: z.hitSquash,
          telegraph: z.bossTelegraph,
          enraged: z.bossEnraged,
        });
      }
      if (!anyBossLaserActive) {
        this.bossLaserWarnGroup.visible = false;
        this.bossLaserBeamGroup.visible = false;
        this.bossLaserOrb.visible = false;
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
          dt,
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

    // 8. Pickups & Level-Up (hover cleanly above grass/sidewalks!)
    let leveledUp = false;
    for (let i = this.pickups.length - 1; i >= 0; i -= 1) {
      const pk = this.pickups[i];
      pk.mesh.rotation.y += dt * 3.2;
      pk.mesh.position.y = 0.08 + Math.sin(this.time * 4.5 + pk.phase) * 0.1;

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
            // Ultimate XP Pickup Weight (60%): normalized by xpNext so charge pace stays balanced across all waves!
            if (this.ultBuffTimer <= 0 && this.ultTasks.length === 0 && this.ultCharge < 100) {
              const xpUltBoost = Math.min(18, Math.max(2.0, (pk.value / Math.max(25, this.xpNext)) * 22));
              this.ultCharge = Math.min(100, this.ultCharge + xpUltBoost);
            }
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

    // 8b. Tactical Supply Drop Event (periodic green flare crate -> heal + gold + free Level-Up 3-pick!)
    if (this.isHostOrSolo()) {
      if (!this.supplyState.active) {
        this.supplyCd -= dt;
        if (this.supplyCd <= 0) {
          const sa = Math.random() * Math.PI * 2;
          const sd = 13 + Math.random() * 7;
          const [sx, sz] = this.pushOutOfObstacles(this.px + Math.cos(sa) * sd, this.pz + Math.sin(sa) * sd, 1.5);
          this.supplyState.active = true;
          this.supplyState.x = sx;
          this.supplyState.z = sz;
          this.supplyState.progress = 0;
          this.supplyDropRig.root.position.set(sx, 0, sz);
          this.supplyDropRig.root.visible = true;
          this.vfx.spawnShockwave(sx, sz, 4.5, '#22C55E', 0.45);
          this.statusBanner = '战术空投已降落 · 前往绿圈占领！';
          this.statusBannerTimer = 3.2;
        }
      } else {
        this.supplyDropRig.ring.scale.setScalar(1 + Math.sin(this.time * 5.5) * 0.05);
        if (!this.downed && Math.hypot(this.px - this.supplyState.x, this.pz - this.supplyState.z) <= 3.2) {
          this.supplyState.progress += dt;
          if (this.supplyState.progress >= this.supplyState.reqTime) {
            this.supplyState.active = false;
            this.supplyState.progress = 0;
            this.supplyDropRig.root.visible = false;
            this.supplyCd = 42;
            playSupplyOpen();
            this.hp = Math.min(this.maxHp, this.hp + 40);
            this.vfx.spawnShockwave(this.supplyState.x, this.supplyState.z, 6.2, '#22C55E', 0.45);
            this.vfx.spawnBurst(this.supplyState.x, 1.1, this.supplyState.z, '#4ADE80', 22, 8.5, 1.1);
            for (let g = 0; g < 4; g += 1) {
              const ga = (g / 4) * Math.PI * 2;
              this.spawnPickup('gold', this.supplyState.x + Math.cos(ga) * 1.1, this.supplyState.z + Math.sin(ga) * 1.1, 14);
            }
            this.statusBanner = '空投开启 · +40 HP & 免费强化！';
            this.statusBannerTimer = 2.6;
            leveledUp = true;
          }
        } else {
          this.supplyState.progress = Math.max(0, this.supplyState.progress - dt * 0.45);
        }
      }
    }

    if (leveledUp) {
      if (this.choosingSkill) {
        // Queue consecutive level-ups so rapid XP magnet bursts never overwrite an open skill dock
        this.pendingLevelUps += 1;
        this.invuln = Math.max(this.invuln, 2.5);
        playLevelUpFanfare();
      } else {
        const choices = rollThreeSkills(this.skills);
        if (choices.length > 0) {
          this.choosingSkill = true;
          this.invuln = Math.max(this.invuln, 3.0);
          // Protective knockback wave pushes surrounding zombies back while player glances at skills
          this.vfx.spawnShockwave(this.px, this.pz, 6.2, '#FACC15', 0.42);
          for (const z of this.zombies) {
            if (z.hp <= 0) continue;
            const dx = z.x - this.px;
            const dz = z.z - this.pz;
            const d = Math.hypot(dx, dz);
            if (d > 0.05 && d < 6.4) {
              const push = 11 * (1 - d / 6.4);
              z.vx += (dx / d) * push;
              z.vz += (dz / d) * push;
            }
          }
          playLevelUpFanfare();
          this.emitHud();
          this.callbacks.onLevelUp(this.level, choices);
        }
      }
    }

    if (this.playerRig) {
      updateSurvivorRig3D(this.playerRig, {
        time: this.time,
        dt,
        walkPhase: this.walkPhase,
        moving: this.moving && !this.downed,
        recoil: this.recoil,
        muzzleFlash: this.muzzleFlash,
        hurtFlash: this.hurtFlash,
        firing: this.firingNow,
        shieldActive: this.shieldActive || (this.ultBuffKind === 'riot' && this.ultBuffTimer > 0),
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
            shield: this.shieldActive,
            saw: sawCount,
            sawE: sawEvolved,
            drn: droneCount,
            drnE: droneEvolved,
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
    const isNarrowView = w < 520;
    const [psx, psy, pvis] = project(this.px, -0.1, this.pz + 0.85);
    if (pvis) {
      const bw = isNarrowView ? 38 : 48;
      const bh = isNarrowView ? 5 : 6;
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
        const bw = z.kind === 'boss' ? (isNarrowView ? 66 : 78) : z.kind === 'brute' ? (isNarrowView ? 34 : 42) : (isNarrowView ? 22 : 28);
        const bh = z.kind === 'boss' ? (isNarrowView ? 6 : 7) : (isNarrowView ? 4 : 4.5);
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

    // 3b. Tactical Supply Drop On-Screen Progress Bar / Off-Screen Green Edge Indicator
    if (this.supplyState.active) {
      const [sx, sy, vis] = project(this.supplyState.x, 2.6, this.supplyState.z);
      if (vis && sx >= 20 && sx <= w - 20 && sy >= 20 && sy <= h - 20) {
        const bw = 64;
        const bh = 6;
        ctx.font = '800 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.lineWidth = 3;
        const lbl = this.supplyState.progress > 0 ? '占领空投中...' : '战术空投';
        ctx.strokeText(lbl, sx, sy - 6);
        ctx.fillStyle = '#4ADE80';
        ctx.fillText(lbl, sx, sy - 6);
        ctx.fillStyle = 'rgba(12, 15, 20, 0.85)';
        ctx.fillRect(sx - bw / 2 - 1, sy - 4, bw + 2, bh + 2);
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(sx - bw / 2, sy - 3, bw * Math.min(1, this.supplyState.progress / this.supplyState.reqTime), bh);
      } else {
        const ang = Math.atan2(this.supplyState.z - this.pz, this.supplyState.x - this.px);
        const ix = Math.max(36, Math.min(w - 36, w / 2 + Math.cos(ang) * (w * 0.44)));
        const iy = Math.max(66, Math.min(h - 36, h / 2 + Math.sin(ang) * (h * 0.44)));
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.arc(ix, iy, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#86EFAC';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ECFDF5';
        ctx.font = '900 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('空投', ix, iy);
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
        ctx.font = f.crit
          ? `900 ${isNarrowView ? 15 : 18}px var(--font-mono), sans-serif`
          : `700 ${isNarrowView ? 11 : 13}px var(--font-mono), sans-serif`;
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

    // 9. Top-Left Circular Tactical Radar Minimap (圆形小地图 — responsive on mobile phones!)
    {
      const veryNarrow = w < 520;
      const narrow = w < 640;
      const rad = veryNarrow ? 34 : narrow ? 40 : 52;
      const cx = (veryNarrow ? 10 : narrow ? 12 : 16) + rad;
      const cy = (veryNarrow ? 12 : narrow ? 14 : 16) + rad;
      const range = 52; // meters visible from center to rim
      const scale = rad / range;
      const specPeer = this.resolveSpectatePeer();
      const centerX = specPeer ? specPeer.x : this.px;
      const centerZ = specPeer ? specPeer.z : this.pz;

      ctx.save();
      // Circular clip + frosted dark radar surface
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(13, 17, 24, 0.84)';
      ctx.fill();
      ctx.clip();

      // Subtle arena outer boundary rect
      const bMinX = cx + (-ARENA_HALF - centerX) * scale;
      const bMinY = cy + (-ARENA_HALF - centerZ) * scale;
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bMinX, bMinY, ARENA_HALF * 2 * scale, ARENA_HALF * 2 * scale);

      // Main roads cross + ring road subtle tint
      ctx.fillStyle = 'rgba(100, 116, 139, 0.22)';
      const roadW = 14 * scale;
      ctx.fillRect(cx + (-centerX) * scale - roadW / 2, bMinY, roadW, ARENA_HALF * 2 * scale);
      ctx.fillRect(bMinX, cy + (-centerZ) * scale - roadW / 2, ARENA_HALF * 2 * scale, roadW);

      // Green Park Lawns
      ctx.fillStyle = 'rgba(74, 222, 128, 0.2)';
      for (const gz of this.arena.grassZones) {
        const mx = cx + (gz.x - gz.w / 2 - centerX) * scale;
        const my = cy + (gz.z - gz.d / 2 - centerZ) * scale;
        ctx.fillRect(mx, my, gz.w * scale, gz.d * scale);
      }

      // Solid Buildings & Cars/Obstacles
      for (const ob of this.arena.obstacles) {
        const ox = cx + (ob.x - centerX) * scale;
        const oy = cy + (ob.z - centerZ) * scale;
        if (Math.abs(ox - cx) > rad + 12 || Math.abs(oy - cy) > rad + 12) continue;
        ctx.fillStyle =
          ob.kind === 'building'
            ? 'rgba(226, 232, 240, 0.45)'
            : ob.kind === 'car'
              ? 'rgba(148, 163, 184, 0.36)'
              : 'rgba(100, 116, 139, 0.24)';
        ctx.fillRect(ox - ob.hx * scale, oy - ob.hz * scale, Math.max(1.5, ob.hx * 2 * scale), Math.max(1.5, ob.hz * 2 * scale));
      }

      // Radar crosshair & inner range ring
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.5, 0, Math.PI * 2);
      ctx.moveTo(cx - rad, cy);
      ctx.lineTo(cx + rad, cy);
      ctx.moveTo(cx, cy - rad);
      ctx.lineTo(cx, cy + rad);
      ctx.stroke();

      // Alive Explosive Barrels (subtle orange specks)
      ctx.fillStyle = 'rgba(251, 146, 60, 0.72)';
      for (const br of this.arena.barrels) {
        if (!br.alive) continue;
        const bx = cx + (br.x - centerX) * scale;
        const by = cy + (br.z - centerZ) * scale;
        if ((bx - cx) * (bx - cx) + (by - cy) * (by - cy) > rad * rad) continue;
        ctx.fillRect(bx - 1.2, by - 1.2, 2.4, 2.4);
      }

      // Active Turrets (cyan squares)
      ctx.fillStyle = '#22D3EE';
      for (const tr of this.turrets) {
        const tx = cx + (tr.x - centerX) * scale;
        const ty = cy + (tr.z - centerZ) * scale;
        if ((tx - cx) * (tx - cx) + (ty - cy) * (ty - cy) <= rad * rad) {
          ctx.fillRect(tx - 2, ty - 2, 4, 4);
        }
      }

      // Zombies & Clamped Boss Beacon
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const dx = (z.x - centerX) * scale;
        const dy = (z.z - centerZ) * scale;
        const d = Math.hypot(dx, dy);
        if (z.kind === 'boss') {
          const clamped = d > rad - 5 ? (rad - 5) / (d || 1) : 1;
          const bx = cx + dx * clamped;
          const by = cy + dy * clamped;
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        } else if (d <= rad - 2) {
          ctx.fillStyle = z.kind === 'brute' ? '#F97316' : '#EF4444';
          ctx.beginPath();
          ctx.arc(cx + dx, cy + dy, z.kind === 'brute' ? 2.6 : 1.75, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Tactical Supply Drop Beacon (clamped green diamond on rim when far!)
      if (this.supplyState.active) {
        const dx = (this.supplyState.x - centerX) * scale;
        const dy = (this.supplyState.z - centerZ) * scale;
        const d = Math.hypot(dx, dy);
        const clamped = d > rad - 5 ? (rad - 5) / (d || 1) : 1;
        const sx = cx + dx * clamped;
        const sy = cy + dy * clamped;
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4.5);
        ctx.lineTo(sx + 4.5, sy);
        ctx.lineTo(sx, sy + 4.5);
        ctx.lineTo(sx - 4.5, sy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ECFDF5';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Co-op Teammates
      for (const rp of this.remotePeers.values()) {
        const dx = (rp.x - centerX) * scale;
        const dy = (rp.z - centerZ) * scale;
        const d = Math.hypot(dx, dy);
        const clamped = d > rad - 4 ? (rad - 4) / (d || 1) : 1;
        ctx.fillStyle = rp.downed ? '#FACC15' : '#38BDF8';
        ctx.beginPath();
        ctx.arc(cx + dx * clamped, cy + dy * clamped, 3.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Center Player Directional Chevron Arrow
      const aimAngle = specPeer ? specPeer.yaw : this.yaw;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-aimAngle + Math.PI);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(4.2, 4.2);
      ctx.lineTo(0, 1.8);
      ctx.lineTo(-4.2, 4.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#E5A93C';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      // Crisp Double Metallic Bezel Ring + North Marker
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, rad + 2.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Crisp 'N' North badge
      ctx.fillStyle = 'rgba(15, 20, 28, 0.92)';
      ctx.beginPath();
      ctx.arc(cx, cy - rad, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E5A93C';
      ctx.font = '900 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', cx, cy - rad + 0.5);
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
    this.tokyoMixer?.update(dt);
    this.storkFlock?.update(dt, this.time);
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
          dt,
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
          dt,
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

    // Aspect-adaptive camera rig: keeps desktop landscape identical (pf = 0),
    // while pulling higher/farther with wider vFOV on narrow portrait screens (~2.2x wider horizontal view).
    const pf = this.portraitFactor;
    const clampedPf = Math.min(1, pf);
    const hasSquad = this.lobbyPeerRigs.length > 0;
    const lobbyCamX = 0;
    const lobbyCamY = (hasSquad ? 2.75 : 2.4) + clampedPf * (hasSquad ? 0.85 : 0.35);
    const lobbyCamZ = (hasSquad ? 6.8 : 5.2) + pf * (hasSquad ? 3.8 : 1.4);
    const combatCamX = this.camX + sx;
    const combatCamY = 20.5 + pf * 15.5;
    const combatCamZ = this.camZ + 17.5 + pf * 7.5 + sz;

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

    this.keyLight.position.set(this.camX + 18, 26 + clampedPf * 6, this.camZ + 15);
    this.keyLight.target.position.set(this.camX, 0, this.camZ);

    this.renderer.render(this.scene, this.camera);
    this.renderHudOverlay();
    this.rafId = window.requestAnimationFrame(this.loop);
  };

  public dispose() {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    this.tokyoMixer?.stopAllAction();
    if (this.tokyoGroup) this.scene.remove(this.tokyoGroup);
    if (this.ferrariGroup) this.scene.remove(this.ferrariGroup);
    for (const fh of this.forestHouseGroups) this.scene.remove(fh);
    this.forestHouseGroups = [];
    if (this.flowersGroup) this.scene.remove(this.flowersGroup);
    if (this.storkFlock) {
      this.storkFlock.dispose();
      this.scene.remove(this.storkFlock.group);
    }
    this.envTex?.dispose();
    this.vfx.clearAll();
    this.renderer.dispose();
  }
}
