import * as THREE from 'three';

import {
  BLACK_MARKET_ITEMS,
  COOP_PIN_MAP,
  DIFFICULTY_MAP,
  ELITE_AFFIXES,
  ELITE_AFFIX_META,
  IN_RUN_RELIC_MAP,
  MAX_WEAPON_LEVEL,
  OUTFIT_MAP,
  RUN_SKILL_MAP,
  STAGE_CHAPTERS,
  TOTAL_STAGE_FLOORS,
  WEAPON_MAP,
  computeActiveSynergies,
  computeContractGoldMult,
  computeEquippedChipBonuses,
  formatStageCode,
  getBestiaryMasteryInfo,
  getTodayDailyChallenge,
  rollThreeSkills,
  stageIndexToCoord,
  triggerHaptic,
  type ActiveSynergyState,
  type AimPriority,
  type AuraId,
  type BlackMarketItemId,
  type ContractId,
  type CoopPinId,
  type DailyChallengeSpec,
  type DifficultyId,
  type EliteAffixId,
  type GameModeId,
  type InRunRelicId,
  type LightingMood,
  type MapId,
  type OutfitId,
  type PreRunSupplyId,
  type RunSkillId,
  type RunSkillSpec,
  type StarPowerId,
  type WaveEventId,
  type WeaponId,
  type WeaponSkinId,
  type ZombieGraphicsSettings,
  type ZombieMetaProgress,
  type ZombieRunCheckpoint,
} from '../data/config';
import { buildSurvivor3D, updateSurvivorRig3D, type SurvivorRig3D } from '../models/CharacterBuilder';
import {
  buildArena3D,
  buildDefenseTower3D,
  buildStageBiomeSets3D,
  buildStagePortal3D,
  buildStageShrine3D,
  type CityArena3D,
  type DefenseTower3D,
  type ExplosiveBarrel3D,
  type StageBiomeSets3D,
  type StagePortal3D,
  type StageShrine3D,
  type StaticObstacle,
} from '../models/EnvironmentBuilder';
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
import {
  ZombieHordeInstancer,
  acquireZombieRig3D,
  applyBossChapterTheme,
  applyGoldenGoblinStyle,
  releaseZombieRig3D,
  updateZombieRig3D,
  type ZombieKind,
  type ZombieRig3D,
} from '../models/ZombieBuilder';
import {
  playAcidSizzle,
  playBlackoutPowerDown,
  playBossPhase2Roar,
  playBossSiren,
  playComboMilestoneSound,
  playCryoShatter,
  playDashSound,
  playElectricGridSound,
  playElementalReaction,
  playExplosionSound,
  playHeartbeatSound,
  playHitImpact,
  playHurtSound,
  playLaserCharge,
  playLaserFire,
  playLevelUpFanfare,
  playMortarLaunch,
  playOrbitalStrike,
  playPartBreakSound,
  playPerfectDodgeSound,
  playPickupSound,
  playPinPopSound,
  playReviveSound,
  playSawCleave,
  playShadowBlink,
  playShamanHealSound,
  playShieldBreak,
  playSniperLockSound,
  playSupplyOpen,
  playTeslaSound,
  playThunderCrack,
  playTrainHorn,
  playUltimateSound,
  playWeaponShot,
  playWeaponSwapSound,
  playZombieDeath,
  playZombieGroan,
} from './AudioSynth';
import { VFXSystem3D, type PickupKind3D } from './VFXSystem';

const ARENA_HALF = 76;
const ZOMBIE_KINDS: ZombieKind[] = [
  'walker',
  'runner',
  'brute',
  'bloater',
  'shielder',
  'bomber',
  'shaman',
  'sniper',
  'cryo_mage',
  'phantom',
  'pyro_juggernaut',
  'boss',
];
const BOSS_NAMES = ['重装屠夫', '激光暴君', '炮火巨兽'];

export type DamageSourceId =
  | 'primary'
  | 'ultimate'
  | 'sawblade'
  | 'drone'
  | 'molotov'
  | 'tesla'
  | 'turret'
  | 'cryo'
  | 'orbital'
  | 'barrel'
  | 'starpower';

type ActivePinBubble = {
  peerId: string | 'self' | 'lobby';
  x: number;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
};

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
  bossChargeActiveTimer?: number;
  spitCd: number;
  slowTimer: number;
  brittleMult: number;
  burnTimer: number;
  burnDps: number;
  shockTimer: number;
  bossVariant: number;
  bossEnraged: boolean;
  bossSkillCd: number;
  bossLaserPhase: 'none' | 'warn' | 'fire';
  bossLaserTimer: number;
  bossLaserAngle: number;
  bossLaserSweepDir: number;
  bossSpiralLeft: number;
  bossSpiralCd: number;
  bossSlamTimer: number;
  bossSlamMax: number;
  sniperAimTimer?: number;
  sniperTargetX?: number;
  sniperTargetZ?: number;
  shamanHealCd?: number;
  isGoblin?: boolean;
  dead?: boolean;
  affix?: EliteAffixId;
  affixCd?: number;
  bossLeftHp?: number;
  bossLeftMaxHp?: number;
  bossRightHp?: number;
  bossRightMaxHp?: number;
  bossLeftBroken?: boolean;
  bossRightBroken?: boolean;
  useInstanced?: boolean;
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
  kind: 'acid' | 'frost' | 'sniper' | 'boss';
  trailTick: number;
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
  isArc?: boolean;
  arcChains?: number;
  arcSlow?: boolean;
  isHoming?: boolean;
  isVoid?: boolean;
  voidPullR?: number;
  voidTickCd?: number;
  source?: DamageSourceId;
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
  life?: number;
  mesh: THREE.Group;
};

type FloatDmg = {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  crit: boolean;
  scale?: number;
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
  aura?: AuraId;
  weaponLevel?: number;
  ready: boolean;
};

export type StartRunOptions = {
  gameMode?: GameModeId;
  mapId?: MapId;
  supplies?: PreRunSupplyId[];
  contracts?: ContractId[];
};

export type CoopSquadMemberHud = {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  level: number;
  kills: number;
  downed: boolean;
  ultCharge?: number;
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
      aura?: AuraId;
      wLv?: number;
      moving: boolean;
      firing: boolean;
      downed: boolean;
      shield?: boolean;
      saw?: number;
      sawE?: boolean;
      drn?: number;
      drnE?: boolean;
      ult?: number;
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
      z: [number, number, number, number, number, number, number, number?][];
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
      medkitVal?: number;
      killerId?: string;
    }
  | { t: 'barrel_boom'; id: number; kind?: 'fuel' | 'emp' | 'cryo'; x: number; z: number }
  | {
      t: 'enemy_fx';
      k:
        | 'sniper_lock'
        | 'shaman_heal'
        | 'boss_slam'
        | 'shrine_spawn'
        | 'shrine_claim'
        | 'wave_event'
        | 'acid_pool'
        | 'frost_pool'
        | 'phantom_blink';
      x?: number;
      z?: number;
      x1?: number;
      z1?: number;
      text?: string;
      kind?: string;
    }
  | { t: 'revive_evt'; targetId: string; rescuerName: string }
  | {
      t: 'supply_evt';
      op: 'spawn' | 'prog' | 'open';
      x: number;
      z: number;
      prog?: number;
      heal?: number;
      drops?: number;
    }
  | {
      t: 'stage_evt';
      stage: number;
      phase: 'combat' | 'clear' | 'victory';
      remaining: number;
      total: number;
      portalCount: number;
      portalNeeded: number;
      portalTimer: number;
      banner?: string;
      bonusGold?: number;
    }
  | { t: 'p_pin'; pin: CoopPinId; who: string }
  | { t: 'p_share'; kind: 'medkit' | 'gold'; amount: number; who: string; x: number; z: number }
  | { t: 'rejoin_req'; playerId: string }
  | {
      t: 'rejoin_snap';
      targetId: string;
      sec: number;
      wave: number;
      stageIndex: number;
      defenseHp?: number;
      playerLv?: number;
      playerKills?: number;
    }
  | { t: 'squad_over'; sec: number; wave: number; victory?: boolean };

type RemotePeer3D = {
  id: string;
  name: string;
  outfit: OutfitId;
  weapon: WeaponId;
  aura: AuraId;
  weaponLevel: number;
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
  ultCharge: number;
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
  bossSkillCallout: string;
  bossBannerTitle: string;
  bossBannerSub: string;
  bossLeftPartPct: number;
  bossRightPartPct: number;
  bossRushRound: number;
  dailyChallengeTitle: string;
  dailyTargetSec: number;
  liveDps: number;
  trainingGodMode: boolean;
  inRunRelics: InRunRelicId[];
  synergyBuffTimer: number;
  activeWeapon: WeaponId;
  secondaryWeapon: WeaponId | null;
  swapBuffTimer: number;
  activeSynergies: ActiveSynergyState[];
  mapId: MapId;
  weatherKind: 'clear' | 'storm' | 'blood_moon' | 'dawn';
  blackoutTimer: number;
  bombEventTimer: number;
  bombEventProgress: number;
  defenseTowerHp: number;
  defenseTowerMaxHp: number;
  defenseRemainingSec: number;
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
  gameMode: GameModeId;
  stageIndex: number;
  stageCode: string;
  stageChapterName: string;
  stagePhase: 'combat' | 'clear' | 'victory';
  stageRemaining: number;
  stageTotal: number;
  portalReady: boolean;
  portalInCount: number;
  portalNeeded: number;
  portalCountdown: number;
  revivesLeft: number;
  rerollCost: number;
  banishesLeft: number;
  blackMarketCounts: Partial<Record<BlackMarketItemId, number>>;
  blackMarketCds: Partial<Record<BlackMarketItemId, number>>;
  contracts: ContractId[];
  contractGoldMult: number;
  comboCount: number;
  comboTimer: number;
  comboMaxTimer: number;
  perfectDodgeActive: boolean;
  aimPriority: AimPriority;
  shrineActive: boolean;
  shrineLabel: string;
  shrineProgress: number;
  activeStarPower: StarPowerId | null;
  starPowerBuffTimer: number;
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
  gameMode: GameModeId;
  victory: boolean;
  stageCleared: number;
  bossesKilled: number;
  evolutionsUnlocked: number;
  coopRevives: number;
  contracts: ContractId[];
  damageBreakdown: Partial<Record<DamageSourceId, number>>;
  perfectDodges: number;
  bestCombo: number;
  ultsUsed: number;
  stageStarsEarned: number;
  bestiaryKills: Partial<Record<ZombieKind, number>>;
  weaponKills: Partial<Record<WeaponId, number>>;
  finalSkills: Partial<Record<RunSkillId, number>>;
  peakDps: number;
  mapId: MapId;
  bossRushClearSec?: number;
  dailyChallenge?: { dateKey: string; score: number; kills: number; timeSec: number; cleared: boolean };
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
const matAcidOrb = new THREE.MeshBasicMaterial({ color: '#84CC16' });
const matFrostOrb = new THREE.MeshBasicMaterial({ color: '#38BDF8' });
const matSniperOrb = new THREE.MeshBasicMaterial({ color: '#F43F5E' });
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
  private arena: CityArena3D;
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
  private supplySyncCd = 0;
  private stagePortal: StagePortal3D;
  private stageBiomes: StageBiomeSets3D;
  private stageShrine: StageShrine3D;
  private defenseTower: DefenseTower3D;
  private hordeInstancer: ZombieHordeInstancer;
  private flashlight: THREE.SpotLight;
  private flashlightFill: THREE.PointLight;
  private flashlightTarget: THREE.Object3D;
  private rainPoints: THREE.Points;
  private bombBeacon: THREE.Group;
  private bossSlamRing: THREE.Mesh;
  private shrineState = { active: false, used: false, x: 0, z: -6.5, kind: 'blessing' as 'blessing' | 'blood_altar' | 'armory', progress: 0 };
  private biomeHazardCd = 9.0;
  private pinBubbles: ActivePinBubble[] = [];
  private comboCount = 0;
  private comboTimer = 0;
  private readonly comboMaxTimer = 4.6;
  private bestCombo = 0;
  private comboMilestoneReached = 0;
  private dashGhostTick = 0;
  private perfectDodgeBuffTimer = 0;
  private slowMoTimer = 0;
  private runPerfectDodges = 0;
  private runUltsUsed = 0;
  private runRevivesUsed = 0;
  private damageBreakdown: Partial<Record<DamageSourceId, number>> = {};
  private manualAimActive = false;
  private manualAimWorldX = 0;
  private manualAimWorldZ = 0;
  private manualAimIdleTimer = 0;
  private raycaster = new THREE.Raycaster();
  private aimGroundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.9);
  private tmpAimHit = new THREE.Vector3();
  private quickdrawShotsLeft = 0;
  private starKillCounter = 0;
  private overdriveBuffTimer = 0;
  private bioSpeedTimer = 0;
  private standStillTimer = 0;
  private shrineDmgBonus = 0;
  private heartbeatCd = 0;
  private lobbyEmoteTimer = 0;
  private lobbyDemoWeapon: WeaponId | null = null;
  private lobbyDemoTimer = 0;
  private lobbyDemoFireCd = 0;
  private bloodMoonTimer = 0;
  private lastWaveEventWave = 0;
  private clientSniperLines: { x0: number; z0: number; x1: number; z1: number; life: number }[] = [];
  private tokyoGroup: THREE.Group | null = null;
  private tokyoMixer: THREE.AnimationMixer | null = null;
  private ferrariGroup: THREE.Group | null = null;
  private forestHouseGroups: THREE.Group[] = [];
  private cityLandmarkObstacles: StaticObstacle[] = [];
  private ferrariPlaceholderObstacle: StaticObstacle | null = null;
  private tokyoPlaceholderObstacle: StaticObstacle | null = null;
  private forestHousePlaceholders: StaticObstacle[] = [];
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
  private renderPaused = false;
  private mode: 'lobby' | 'combat' = 'lobby';
  private paused = false;
  private running = false;
  private hudTick = 0;
  private hitArcs: { angle: number; life: number; maxLife: number }[] = [];
  private playerAcidTimer = 0;
  private runBestiaryKills: Partial<Record<ZombieKind, number>> = {};
  private inRunRelics = new Set<InRunRelicId>();
  private autoBoltCd = 7.0;
  private bossSkillCallout = '';
  private bossSkillCalloutTimer = 0;
  private bossBannerTitle = '';
  private bossBannerSub = '';
  private lastAllyUltAt = 0;
  private synergyBuffTimer = 0;
  private bossRushRound = 0;
  private dailySpec: DailyChallengeSpec | null = null;
  private trainingGodMode = false;
  private dpsSamples: { t: number; dmg: number }[] = [];
  private vampRelicKills = 0;
  private gpPrevDash = false;
  private gpPrevUlt = false;
  private gpPrevPause = false;
  private currentMapId: MapId = 'city';
  private secondaryWeapon: WeaponId | null = null;
  private swapBuffTimer = 0;
  private runWeaponKills: Partial<Record<WeaponId, number>> = {};
  private peakDps = 0;
  private weatherKind: 'clear' | 'storm' | 'blood_moon' | 'dawn' = 'clear';
  private lightningFlash = 0;
  private lightningCd = 7;
  private blackoutTimer = 0;
  private nextMidEventAt = 55;
  private bombEvent = { active: false, x: 0, z: 0, timer: 0, progress: 0 };
  private bossKillCamTimer = 0;
  private defenseTowerHp = 1000;
  private defenseTowerMaxHp = 1000;
  private defenseTargetSec = 180;
  private defenseRepairCd = 0;
  private peerSnapshotCache = new Map<string, { level: number; kills: number; leftAt: number }>();
  private currentWeaponSkin: WeaponSkinId = 'default';

  private camBlend = 0;
  private lobbyYaw = 0.42;
  private lobbyAutoSpin = true;

  private meta: ZombieMetaProgress;
  private keys = new Set<string>();
  public joystick = { active: false, ox: 0, oy: 0, cx: 0, cy: 0, dx: 0, dy: 0 };

  // Core run state
  private difficulty: DifficultyId = 'normal';
  private gameMode: GameModeId = 'endless';
  private activeContracts: ContractId[] = [];
  private activeSupplies: PreRunSupplyId[] = [];
  private revivesLeft = 0;
  private doubleSupplyActive = false;
  private rerollCount = 0;
  private banishesLeft = 3;
  private banishedSkills = new Set<RunSkillId>();
  private blackMarketCounts: Partial<Record<BlackMarketItemId, number>> = {};
  private blackMarketCds: Partial<Record<BlackMarketItemId, number>> = {};
  private rifleShotCounter = 0;
  private vampKillCounter = 0;
  private runBossesKilled = 0;
  private runEvolutionsUnlocked = 0;
  private runCoopRevives = 0;

  // Soul Knight–style Stage Campaign State (1-1 through 3-3, full solo & co-op!)
  private stageIndex = 1;
  private stageCleared = 0;
  private stagePhase: 'combat' | 'clear' | 'victory' = 'combat';
  private stageToSpawn = 0;
  private stageTotal = 0;
  private stagePortalInCount = 0;
  private stagePortalNeeded = 1;
  private stagePortalTimer = 0;
  private stageSyncCd = 0;
  private activeBiomeChapter = 0;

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
  private hardInvuln = 0;
  private bossSkillInvuln = 0;
  private trainHitCd = 0;
  private defenseAlertCd = 0;
  private playerOccluded = false;
  private fireCd = 0;
  private droneCd = 0.5;
  private molotovCd = 2;
  private teslaCd = 1.6;
  private turretCd = 2.0;
  private cryoCd = 2.5;
  private orbitalCd = 3.0;
  private shieldActive = false;
  private shieldCd = 0;
  private playerChillTimer = 0;
  private playerHazardTick = 0;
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
  private medkitDropCd = 8;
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
  private hudScale = 1;
  private hudIsPortrait = false;
  private hudOffsetX = 0;
  private hudOffsetY = 0;
  private autoBattle = false;
  private autoBattleOrbitSign = 1;
  private autoBattleOrbitFlipCd = 7;
  private autoBattleSwapCd = 5;
  private autoBattleDefenseCd = 0;

  private tmpProj = new THREE.Vector3();
  private tmpMuzzle = new THREE.Vector3();
  private tmpOffMuzzle = new THREE.Vector3();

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

    this.stagePortal = buildStagePortal3D();
    this.scene.add(this.stagePortal.root);

    this.stageBiomes = buildStageBiomeSets3D();
    this.scene.add(this.stageBiomes.root);

    this.stageShrine = buildStageShrine3D();
    this.scene.add(this.stageShrine.root);

    this.defenseTower = buildDefenseTower3D();
    this.scene.add(this.defenseTower.root);

    this.hordeInstancer = new ZombieHordeInstancer(260);
    this.scene.add(this.hordeInstancer.group);

    // Tactical Flashlight Spotlight + Subtle Surround Fill (Blackout event only)
    this.flashlightTarget = new THREE.Object3D();
    this.scene.add(this.flashlightTarget);
    this.flashlight = new THREE.SpotLight('#FFFDF2', 0, 32, Math.PI / 4.2, 0.48, 0.85);
    this.flashlight.target = this.flashlightTarget;
    this.scene.add(this.flashlight);

    this.flashlightFill = new THREE.PointLight('#FFFBEB', 0, 12, 1.0);
    this.scene.add(this.flashlightFill);

    // Dynamic Thunderstorm 3D Rain Streaks
    const rainCount = 220;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i += 1) {
      rainPos[i * 3] = (Math.random() - 0.5) * 44;
      rainPos[i * 3 + 1] = Math.random() * 18;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: '#BAE6FD', size: 0.16, transparent: true, opacity: 0.65 }),
    );
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    // Dynamic Mid-Run Event: Timed Bomb Defusal / Signal Beacon 3D Prop
    this.bombBeacon = new THREE.Group();
    const bombCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 1.1, 8),
      new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#DC2626', emissiveIntensity: 2.0 }),
    );
    bombCore.position.y = 0.55;
    const bombRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.0, 32),
      new THREE.MeshBasicMaterial({
        color: '#F43F5E',
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    bombRing.rotation.x = -Math.PI / 2;
    bombRing.position.y = 0.08;
    this.bombBeacon.add(bombCore, bombRing);
    this.bombBeacon.visible = false;
    this.scene.add(this.bombBeacon);

    // Boss Seismic Slam Telegraphed Danger Ring (9.0m radius!)
    this.bossSlamRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 9.0, 36),
      new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.bossSlamRing.rotation.x = -Math.PI / 2;
    this.bossSlamRing.position.y = 0.14;
    this.bossSlamRing.visible = false;
    this.scene.add(this.bossSlamRing);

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

    this.arena = buildArena3D(ARENA_HALF, this.currentMapId);
    this.scene.add(this.arena.group);

    // Pre-register Ferrari, LittlestTokyo & ForestHouse colliders immediately so they are NEVER walkable even while GLBs load!
    this.ferrariPlaceholderObstacle = { x: -5.2, z: -14.2, hx: 1.55, hz: 2.35, kind: 'car' };
    this.tokyoPlaceholderObstacle = { x: 20.0, z: -37.2, hx: 6.8, hz: 6.2, kind: 'building' };
    this.forestHousePlaceholders = [
      { x: -20.2, z: 36.8, hx: 3.9, hz: 3.9, kind: 'building' },
      { x: 2.5, z: -63.0, hx: 4.2, hz: 4.2, kind: 'building' },
      { x: 62.5, z: -2.5, hx: 4.1, hz: 4.1, kind: 'building' },
    ];
    this.cityLandmarkObstacles.push(
      this.ferrariPlaceholderObstacle,
      this.tokyoPlaceholderObstacle,
      ...this.forestHousePlaceholders,
    );
    if (this.currentMapId === 'city') {
      this.arena.obstacles.push(...this.cityLandmarkObstacles);
    }

    this.vfx = new VFXSystem3D(this.scene);

    this.applyGraphicsSettings(settings);
    this.syncLobbyLoadout(meta.selectedOutfit, meta.selectedWeapon, false);
    this.resize(glCanvas.clientWidth || 960, glCanvas.clientHeight || 540);

    // Preload official Three.js RobotExpressive.glb for Mech Boss + LittlestTokyo animated street landmark!
    preloadOfficialModels();
    loadLittlestTokyoLandmark(14.2, ({ group, mixer }) => {
      if (this.disposed) return;
      // Place cleanly on the open NE paved plaza (x=20.0, z=-37.2) with ZERO overlap on existing props & visible from Lobby!
      const lx = 20.0;
      const lz = -37.2;
      group.position.set(lx, 0.05, lz);
      group.rotation.y = -0.22;
      group.updateMatrixWorld(true);
      group.visible = this.currentMapId === 'city';
      this.scene.add(group);
      this.tokyoGroup = group;
      this.tokyoMixer = mixer;
      const tBox = new THREE.Box3().setFromObject(group);
      const tCenter = tBox.getCenter(new THREE.Vector3());
      const tSize = tBox.getSize(new THREE.Vector3());
      const obs: StaticObstacle = {
        x: tCenter.x,
        z: tCenter.z,
        hx: Math.max(5.8, Math.min(7.8, tSize.x * 0.46)),
        hz: Math.max(5.2, Math.min(7.4, tSize.z * 0.46)),
        kind: 'building',
      };
      if (this.tokyoPlaceholderObstacle) {
        const idx1 = this.cityLandmarkObstacles.indexOf(this.tokyoPlaceholderObstacle);
        if (idx1 >= 0) this.cityLandmarkObstacles.splice(idx1, 1);
        const idx2 = this.arena.obstacles.indexOf(this.tokyoPlaceholderObstacle);
        if (idx2 >= 0) this.arena.obstacles.splice(idx2, 1);
        this.tokyoPlaceholderObstacle = null;
      }
      this.cityLandmarkObstacles.push(obs);
      if (this.currentMapId === 'city') this.arena.obstacles.push(obs);
    });

    // Official Ferrari 458 abandoned supercar showcase parked heroically on NW central avenue!
    loadFerrariLandmark(({ group }) => {
      if (this.disposed) return;
      const fx = -5.2;
      const fz = -14.2;
      group.position.set(fx, 0.02, fz);
      group.rotation.y = 0.42;
      group.updateMatrixWorld(true);
      group.visible = this.currentMapId === 'city';
      this.scene.add(group);
      this.ferrariGroup = group;

      // Measure true rotated world-space AABB so neither player nor zombies can ever clip through the Ferrari!
      const worldBox = new THREE.Box3().setFromObject(group);
      const wCenter = worldBox.getCenter(new THREE.Vector3());
      const wSize = worldBox.getSize(new THREE.Vector3());
      const exactObs: StaticObstacle = {
        x: wCenter.x,
        z: wCenter.z,
        hx: Math.max(1.35, wSize.x * 0.46),
        hz: Math.max(1.95, wSize.z * 0.46),
        kind: 'car',
      };
      if (this.ferrariPlaceholderObstacle) {
        const pIdx = this.cityLandmarkObstacles.indexOf(this.ferrariPlaceholderObstacle);
        if (pIdx >= 0) this.cityLandmarkObstacles.splice(pIdx, 1);
        const aIdx = this.arena.obstacles.indexOf(this.ferrariPlaceholderObstacle);
        if (aIdx >= 0) this.arena.obstacles.splice(aIdx, 1);
        this.ferrariPlaceholderObstacle = null;
      }
      this.cityLandmarkObstacles.push(exactObs);
      if (this.currentMapId === 'city') this.arena.obstacles.push(exactObs);
    });

    // 180+ Official Instanced 3D Wildflowers across all urban park lawns & meadows!
    loadInstancedParkFlowers(this.arena.grassZones, (group) => {
      if (this.disposed) return;
      group.visible = this.currentMapId === 'city';
      this.scene.add(group);
      this.flowersGroup = group;
    });

    // 4 Soaring Animated Storks circling high above the city skyline!
    loadCirclingStorks((flock) => {
      if (this.disposed) return;
      flock.group.visible = this.currentMapId === 'city';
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
        for (const ph of this.forestHousePlaceholders) {
          const i1 = this.cityLandmarkObstacles.indexOf(ph);
          if (i1 >= 0) this.cityLandmarkObstacles.splice(i1, 1);
          const i2 = this.arena.obstacles.indexOf(ph);
          if (i2 >= 0) this.arena.obstacles.splice(i2, 1);
        }
        this.forestHousePlaceholders = [];
        for (const inst of instances) {
          inst.group.visible = this.currentMapId === 'city';
          this.scene.add(inst.group);
          this.forestHouseGroups.push(inst.group);
          const obs: StaticObstacle = {
            x: inst.x,
            z: inst.z,
            hx: inst.hx,
            hz: inst.hz,
            kind: 'building',
          };
          this.cityLandmarkObstacles.push(obs);
          if (this.currentMapId === 'city') this.arena.obstacles.push(obs);
        }
      },
    );

    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  public setHudMetrics(scale: number, isPortrait: boolean, offsetX = 0, offsetY = 0) {
    this.hudScale = Math.max(0.35, Math.min(4.0, scale));
    this.hudIsPortrait = isPortrait;
    this.hudOffsetX = Math.max(0, offsetX);
    this.hudOffsetY = Math.max(0, offsetY);
  }

  /** Admin-granted autonomous AI autopilot (auto kiting, XP/medkit farming, dodge-dashing, ultimates & objectives). */
  public setAutoBattle(enabled: boolean) {
    this.autoBattle = enabled;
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
      const rig = buildSurvivor3D(p.outfit, p.weapon, {
        auraId: p.aura ?? 'none',
        masterwork: (p.weaponLevel ?? 0) >= MAX_WEAPON_LEVEL,
      });
      const [ox, oz] = offsets[idx] ?? [2.9, -1.1];
      rig.root.position.set(ox, 0, oz);
      rig.root.rotation.y = ox < 0 ? 0.35 : -0.35;
      this.scene.add(rig.root);
      this.lobbyPeerRigs.push({ id: p.id, name: p.name, outfit: p.outfit, weapon: p.weapon, rig });
    });
  }

  private currentAura: AuraId = 'none';
  private currentMasterwork = false;

  public setMapId(mapId: MapId) {
    if (this.currentMapId === mapId && this.arena?.mapId === mapId) return;
    this.currentMapId = mapId;
    if (this.arena) {
      this.scene.remove(this.arena.group);
    }
    this.arena = buildArena3D(ARENA_HALF, mapId);
    const isCity = mapId === 'city';
    if (isCity && this.cityLandmarkObstacles.length > 0) {
      this.arena.obstacles.push(...this.cityLandmarkObstacles);
    }
    this.scene.add(this.arena.group);
    const showParkNature = isCity && (this.activeBiomeChapter === 0 || this.activeBiomeChapter === 1);
    if (this.tokyoGroup) this.tokyoGroup.visible = isCity;
    if (this.ferrariGroup) this.ferrariGroup.visible = isCity;
    for (const fh of this.forestHouseGroups) fh.visible = showParkNature;
    if (this.flowersGroup) this.flowersGroup.visible = showParkNature;
    if (this.storkFlock) this.storkFlock.group.visible = isCity;
    this.emitHud();
  }

  public swapWeapon() {
    if (!this.running || this.downed || !this.secondaryWeapon || this.secondaryWeapon === this.weapon) return;
    const prev = this.weapon;
    this.weapon = this.secondaryWeapon;
    this.secondaryWeapon = prev;
    this.swapBuffTimer = 2.2;
    this.fireCd = 0.06;
    this.rebuildActivePlayerRig();
    playWeaponSwapSound();
    const wSpec = WEAPON_MAP[this.weapon];
    this.vfx.spawnShockwave(this.px, this.pz, 2.4, wSpec.color, 0.24);
    this.floatDmgs.push({
      x: this.px,
      y: 2.6,
      z: this.pz,
      text: `🔄 拔枪奇袭 · ${wSpec.nameZh}`,
      color: '#FACC15',
      crit: true,
      scale: 1.25,
      life: 0.95,
      maxLife: 0.95,
    });
    this.emitHud();
  }

  private rebuildActivePlayerRig() {
    const mw = (this.meta.weaponLevels?.[this.weapon] ?? 0) >= MAX_WEAPON_LEVEL;
    const wSkin: WeaponSkinId = this.meta.selectedWeaponSkins?.[this.weapon] ?? 'default';
    this.currentMasterwork = mw;
    this.currentWeaponSkin = wSkin;
    if (this.playerRig) this.scene.remove(this.playerRig.root);
    this.playerRig = buildSurvivor3D(this.outfit, this.weapon, {
      auraId: this.currentAura,
      masterwork: mw,
      weaponSkin: wSkin,
    });
    this.playerRig.root.position.set(this.px, this.downed ? -0.35 : 0, this.pz);
    this.playerRig.root.rotation.y = this.yaw;
    this.scene.add(this.playerRig.root);
  }

  public repairDefenseTower(): boolean {
    if (!this.running || this.gameMode !== 'defense' || this.defenseRepairCd > 0) return false;
    if (this.defenseTowerHp >= this.defenseTowerMaxHp) return false;
    const cost = 120;
    if (this.goldEarned < cost) return false;
    this.goldEarned -= cost;
    this.defenseTowerHp = Math.min(this.defenseTowerMaxHp, this.defenseTowerHp + 260);
    this.defenseRepairCd = 5.0;
    this.vfx.spawnShockwave(0, 0, 5.5, '#4ADE80', 0.45);
    this.vfx.spawnBurst(0, 2.5, 0, '#86EFAC', 16, 7.5, 1.0);
    playLevelUpFanfare();
    this.emitHud();
    return true;
  }

  public deployDefenseTurret(): boolean {
    if (!this.running || this.gameMode !== 'defense' || this.turrets.length >= 6) return false;
    const cost = 160;
    if (this.goldEarned < cost) return false;
    this.goldEarned -= cost;
    const a = Math.random() * Math.PI * 2;
    const tx = Math.cos(a) * 4.4;
    const tz = Math.sin(a) * 4.4;
    const rig = this.turretPool.pop() ?? buildTurret3D();
    rig.root.position.set(tx, 0, tz);
    rig.root.scale.setScalar(1.15);
    rig.root.visible = true;
    if (!rig.root.parent) this.scene.add(rig.root);
    this.turrets.push({ x: tx, z: tz, life: 45, fireCd: 0.25, yaw: a, rig });
    this.vfx.spawnShockwave(tx, tz, 3.0, '#22D3EE', 0.32);
    playSupplyOpen();
    this.emitHud();
    return true;
  }

  public shareCoopAid(kind: 'medkit' | 'gold'): boolean {
    if (!this.running || !this.coop || this.downed) return false;
    if (kind === 'gold') {
      if (this.goldEarned < 100) return false;
      this.goldEarned -= 100;
      this.callbacks.onCoopSend?.(
        { t: 'p_share', kind: 'gold', amount: 100, who: this.coop.selfName, x: this.px, z: this.pz },
        'relay',
      );
      this.statusBanner = '💰 已向全队转交 100G 支援资金！';
      this.statusBannerTimer = 2.2;
      playPickupSound('gold');
      this.emitHud();
      return true;
    }
    if (this.hp <= this.maxHp * 0.35) return false;
    const give = Math.round(this.maxHp * 0.22);
    this.hp = Math.max(15, this.hp - Math.round(give * 0.5));
    this.callbacks.onCoopSend?.(
      { t: 'p_share', kind: 'medkit', amount: give, who: this.coop.selfName, x: this.px, z: this.pz },
      'relay',
    );
    this.vfx.spawnShockwave(this.px, this.pz, 3.5, '#4ADE80', 0.32);
    this.statusBanner = '🩹 已向受伤队友投掷紧急医疗包！';
    this.statusBannerTimer = 2.2;
    playPickupSound('medkit');
    this.emitHud();
    return true;
  }

  public requestCoopRejoin() {
    if (!this.coop || this.coop.isHost) return;
    this.callbacks.onCoopSend?.({ t: 'rejoin_req', playerId: this.coop.selfId }, 'relay');
  }

  public syncLobbyLoadout(outfitId: OutfitId, weaponId: WeaponId, withSpark = false) {
    if (this.mode !== 'lobby') return;
    const aura = this.meta.selectedAura ?? 'none';
    const mw = (this.meta.weaponLevels?.[weaponId] ?? 0) >= MAX_WEAPON_LEVEL;
    const wSkin: WeaponSkinId = this.meta.selectedWeaponSkins?.[weaponId] ?? 'default';
    if (
      this.outfit === outfitId &&
      this.weapon === weaponId &&
      this.currentAura === aura &&
      this.currentMasterwork === mw &&
      this.currentWeaponSkin === wSkin &&
      this.playerRig
    ) {
      return;
    }
    this.outfit = outfitId;
    this.weapon = weaponId;
    this.currentAura = aura;
    this.currentMasterwork = mw;
    this.currentWeaponSkin = wSkin;
    if (this.playerRig) this.scene.remove(this.playerRig.root);
    this.playerRig = buildSurvivor3D(outfitId, weaponId, { auraId: aura, masterwork: mw, weaponSkin: wSkin });
    this.playerRig.root.position.set(0, 0, 0);
    this.playerRig.root.rotation.y = this.lobbyYaw;
    this.scene.add(this.playerRig.root);
    if (withSpark) {
      this.vfx.spawnShockwave(0, 0, 2.0, '#E5A93C', 0.32);
      this.vfx.spawnBurst(0, 1.0, 0, '#FACC15', 12, 4.8, 0.85);
    }
  }

  /** Live 3D Armory Weapon Showcase: fires a full 2.0-second continuous 3D demo volley INTO the scene! */
  public previewWeaponFire(weaponId: WeaponId) {
    if (this.mode !== 'lobby') return;
    const spec = WEAPON_MAP[weaponId];
    if (!spec) return;
    this.syncLobbyLoadout(this.meta.selectedOutfit, weaponId, false);
    this.lobbyAutoSpin = false;
    // Aim into the screen (-Z, away from camera) so bullets/beams shoot down the street, not into the viewer!
    this.lobbyYaw = Math.PI;
    this.lobbyDemoWeapon = weaponId;
    this.lobbyDemoTimer = 2.0;
    this.lobbyDemoFireCd = 0;
    this.pinBubbles = this.pinBubbles.filter((b) => b.peerId !== 'lobby');
    this.pinBubbles.push({
      peerId: 'lobby',
      x: 0,
      z: 0,
      text: `🔫 试射展示：${spec.nameZh}`,
      color: spec.color,
      life: 2.2,
      maxLife: 2.2,
    });
  }

  private emitLobbyDemoShot(weaponId: WeaponId) {
    const spec = WEAPON_MAP[weaponId];
    if (!spec) return;
    let hasOffhand = false;
    if (this.playerRig) {
      this.playerRig.root.rotation.y = this.lobbyYaw;
      this.playerRig.root.updateMatrixWorld(true);
      this.playerRig.weaponModel.muzzle.getWorldPosition(this.tmpMuzzle);
      if (this.playerRig.offhandModel) {
        this.playerRig.offhandModel.muzzle.getWorldPosition(this.tmpOffMuzzle);
        hasOffhand = true;
      }
    }
    const mx = this.tmpMuzzle.x;
    const my = this.tmpMuzzle.y || 1.05;
    const mz = this.tmpMuzzle.z;
    const omx = hasOffhand ? this.tmpOffMuzzle.x : mx;
    const omy = hasOffhand ? this.tmpOffMuzzle.y || 1.05 : my;
    const omz = hasOffhand ? this.tmpOffMuzzle.z : mz;
    const ux = Math.sin(this.lobbyYaw);
    const uz = Math.cos(this.lobbyYaw);
    this.recoil = 1;
    this.muzzleFlash = 1;
    playWeaponShot(weaponId);
    this.vfx.flashMuzzleLight(mx, my + 0.25, mz, spec.color, 9.5);

    if (spec.isBeam) {
      this.vfx.spawnBeam(mx, my, mz, mx + ux * 12, my, mz + uz * 12, spec.color, true, 0.28);
      this.vfx.spawnShockwave(mx + ux * 5.2, mz + uz * 5.2, 2.2, spec.color, 0.28);
    } else if (spec.isFlame) {
      this.vfx.spawnFlameJet(mx, my, mz, ux, uz, 6.4);
    } else if (spec.isVoid) {
      this.vfx.spawnShockwave(mx + ux * 4.2, mz + uz * 4.2, 4.2, '#A855F7', 0.42);
      this.vfx.spawnBurst(mx + ux * 4.2, my, mz + uz * 4.2, '#FACC15', 14, 7.2, 1.05);
    } else if (spec.isArc) {
      const midX = mx + ux * 3.8 - uz * (Math.random() - 0.5) * 1.8;
      const midZ = mz + uz * 3.8 + ux * (Math.random() - 0.5) * 1.8;
      this.vfx.spawnBeam(mx, my, mz, midX, my, midZ, '#22D3EE', true, 0.22);
      this.vfx.spawnBeam(midX, my, midZ, mx + ux * 7.6, my, mz + uz * 7.6, '#FACC15', true, 0.22);
      this.vfx.spawnBurst(mx + ux * 7.6, my, mz + uz * 7.6, '#38BDF8', 8, 6.5, 0.88);
    } else if (spec.isHoming || spec.splashRadius > 0) {
      this.vfx.spawnMuzzleBlast(mx, my, mz, ux, uz, spec.color, true);
      this.vfx.spawnCinematicExplosion(mx + ux * 5.2, mz + uz * 5.2, 2.8, spec.color);
    } else {
      this.vfx.spawnMuzzleBlast(mx, my, mz, ux, uz, spec.color, spec.id === 'shotgun');
      if (hasOffhand) {
        this.vfx.spawnMuzzleBlast(omx, omy, omz, ux, uz, spec.color, false);
      }
      this.vfx.spawnShellCasing(mx, my, mz, ux, uz);
      if (hasOffhand) {
        this.vfx.spawnShellCasing(omx, omy, omz, ux, uz);
      }
      const cnt = Math.min(5, Math.max(1, spec.pellets));
      for (let i = 0; i < cnt; i += 1) {
        const useLeft = hasOffhand && i % 2 === 1;
        const sx = useLeft ? omx : mx;
        const sy = useLeft ? omy : my;
        const sz = useLeft ? omz : mz;
        const fan = hasOffhand
          ? (Math.random() - 0.5) * 0.08
          : cnt > 1
            ? (i - (cnt - 1) / 2) * 0.08
            : (Math.random() - 0.5) * spec.spread;
        const a = this.lobbyYaw + fan;
        this.vfx.spawnBeam(sx, sy, sz, sx + Math.sin(a) * 8.6, sy, sz + Math.cos(a) * 8.6, spec.color, false, 0.12);
      }
    }
  }

  /** Smoothly transforms BOTH 3D scenery props AND lighting/fog per Stage Mode Chapter! */
  private applyStageBiomeLighting(chapter: number | null) {
    // Toggle distinct 3D architectural chapter sets + hide lush green props in Forge/Cryo chapters!
    this.stageBiomes.ch1Neon.visible = chapter === 1;
    this.stageBiomes.ch2Forge.visible = chapter === 2;
    this.stageBiomes.ch3Cryo.visible = chapter === 3;
    const showParkNature = this.currentMapId === 'city' && (chapter === null || chapter === 1);
    if (this.flowersGroup) this.flowersGroup.visible = showParkNature;
    for (const fh of this.forestHouseGroups) fh.visible = showParkNature;
    const ashMat = this.ashMotes.material as THREE.PointsMaterial;
    ashMat.color.set(chapter === 2 ? '#FB923C' : chapter === 3 ? '#BAE6FD' : '#FDE68A');

    if (chapter === null) {
      if (this.activeBiomeChapter !== 0) {
        this.activeBiomeChapter = 0;
        const mood = this.settings.lightingMood;
        this.currentMood = null;
        this.applyGraphicsSettings({ ...this.settings, lightingMood: mood });
      }
      return;
    }
    if (this.activeBiomeChapter === chapter) return;
    this.activeBiomeChapter = chapter;
    const spec = STAGE_CHAPTERS[Math.max(0, Math.min(STAGE_CHAPTERS.length - 1, chapter - 1))];
    this.baseFogDensity = chapter === 2 ? 0.0115 : chapter === 3 ? 0.012 : 0.0128;
    this.scene.background = new THREE.Color(spec.skyColor);
    this.scene.fog = new THREE.FogExp2(spec.fogColor, this.baseFogDensity);
    this.keyLight.color.set(spec.keyLightColor);
    this.hemiLight.color.set(spec.hemiSkyColor);
    this.keyLight.intensity = chapter === 2 ? 1.9 : 1.55;
    this.rimLight.color.set(spec.themeColor);
    this.rimLight.intensity = 1.05;
    this.syncViewportProjection();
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

  private spawnEnemyProjectile(
    x: number,
    z: number,
    vx: number,
    vz: number,
    damage: number,
    isBossOrKind: boolean | 'acid' | 'frost' | 'sniper' | 'boss' = false,
  ) {
    if (this.enemyBullets.length >= 42) return;
    const kind: 'acid' | 'frost' | 'sniper' | 'boss' =
      typeof isBossOrKind === 'string' ? isBossOrKind : isBossOrKind ? 'boss' : 'acid';
    const mat =
      kind === 'boss' ? matBossOrb : kind === 'frost' ? matFrostOrb : kind === 'sniper' ? matSniperOrb : matAcidOrb;
    const mesh = this.enemyOrbPool.pop() ?? new THREE.Mesh(geoAcidOrb, mat);
    mesh.material = mat;
    mesh.scale.setScalar(kind === 'boss' ? 1.35 : kind === 'frost' ? 1.22 : kind === 'sniper' ? 0.92 : 1.12);
    mesh.position.set(x, 1.05, z);
    mesh.visible = true;
    if (!mesh.parent) this.scene.add(mesh);
    this.enemyBullets.push({
      x,
      z,
      vx,
      vz,
      damage,
      r: kind === 'boss' ? 0.46 : kind === 'frost' ? 0.4 : 0.34,
      life: kind === 'sniper' ? 1.8 : 3.0,
      kind,
      trailTick: 0.03,
      mesh,
    });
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

  public setRenderPaused(paused: boolean) {
    if (this.renderPaused === paused) return;
    this.renderPaused = paused;
    if (!paused && !this.disposed) {
      this.lastTs = performance.now();
      window.cancelAnimationFrame(this.rafId);
      this.rafId = window.requestAnimationFrame(this.loop);
    } else if (paused) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  public trainingSpawnZombie(kind: ZombieKind, count = 1) {
    if (!this.running || this.gameMode !== 'training') return;
    const clamped = Math.max(1, Math.min(20, count));
    for (let i = 0; i < clamped; i += 1) {
      const ang = (i / clamped) * Math.PI * 2 + Math.random() * 0.3;
      this.spawnZombie(kind, ang, kind === 'boss' ? 13 : 9 + Math.random() * 3.5);
    }
    this.emitHud();
  }

  public trainingClearZombies() {
    if (!this.running || this.gameMode !== 'training') return;
    for (const z of this.zombies) {
      this.scene.remove(z.rig.root);
      releaseZombieRig3D(z.rig);
    }
    this.zombies = [];
    for (const ep of this.enemyBullets) this.releaseEnemyProjectile(ep);
    this.enemyBullets = [];
    this.clearMortarsAndTurrets();
    this.emitHud();
  }

  public trainingGrantMaxBuild() {
    if (!this.running || this.gameMode !== 'training') return;
    const maxSkills: Partial<Record<RunSkillId, number>> = {
      multishot: 4,
      rapidfire: 5,
      pierce: 4,
      damage: 5,
      crit: 4,
      drone: 5,
      sawblade: 5,
      molotov: 5,
      tesla: 5,
      turret: 5,
      cryo: 5,
      orbital: 5,
      shield: 4,
      boots: 4,
      magnet: 4,
      vitality: 4,
      evo_sawblade: 1,
      evo_tesla: 1,
      evo_drone: 1,
      evo_molotov: 1,
      evo_turret: 1,
      evo_cryo: 1,
      evo_orbital: 1,
    };
    this.skills = maxSkills;
    this.maxHp = this.computeMaxHp(this.outfit, this.skills);
    this.hp = this.maxHp;
    this.ultCharge = 100;
    this.shieldActive = true;
    this.vfx.spawnShockwave(this.px, this.pz, 7.5, '#FACC15', 0.5);
    playLevelUpFanfare();
    this.statusBanner = '🧪 靶场已加载全满级超武构筑！';
    this.statusBannerTimer = 2.4;
    this.emitHud();
  }

  public trainingSetGodMode(on: boolean) {
    this.trainingGodMode = on;
    if (on) this.hp = this.maxHp;
    this.emitHud();
  }

  public triggerDash(overrideDirX?: number, overrideDirZ?: number) {
    if (!this.running || this.paused || this.downed || this.dashCd > 0) return;
    let dx = 0;
    let dz = 0;
    if (overrideDirX !== undefined && overrideDirZ !== undefined && Math.hypot(overrideDirX, overrideDirZ) > 0.05) {
      dx = overrideDirX;
      dz = overrideDirZ;
    } else {
      if (this.keys.has('w') || this.keys.has('arrowup')) dz -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) dz += 1;
      if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;
      if (this.joystick.active && Math.hypot(this.joystick.dx, this.joystick.dy) > 0.1) {
        dx += this.joystick.dx;
        dz += this.joystick.dy;
      }
    }
    const len = Math.hypot(dx, dz);
    if (len > 0.05) {
      this.dashDirX = dx / len;
      this.dashDirZ = dz / len;
    } else {
      this.dashDirX = Math.sin(this.yaw);
      this.dashDirZ = Math.cos(this.yaw);
    }

    // Check Perfect Dodge ("极限闪避") if dashing right next to imminent danger!
    let imminentDanger = false;
    for (const ep of this.enemyBullets) {
      if (Math.hypot(ep.x - this.px, ep.z - this.pz) < 3.6) {
        imminentDanger = true;
        break;
      }
    }
    if (!imminentDanger) {
      for (const mz of this.mortarZones) {
        if (mz.life < 0.52 && Math.hypot(mz.x - this.px, mz.z - this.pz) < mz.r + 1.4) {
          imminentDanger = true;
          break;
        }
      }
    }
    if (!imminentDanger) {
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const d = Math.hypot(z.x - this.px, z.z - this.pz);
        if (z.kind === 'boss' && (z.bossSlamTimer > 0 && z.bossSlamTimer < 0.45 && d < 9.4)) {
          imminentDanger = true;
          break;
        }
        if (z.kind === 'boss' && (z.bossTelegraph > 0 && z.bossTelegraph < 0.42 && d < 7.5)) {
          imminentDanger = true;
          break;
        }
        if (z.kind === 'boss' && z.bossLaserPhase === 'fire' && d < 22) {
          const fux = Math.sin(z.bossLaserAngle);
          const fuz = Math.cos(z.bossLaserAngle);
          const proj = (this.px - z.x) * fux + (this.pz - z.z) * fuz;
          const perp = Math.hypot(this.px - z.x - fux * proj, this.pz - z.z - fuz * proj);
          if (proj > 0 && perp < 2.2) {
            imminentDanger = true;
            break;
          }
        }
        if (z.kind === 'sniper' && (z.sniperAimTimer ?? 0) > 0 && (z.sniperAimTimer ?? 0) < 0.42) {
          imminentDanger = true;
          break;
        }
        if (d < z.r + 1.45) {
          imminentDanger = true;
          break;
        }
      }
    }

    const activeSp = this.getActiveStarPower();
    const chipBonuses = computeEquippedChipBonuses(this.meta);
    const ocCdMult = Math.max(0.55, 1 - (this.skills.oc_cd ?? 0) * 0.06);
    const dailyDashMult = this.gameMode === 'daily' && this.dailySpec ? this.dailySpec.dashCdMult : 1;
    this.dashTimer = 0.22;
    this.dashGhostTick = 0;
    const baseDashCd =
      this.dashMaxCd *
      Math.max(0.55, 1 - (this.meta.metaLevels.gadget_cd ?? 0) * 0.04) *
      ocCdMult *
      dailyDashMult;
    this.dashCd = imminentDanger ? baseDashCd * 0.65 : baseDashCd;
    this.invuln = Math.max(this.invuln, imminentDanger ? 0.55 : 0.36);
    this.vfx.spawnDashGhost(this.px, this.pz, this.yaw, imminentDanger ? '#FACC15' : '#38BDF8', 0.32);

    if (activeSp === 'cowboy_quickdraw') {
      this.quickdrawShotsLeft = 4;
      this.vfx.spawnShockwave(this.px, this.pz, 2.8, '#FACC15', 0.26);
    }

    if (imminentDanger) {
      this.runPerfectDodges += 1;
      this.perfectDodgeBuffTimer = 2.6;
      if (!this.coop) this.slowMoTimer = 0.14;
      if (chipBonuses.perks.includes('dodge_heal')) {
        const healAmt = Math.max(8, Math.round(this.maxHp * 0.1));
        this.hp = Math.min(this.maxHp, this.hp + healAmt);
        this.floatDmgs.push({
          x: this.px,
          y: 2.9,
          z: this.pz,
          text: `+${healAmt} 影步再生`,
          color: '#4ADE80',
          crit: false,
          life: 0.85,
          maxLife: 0.85,
        });
      }
      this.vfx.spawnShockwave(this.px, this.pz, 5.2, '#FACC15', 0.36);
      this.vfx.spawnBurst(this.px, 1.0, this.pz, '#FEF08A', 16, 8.8, 1.0);
      this.floatDmgs.push({
        x: this.px,
        y: 2.75,
        z: this.pz,
        text: '⚡ 极限闪避!',
        color: '#FACC15',
        crit: true,
        scale: 1.9,
        life: 1.25,
        maxLife: 1.25,
      });
      playPerfectDodgeSound();
      triggerHaptic([18, 25, 32], this.settings.hapticsEnabled);
      if (activeSp === 'ninja_decoy') {
        this.vfx.spawnShockwave(this.px, this.pz, 6.2, '#EC4899', 0.38);
        for (const z of this.zombies) {
          if (z.hp <= 0) continue;
          const d = Math.hypot(z.x - this.px, z.z - this.pz);
          if (d < 6.2) {
            const ang = Math.atan2(z.z - this.pz, z.x - this.px);
            this.damageZombie(z, 68 * (1 + this.wave * 0.25), true, Math.cos(ang) * 14, Math.sin(ang) * 14, this.coop?.selfId, true, true, 'starpower');
          }
        }
      }
    } else {
      this.vfx.spawnShockwave(this.px, this.pz, 2.2, '#38BDF8', 0.24);
      this.vfx.spawnBurst(this.px, 0.9, this.pz, '#38BDF8', 10, 6.2, 0.8);
      playDashSound();
    }

    if (this.coop) {
      this.callbacks.onCoopSend?.(
        { t: 'p_fx', k: 'dash', x: Math.round(this.px * 10) / 10, z: Math.round(this.pz * 10) / 10 },
        'relay',
      );
    }
    this.emitHud();
  }

  private getActiveStarPower(): StarPowerId | null {
    return this.meta.selectedStarPowers?.[this.outfit] ?? null;
  }

  private recordDamage(source: DamageSourceId, dmg: number) {
    if (dmg <= 0) return;
    this.damageBreakdown[source] = (this.damageBreakdown[source] ?? 0) + Math.round(dmg);
  }

  /** Broadcasts a Brawl Stars–style overhead Tactical Pin speech bubble to squadmates! */
  public sendCoopPin(pin: CoopPinId) {
    if (!this.running) return;
    const spec = COOP_PIN_MAP[pin];
    if (!spec) return;
    this.pinBubbles = this.pinBubbles.filter((b) => b.peerId !== 'self');
    this.pinBubbles.push({
      peerId: 'self',
      x: this.px,
      z: this.pz,
      text: spec.bubbleZh,
      color: spec.color,
      life: 3.2,
      maxLife: 3.2,
    });
    this.vfx.spawnShockwave(this.px, this.pz, 2.8, spec.color, 0.34);
    playPinPopSound();
    if (this.coop) {
      this.callbacks.onCoopSend?.({ t: 'p_pin', pin, who: this.coop.selfName }, 'relay');
    }
  }

  /** Playful interactive hero emote when clicking your 3D survivor in the Lobby! */
  public triggerLobbyEmote() {
    if (this.mode !== 'lobby') return;
    const quips: Record<OutfitId, string[]> = {
      agent: ['准备就绪，等待指令！', '卫星轨道炮已校准！', '来场硬仗吧！'],
      hazmat: ['绝对零度，冻住尸潮！', '生化防护 100%！', '小心别被冻伤~'],
      cowboy: ['午时已到，拔枪吧！', '这片街区归我罩着！', '谁想试试我的左轮？'],
      ninja: ['影刃出鞘，疾风无痕！', '太慢了，跟不上我的残影！', '暗影已就位！'],
      riot: ['有我顶在前面，别怕！', '神盾就绪，冲锋！', '来多少撞飞多少！'],
      marine: ['轨道轰炸随时待命！', '全副武装，开火！', '外骨骼满功率运转！'],
    };
    const list = quips[this.outfit] ?? quips.agent;
    const text = list[Math.floor(Math.random() * list.length)];
    this.lobbyEmoteTimer = 0.65;
    this.pinBubbles = this.pinBubbles.filter((b) => b.peerId !== 'lobby');
    this.pinBubbles.push({
      peerId: 'lobby',
      x: 0,
      z: 0,
      text,
      color: OUTFIT_MAP[this.outfit].ultColor,
      life: 2.5,
      maxLife: 2.5,
    });
    this.vfx.spawnShockwave(0, 0, 2.6, OUTFIT_MAP[this.outfit].ultColor, 0.36);
    this.vfx.spawnBurst(0, 1.3, 0, '#FEF08A', 14, 5.5, 0.9);
    playPinPopSound();
    triggerHaptic(15, this.settings.hapticsEnabled);
  }

  /** Projects PC mouse screen coordinates onto the arena ground plane when Manual Aim mode is active. */
  public setManualAimScreen(clientX: number, clientY: number, rect: DOMRect) {
    if (this.mode !== 'combat' || !this.running) return;
    const ndcX = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ndcY = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    if (this.raycaster.ray.intersectPlane(this.aimGroundPlane, this.tmpAimHit)) {
      this.manualAimWorldX = this.tmpAimHit.x;
      this.manualAimWorldZ = this.tmpAimHit.z;
      this.manualAimActive = true;
      this.manualAimIdleTimer = 3.5;
    }
  }

  /** Triggers the active Outfit's signature 3D Ultimate Ability when ultCharge reaches 100%! */
  public triggerUltimate() {
    if (!this.running || this.paused || this.downed || this.ultCharge < 100) return;

    this.ultCharge = 0;
    this.runUltsUsed += 1;
    this.invuln = Math.max(this.invuln, 1.0);
    this.hardInvuln = Math.max(this.hardInvuln, 0.9);
    triggerHaptic([24, 30, 45], this.settings.hapticsEnabled);

    const activeSp = this.getActiveStarPower();
    const napalmBoost = activeSp === 'marine_napalm' ? 1.28 : 1.0;
    const outfitSpec = OUTFIT_MAP[this.outfit];
    const dmgMult =
      (1 +
        (this.meta.metaLevels.attack ?? 0) * 0.1 +
        (outfitSpec.bonus.damage ?? 0) +
        (this.skills.damage ?? 0) * 0.24 +
        this.shrineDmgBonus) *
      napalmBoost;
    const waveDmgScale = 1 + Math.max(0, this.wave - 1) * 0.28;

    this.statusBanner = `释放超级技能【${outfitSpec.ultNameZh}】！`;
    this.statusBannerTimer = 2.6;
    if (this.coop && performance.now() - this.lastAllyUltAt <= 3200) {
      this.synergyBuffTimer = 5.0;
      this.statusBanner = '🔥 战术连携触发！全队伤害 +25%（5s）！';
      this.statusBannerTimer = 3.0;
      this.vfx.spawnShockwave(this.px, this.pz, 9.5, '#FACC15', 0.55);
    }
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
                this.damageZombie(z, 210 * dmgMult * waveDmgScale, true, 0, 0, this.coop?.selfId, true, true, 'ultimate', true);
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
          this.damageZombie(z, 155 * dmgMult * waveDmgScale, false, 0, 0, this.coop?.selfId, true, true, 'ultimate', true);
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
                this.damageZombie(z, 195 * dmgMult * waveDmgScale, true, 0, 0, this.coop?.selfId, true, true, 'ultimate', true);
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
            'ultimate',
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
                this.damageZombie(z, 175 * dmgMult * waveDmgScale, true, 0, 0, this.coop?.selfId, true, true, 'ultimate', true);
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

  private applySelfDamage(
    amount: number,
    sourceX?: number,
    sourceZ?: number,
    opts?: { isHeavyHazard?: boolean },
  ) {
    if (this.downed || this.dashTimer > 0 || this.hardInvuln > 0) return;
    if (opts?.isHeavyHazard) {
      if (this.bossSkillInvuln > 0) return;
    } else if (this.invuln > 0) {
      return;
    }
    if (this.gameMode === 'training' && this.trainingGodMode) return;
    const chipBonuses = computeEquippedChipBonuses(this.meta);
    if (this.settings.hitIndicator && sourceX !== undefined && sourceZ !== undefined) {
      const ang = Math.atan2(sourceZ - this.pz, sourceX - this.px);
      if (this.hitArcs.length < 8) {
        this.hitArcs.push({ angle: ang, life: 0.62, maxLife: 0.62 });
      }
    }
    const activeSp = this.getActiveStarPower();
    // Star Power: Ninja Shadow Decoy — 18% passive evasion!
    if (activeSp === 'ninja_decoy' && Math.random() < 0.18) {
      this.invuln = 0.28;
      this.vfx.spawnShockwave(this.px, this.pz, 2.2, '#EC4899', 0.22);
      this.floatDmgs.push({
        x: this.px,
        y: 2.3,
        z: this.pz,
        text: '闪避!',
        color: '#F472B6',
        crit: false,
        life: 0.6,
        maxLife: 0.6,
      });
      return;
    }
    if (this.ultBuffKind === 'riot' && this.ultBuffTimer > 0) {
      amount = Math.max(1, Math.round(amount * 0.5));
    }
    if (activeSp === 'riot_fortress' && this.standStillTimer >= 0.7) {
      amount = Math.max(1, Math.round(amount * 0.72));
    }
    if (this.shieldActive) {
      this.shieldActive = false;
      const shLv = this.skills.shield ?? 1;
      this.shieldCd = Math.max(5.5, 16 - shLv * 2.4);
      this.invuln = 0.65;
      this.hardInvuln = Math.max(this.hardInvuln, 0.55);
      const empR = (activeSp === 'riot_emp' ? 8.8 : 5.8) * (chipBonuses.perks.includes('start_shield') ? 1.55 : 1);
      this.vfx.spawnShockwave(this.px, this.pz, empR, activeSp === 'riot_emp' ? '#FACC15' : '#38BDF8', 0.42);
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
        if (d < empR) {
          const ang = Math.atan2(z.z - this.pz, z.x - this.px);
          if (activeSp === 'riot_emp') z.slowTimer = Math.max(z.slowTimer, 2.2);
          this.damageZombie(
            z,
            (activeSp === 'riot_emp' ? 75 : 28) + shLv * 14,
            activeSp === 'riot_emp',
            Math.cos(ang) * 16,
            Math.sin(ang) * 16,
            this.coop?.selfId,
            activeSp === 'riot_emp',
            activeSp === 'riot_emp',
            activeSp === 'riot_emp' ? 'starpower' : 'primary',
          );
        }
      }
      this.emitHud();
      return;
    }
    this.hp = Math.max(0, this.hp - amount);
    this.hurtFlash = 0.55;
    if (opts?.isHeavyHazard) {
      this.bossSkillInvuln = 0.28;
      this.invuln = Math.max(this.invuln, 0.28);
    } else {
      this.invuln = this.difficulty === 'nightmare' ? 0.24 : this.difficulty === 'hard' ? 0.32 : 0.42;
    }
    this.addShake(opts?.isHeavyHazard ? 0.62 : 0.45);
    playHurtSound();
    triggerHaptic(opts?.isHeavyHazard ? [28, 18, 40] : 32, this.settings.hapticsEnabled);

    // Star Power: Riot Reactive EMP retaliates even on HP hits!
    if (activeSp === 'riot_emp' && this.hp > 0) {
      this.vfx.spawnShockwave(this.px, this.pz, 6.2, '#F59E0B', 0.34);
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const d = Math.hypot(z.x - this.px, z.z - this.pz);
        if (d < 6.2) {
          const ang = Math.atan2(z.z - this.pz, z.x - this.px);
          this.damageZombie(z, 46 + this.wave * 10, false, Math.cos(ang) * 14, Math.sin(ang) * 14, this.coop?.selfId, false, false, 'starpower');
        }
      }
    }

    if (this.hp <= 0) {
      if (this.revivesLeft > 0) {
        this.revivesLeft -= 1;
        this.runRevivesUsed += 1;
        this.hp = Math.max(40, Math.round(this.maxHp * 0.75));
        this.invuln = 3.2;
        this.hardInvuln = 3.2;
        this.hurtFlash = 0;
        for (const ep of this.enemyBullets) this.releaseEnemyProjectile(ep);
        this.enemyBullets = [];
        this.vfx.spawnShockwave(this.px, this.pz, 9.2, '#EC4899', 0.55);
        this.vfx.spawnBurst(this.px, 1.2, this.pz, '#FACC15', 26, 9.5, 1.2);
        this.addShake(0.65);
        playReviveSound();
        for (const z of this.zombies) {
          if (z.hp <= 0) continue;
          const d = Math.hypot(z.x - this.px, z.z - this.pz);
          if (d < 9.2) {
            const ang = Math.atan2(z.z - this.pz, z.x - this.px);
            this.damageZombie(z, 65, true, Math.cos(ang) * 18, Math.sin(ang) * 18, this.coop?.selfId, true, true);
          }
        }
        this.statusBanner = '纳米复活针触发 · 无敌复苏！';
        this.statusBannerTimer = 3.0;
        this.emitHud();
        return;
      }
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
        this.finishRun(false);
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
    this.blackoutTimer = 0;
    this.flashlight.intensity = 0;
    this.flashlightFill.intensity = 0;
    this.defenseTower.root.visible = false;
    this.bombBeacon.visible = false;
    this.ultBuffKind = null;
    this.ultTasks = [];
    this.coop = null;
    this.mode = 'lobby';
    this.stagePortal.root.visible = false;
    this.stageShrine.root.visible = false;
    this.defenseTower.root.visible = false;
    this.bombBeacon.visible = false;
    this.rainPoints.visible = false;
    this.flashlight.intensity = 0;
    this.blackoutTimer = 0;
    this.bombEvent.active = false;
    this.bossKillCamTimer = 0;
    this.hordeInstancer.sync([]);
    for (const oc of this.arena.buildingOccluders) {
      if (oc.faded) {
        oc.faded = false;
        for (const m of oc.materials) {
          m.transparent = false;
          m.opacity = 1;
          m.depthWrite = true;
        }
      }
    }
    this.shrineState.active = false;
    this.pinBubbles = [];
    this.applyStageBiomeLighting(null);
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
    this.currentAura = this.meta.selectedAura ?? 'none';
    this.currentMasterwork = (this.meta.weaponLevels?.[this.weapon] ?? 0) >= MAX_WEAPON_LEVEL;
    this.currentWeaponSkin = this.meta.selectedWeaponSkins?.[this.weapon] ?? 'default';
    if (this.playerRig) this.scene.remove(this.playerRig.root);
    this.playerRig = buildSurvivor3D(this.outfit, this.weapon, {
      auraId: this.currentAura,
      masterwork: this.currentMasterwork,
      weaponSkin: this.currentWeaponSkin,
    });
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

  /** Voluntarily self-destructs during combat/pause to immediately finish & settle run rewards. */
  public selfDestruct() {
    if (!this.running) return;
    this.paused = false;
    this.choosingSkill = false;
    this.revivesLeft = 0;
    this.hp = 0;
    this.vfx.spawnCinematicExplosion(this.px, this.pz, 6.2, '#EF4444');
    this.vfx.spawnShockwave(this.px, this.pz, 7.5, '#FACC15', 0.45);
    playExplosionSound();
    this.finishRun(false);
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
    const mh = (this.meta.metaLevels.armor ?? 0) * 18;
    const chipHp = computeEquippedChipBonuses(this.meta).hpFlat;
    const vh = (skills.vitality ?? 0) * 25;
    return 100 + ob + mh + chipHp + vh;
  }

  private hydrateHostSimulationState() {
    const diffSpec = DIFFICULTY_MAP[this.difficulty];
    const wIdx = Math.max(0, this.wave - 1);
    const statMap: Record<ZombieKind, { speed: number; dmg: number; xp: number; gold: number }> = {
      walker: { speed: 3.5, dmg: 14, xp: 9, gold: 0.08 },
      runner: { speed: 6.1, dmg: 13, xp: 11, gold: 0.1 },
      brute: { speed: 2.75, dmg: 24, xp: 28, gold: 0.28 },
      bloater: { speed: 3.15, dmg: 20, xp: 20, gold: 0.18 },
      shielder: { speed: 2.85, dmg: 18, xp: 22, gold: 0.22 },
      bomber: { speed: 5.1, dmg: 26, xp: 20, gold: 0.2 },
      shaman: { speed: 2.95, dmg: 15, xp: 26, gold: 0.26 },
      sniper: { speed: 3.0, dmg: 28, xp: 24, gold: 0.24 },
      cryo_mage: { speed: 2.9, dmg: 18, xp: 28, gold: 0.26 },
      phantom: { speed: 5.4, dmg: 22, xp: 26, gold: 0.24 },
      pyro_juggernaut: { speed: 2.55, dmg: 28, xp: 36, gold: 0.34 },
      boss: { speed: 3.85, dmg: 36, xp: 100, gold: 1 },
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
    runOpts?: StartRunOptions,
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
    this.gameMode = checkpoint?.gameMode ?? runOpts?.gameMode ?? 'endless';
    if (runOpts?.mapId && runOpts.mapId !== this.currentMapId) {
      this.setMapId(runOpts.mapId);
    }
    this.secondaryWeapon =
      this.meta.secondaryWeapon && this.meta.secondaryWeapon !== (checkpoint?.weapon ?? this.meta.selectedWeapon)
        ? this.meta.secondaryWeapon
        : null;
    this.swapBuffTimer = 0;
    this.runWeaponKills = {};
    this.peakDps = 0;
    this.weatherKind = 'clear';
    this.lightningFlash = 0;
    this.lightningCd = 7;
    this.blackoutTimer = 0;
    this.flashlight.intensity = 0;
    this.flashlightFill.intensity = 0;
    this.rainPoints.visible = false;
    this.nextMidEventAt = 52;
    this.bombEvent = { active: false, x: 0, z: 0, timer: 0, progress: 0 };
    this.bombBeacon.visible = false;
    this.bossKillCamTimer = 0;
    this.defenseTowerMaxHp = 1000 + (this.difficulty === 'nightmare' ? 250 : 0);
    this.defenseTowerHp = this.defenseTowerMaxHp;
    this.defenseTargetSec = 180;
    this.defenseRepairCd = 0;
    this.defenseTower.root.visible = this.gameMode === 'defense';
    this.hordeInstancer.sync([]);
    for (const tr of this.arena.traps) {
      tr.cd = 0;
      tr.activeTimer = 0;
    }
    if (this.arena.subwayTrain) {
      this.arena.subwayTrain.active = false;
      this.arena.subwayTrain.warnTimer = 0;
      this.arena.subwayTrain.cd = 10;
      this.arena.subwayTrain.group.visible = false;
      this.arena.subwayTrain.warnStrip.visible = false;
    }
    this.activeSupplies = checkpoint ? [] : [...(runOpts?.supplies ?? [])];
    this.activeContracts = checkpoint?.contracts ? [...checkpoint.contracts] : [...(runOpts?.contracts ?? [])];
    this.revivesLeft =
      checkpoint?.revivesLeft !== undefined
        ? checkpoint.revivesLeft
        : this.activeSupplies.includes('revive_kit')
          ? 1
          : 0;
    this.doubleSupplyActive = this.activeSupplies.includes('double_supply');
    this.rerollCount = 0;
    this.banishesLeft = 3;
    this.banishedSkills.clear();
    this.blackMarketCounts = {};
    this.blackMarketCds = {};
    this.bossSlamRing.visible = false;
    this.rifleShotCounter = 0;
    this.vampKillCounter = 0;
    this.runBossesKilled = 0;
    this.runEvolutionsUnlocked = 0;
    this.runCoopRevives = 0;
    this.runPerfectDodges = 0;
    this.runUltsUsed = 0;
    this.runRevivesUsed = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.comboMilestoneReached = 0;
    this.perfectDodgeBuffTimer = 0;
    this.slowMoTimer = 0;
    this.damageBreakdown = {};
    this.pinBubbles = [];
    this.quickdrawShotsLeft = 0;
    this.starKillCounter = 0;
    this.overdriveBuffTimer = 0;
    this.bioSpeedTimer = 0;
    this.standStillTimer = 0;
    this.shrineDmgBonus = checkpoint?.shrineDmgBonus ?? 0;
    this.biomeHazardCd = 9.0;
    this.bloodMoonTimer = 0;
    this.lastWaveEventWave = checkpoint ? checkpoint.wave : 0;
    this.clientSniperLines = [];
    this.shrineState = { active: false, used: false, x: 0, z: -6.5, kind: 'blessing', progress: 0 };
    this.stageShrine.root.visible = false;
    this.hitArcs = [];
    this.playerAcidTimer = 0;
    this.runBestiaryKills = {};
    this.inRunRelics.clear();
    this.autoBoltCd = 7.0;
    this.bossSkillCallout = '';
    this.bossSkillCalloutTimer = 0;
    this.bossBannerTitle = '';
    this.bossBannerSub = '';
    this.lastAllyUltAt = 0;
    this.synergyBuffTimer = 0;
    this.bossRushRound = 0;
    this.dailySpec = this.gameMode === 'daily' ? getTodayDailyChallenge() : null;
    this.trainingGodMode = false;
    this.dpsSamples = [];
    this.vampRelicKills = 0;

    this.squadOverSent = false;
    this.choosingSkill = false;
    this.pendingLevelUps = 0;
    this.ultCharge =
      checkpoint?.ultCharge !== undefined
        ? Math.max(0, Math.min(100, checkpoint.ultCharge))
        : this.activeSupplies.includes('full_ult')
          ? 100
          : 50;
    this.ultBuffTimer = 0;
    this.ultBuffKind = null;
    this.ultTasks = [];
    this.difficulty = checkpoint?.difficulty ?? difficulty;
    const diffSpec = DIFFICULTY_MAP[this.difficulty];

    this.weapon =
      this.gameMode === 'daily' && this.dailySpec
        ? this.dailySpec.weapon
        : checkpoint
          ? checkpoint.weapon
          : this.meta.selectedWeapon;
    this.outfit = checkpoint ? checkpoint.outfit : this.meta.selectedOutfit;
    this.skills = checkpoint ? { ...checkpoint.skills } : {};
    if (!checkpoint && this.activeSupplies.includes('starter_gadget')) {
      const starterPool: RunSkillId[] = ['drone', 'sawblade', 'molotov', 'tesla', 'turret', 'cryo', 'orbital'];
      const picked = starterPool[Math.floor(Math.random() * starterPool.length)];
      this.skills[picked] = 1;
    }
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

    // Spawn slightly offset in co-op or in front of Central Tower in Defense Mode!
    let spawnX = 0;
    let spawnZ = this.gameMode === 'defense' ? 4.8 : 0;
    if (coopConfig) {
      const idx = coopConfig.isHost ? 0 : 1 + (coopConfig.selfId.charCodeAt(0) % 3);
      const ringAngle = (idx / 4) * Math.PI * 2;
      const baseR = this.gameMode === 'defense' ? 4.8 : 2.2;
      spawnX = Math.cos(ringAngle) * baseR;
      spawnZ = Math.sin(ringAngle) * baseR;

      for (const peer of coopConfig.peers) {
        if (peer.id === coopConfig.selfId) continue;
        this.ensureRemotePeer(peer.id, peer.name, peer.outfit, peer.weapon, peer.aura ?? 'none', peer.weaponLevel ?? 0);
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
    this.hardInvuln = 1.4;
    this.bossSkillInvuln = 0;
    this.trainHitCd = 0;
    this.defenseAlertCd = 0;
    this.fireCd = 0.1;
    this.droneCd = 0.4;
    this.molotovCd = 1.8;
    this.teslaCd = 1.4;
    this.turretCd = 1.8;
    this.cryoCd = 2.0;
    this.orbitalCd = 2.6;
    const startChipBonuses = computeEquippedChipBonuses(this.meta);
    this.shieldActive =
      (this.skills.shield ?? 0) > 0 ||
      (this.meta.metaLevels.medic ?? 0) >= 5 ||
      startChipBonuses.perks.includes('start_shield');
    this.shieldCd = 0;
    this.dashCd = 0;
    this.dashTimer = 0;
    this.supplyCd = this.doubleSupplyActive ? 17 : 34;
    this.medkitDropCd = 8;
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

    this.currentAura = this.meta.selectedAura ?? 'none';
    this.currentMasterwork = (this.meta.weaponLevels?.[this.weapon] ?? 0) >= MAX_WEAPON_LEVEL;
    this.currentWeaponSkin = this.meta.selectedWeaponSkins?.[this.weapon] ?? 'default';
    if (this.playerRig) this.scene.remove(this.playerRig.root);
    this.playerRig = buildSurvivor3D(this.outfit, this.weapon, {
      auraId: this.currentAura,
      masterwork: this.currentMasterwork,
      weaponSkin: this.currentWeaponSkin,
    });
    this.playerRig.root.position.set(this.px, 0, this.pz);
    this.scene.add(this.playerRig.root);

    this.lobbyPad.visible = false;
    this.lobbySpotLight.intensity = 0;
    this.stagePortal.root.visible = false;
    this.mode = 'combat';
    this.running = true;
    this.paused = false;

    if (this.gameMode === 'stage') {
      const startFloor = checkpoint?.stageIndex ? Math.max(1, Math.min(TOTAL_STAGE_FLOORS, checkpoint.stageIndex)) : 1;
      this.stageIndex = startFloor;
      this.stageCleared = Math.max(0, startFloor - 1);
      this.setupStageFloor(startFloor, true);
    } else if (this.gameMode === 'boss_rush') {
      this.bossRushRound = 1;
      this.wave = 3;
      this.goldEarned = 1500;
      this.level = 8;
      this.pendingLevelUps = 6;
      this.applyStageBiomeLighting(1);
      this.spawnBossRushRound(1);
      this.triggerSkillDraft();
    } else if (this.gameMode === 'daily' && this.dailySpec) {
      const wCh = this.dailySpec.weather === 'blizzard' ? 3 : this.dailySpec.weather === 'blood_moon' ? 2 : 1;
      this.applyStageBiomeLighting(wCh);
      if (this.dailySpec.weather === 'blood_moon') this.bloodMoonTimer = this.dailySpec.targetSec;
      this.statusBanner = `📅 今日挑战【${this.dailySpec.titleZh}】· 存活 ${this.dailySpec.targetSec} 秒通关！`;
      this.statusBannerTimer = 4.0;
      if (this.isHostOrSolo()) {
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          this.spawnZombie(i % 2 === 0 ? 'runner' : 'walker', a, 15);
        }
      }
    } else if (this.gameMode === 'defense') {
      this.applyStageBiomeLighting(1);
      this.defenseTower.root.visible = true;
      this.px = 0;
      this.pz = 4.6;
      if (this.playerRig) this.playerRig.root.position.set(this.px, 0, this.pz);
      this.statusBanner = '🛡 据点守卫战 · 守护中央撤离信号塔 180 秒，可用金币修塔与架炮台！';
      this.statusBannerTimer = 4.2;
      if (this.isHostOrSolo()) {
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          this.spawnZombie(i % 2 === 0 ? 'runner' : 'walker', a, 16);
        }
      }
    } else if (this.gameMode === 'training') {
      this.applyStageBiomeLighting(null);
      this.goldEarned = 9999;
      this.ultCharge = 100;
      this.statusBanner = '🧪 自由靶场 · 使用上方工具栏自由刷怪、测伤与切换满配超武！';
      this.statusBannerTimer = 4.0;
      this.spawnZombie('brute', 0, 10);
    } else {
      this.applyStageBiomeLighting(null);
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
    }
    this.emitHud();
  }

  /** Initializes a Soul Knight–style Stage floor (1-1 through 3-3) on Host/Solo & syncs Co-op clients! */
  private setupStageFloor(nextStageIndex: number, isFirstFloor = false) {
    this.stageIndex = Math.max(1, Math.min(TOTAL_STAGE_FLOORS, nextStageIndex));
    const { chapter, floor } = stageIndexToCoord(this.stageIndex);
    const chSpec = STAGE_CHAPTERS[chapter - 1];
    this.wave = this.stageIndex;
    this.stagePhase = 'combat';
    this.stagePortal.root.visible = false;
    this.stagePortalInCount = 0;
    this.stagePortalNeeded = Math.max(1, this.getAlivePlayers().length);
    this.stagePortalTimer = 0;
    this.biomeHazardCd = 7.5;
    // Soul Knight–style Tactical Encounter Shrine spawns on Floor 2 of every chapter (1-2, 2-2, 3-2)!
    const hasShrine = floor === 2;
    this.shrineState = {
      active: hasShrine,
      used: false,
      x: chapter === 2 ? 7.5 : -7.5,
      z: -6.5,
      kind: chapter === 1 ? 'blessing' : chapter === 2 ? 'blood_altar' : 'armory',
      progress: 0,
    };
    this.stageShrine.root.position.set(this.shrineState.x, 0, this.shrineState.z);
    this.stageShrine.root.visible = hasShrine;
    if (hasShrine && this.coop?.isHost) {
      this.callbacks.onCoopSend?.(
        { t: 'enemy_fx', k: 'shrine_spawn', x: this.shrineState.x, z: this.shrineState.z, kind: this.shrineState.kind },
        'relay',
      );
    }
    this.applyStageBiomeLighting(chapter);

    // Clear leftover enemy bullets & old stage hazards when warping into a new floor
    for (const ep of this.enemyBullets) this.releaseEnemyProjectile(ep);
    this.enemyBullets = [];
    if (!isFirstFloor) {
      // Respawn fuel barrels & recenter player safely with brief shield + 30% HP recovery
      for (const br of this.arena.barrels) {
        br.alive = true;
        br.hp = br.maxHp;
        br.respawnTimer = 0;
        br.mesh.visible = true;
      }
      if (!this.downed) {
        const healAmt = Math.round(this.maxHp * 0.3);
        this.hp = Math.min(this.maxHp, this.hp + healAmt);
      } else {
        // Revive downed teammates on floor warp just like Soul Knight co-op!
        this.downed = false;
        this.selfDownRing.visible = false;
        this.hp = Math.max(35, Math.round(this.maxHp * 0.5));
      }
      this.invuln = Math.max(this.invuln, 2.2);
      const idx = this.coop ? (this.coop.isHost ? 0 : 1 + (this.coop.selfId.charCodeAt(0) % 3)) : 0;
      const ringA = (idx / 4) * Math.PI * 2;
      const [sx, sz] = this.pushOutOfObstacles(Math.cos(ringA) * 2.2, Math.sin(ringA) * 2.2, 0.8);
      this.px = sx;
      this.pz = sz;
      this.vfx.spawnShockwave(this.px, this.pz, 6.5, chSpec.themeColor, 0.5);
      playLevelUpFanfare();
    }

    const diffSpec = DIFFICULTY_MAP[this.difficulty];
    const squadScale = this.coop ? 1 + this.remotePeers.size * 0.45 : 1;
    const isBossFloor = floor === 3;
    const baseQuota = isBossFloor
      ? Math.round((10 + chapter * 5) * squadScale)
      : Math.round((18 + this.stageIndex * 6) * Math.min(1.75, diffSpec.spawnMult) * squadScale);
    const bossCount = isBossFloor ? (this.activeContracts.includes('twin_boss') ? 2 : 1) : 0;
    this.stageTotal = baseQuota + bossCount;
    this.stageToSpawn = baseQuota;

    this.statusBanner = isBossFloor
      ? `第 ${formatStageCode(chapter, floor)} 关 · ${chSpec.nameZh} · BOSS【${chSpec.bossNameZh}】！`
      : `第 ${formatStageCode(chapter, floor)} 关 · ${chSpec.nameZh} · 消灭全部丧尸！`;
    this.statusBannerTimer = 3.4;

    if (this.isHostOrSolo()) {
      // Spawn initial encounter pack cleanly around the arena perimeter
      const initCount = Math.min(this.stageToSpawn, isBossFloor ? 6 : 7 + chapter * 2);
      for (let i = 0; i < initCount; i += 1) {
        const a = (i / Math.max(1, initCount)) * Math.PI * 2 + Math.random() * 0.25;
        this.spawnZombie(undefined, a, 15 + Math.random() * 4);
        this.stageToSpawn -= 1;
      }
      if (isBossFloor) {
        this.bossBannerTimer = 3.5;
        for (let b = 0; b < bossCount; b += 1) {
          this.spawnZombie('boss', b * Math.PI + Math.random() * 0.4, 17.5);
        }
        playBossSiren();
      }
      this.broadcastStageState(this.statusBanner);
    }
  }

  private broadcastStageState(banner?: string, bonusGold?: number) {
    if (!this.coop?.isHost || this.gameMode !== 'stage') return;
    const remaining = Math.max(0, this.stageToSpawn + this.zombies.filter((z) => z.hp > 0).length);
    this.callbacks.onCoopSend?.(
      {
        t: 'stage_evt',
        stage: this.stageIndex,
        phase: this.stagePhase,
        remaining,
        total: this.stageTotal,
        portalCount: this.stagePortalInCount,
        portalNeeded: this.stagePortalNeeded,
        portalTimer: Math.round(this.stagePortalTimer * 10) / 10,
        ...(banner ? { banner } : {}),
        ...(bonusGold ? { bonusGold } : {}),
      },
      'broadcast',
    );
  }

  private ensureRemotePeer(
    id: string,
    name: string,
    outfit: OutfitId,
    weapon: WeaponId,
    aura: AuraId = 'none',
    weaponLevel = 0,
  ): RemotePeer3D {
    const existing = this.remotePeers.get(id);
    if (existing) {
      if (
        existing.outfit !== outfit ||
        existing.weapon !== weapon ||
        existing.aura !== aura ||
        (existing.weaponLevel >= MAX_WEAPON_LEVEL) !== (weaponLevel >= MAX_WEAPON_LEVEL)
      ) {
        this.scene.remove(existing.rig.root);
        existing.rig = buildSurvivor3D(outfit, weapon, {
          auraId: aura,
          masterwork: weaponLevel >= MAX_WEAPON_LEVEL,
        });
        existing.rig.root.position.set(existing.x, 0, existing.z);
        this.scene.add(existing.rig.root);
        existing.outfit = outfit;
        existing.weapon = weapon;
        existing.aura = aura;
        existing.weaponLevel = weaponLevel;
      }
      existing.name = name;
      return existing;
    }
    const rig = buildSurvivor3D(outfit, weapon, {
      auraId: aura,
      masterwork: weaponLevel >= MAX_WEAPON_LEVEL,
    });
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
      aura,
      weaponLevel,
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
      ultCharge: 0,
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
      const peer = this.ensureRemotePeer(
        fromId,
        pkt.name,
        pkt.outfit,
        pkt.weapon,
        pkt.aura ?? 'none',
        pkt.wLv ?? 0,
      );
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
      if (typeof pkt.ult === 'number') peer.ultCharge = Math.max(0, Math.min(100, pkt.ult));
      peer.lastSeen = performance.now();
      this.peerSnapshotCache.set(fromId, { level: pkt.level, kills: pkt.kills, leftAt: performance.now() });
      return;
    }

    if (pkt.t === 'p_share') {
      if (fromId === this.coop.selfId) return;
      if (pkt.kind === 'gold') {
        this.goldEarned += Math.max(0, Math.min(500, pkt.amount));
        this.statusBanner = `💰 收到队友 ${pkt.who} 支援的 +${pkt.amount}G！`;
        this.statusBannerTimer = 2.4;
        playPickupSound('gold');
      } else if (pkt.kind === 'medkit' && !this.downed) {
        const heal = Math.max(10, Math.min(this.maxHp, pkt.amount));
        this.hp = Math.min(this.maxHp, this.hp + heal);
        this.vfx.spawnBurst(this.px, 1.1, this.pz, '#4ADE80', 10, 5.5, 0.9);
        this.statusBanner = `🩹 收到队友 ${pkt.who} 的医疗包 (+${heal} HP)！`;
        this.statusBannerTimer = 2.4;
        playPickupSound('medkit');
      }
      this.emitHud();
      return;
    }

    if (pkt.t === 'rejoin_req' && this.coop.isHost) {
      const cached = this.peerSnapshotCache.get(pkt.playerId);
      const recent = cached && performance.now() - cached.leftAt < 15_000 ? cached : null;
      this.callbacks.onCoopSend?.(
        {
          t: 'rejoin_snap',
          targetId: pkt.playerId,
          sec: Math.round(this.elapsedSec),
          wave: this.wave,
          stageIndex: this.stageIndex,
          ...(this.gameMode === 'defense' ? { defenseHp: Math.round(this.defenseTowerHp) } : {}),
          ...(recent ? { playerLv: recent.level, playerKills: recent.kills } : {}),
        },
        'relay',
      );
      return;
    }

    if (pkt.t === 'rejoin_snap' && pkt.targetId === this.coop.selfId) {
      this.elapsedSec = Math.max(this.elapsedSec, pkt.sec);
      this.wave = Math.max(this.wave, pkt.wave);
      if (typeof pkt.defenseHp === 'number') this.defenseTowerHp = pkt.defenseHp;
      if (typeof pkt.playerLv === 'number' && pkt.playerLv > this.level) {
        const delta = Math.min(12, pkt.playerLv - this.level);
        this.level = pkt.playerLv;
        this.pendingLevelUps += delta;
        if (!this.choosingSkill) this.triggerSkillDraft();
      }
      if (typeof pkt.playerKills === 'number') this.kills = Math.max(this.kills, pkt.playerKills);
      this.statusBanner = '⚡ 已自动恢复断线前战局状态！';
      this.statusBannerTimer = 3.0;
      this.emitHud();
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
        this.lastAllyUltAt = performance.now();
        if (this.ultBuffTimer > 0 || this.ultTasks.length > 0) {
          this.synergyBuffTimer = 5.0;
          this.statusBanner = `🔥 战术连携！「${pkt.who ?? '队友'}」共鸣大招 · 全队伤害 +25%！`;
        } else {
          this.statusBanner = `「${pkt.who ?? '队友'}」释放了【${oSpec.ultNameZh}】！`;
        }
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
      let peerHasOffhand = false;
      let prx = pkt.x;
      let pry = pkt.y;
      let prz = pkt.z;
      let plx = pkt.x;
      let ply = pkt.y;
      let plz = pkt.z;
      if (peer) {
        peer.muzzleFlash = 1;
        peer.recoil = 1;
        peer.rig.root.updateMatrixWorld(true);
        peer.rig.weaponModel.muzzle.getWorldPosition(this.tmpMuzzle);
        prx = this.tmpMuzzle.x;
        pry = this.tmpMuzzle.y;
        prz = this.tmpMuzzle.z;
        if (peer.rig.offhandModel) {
          peer.rig.offhandModel.muzzle.getWorldPosition(this.tmpOffMuzzle);
          plx = this.tmpOffMuzzle.x;
          ply = this.tmpOffMuzzle.y;
          plz = this.tmpOffMuzzle.z;
          peerHasOffhand = true;
        }
      }
      const spec = WEAPON_MAP[pkt.weapon] ?? WEAPON_MAP.rifle;
      playWeaponShot(spec.id, 0.32);
      const ux = Math.sin(pkt.yaw);
      const uz = Math.cos(pkt.yaw);
      if (spec.isBeam) {
        this.vfx.spawnBeam(prx, pry, prz, prx + ux * spec.range, pry, prz + uz * spec.range, spec.color, true, 0.18);
      } else if (spec.isFlame) {
        const fLen = Math.max(1.8, this.raycastObstacleDist(prx, prz, ux, uz, spec.range));
        this.vfx.spawnFlameJet(prx, pry, prz, ux, uz, fLen);
      } else {
        this.vfx.spawnMuzzleBlast(prx, pry, prz, ux, uz, spec.color, false);
        if (peerHasOffhand) {
          this.vfx.spawnMuzzleBlast(plx, ply, plz, ux, uz, spec.color, false);
        }
        const count = Math.min(3, spec.pellets);
        for (let i = 0; i < count; i += 1) {
          const useLeft = peerHasOffhand && i % 2 === 1;
          const bx = useLeft ? plx : prx;
          const by = useLeft ? ply : pry;
          const bz = useLeft ? plz : prz;
          const fan = peerHasOffhand ? (Math.random() - 0.5) * 0.08 : count > 1 ? (i - (count - 1) / 2) * 0.16 : 0;
          const a = pkt.yaw + fan;
          const isOrb = spec.splashRadius > 0;
          const bMesh = this.acquireBulletMesh(spec.color, isOrb);
          bMesh.position.set(bx, by, bz);
          bMesh.rotation.set(Math.PI / 2, 0, -a);
          this.bullets.push({
            x: bx,
            z: bz,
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
        const [id, kindIdx, x10, z10, yaw100, hp, maxHp, flags = 0] = row;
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
          existing.burnTimer = (flags & 1) !== 0 ? 0.5 : 0;
          existing.slowTimer = (flags & 2) !== 0 ? 0.5 : 0;
          existing.brittleMult = (flags & 4) !== 0 ? 1.3 : 1;
          existing.bossEnraged = (flags & 8) !== 0;
        } else {
          const rig = acquireZombieRig3D(kind);
          rig.root.position.set(wx, 0, wz);
          rig.root.rotation.y = wyaw;
          if (kind === 'boss') {
            const ch = this.gameMode === 'stage' ? stageIndexToCoord(this.stageIndex).chapter : 0;
            applyBossChapterTheme(rig, ch);
          }
          if ((flags & 16) !== 0) {
            applyGoldenGoblinStyle(rig, true);
          }
          this.scene.add(rig.root);
          const rMap: Record<ZombieKind, number> = {
            walker: 0.65,
            runner: 0.56,
            brute: 1.05,
            bloater: 0.85,
            shielder: 0.82,
            bomber: 0.72,
            shaman: 0.72,
            sniper: 0.66,
            cryo_mage: 0.72,
            phantom: 0.62,
            pyro_juggernaut: 1.08,
            boss: 1.55,
          };
          const dmgMap: Record<ZombieKind, number> = {
            walker: 14,
            runner: 13,
            brute: 24,
            bloater: 20,
            shielder: 18,
            bomber: 26,
            shaman: 15,
            sniper: 28,
            cryo_mage: 18,
            phantom: 22,
            pyro_juggernaut: 28,
            boss: 36,
          };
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
            shockTimer: 0,
            bossVariant: 0,
            bossEnraged: false,
            bossSkillCd: 3.5,
            bossLaserPhase: 'none',
            bossLaserTimer: 0,
            bossLaserAngle: 0,
            bossLaserSweepDir: 1,
            bossSpiralLeft: 0,
            bossSpiralCd: 0,
            bossSlamTimer: 0,
            bossSlamMax: 0.95,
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
      if (pkt.medkitVal && pkt.medkitVal > 0) {
        this.spawnPickup('medkit', pkt.x + (pkt.kind === 'boss' ? 1.4 : -0.55), pkt.z + 0.65, pkt.medkitVal);
      }
      return;
    }

    if (pkt.t === 'barrel_boom' && !this.coop.isHost) {
      const br = this.arena.barrels.find((b) => b.id === pkt.id);
      const bKind = pkt.kind ?? br?.kind ?? 'fuel';
      if (br) {
        br.alive = false;
        br.mesh.visible = false;
      }
      if (bKind === 'emp') {
        this.vfx.spawnShockwave(pkt.x, pkt.z, 8.5, '#38BDF8', 0.48);
        this.vfx.spawnBurst(pkt.x, 1.2, pkt.z, '#FACC15', 22, 9.5, 1.1);
        playTeslaSound();
      } else if (bKind === 'cryo') {
        this.vfx.spawnFrostPool(pkt.x, pkt.z, 7.2, 5.2);
        this.vfx.spawnShockwave(pkt.x, pkt.z, 7.6, '#7DD3FC', 0.48);
        playCryoShatter();
      } else {
        this.vfx.spawnCinematicExplosion(pkt.x, pkt.z, 6.2, '#FB923C');
        this.vfx.spawnFirePool(pkt.x, pkt.z, 3.8, 0, 2.5);
        playExplosionSound();
      }
      this.addShake(0.5);
      return;
    }

    if (pkt.t === 'enemy_fx' && !this.coop.isHost) {
      const x = pkt.x ?? 0;
      const z = pkt.z ?? 0;
      if (pkt.k === 'sniper_lock') {
        this.clientSniperLines.push({ x0: x, z0: z, x1: pkt.x1 ?? x, z1: pkt.z1 ?? z, life: 1.1 });
        playSniperLockSound();
      } else if (pkt.k === 'shaman_heal') {
        this.vfx.spawnShockwave(x, z, 7.6, '#A855F7', 0.48);
        this.vfx.spawnShockwave(x, z, 6.2, '#4ADE80', 0.42);
        playShamanHealSound();
      } else if (pkt.k === 'boss_slam') {
        this.vfx.spawnShockwave(x, z, 9.0, '#EF4444', 0.6);
        playLaserCharge();
      } else if (pkt.k === 'acid_pool') {
        this.vfx.spawnAcidPool(x, z, 2.4, 4.0, 12);
      } else if (pkt.k === 'frost_pool') {
        this.vfx.spawnFrostPool(x, z, 2.6, 3.6, 10);
        playCryoShatter();
      } else if (pkt.k === 'phantom_blink') {
        this.vfx.spawnShadowBlink(x, z, pkt.x1 ?? x, pkt.z1 ?? z, Math.atan2((pkt.x1 ?? x) - x, (pkt.z1 ?? z) - z));
      } else if (pkt.k === 'shrine_spawn') {
        this.shrineState = {
          active: true,
          used: false,
          x,
          z,
          kind: (pkt.kind as 'blessing' | 'blood_altar' | 'armory') || 'blessing',
          progress: 0,
        };
        this.stageShrine.root.position.set(x, 0, z);
        this.stageShrine.root.visible = true;
      } else if (pkt.k === 'shrine_claim') {
        this.shrineState.used = true;
        this.stageShrine.root.visible = false;
        this.vfx.spawnShockwave(x, z, 7.5, '#FACC15', 0.55);
        playLevelUpFanfare();
        if (pkt.text) {
          this.statusBanner = pkt.text;
          this.statusBannerTimer = 3.2;
        }
      } else if (pkt.k === 'wave_event' && pkt.text) {
        this.statusBanner = pkt.text;
        this.statusBannerTimer = 3.6;
        if (pkt.kind === 'blood_moon') this.bloodMoonTimer = 20;
        playBossSiren();
      }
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

    if (pkt.t === 'supply_evt' && !this.coop.isHost) {
      if (pkt.op === 'spawn') {
        this.supplyState.active = true;
        this.supplyState.x = pkt.x;
        this.supplyState.z = pkt.z;
        this.supplyState.progress = 0;
        this.supplyDropRig.root.position.set(pkt.x, 0, pkt.z);
        this.supplyDropRig.root.visible = true;
        this.vfx.spawnShockwave(pkt.x, pkt.z, 4.5, '#22C55E', 0.45);
        this.statusBanner = '战术空投已降落 · 全队前往绿圈占领！';
        this.statusBannerTimer = 3.2;
      } else if (pkt.op === 'prog') {
        this.supplyState.active = true;
        this.supplyState.x = pkt.x;
        this.supplyState.z = pkt.z;
        this.supplyState.progress = pkt.prog ?? 0;
        this.supplyDropRig.root.position.set(pkt.x, 0, pkt.z);
        this.supplyDropRig.root.visible = true;
      } else if (pkt.op === 'open') {
        this.supplyState.active = false;
        this.supplyState.progress = 0;
        this.supplyDropRig.root.visible = false;
        playSupplyOpen();
        const supplyHeal = pkt.heal ?? 40;
        if (!this.downed) {
          this.hp = Math.min(this.maxHp, this.hp + supplyHeal);
        }
        this.vfx.spawnShockwave(pkt.x, pkt.z, 6.2, '#22C55E', 0.45);
        this.vfx.spawnBurst(pkt.x, 1.1, pkt.z, '#4ADE80', 22, 8.5, 1.1);
        const dropCount = pkt.drops ?? 3;
        for (let g = 0; g < dropCount; g += 1) {
          const ga = (g / dropCount) * Math.PI * 2;
          this.spawnPickup('gold', pkt.x + Math.cos(ga) * 1.15, pkt.z + Math.sin(ga) * 1.15, 6);
        }
        this.statusBanner = `小队空投开启 · +${supplyHeal} HP & 免费强化！`;
        this.statusBannerTimer = 2.6;
        this.triggerSkillDraft();
      }
      this.emitHud();
      return;
    }

    if (pkt.t === 'stage_evt' && !this.coop.isHost) {
      this.gameMode = 'stage';
      const prevStage = this.stageIndex;
      const prevPhase = this.stagePhase;
      this.stageIndex = pkt.stage;
      this.stagePhase = pkt.phase;
      this.stageTotal = pkt.total;
      this.stageToSpawn = Math.max(0, pkt.remaining - this.zombies.filter((z) => z.hp > 0).length);
      this.stagePortalInCount = pkt.portalCount;
      this.stagePortalNeeded = pkt.portalNeeded;
      this.stagePortalTimer = pkt.portalTimer;
      const { chapter } = stageIndexToCoord(pkt.stage);
      this.applyStageBiomeLighting(chapter);
      this.stagePortal.root.visible = pkt.phase === 'clear';
      if (pkt.bonusGold && pkt.bonusGold > 0) {
        this.goldEarned += pkt.bonusGold;
      }
      if (pkt.stage !== prevStage) {
        this.stageCleared = Math.max(this.stageCleared, prevStage);
        // Smooth warp heal & revive on floor change for Co-op guests
        for (const ep of this.enemyBullets) this.releaseEnemyProjectile(ep);
        this.enemyBullets = [];
        if (this.downed) {
          this.downed = false;
          this.selfDownRing.visible = false;
          this.hp = Math.max(35, Math.round(this.maxHp * 0.5));
        } else {
          this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.3));
        }
        this.invuln = Math.max(this.invuln, 2.2);
        const idx = 1 + (this.coop.selfId.charCodeAt(0) % 3);
        const ringA = (idx / 4) * Math.PI * 2;
        const [sx, sz] = this.pushOutOfObstacles(Math.cos(ringA) * 2.2, Math.sin(ringA) * 2.2, 0.8);
        this.px = sx;
        this.pz = sz;
        this.vfx.spawnShockwave(this.px, this.pz, 6.5, STAGE_CHAPTERS[chapter - 1].themeColor, 0.5);
        playLevelUpFanfare();
      } else if (pkt.phase === 'clear' && prevPhase !== 'clear') {
        this.stageCleared = Math.max(this.stageCleared, pkt.stage);
        this.vfx.spawnShockwave(0, 0, 8.5, '#38BDF8', 0.6);
        playLevelUpFanfare();
        // Free floor-clear level-up choice for Co-op guests!
        this.triggerSkillDraft();
      }
      if (pkt.banner) {
        this.statusBanner = pkt.banner;
        this.statusBannerTimer = 3.2;
      }
      if (pkt.phase === 'victory') {
        this.stageCleared = TOTAL_STAGE_FLOORS;
        this.finishRun(true);
      }
      this.emitHud();
      return;
    }

    if (pkt.t === 'p_pin') {
      const spec = COOP_PIN_MAP[pkt.pin];
      const rp = this.remotePeers.get(fromId);
      if (spec && rp) {
        this.pinBubbles = this.pinBubbles.filter((b) => b.peerId !== fromId);
        this.pinBubbles.push({
          peerId: fromId,
          x: rp.x,
          z: rp.z,
          text: `${pkt.who}: ${spec.bubbleZh}`,
          color: spec.color,
          life: 3.4,
          maxLife: 3.4,
        });
        this.vfx.spawnShockwave(rp.x, rp.z, 2.8, spec.color, 0.34);
        playPinPopSound();
      }
      return;
    }

    if (pkt.t === 'squad_over') {
      this.elapsedSec = Math.max(this.elapsedSec, pkt.sec);
      this.wave = Math.max(this.wave, pkt.wave);
      this.finishRun(Boolean(pkt.victory));
    }
  }

  private triggerSkillDraft() {
    if (this.choosingSkill) {
      this.pendingLevelUps += 1;
      this.invuln = Math.max(this.invuln, 2.5);
      playLevelUpFanfare();
      return;
    }
    const choices = rollThreeSkills(this.skills, this.banishedSkills);
    if (choices.length > 0) {
      this.choosingSkill = true;
      this.invuln = Math.max(this.invuln, 1.25);
      this.hardInvuln = Math.max(this.hardInvuln, 0.75);
      this.vfx.spawnShockwave(this.px, this.pz, 6.2, '#FACC15', 0.42);
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const dx = z.x - this.px;
        const dz = z.z - this.pz;
        const d = Math.hypot(dx, dz);
        if (d > 0.01 && d < 6.2) {
          const push = z.kind === 'boss' ? 4 : 13;
          z.vx += (dx / d) * push;
          z.vz += (dz / d) * push;
        }
      }
      playLevelUpFanfare();
      this.callbacks.onLevelUp(this.level, choices);
    }
  }

  public getCurrentRerollCost(): number {
    return Math.min(640, 80 * Math.pow(2, this.rerollCount));
  }

  public rerollSkillChoices(): RunSkillSpec[] | null {
    if (!this.running || !this.choosingSkill) return null;
    this.rerollCount += 1;
    const nextChoices = rollThreeSkills(this.skills, this.banishedSkills);
    playPickupSound('gold');
    this.emitHud();
    if (nextChoices.length > 0) {
      this.callbacks.onLevelUp(this.level, nextChoices);
      return nextChoices;
    }
    return null;
  }

  public banishSkillChoice(skillId: RunSkillId): RunSkillSpec[] | null {
    if (!this.running || !this.choosingSkill || this.banishesLeft <= 0) return null;
    if (RUN_SKILL_MAP[skillId]?.isEvolution) return null;
    this.banishesLeft -= 1;
    this.banishedSkills.add(skillId);
    const nextChoices = rollThreeSkills(this.skills, this.banishedSkills);
    playShieldBreak();
    this.statusBanner = `本局已禁用【${RUN_SKILL_MAP[skillId]?.nameZh ?? skillId}】`;
    this.statusBannerTimer = 2.0;
    this.emitHud();
    if (nextChoices.length > 0) {
      this.callbacks.onLevelUp(this.level, nextChoices);
      return nextChoices;
    }
    this.choosingSkill = false;
    return null;
  }

  public applyBlackMarketItem(itemId: BlackMarketItemId): boolean {
    if (!this.running || this.downed) return false;
    const spec = BLACK_MARKET_ITEMS.find((i) => i.id === itemId);
    if (!spec) return false;
    const bought = this.blackMarketCounts[itemId] ?? 0;
    if (bought >= spec.maxPerRun) return false;
    if ((this.blackMarketCds[itemId] ?? 0) > 0) return false;

    this.blackMarketCounts[itemId] = bought + 1;
    this.blackMarketCds[itemId] = spec.cooldownSec;
    const medicMult = 1 + (this.meta.metaLevels.medic ?? 0) * 0.12;
    if (itemId === 'heal') {
      const amt = Math.round(this.maxHp * 0.5 * medicMult);
      const healed = Math.max(1, Math.min(this.maxHp - this.hp, amt));
      this.hp = Math.min(this.maxHp, this.hp + amt);
      for (const ep of this.enemyBullets) this.releaseEnemyProjectile(ep);
      this.enemyBullets = [];
      this.vfx.spawnShockwave(this.px, this.pz, 6.0, '#4ADE80', 0.45);
      this.vfx.spawnBurst(this.px, 1.1, this.pz, '#4ADE80', 22, 8.0);
      this.floatDmgs.push({
        x: this.px,
        y: 2.4,
        z: this.pz,
        text: `+${healed} HP`,
        color: '#4ADE80',
        crit: true,
        life: 1.0,
        maxLife: 1.0,
      });
      playPickupSound('medkit');
      this.statusBanner = '黑市补给 · 战地急救包已注射！';
      this.statusBannerTimer = 2.2;
    } else if (itemId === 'full_ult') {
      this.ultCharge = 100;
      this.vfx.spawnShockwave(this.px, this.pz, 5.2, '#38BDF8', 0.42);
      this.vfx.spawnBurst(this.px, 1.2, this.pz, '#7DD3FC', 20, 8.0);
      playPickupSound('chest');
      this.statusBanner = '黑市补给 · 超级技能充能 100%！';
      this.statusBannerTimer = 2.2;
    } else if (itemId === 'turret_drop') {
      for (let i = 0; i < 2; i += 1) {
        const ang = this.yaw + (i === 0 ? -0.9 : 0.9);
        const [tx, tz] = this.pushOutOfObstacles(this.px + Math.sin(ang) * 2.4, this.pz + Math.cos(ang) * 2.4, 0.7);
        const rig = this.turretPool.pop() ?? buildTurret3D();
        rig.root.position.set(tx, 0, tz);
        rig.root.visible = true;
        if (!rig.root.parent) this.scene.add(rig.root);
        this.vfx.spawnShockwave(tx, tz, 2.8, '#22D3EE', 0.35);
        this.turrets.push({ x: tx, z: tz, life: 24, fireCd: 0.15, yaw: this.yaw, rig });
        if (this.coop) {
          this.callbacks.onCoopSend?.(
            { t: 'p_fx', k: 'turret', x: Math.round(tx * 10) / 10, z: Math.round(tz * 10) / 10, life: 24 },
            'relay',
          );
        }
      }
      playSupplyOpen();
      this.statusBanner = '黑市补给 · 空降双座哨戒机枪塔！';
      this.statusBannerTimer = 2.4;
    } else if (itemId === 'shield_surge') {
      this.shieldActive = true;
      this.shieldCd = 0;
      this.invuln = Math.max(this.invuln, 3.5);
      this.vfx.spawnShockwave(this.px, this.pz, 8.5, '#F59E0B', 0.48);
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const d = Math.hypot(z.x - this.px, z.z - this.pz);
        if (d < 8.5) {
          const ang = Math.atan2(z.z - this.pz, z.x - this.px);
          this.damageZombie(z, 45, false, Math.cos(ang) * 16, Math.sin(ang) * 16, this.coop?.selfId, true, true);
        }
      }
      playShieldBreak();
      this.statusBanner = '黑市补给 · 神盾震荡脉冲激活！';
      this.statusBannerTimer = 2.4;
    } else if (itemId === 'revive_kit') {
      this.revivesLeft += 1;
      this.vfx.spawnShockwave(this.px, this.pz, 4.4, '#EC4899', 0.4);
      playReviveSound();
      this.statusBanner = `黑市补给 · 纳米复活针 +1（剩余 ${this.revivesLeft}）`;
      this.statusBannerTimer = 2.4;
    }
    this.emitHud();
    return true;
  }

  public applySkillChoice(skillId: RunSkillId) {
    const prev = this.skills[skillId] ?? 0;
    const spec = RUN_SKILL_MAP[skillId];
    const next = Math.min(spec.maxLevel, prev + 1);
    this.skills[skillId] = next;
    if (spec.isEvolution && prev === 0) {
      this.runEvolutionsUnlocked += 1;
      this.statusBanner = `超武进化觉醒【${spec.nameZh}】！`;
      this.statusBannerTimer = 3.0;
    }
    if (skillId === 'vitality') {
      const medicMult = 1 + (this.meta.metaLevels.medic ?? 0) * 0.12;
      this.maxHp = this.computeMaxHp(this.outfit, this.skills);
      this.hp = Math.min(this.maxHp, this.hp + Math.round(35 * medicMult));
    } else if (skillId === 'shield') {
      this.shieldActive = true;
      this.shieldCd = 0;
    } else if (skillId === 'turret' || skillId === 'evo_turret') {
      this.turretCd = 0.2;
    } else if (skillId === 'oc_area') {
      this.hp = Math.min(this.maxHp, this.hp + 25);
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
    if (!this.coop && this.gameMode === 'endless') {
      this.callbacks.onCheckpointAutoSave(this.exportCheckpoint());
    }
    if (this.pendingLevelUps > 0) {
      this.pendingLevelUps -= 1;
      const nextChoices = rollThreeSkills(this.skills, this.banishedSkills);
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
      gameMode: this.gameMode,
      stageIndex: this.stageIndex,
      contracts: [...this.activeContracts],
      revivesLeft: this.revivesLeft,
      shrineDmgBonus: this.shrineDmgBonus,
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
        ultCharge: Math.min(100, Math.floor(this.ultCharge)),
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
        ultCharge: Math.min(100, Math.floor(rp.ultCharge)),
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
    const { chapter, floor } = stageIndexToCoord(this.stageIndex);
    const chSpec = STAGE_CHAPTERS[chapter - 1];
    const stageRemaining =
      this.gameMode === 'stage'
        ? Math.max(0, this.stageToSpawn + this.zombies.filter((z) => z.hp > 0).length)
        : 0;
    const nowT = this.time;
    while (this.dpsSamples.length > 0 && nowT - this.dpsSamples[0].t > 3.0) {
      this.dpsSamples.shift();
    }
    const liveDps = Math.round(this.dpsSamples.reduce((s, d) => s + d.dmg, 0) / 3.0);
    if (liveDps > this.peakDps) this.peakDps = liveDps;
    const activeSynergies = computeActiveSynergies(this.skills, this.weapon, this.secondaryWeapon);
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
      bossName: activeBoss
        ? this.gameMode === 'stage'
          ? chSpec.bossNameZh
          : this.gameMode === 'boss_rush'
            ? STAGE_CHAPTERS[Math.min(2, Math.max(0, this.bossRushRound - 1))].bossNameZh
            : BOSS_NAMES[activeBoss.bossVariant % BOSS_NAMES.length]
        : '',
      bossEnraged: activeBoss ? activeBoss.bossEnraged : false,
      bossSkillCallout: this.bossSkillCalloutTimer > 0 ? this.bossSkillCallout : '',
      bossBannerTitle: this.bossBannerTimer > 0 ? this.bossBannerTitle : '',
      bossBannerSub: this.bossBannerTimer > 0 ? this.bossBannerSub : '',
      bossLeftPartPct:
        activeBoss && activeBoss.bossLeftMaxHp
          ? Math.max(0, Math.round(((activeBoss.bossLeftHp ?? 0) / activeBoss.bossLeftMaxHp) * 100))
          : 0,
      bossRightPartPct:
        activeBoss && activeBoss.bossRightMaxHp
          ? Math.max(0, Math.round(((activeBoss.bossRightHp ?? 0) / activeBoss.bossRightMaxHp) * 100))
          : 0,
      bossRushRound: this.bossRushRound,
      dailyChallengeTitle: this.dailySpec?.titleZh ?? '',
      dailyTargetSec: this.dailySpec?.targetSec ?? 150,
      liveDps,
      trainingGodMode: this.trainingGodMode,
      inRunRelics: [...this.inRunRelics],
      synergyBuffTimer: Math.max(0, Math.round(this.synergyBuffTimer * 10) / 10),
      activeWeapon: this.weapon,
      secondaryWeapon: this.secondaryWeapon,
      swapBuffTimer: Math.max(0, Math.round(this.swapBuffTimer * 10) / 10),
      activeSynergies,
      mapId: this.currentMapId,
      weatherKind: this.weatherKind,
      blackoutTimer: Math.max(0, Math.ceil(this.blackoutTimer)),
      bombEventTimer: this.bombEvent.active ? Math.max(0, Math.ceil(this.bombEvent.timer)) : 0,
      bombEventProgress: this.bombEvent.active ? Math.min(1, this.bombEvent.progress / 2.4) : 0,
      defenseTowerHp: Math.max(0, Math.ceil(this.defenseTowerHp)),
      defenseTowerMaxHp: Math.ceil(this.defenseTowerMaxHp),
      defenseRemainingSec:
        this.gameMode === 'defense' ? Math.max(0, Math.ceil(this.defenseTargetSec - this.elapsedSec)) : 0,
      dashCd: Math.max(0, Math.round(this.dashCd * 10) / 10),
      dashMaxCd: this.dashMaxCd * (1 - (this.meta.metaLevels.gadget_cd ?? 0) * 0.04),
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
      gameMode: this.gameMode,
      stageIndex: this.stageIndex,
      stageCode: formatStageCode(chapter, floor),
      stageChapterName: chSpec.nameZh,
      stagePhase: this.stagePhase,
      stageRemaining,
      stageTotal: this.stageTotal,
      portalReady: this.gameMode === 'stage' && this.stagePhase === 'clear',
      portalInCount: this.stagePortalInCount,
      portalNeeded: this.stagePortalNeeded,
      portalCountdown: Math.max(0, Math.ceil(this.stagePortalTimer)),
      revivesLeft: this.revivesLeft,
      rerollCost: this.getCurrentRerollCost(),
      banishesLeft: this.banishesLeft,
      blackMarketCounts: { ...this.blackMarketCounts },
      blackMarketCds: Object.fromEntries(
        Object.entries(this.blackMarketCds).map(([k, v]) => [k, Math.ceil(v ?? 0)]),
      ),
      contracts: [...this.activeContracts],
      contractGoldMult: computeContractGoldMult(this.activeContracts),
      comboCount: this.comboCount,
      comboTimer: Math.max(0, Math.round(this.comboTimer * 10) / 10),
      comboMaxTimer: this.comboMaxTimer,
      perfectDodgeActive: this.perfectDodgeBuffTimer > 0,
      aimPriority: this.settings.aimPriority,
      shrineActive: this.shrineState.active && !this.shrineState.used,
      shrineLabel:
        this.shrineState.kind === 'blessing'
          ? '圣光祭坛 · 站入祝福'
          : this.shrineState.kind === 'blood_altar'
            ? '猩红血契 · 站入强化'
            : '战备神龛 · 站入领奖',
      shrineProgress: this.shrineState.active ? Math.min(1, this.shrineState.progress / 1.5) : 0,
      activeStarPower: this.getActiveStarPower(),
      starPowerBuffTimer: Math.max(
        0,
        Math.round(Math.max(this.overdriveBuffTimer, this.bioSpeedTimer) * 10) / 10,
      ),
    });
  }

  private finishRun(victory = false) {
    if (!this.running) return;
    this.running = false;
    this.stagePortal.root.visible = false;
    this.stageShrine.root.visible = false;
    this.defenseTower.root.visible = false;
    this.bombBeacon.visible = false;
    this.flashlight.intensity = 0;
    this.flashlightFill.intensity = 0;
    this.bossSlamRing.visible = false;
    const diffSpec = DIFFICULTY_MAP[this.difficulty];
    const contractMult = computeContractGoldMult(this.activeContracts);
    const victoryBonus =
      victory
        ? this.gameMode === 'boss_rush'
          ? 680 * diffSpec.goldMult
          : this.gameMode === 'defense'
            ? 560 * diffSpec.goldMult
            : this.gameMode === 'daily' && this.dailySpec
              ? this.dailySpec.rewardGold
              : 420 * diffSpec.goldMult
        : 0;
    const bonusGold =
      this.gameMode === 'training'
        ? 0
        : Math.floor(((this.elapsedSec * 0.22 + this.kills * 0.18) * diffSpec.goldMult + victoryBonus) * contractMult);
    const stageStarsEarned =
      this.gameMode === 'stage' && (victory || this.stageCleared >= 3)
        ? 1 + (this.elapsedSec < 480 ? 1 : 0) + (this.runRevivesUsed === 0 ? 1 : 0)
        : 0;
    const dailyChallenge =
      this.gameMode === 'daily' && this.dailySpec
        ? {
            dateKey: this.dailySpec.dateKey,
            score: Math.round(this.kills * 15 + this.elapsedSec * 8 + (victory ? 1500 : 0)),
            kills: this.kills,
            timeSec: Math.floor(this.elapsedSec),
            cleared: victory,
          }
        : undefined;
    this.emitHud();
    this.callbacks.onGameOver({
      elapsedSec: Math.floor(this.elapsedSec),
      kills: this.kills,
      wave: this.wave,
      goldEarned: this.gameMode === 'training' ? 0 : this.goldEarned,
      bonusGold,
      difficulty: this.difficulty,
      isCoop: Boolean(this.coop),
      squad: this.buildSquadSnapshot(),
      gameMode: this.gameMode,
      victory,
      stageCleared: victory ? TOTAL_STAGE_FLOORS : this.stageCleared,
      bossesKilled: this.runBossesKilled,
      evolutionsUnlocked: this.runEvolutionsUnlocked,
      coopRevives: this.runCoopRevives,
      contracts: [...this.activeContracts],
      damageBreakdown: { ...this.damageBreakdown },
      perfectDodges: this.runPerfectDodges,
      bestCombo: this.bestCombo,
      ultsUsed: this.runUltsUsed,
      stageStarsEarned,
      bestiaryKills: this.gameMode === 'training' ? {} : { ...this.runBestiaryKills },
      weaponKills: this.gameMode === 'training' ? {} : { ...this.runWeaponKills },
      finalSkills: { ...this.skills },
      peakDps: this.peakDps,
      mapId: this.currentMapId,
      ...(this.gameMode === 'boss_rush' && victory ? { bossRushClearSec: Math.max(1, Math.floor(this.elapsedSec)) } : {}),
      ...(dailyChallenge ? { dailyChallenge } : {}),
    });
  }

  private getActiveObstacleLists(): StaticObstacle[][] {
    if (this.gameMode === 'stage' && this.activeBiomeChapter > 0) {
      const chObs = this.stageBiomes.chapterObstacles[this.activeBiomeChapter];
      if (chObs && chObs.length > 0) return [this.arena.obstacles, chObs];
    }
    return [this.arena.obstacles];
  }

  /** Sub-stepped obstacle collision resolver so high-speed Dash/movement can NEVER tunnel through buildings or walls! */
  private moveWithObstacles(fromX: number, fromZ: number, toX: number, toZ: number, r: number): [number, number] {
    const dist = Math.hypot(toX - fromX, toZ - fromZ);
    const steps = Math.max(1, Math.min(8, Math.ceil(dist / 0.38)));
    let cx = fromX;
    let cz = fromZ;
    const stepX = (toX - fromX) / steps;
    const stepZ = (toZ - fromZ) / steps;
    for (let s = 0; s < steps; s += 1) {
      [cx, cz] = this.pushOutOfObstacles(cx + stepX, cz + stepZ, r);
    }
    return [cx, cz];
  }

  private pushOutOfObstacles(x: number, z: number, r: number): [number, number] {
    let nx = Math.max(-ARENA_HALF + r, Math.min(ARENA_HALF - r, x));
    let nz = Math.max(-ARENA_HALF + r, Math.min(ARENA_HALF - r, z));
    if (this.gameMode === 'defense' && this.mode === 'combat') {
      const td = Math.hypot(nx, nz);
      const minTowerR = 2.05 + r;
      if (td < minTowerR) {
        if (td > 0.001) {
          nx = (nx / td) * minTowerR;
          nz = (nz / td) * minTowerR;
        } else {
          nz = minTowerR;
        }
      }
    }
    const lists = this.getActiveObstacleLists();
    for (let pass = 0; pass < 3; pass += 1) {
      let moved = false;
      for (const list of lists) {
        for (const ob of list) {
          const clampedX = Math.max(ob.x - ob.hx, Math.min(ob.x + ob.hx, nx));
          const clampedZ = Math.max(ob.z - ob.hz, Math.min(ob.z + ob.hz, nz));
          const dx = nx - clampedX;
          const dz = nz - clampedZ;
          const distSq = dx * dx + dz * dz;
          if (distSq < r * r) {
            moved = true;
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
      }
      if (!moved) break;
    }
    return [
      Math.max(-ARENA_HALF + r, Math.min(ARENA_HALF - r, nx)),
      Math.max(-ARENA_HALF + r, Math.min(ARENA_HALF - r, nz)),
    ];
  }

  /** Returns true if a projectile circle (x, z, r) overlaps any solid arena obstacle (buildings, cars, crates, etc.). */
  private hitsObstacle(x: number, z: number, r = 0.16): boolean {
    for (const list of this.getActiveObstacleLists()) {
      for (const ob of list) {
        if (Math.abs(x - ob.x) <= ob.hx + r && Math.abs(z - ob.z) <= ob.hz + r) {
          return true;
        }
      }
    }
    return false;
  }

  /** 2D slab-method raycast returning distance to the first solid obstacle along (ux, uz), clamped to maxDist. */
  private raycastObstacleDist(x0: number, z0: number, ux: number, uz: number, maxDist: number, ignoreProps = false): number {
    let best = maxDist;
    const invX = Math.abs(ux) > 1e-6 ? 1 / ux : Infinity;
    const invZ = Math.abs(uz) > 1e-6 ? 1 / uz : Infinity;
    for (const list of this.getActiveObstacleLists()) {
      for (const ob of list) {
        if (ignoreProps && ob.kind === 'prop') continue;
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
      life: kind === 'medkit' ? (value >= 34 ? 75 : 48) : undefined,
      mesh,
    });
  }

  /**
   * Balanced probability medkit drop controller:
   * - Decoupled from gold drops so elites (Brute/Bloater) have higher drop weight than trash mobs
   * - Enforces difficulty-scaled global cooldown + max 2 active medkits on ground so late-wave
   *   horde clearing never floods free heals or breaks game difficulty
   * - Applies gentle HP-aware weighting (less waste when healthy, slight clutch lift when injured)
   */
  private rollMedkitDrop(kind: ZombieKind): number {
    const medicMult = 1 + (this.meta.metaLevels.medic ?? 0) * 0.12;
    if (kind === 'boss') {
      const pct = this.difficulty === 'nightmare' ? 0.26 : this.difficulty === 'hard' ? 0.30 : 0.34;
      return Math.round(THREE.MathUtils.clamp(this.maxHp * pct * medicMult, 34, 110));
    }
    if (this.activeContracts.includes('no_medkit')) return 0;
    if (this.medkitDropCd > 0) return 0;

    let activeMedkits = 0;
    for (const pk of this.pickups) {
      if (pk.kind === 'medkit') activeMedkits += 1;
    }
    if (activeMedkits >= 2) return 0;

    const diffMult = this.difficulty === 'nightmare' ? 0.52 : this.difficulty === 'hard' ? 0.75 : 1.0;
    const baseChance =
      kind === 'brute'
        ? 0.065
        : kind === 'bloater'
          ? 0.042
          : 0.0085;

    // Evaluate lowest alive squadmate HP ratio so co-op & solo both get fair tension without flooding
    let lowestHpRatio = this.downed ? 0.45 : this.hp / Math.max(1, this.maxHp);
    for (const rp of this.remotePeers.values()) {
      if (!rp.downed) {
        lowestHpRatio = Math.min(lowestHpRatio, rp.hp / Math.max(1, rp.maxHp));
      }
    }
    const hpWeight = lowestHpRatio >= 0.85 ? 0.45 : lowestHpRatio < 0.45 ? 1.65 : 1.0;

    if (Math.random() >= baseChance * diffMult * hpWeight) return 0;

    this.medkitDropCd = this.difficulty === 'nightmare' ? 28 : this.difficulty === 'hard' ? 21 : 15;
    const healPct = this.difficulty === 'nightmare' ? 0.18 : this.difficulty === 'hard' ? 0.21 : 0.24;
    return Math.round(THREE.MathUtils.clamp(this.maxHp * healPct * medicMult, 20, 75));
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

  private explodeAt(
    x: number,
    z: number,
    radius: number,
    damage: number,
    colorHex: string,
    leaveFire = true,
    source: DamageSourceId = 'primary',
  ) {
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
          this.damageZombie(zmb, damage, false, Math.cos(ang) * 10, Math.sin(ang) * 10, this.coop?.selfId, true, true, source, true);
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
      this.callbacks.onCoopSend?.({ t: 'barrel_boom', id: br.id, kind: br.kind, x: br.x, z: br.z }, 'relay');
    }
    if (br.kind === 'emp') {
      // High-Voltage EMP Transformer: 8.5m electric storm stunning zombies & bypassing riot shields!
      this.vfx.spawnShockwave(br.x, br.z, 8.6, '#38BDF8', 0.48);
      this.vfx.spawnShockwave(br.x, br.z, 6.2, '#FACC15', 0.36);
      this.vfx.spawnBurst(br.x, 1.2, br.z, '#38BDF8', 24, 10, 1.15);
      this.addShake(0.5);
      playTeslaSound();
      const empDmg = 115 + this.wave * 24;
      for (const zmb of this.zombies) {
        if (zmb.hp <= 0) continue;
        if (Math.hypot(zmb.x - br.x, zmb.z - br.z) <= 8.6 + zmb.r) {
          zmb.slowTimer = Math.max(zmb.slowTimer, 3.0);
          zmb.brittleMult = Math.max(zmb.brittleMult, 1.35);
          this.vfx.spawnBeam(br.x, 1.15, br.z, zmb.x, 1.1, zmb.z, '#38BDF8', true, 0.24);
          this.damageZombie(zmb, empDmg, true, 0, 0, this.coop?.selfId, true, true, 'barrel', true);
        }
      }
      return;
    }
    if (br.kind === 'cryo') {
      // Industrial Cryo Tank: 7.2m freezing frost pool (-50% speed + 45% brittle)!
      this.vfx.spawnFrostPool(br.x, br.z, 7.2, 5.5);
      this.vfx.spawnShockwave(br.x, br.z, 7.6, '#7DD3FC', 0.48);
      this.vfx.spawnBurst(br.x, 1.1, br.z, '#BAE6FD', 24, 9.5, 1.15);
      this.addShake(0.45);
      playCryoShatter();
      const cryoDmg = 95 + this.wave * 20;
      for (const zmb of this.zombies) {
        if (zmb.hp <= 0) continue;
        if (Math.hypot(zmb.x - br.x, zmb.z - br.z) <= 7.2 + zmb.r) {
          zmb.slowTimer = Math.max(zmb.slowTimer, 5.0);
          zmb.brittleMult = Math.max(zmb.brittleMult, 1.45);
          this.damageZombie(zmb, cryoDmg, false, 0, 0, this.coop?.selfId, true, false, 'barrel', true);
        }
      }
      return;
    }
    this.explodeAt(br.x, br.z, 6.2, 145 + this.wave * 25, '#FB923C', true, 'barrel');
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
    this.vfx.spawnBurst(
      x,
      1.0,
      z,
      kind === 'bloater'
        ? '#84CC16'
        : kind === 'cryo_mage'
          ? '#38BDF8'
          : kind === 'phantom'
            ? '#E879F9'
            : kind === 'pyro_juggernaut'
              ? '#F97316'
              : '#DC2626',
      kind === 'boss' ? 30 : 10,
      8.8,
      1.15,
    );
    playZombieDeath(kind);
    if (kind === 'bloater') {
      const acidDps = Math.round(11 * DIFFICULTY_MAP[this.difficulty].dmgMult);
      this.vfx.spawnAcidPool(x, z, 2.65, 4.0, acidDps);
      playExplosionSound();
      if (!this.downed && Math.hypot(this.px - x, this.pz - z) < 3.4) {
        const blastDmg = Math.round(16 * DIFFICULTY_MAP[this.difficulty].dmgMult);
        this.applySelfDamage(blastDmg);
      }
    } else if (kind === 'cryo_mage') {
      const frostDps = Math.round(9 * DIFFICULTY_MAP[this.difficulty].dmgMult);
      this.vfx.spawnFrostPool(x, z, 2.8, 3.4, frostDps);
      playCryoShatter();
    } else if (kind === 'pyro_juggernaut') {
      this.vfx.spawnCinematicExplosion(x, z, 4.4, '#F97316');
      this.vfx.spawnFirePool(x, z, 2.8, 0, 3.4, Math.round(14 * DIFFICULTY_MAP[this.difficulty].dmgMult));
      this.addShake(0.45);
      playExplosionSound();
    } else if (kind === 'bomber') {
      // Volatile Bomber chain-explodes violently — damaging BOTH nearby zombies (tactical chain-clear!) & point-blank players!
      this.vfx.spawnCinematicExplosion(x, z, 5.4, '#F97316');
      this.vfx.spawnFirePool(x, z, 3.1, 32 + this.wave * 8, 2.8);
      this.addShake(0.55);
      playExplosionSound();
      if (this.isHostOrSolo()) {
        const chainDmg = 165 + this.wave * 34;
        for (const oz of this.zombies) {
          if (oz.hp <= 0) continue;
          const od = Math.hypot(oz.x - x, oz.z - z);
          if (od > 0.05 && od <= 5.4 + oz.r) {
            const ang = Math.atan2(oz.z - z, oz.x - x);
            this.damageZombie(oz, chainDmg, true, Math.cos(ang) * 14, Math.sin(ang) * 14, this.coop?.selfId, true, true, 'barrel', true);
          }
        }
      }
      if (!this.downed && Math.hypot(this.px - x, this.pz - z) < 3.8) {
        const blastDmg = Math.round(24 * DIFFICULTY_MAP[this.difficulty].dmgMult);
        this.applySelfDamage(blastDmg);
      }
    } else if (kind === 'boss') {
      this.addShake(0.75);
      this.triggerHitstop(0.045);
      playLevelUpFanfare();
      triggerHaptic([30, 40, 60], this.settings.hapticsEnabled);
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

  private spawnBossRushRound(round: number) {
    this.bossRushRound = round;
    const chIdx = Math.min(2, Math.max(0, round - 1));
    const chSpec = STAGE_CHAPTERS[chIdx];
    this.wave = round * 2 + 2;
    this.applyStageBiomeLighting(chIdx + 1);
    const bossCount = round >= 4 ? 2 : 1;
    this.bossBannerTitle = round >= 4 ? '双生终极领主' : chSpec.bossNameZh;
    this.bossBannerSub = round >= 4 ? 'BOSS RUSH FINAL · 4/4' : `BOSS RUSH · ROUND ${round}/4 · ${chSpec.nameZh}`;
    this.bossBannerTimer = 2.6;
    this.statusBanner = `⚔ Boss 车轮战 第 ${round}/4 战 · 【${this.bossBannerTitle}】降临！`;
    this.statusBannerTimer = 3.2;
    playBossSiren();
    for (let b = 0; b < bossCount; b += 1) {
      this.spawnZombie('boss', b * Math.PI + 0.4, 15.5);
      const spawned = this.zombies[this.zombies.length - 1];
      if (spawned && spawned.kind === 'boss') {
        applyBossChapterTheme(spawned.rig, chIdx + 1);
      }
    }
  }

  /** Elemental Reaction System: Melt (Fire+Ice), Superconduct (Ice+Lightning), Overload (Fire+Lightning)! */
  private applyElementToZombie(z: ActiveZombie, elem: 'fire' | 'ice' | 'lightning', baseDmg: number) {
    if (!this.isHostOrSolo() || z.dead || z.hp <= 0) return;
    if (elem === 'fire') {
      if (z.slowTimer > 0) {
        // MELT (Fire + Ice): 180% burst damage!
        z.slowTimer = 0;
        z.brittleMult = 1;
        const burst = Math.round(baseDmg * 1.8);
        this.vfx.spawnCinematicExplosion(z.x, z.z, 3.2, '#FB923C');
        this.vfx.spawnShockwave(z.x, z.z, 3.8, '#38BDF8', 0.34);
        playElementalReaction('melt');
        if (this.floatDmgs.length < 44) {
          this.floatDmgs.push({
            x: z.x,
            y: 2.8,
            z: z.z,
            text: `🔥 融化 ${burst}!`,
            color: '#FB923C',
            crit: true,
            life: 0.9,
            maxLife: 0.9,
          });
        }
        this.damageZombie(z, burst, true, 0, 0, this.coop?.selfId, false, true, 'starpower', true);
        return;
      }
      if (z.shockTimer > 0) {
        // OVERLOAD (Fire + Lightning): High-knockback magenta-orange blast!
        z.shockTimer = 0;
        const blast = Math.round(baseDmg * 1.45 + this.wave * 24);
        this.vfx.spawnCinematicExplosion(z.x, z.z, 4.4, '#E879F9');
        this.vfx.spawnShockwave(z.x, z.z, 4.8, '#F97316', 0.38);
        playElementalReaction('overload');
        this.addShake(0.32);
        if (this.floatDmgs.length < 44) {
          this.floatDmgs.push({
            x: z.x,
            y: 2.8,
            z: z.z,
            text: '💥 过载!',
            color: '#E879F9',
            crit: true,
            life: 0.9,
            maxLife: 0.9,
          });
        }
        for (const oz of this.zombies) {
          if (oz.hp <= 0) continue;
          const d = Math.hypot(oz.x - z.x, oz.z - z.z);
          if (d <= 4.4 + oz.r) {
            const ang = Math.atan2(oz.z - z.z, oz.x - z.x);
            this.damageZombie(oz, blast, false, Math.cos(ang) * 14, Math.sin(ang) * 14, this.coop?.selfId, false, true, 'starpower', true);
          }
        }
        return;
      }
    } else if (elem === 'lightning') {
      z.shockTimer = Math.max(z.shockTimer, 3.2);
      if (z.slowTimer > 0) {
        // SUPERCONDUCT (Ice + Lightning): 4.8m cyan shockwave + 3.5s +35% brittle!
        const scDmg = Math.round(baseDmg * 1.1 + this.wave * 20);
        this.vfx.spawnShockwave(z.x, z.z, 5.0, '#7DD3FC', 0.42);
        this.vfx.spawnBurst(z.x, 1.1, z.z, '#C084FC', 14, 8.5, 1.0);
        playElementalReaction('superconduct');
        if (this.floatDmgs.length < 44) {
          this.floatDmgs.push({
            x: z.x,
            y: 2.8,
            z: z.z,
            text: '❄⚡ 超导破甲!',
            color: '#7DD3FC',
            crit: true,
            life: 0.95,
            maxLife: 0.95,
          });
        }
        for (const oz of this.zombies) {
          if (oz.hp <= 0) continue;
          if (Math.hypot(oz.x - z.x, oz.z - z.z) <= 4.8 + oz.r) {
            oz.slowTimer = Math.max(oz.slowTimer, 3.5);
            oz.brittleMult = Math.max(oz.brittleMult, 1.35);
            this.damageZombie(oz, scDmg, false, 0, 0, this.coop?.selfId, false, false, 'starpower', true);
          }
        }
        return;
      }
      if (z.burnTimer > 0) {
        // OVERLOAD (Lightning + Fire)
        z.burnTimer = 0;
        const blast = Math.round(baseDmg * 1.45 + this.wave * 24);
        this.vfx.spawnCinematicExplosion(z.x, z.z, 4.4, '#E879F9');
        this.vfx.spawnShockwave(z.x, z.z, 4.8, '#F97316', 0.38);
        playElementalReaction('overload');
        this.addShake(0.32);
        if (this.floatDmgs.length < 44) {
          this.floatDmgs.push({
            x: z.x,
            y: 2.8,
            z: z.z,
            text: '💥 过载!',
            color: '#E879F9',
            crit: true,
            life: 0.9,
            maxLife: 0.9,
          });
        }
        for (const oz of this.zombies) {
          if (oz.hp <= 0) continue;
          const d = Math.hypot(oz.x - z.x, oz.z - z.z);
          if (d <= 4.4 + oz.r) {
            const ang = Math.atan2(oz.z - z.z, oz.x - z.x);
            this.damageZombie(oz, blast, false, Math.cos(ang) * 14, Math.sin(ang) * 14, this.coop?.selfId, false, true, 'starpower', true);
          }
        }
      }
    } else if (elem === 'ice') {
      if (z.burnTimer > 0) {
        // Reverse Melt (Ice on Burning)
        z.burnTimer = 0;
        const burst = Math.round(baseDmg * 1.65);
        this.vfx.spawnShockwave(z.x, z.z, 3.8, '#7DD3FC', 0.36);
        this.vfx.spawnBurst(z.x, 1.0, z.z, '#FB923C', 12, 7.5, 0.95);
        playElementalReaction('melt');
        if (this.floatDmgs.length < 44) {
          this.floatDmgs.push({
            x: z.x,
            y: 2.8,
            z: z.z,
            text: `❄🔥 融化 ${burst}!`,
            color: '#7DD3FC',
            crit: true,
            life: 0.9,
            maxLife: 0.9,
          });
        }
        this.damageZombie(z, burst, true, 0, 0, this.coop?.selfId, false, true, 'starpower', true);
      } else if (z.shockTimer > 0) {
        // Superconduct (Ice on Shocked)
        z.shockTimer = 0;
        this.vfx.spawnShockwave(z.x, z.z, 4.8, '#7DD3FC', 0.4);
        playElementalReaction('superconduct');
        for (const oz of this.zombies) {
          if (oz.hp > 0 && Math.hypot(oz.x - z.x, oz.z - z.z) <= 4.8 + oz.r) {
            oz.slowTimer = Math.max(oz.slowTimer, 3.5);
            oz.brittleMult = Math.max(oz.brittleMult, 1.35);
          }
        }
      }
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
    source: DamageSourceId = 'primary',
    bypassShield = false,
  ) {
    if (!this.isHostOrSolo()) {
      const est = Math.max(1, Math.round(rawDmg * (isCrit ? 2 : 1)));
      if (!attackerId || attackerId === this.coop?.selfId) this.recordDamage(source, est);
      this.queueClientHit(z, rawDmg, isCrit, kbX, kbZ, heavy);
      return;
    }
    // Prevent multi-hit / elemental-reaction double-kill on the same zombie in one frame,
    // which previously double-released its pooled 3D rig and aliased two live zombies onto one mesh!
    if (z.dead) return;

    // Riot Shielder Frontal Damage Reduction (75% block from frontal bullets unless pierced/AoE/beam/behind!)
    let shieldMult = 1;
    let blockedFront = false;
    if (z.kind === 'shielder' && !bypassShield) {
      const kbLen = Math.hypot(kbX, kbZ);
      if (kbLen > 0.2) {
        const fwdX = Math.sin(z.yaw);
        const fwdZ = Math.cos(z.yaw);
        const dot = (kbX / kbLen) * fwdX + (kbZ / kbLen) * fwdZ;
        if (dot < -0.22) {
          shieldMult = 0.25;
          blockedFront = true;
          this.vfx.spawnBurst(z.x + fwdX * 0.65, 1.1, z.z + fwdZ * 0.65, '#38BDF8', 5, 5.8, 0.72);
        }
      }
    }

    const activeSp = this.getActiveStarPower();
    const isElite =
      z.kind === 'boss' ||
      z.kind === 'brute' ||
      z.kind === 'shielder' ||
      z.kind === 'shaman' ||
      z.kind === 'sniper' ||
      z.kind === 'cryo_mage' ||
      z.kind === 'phantom' ||
      z.kind === 'pyro_juggernaut';
    const chipBonuses = computeEquippedChipBonuses(this.meta);
    const eliteBonus =
      (activeSp === 'agent_pierce' && isElite ? 1.15 : 1) *
      (chipBonuses.perks.includes('boss_slayer') && isElite ? 1.18 : 1);
    const bestiaryBonus =
      1 +
      getBestiaryMasteryInfo(
        z.kind,
        this.meta.bestiaryKills?.[z.kind] ?? 0,
        this.meta.bestiaryClaimedTier?.[z.kind] ?? 0,
      ).currentBonus;
    const brittle = z.slowTimer > 0 ? z.brittleMult : 1;
    const synList = computeActiveSynergies(this.skills, this.weapon, this.secondaryWeapon);
    const synTier = (id: 'fire' | 'ice' | 'lightning' | 'mech' | 'fury') => synList.find((s) => s.id === id)?.tier ?? 0;
    const weatherMult = this.weatherKind === 'storm' && (source === 'tesla' || source === 'orbital') ? 1.2 : 1;
    const mechMult =
      source === 'turret' || source === 'drone' || source === 'sawblade'
        ? synTier('mech') >= 3
          ? 1.45
          : synTier('mech') >= 1
            ? 1.22
            : 1
        : 1;
    const furyLowHpMult = synTier('fury') >= 2 && this.hp < this.maxHp * 0.5 ? 1.35 : 1;
    // Enemy Aegis Aura Elite nearby grants 30% damage reduction to non-aura allies!
    let aegisAuraDr = 1;
    if (z.affix !== 'shielder_aura') {
      for (const oz of this.zombies) {
        if (!oz.dead && oz.hp > 0 && oz.affix === 'shielder_aura' && Math.hypot(oz.x - z.x, oz.z - z.z) <= 6.5) {
          aegisAuraDr = 0.7;
          break;
        }
      }
    }
    const critMult =
      2 +
      (this.meta.metaLevels.crit_dmg ?? 0) * 0.14 +
      (this.skills.oc_crit ?? 0) * 0.22 +
      (synTier('lightning') >= 2 ? 0.3 : 0);
    const dmg = Math.max(
      1,
      Math.round(
        rawDmg *
          shieldMult *
          aegisAuraDr *
          eliteBonus *
          bestiaryBonus *
          brittle *
          weatherMult *
          mechMult *
          furyLowHpMult *
          (isCrit && !blockedFront ? critMult : 1),
      ),
    );
    z.hp -= dmg;
    z.hitFlash = 0.105;
    z.hitSquash = isCrit || heavy ? 1.0 : 0.75;

    // Boss Breakable Parts (Left Mortar Cannon & Right Sweeping Laser Cannon!)
    if (z.kind === 'boss' && !z.dead && z.hp > 0) {
      const rx = Math.cos(z.yaw);
      const rz = -Math.sin(z.yaw);
      const relSide = (this.px - z.x) * rx + (this.pz - z.z) * rz;
      if (!z.bossLeftBroken && z.bossLeftHp !== undefined && (relSide < 0.8 || bypassShield)) {
        z.bossLeftHp = Math.max(0, z.bossLeftHp - dmg * 0.78);
        if (z.bossLeftHp <= 0) {
          z.bossLeftBroken = true;
          if (z.rig.bossLeftPart) z.rig.bossLeftPart.visible = false;
          playPartBreakSound();
          this.addShake(0.65);
          this.vfx.spawnCinematicExplosion(z.x - rx * 1.4, z.z - rz * 1.4, 4.2, '#FACC15');
          this.spawnPickup('chest', z.x - rx * 1.6, z.z - rz * 1.6, 35);
          this.statusBanner = '💥 部位破坏！Boss 左肩迫击炮已摧毁 · 掉落战利宝箱！';
          this.statusBannerTimer = 3.2;
        }
      } else if (!z.bossRightBroken && z.bossRightHp !== undefined && (relSide >= -0.8 || bypassShield)) {
        z.bossRightHp = Math.max(0, z.bossRightHp - dmg * 0.78);
        if (z.bossRightHp <= 0) {
          z.bossRightBroken = true;
          if (z.rig.bossRightPart) z.rig.bossRightPart.visible = false;
          z.bossLaserPhase = 'none';
          this.bossLaserWarnGroup.visible = false;
          this.bossLaserBeamGroup.visible = false;
          this.bossLaserOrb.visible = false;
          playPartBreakSound();
          this.addShake(0.65);
          this.vfx.spawnCinematicExplosion(z.x + rx * 1.4, z.z + rz * 1.4, 4.2, '#38BDF8');
          this.spawnPickup('medkit', z.x + rx * 1.6, z.z + rz * 1.6, Math.round(this.maxHp * 0.3));
          this.statusBanner = '💥 部位破坏！Boss 右臂激光炮已瘫痪 · 掉落医疗补给！';
          this.statusBannerTimer = 3.2;
        }
      }
    }
    if (!attackerId || attackerId === this.coop?.selfId) {
      this.recordDamage(source, dmg);
      this.dpsSamples.push({ t: this.time, dmg });
      // Star Power: Cowboy Bounty Hunter crits charge Ultimate faster!
      if (isCrit && activeSp === 'cowboy_bounty' && this.ultBuffTimer <= 0 && this.ultCharge < 100) {
        this.ultCharge = Math.min(100, this.ultCharge + 1.25);
      }
    }

    // Realistic anti-stunlock knockback resistance scaling with difficulty!
    const diffKb = this.difficulty === 'nightmare' ? 0.42 : this.difficulty === 'hard' ? 0.65 : 0.92;
    const baseKb =
      z.kind === 'boss'
        ? 0.05
        : z.kind === 'brute' || z.kind === 'shielder' || z.kind === 'pyro_juggernaut'
          ? 0.16
          : z.kind === 'bloater' || z.kind === 'cryo_mage'
            ? 0.28
            : z.kind === 'runner' || z.kind === 'bomber' || z.kind === 'phantom'
              ? 0.36
              : 0.55;
    const kbMult = baseKb * diffKb;
    z.vx += kbX * kbMult;
    z.vz += kbZ * kbMult;

    if (blockedFront && localFeedback) {
      this.vfx.spawnBurst(z.x, 1.1, z.z, '#38BDF8', 5, 6.5, 0.85);
      if (this.settings.damageNumbers && this.floatDmgs.length < 44) {
        this.floatDmgs.push({
          x: z.x,
          y: 2.2,
          z: z.z,
          text: `🛡 ${dmg}`,
          color: '#7DD3FC',
          crit: false,
          life: 0.48,
          maxLife: 0.48,
        });
      }
    } else if (localFeedback) {
      this.showLocalHitFeedback(z, dmg, isCrit, kbX, kbZ, heavy);
    } else {
      this.vfx.spawnBurst(z.x, 1.0, z.z, z.kind === 'bloater' ? '#BEF264' : '#EF4444', 3, 5, 0.8);
    }

    if (z.hp <= 0) {
      z.dead = true;
      if (z.isGoblin) {
        // Golden Treasure Goblin burst: rains giant Gold coins + guaranteed Medkit!
        for (let g = 0; g < 6; g += 1) {
          const ga = (g / 6) * Math.PI * 2;
          this.spawnPickup('gold', z.x + Math.cos(ga) * 1.1, z.z + Math.sin(ga) * 1.1, 14);
        }
        this.spawnPickup('medkit', z.x, z.z, Math.round(this.maxHp * 0.28));
        this.vfx.spawnShockwave(z.x, z.z, 5.2, '#FACC15', 0.45);
        playPickupSound('chest');
      } else if (z.kind === 'boss') {
        this.runBossesKilled += 1;
        this.bossLaserWarnGroup.visible = false;
        this.bossLaserBeamGroup.visible = false;
        this.bossLaserOrb.visible = false;
        this.vfx.spawnCinematicExplosion(z.x, z.z, 6.8, '#EF4444');
        if (!this.coop) {
          this.slowMoTimer = Math.max(this.slowMoTimer, 0.36);
          this.bossKillCamTimer = 0.65;
        }
      }
      // Affixed Elite: Splitter splits into 2 fast runners on death!
      if (z.affix === 'splitter' && this.zombies.length < 210) {
        for (const sgn of [-1, 1]) {
          this.spawnZombie('runner', Math.atan2(z.z - this.pz, z.x - this.px) + sgn * 0.25, Math.max(2, Math.hypot(z.x - this.px, z.z - this.pz)));
        }
      }
      // Synergy 4pc Death Procs: Pyro Burn Spread / Cryo Shatter Blast / Fury Low-HP Lifesteal!
      if (synTier('fire') >= 2 && z.burnTimer > 0) {
        for (const oz of this.zombies) {
          if (!oz.dead && oz.hp > 0 && oz.id !== z.id && Math.hypot(oz.x - z.x, oz.z - z.z) <= 4.4) {
            oz.burnTimer = Math.max(oz.burnTimer, 2.4);
            oz.burnDps = Math.max(oz.burnDps, z.burnDps * 0.9);
          }
        }
      }
      if (synTier('ice') >= 2 && z.slowTimer > 0) {
        this.vfx.spawnShockwave(z.x, z.z, 4.0, '#7DD3FC', 0.32);
        for (const oz of this.zombies) {
          if (!oz.dead && oz.hp > 0 && oz.id !== z.id && Math.hypot(oz.x - z.x, oz.z - z.z) <= 4.0) {
            oz.slowTimer = Math.max(oz.slowTimer, 2.5);
            this.damageZombie(oz, 36 + this.wave * 10, false, 0, 0, this.coop?.selfId, false, false, 'cryo', true);
          }
        }
      }
      if (!attackerId || attackerId === this.coop?.selfId) {
        this.kills += 1;
        this.runBestiaryKills[z.kind] = (this.runBestiaryKills[z.kind] ?? 0) + 1;
        this.runWeaponKills[this.weapon] = (this.runWeaponKills[this.weapon] ?? 0) + 1;
        if (synTier('fury') >= 2 && !this.downed && this.hp < this.maxHp * 0.55 && this.kills % 6 === 0) {
          this.hp = Math.min(this.maxHp, this.hp + 5);
        }
        if (this.inRunRelics.has('vamp_fang') && !this.downed) {
          this.vampRelicKills += 1;
          if (this.vampRelicKills >= 18) {
            this.vampRelicKills = 0;
            this.hp = Math.min(this.maxHp, this.hp + 4);
            this.vfx.spawnBurst(this.px, 1.0, this.pz, '#EC4899', 5, 4, 0.7);
          }
        }
        // Dynamic Kill-Streak Combo Meter!
        this.comboCount += 1;
        this.comboTimer = this.comboMaxTimer;
        if (this.comboCount > this.bestCombo) this.bestCombo = this.comboCount;
        const milestones = [20, 50, 100, 200, 350];
        for (let mIdx = 0; mIdx < milestones.length; mIdx += 1) {
          const ms = milestones[mIdx];
          if (this.comboCount === ms && this.comboMilestoneReached < ms) {
            this.comboMilestoneReached = ms;
            const titles = ['🔥 20 连杀 · 火力全开！', '⚡ 50 连杀 · 势不可挡！', '💥 100 连杀 · 尸潮收割者！', '👑 200 连杀 · 末日战神！', '🌟 350 连杀 · 无双神话！'];
            this.statusBanner = titles[mIdx];
            this.statusBannerTimer = 2.4;
            playComboMilestoneSound(mIdx);
            break;
          }
        }

        // Star Power Kill Procs!
        this.starKillCounter += 1;
        if (activeSp === 'agent_missile' && this.starKillCounter % 12 === 0 && !this.downed) {
          for (let m = 0; m < 2; m += 1) {
            const ang = this.yaw + (m === 0 ? -0.4 : 0.4);
            const bMesh = this.acquireBulletMesh('#38BDF8', true);
            bMesh.position.set(this.px, 1.2, this.pz);
            this.bullets.push({
              x: this.px,
              z: this.pz,
              vx: Math.sin(ang) * 24,
              vz: Math.cos(ang) * 24,
              damage: 65 * (1 + this.wave * 0.24),
              crit: true,
              pierceLeft: 0,
              hitIds: new Set(),
              knockback: 8,
              splashRadius: 3.0,
              life: 1.4,
              heavy: true,
              isOrb: true,
              isHoming: true,
              mesh: bMesh,
            });
          }
          playWeaponShot('swarm_missile', 0.65);
        } else if (activeSp === 'marine_overdrive' && this.starKillCounter % 18 === 0 && !this.downed) {
          this.overdriveBuffTimer = 4.0;
          this.vfx.spawnShockwave(this.px, this.pz, 4.2, '#38BDF8', 0.34);
          this.floatDmgs.push({
            x: this.px,
            y: 2.5,
            z: this.pz,
            text: '⚡ 超频狂潮!',
            color: '#38BDF8',
            crit: true,
            life: 0.9,
            maxLife: 0.9,
          });
        }

        // Star Power: Hazmat Toxic Cascade — burning or chilled zombie erupts in toxic AoE on death!
        if (activeSp === 'hazmat_acid' && (z.burnTimer > 0 || z.slowTimer > 0)) {
          this.vfx.spawnShockwave(z.x, z.z, 3.9, '#84CC16', 0.34);
          this.vfx.spawnBurst(z.x, 0.9, z.z, '#A3E635', 10, 7.2, 0.9);
          for (const oz of this.zombies) {
            if (oz.hp <= 0 || oz.id === z.id) continue;
            if (Math.hypot(oz.x - z.x, oz.z - z.z) <= 3.9 + oz.r) {
              oz.burnTimer = Math.max(oz.burnTimer, 2.2);
              oz.burnDps = Math.max(oz.burnDps, 20 + this.wave * 6);
              this.damageZombie(oz, 42 + this.wave * 12, false, 0, 0, this.coop?.selfId, false, false, 'starpower', true);
            }
          }
        }

        const vampHeal = computeEquippedChipBonuses(this.meta).vampHeal;
        if (vampHeal > 0 && !this.downed) {
          this.vampKillCounter += 1;
          if (this.vampKillCounter >= 25) {
            this.vampKillCounter = 0;
            const bonusH = activeSp === 'hazmat_regen' ? Math.round(vampHeal * 1.4) : vampHeal;
            this.hp = Math.min(this.maxHp, this.hp + bonusH);
            this.vfx.spawnBurst(this.px, 1.0, this.pz, '#4ADE80', 6, 4.2, 0.8);
          }
        }
      }
      this.scene.remove(z.rig.root);
      releaseZombieRig3D(z.rig);
      this.spawnDeathEffects(z.kind, z.x, z.z);

      let dropKind: 'gold' | 'medkit' | 'magnet' | 'chest' | undefined;
      let dropVal = 0;
      const medkitVal = this.rollMedkitDrop(z.kind);

      if (z.isGoblin) {
        // Golden Treasure Goblin burst: rains giant Gold coins + guaranteed Medkit!
        for (let g = 0; g < 6; g += 1) {
          const ga = (g / 6) * Math.PI * 2;
          this.spawnPickup('gold', z.x + Math.cos(ga) * 1.1, z.z + Math.sin(ga) * 1.1, 14);
        }
        this.spawnPickup('medkit', z.x, z.z, Math.round(this.maxHp * 0.28));
        this.vfx.spawnShockwave(z.x, z.z, 5.2, '#FACC15', 0.45);
        playPickupSound('chest');
      } else if (z.kind === 'boss') {
        dropKind = 'chest';
        dropVal = activeSp === 'cowboy_bounty' ? 72 : 55;
        this.spawnPickup('chest', z.x, z.z, dropVal);
        if (medkitVal > 0) {
          this.spawnPickup('medkit', z.x + 1.4, z.z + 0.8, medkitVal);
        }
      } else {
        this.spawnPickup(z.xpValue >= 18 ? 'xpBig' : 'xp', z.x, z.z, z.xpValue);
        if (Math.random() < z.goldChance) {
          dropKind = 'gold';
          const baseDrop =
            z.kind === 'brute' || z.kind === 'shaman' || z.kind === 'sniper'
              ? 9
              : z.kind === 'bloater' || z.kind === 'shielder' || z.kind === 'bomber'
                ? 7
                : 3;
          dropVal = activeSp === 'cowboy_bounty' && isElite ? Math.round(baseDrop * 1.3) : baseDrop;
          this.spawnPickup('gold', z.x + 0.65, z.z - 0.3, dropVal);
        } else if (Math.random() < 0.012) {
          dropKind = 'magnet';
          dropVal = 1;
          this.spawnPickup('magnet', z.x + 0.4, z.z + 0.6, 1);
        }
        if (medkitVal > 0) {
          this.spawnPickup('medkit', z.x - 0.55, z.z + 0.65, medkitVal);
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
            medkitVal: medkitVal > 0 ? medkitVal : undefined,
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
    // In Defense Mode, 82% of zombies (and ALL Bosses) spawn in a ring around the Central Crystal Tower (0, 0)
    // so kiting far away NEVER prevents hordes from pressuring the Extraction Tower!
    const anchorToTower = this.gameMode === 'defense' && (forceKind === 'boss' || Math.random() < 0.82);
    const anchor = anchorToTower
      ? { x: 0, z: 0 }
      : alive.length > 0
        ? alive[Math.floor(Math.random() * alive.length)]
        : { x: this.px, z: this.pz };
    const angle = forceAngle ?? Math.random() * Math.PI * 2;
    const portraitEdgeBoost = Math.abs(Math.sin(angle)) * Math.min(1, this.portraitFactor) * 6.0;
    const dist =
      forceDist ??
      (anchorToTower ? 16.5 + Math.random() * 8.0 : 14.5 + portraitEdgeBoost + Math.random() * 5.5);
    const [x, z] = this.pushOutOfObstacles(anchor.x + Math.cos(angle) * dist, anchor.z + Math.sin(angle) * dist, 1.0);

    const diffSpec = DIFFICULTY_MAP[this.difficulty];
    const coopScale = this.coop ? 1 + this.remotePeers.size * 0.4 : 1;
    const wIdx = Math.max(0, this.wave - 1);
    const stageChapterSpec =
      this.gameMode === 'stage' ? STAGE_CHAPTERS[stageIndexToCoord(this.stageIndex).chapter - 1] : null;
    const stageHpMult = stageChapterSpec ? stageChapterSpec.hpMult : 1;
    const stageSpdMult = stageChapterSpec ? stageChapterSpec.speedMult : 1;
    const dailyHpMult = this.gameMode === 'daily' && this.dailySpec ? this.dailySpec.zombieHpMult : 1;
    const dailySpdMult = this.gameMode === 'daily' && this.dailySpec ? this.dailySpec.zombieSpeedMult : 1;
    const frenzyMult = this.activeContracts.includes('frenzy') ? 1.25 : 1;
    const waveScale = (1 + wIdx * 0.44 + wIdx * wIdx * 0.085) * diffSpec.hpMult * coopScale * stageHpMult * dailyHpMult;

    let kind: ZombieKind = forceKind ?? 'walker';
    if (!forceKind) {
      const r = Math.random();
      const stageChapter = this.gameMode === 'stage' ? stageIndexToCoord(this.stageIndex).chapter : 0;
      const eliteMult =
        (this.activeContracts.includes('elite_swarm') ? 1.75 : 1.0) *
        (this.gameMode === 'daily' && this.dailySpec ? this.dailySpec.eliteMult : 1.0);
      const allowBloater = this.wave >= 2 || this.difficulty !== 'normal' || this.activeContracts.includes('elite_swarm');
      const allowBrute = this.wave >= 2 || this.difficulty === 'nightmare' || this.activeContracts.includes('elite_swarm');
      const allowSpecials = this.wave >= 2 || (this.gameMode === 'stage' && this.stageIndex >= 2) || this.difficulty !== 'normal';
      const allowSupport = this.wave >= 3 || stageChapter >= 2 || this.difficulty === 'nightmare';
      const allowPhantom =
        stageChapter >= 2 ||
        (this.gameMode === 'endless' && this.wave >= 4) ||
        (this.difficulty !== 'normal' && this.wave >= 2);
      const allowCryo =
        stageChapter === 3 ||
        (this.gameMode === 'endless' && this.wave >= 5) ||
        (this.difficulty !== 'normal' && this.wave >= 3);
      const allowPyro =
        stageChapter === 2 ||
        (this.gameMode === 'endless' && this.wave >= 6) ||
        (this.difficulty === 'nightmare' && this.wave >= 4);
      const allowRunner = this.wave >= 2 || this.difficulty !== 'normal' || this.elapsedSec > 10;

      // Chapter-themed weighted roster + difficulty/wave gating!
      const cryoBias = stageChapter === 3 ? 0.11 : 0.055;
      const pyroBias = stageChapter === 2 ? 0.1 : 0.05;
      const phantomBias = stageChapter >= 2 ? 0.08 : 0.055;

      if (allowPyro && r < pyroBias * eliteMult) kind = 'pyro_juggernaut';
      else if (allowCryo && r < (pyroBias + cryoBias) * eliteMult) kind = 'cryo_mage';
      else if (allowPhantom && r < (pyroBias + cryoBias + phantomBias) * eliteMult) kind = 'phantom';
      else if (allowSpecials && r < 0.24 * eliteMult) kind = 'shielder';
      else if (allowSpecials && r < 0.3 * eliteMult) kind = 'bomber';
      else if (allowSupport && r < 0.35 * eliteMult) kind = 'shaman';
      else if (allowSupport && r < 0.4 * eliteMult) kind = 'sniper';
      else if (allowBloater && r < 0.51 * eliteMult) kind = 'bloater';
      else if (allowBrute && r < 0.6 * eliteMult) kind = 'brute';
      else if (allowRunner && r < (this.difficulty === 'nightmare' ? 0.84 : 0.72)) kind = 'runner';
      else kind = 'walker';
    }

    const cfgMap: Record<ZombieKind, { r: number; hp: number; speed: number; dmg: number; xp: number; gold: number }> = {
      walker: { r: 0.65, hp: 58, speed: 3.5, dmg: 14, xp: 9, gold: 0.08 },
      runner: { r: 0.56, hp: 44, speed: 6.1, dmg: 13, xp: 11, gold: 0.1 },
      brute: { r: 1.05, hp: 275, speed: 2.75, dmg: 24, xp: 28, gold: 0.28 },
      bloater: { r: 0.85, hp: 130, speed: 3.15, dmg: 20, xp: 20, gold: 0.18 },
      shielder: { r: 0.82, hp: 210, speed: 2.85, dmg: 18, xp: 22, gold: 0.22 },
      bomber: { r: 0.72, hp: 78, speed: 5.15, dmg: 26, xp: 20, gold: 0.2 },
      shaman: { r: 0.72, hp: 145, speed: 2.95, dmg: 15, xp: 26, gold: 0.26 },
      sniper: { r: 0.66, hp: 110, speed: 3.0, dmg: 28, xp: 24, gold: 0.24 },
      cryo_mage: { r: 0.72, hp: 155, speed: 2.9, dmg: 18, xp: 28, gold: 0.26 },
      phantom: { r: 0.62, hp: 115, speed: 5.4, dmg: 22, xp: 26, gold: 0.24 },
      pyro_juggernaut: { r: 1.08, hp: 360, speed: 2.55, dmg: 28, xp: 36, gold: 0.34 },
      boss: { r: 1.55, hp: 4200, speed: 3.9, dmg: 36, xp: 100, gold: 1 },
    };
    const cfg = cfgMap[kind];
    const useInstanced = (kind === 'walker' || kind === 'runner') && this.zombies.length >= 44 && !this.coop;
    const rig = acquireZombieRig3D(kind);
    rig.root.position.set(x, 0, z);
    if (useInstanced) {
      rig.root.visible = false;
    } else {
      if (kind === 'boss') {
        const ch = this.gameMode === 'stage' ? stageIndexToCoord(this.stageIndex).chapter : 0;
        applyBossChapterTheme(rig, ch);
      }
      this.scene.add(rig.root);
    }

    const isEliteKind =
      kind === 'brute' || kind === 'shielder' || kind === 'bloater' || kind === 'pyro_juggernaut' || kind === 'cryo_mage';
    let affix: EliteAffixId | undefined;
    if (isEliteKind && this.wave >= 3 && Math.random() < (this.difficulty === 'nightmare' ? 0.36 : 0.24)) {
      affix = ELITE_AFFIXES[Math.floor(Math.random() * ELITE_AFFIXES.length)];
      if (rig.affixRing) {
        rig.affixRing.visible = true;
        if (rig.affixRing.material instanceof THREE.MeshBasicMaterial) {
          rig.affixRing.material.color.set(ELITE_AFFIX_META[affix].color);
        }
      }
    }

    const maxHp = Math.round(cfg.hp * waveScale * (affix ? 1.32 : 1));
    const bossVariant = kind === 'boss' ? this.bossSpawnCount++ % BOSS_NAMES.length : 0;
    if (kind === 'boss' && !this.bossBannerTitle) {
      const ch = this.gameMode === 'stage' ? stageIndexToCoord(this.stageIndex).chapter : 0;
      this.bossBannerTitle = ch > 0 ? STAGE_CHAPTERS[ch - 1].bossNameZh : BOSS_NAMES[bossVariant % BOSS_NAMES.length];
      this.bossBannerSub = ch > 0 ? `第 ${ch} 章领主 · 左右武器可破坏` : '尸潮机甲领主 · 左右武器可破坏';
    }
    const bossPartHp = kind === 'boss' ? Math.round(maxHp * 0.34) : undefined;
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
      speed: (cfg.speed + Math.min(2.2, wIdx * 0.2)) * diffSpec.speedMult * stageSpdMult * dailySpdMult * frenzyMult,
      damage: Math.round(cfg.dmg * diffSpec.dmgMult * (1 + wIdx * 0.14)),
      xpValue: cfg.xp + (affix ? 18 : 0),
      goldChance: affix ? Math.min(1, cfg.gold + 0.35) : cfg.gold,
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
      shockTimer: 0,
      bossVariant,
      bossEnraged: false,
      bossSkillCd: 2.6,
      bossLaserPhase: 'none',
      bossLaserTimer: 0,
      bossLaserAngle: 0,
      bossLaserSweepDir: 1,
      bossSpiralLeft: 0,
      bossSpiralCd: 0,
      bossSlamTimer: 0,
      bossSlamMax: 0.95,
      affix,
      affixCd: 2.4,
      bossLeftHp: bossPartHp,
      bossLeftMaxHp: bossPartHp,
      bossRightHp: bossPartHp,
      bossRightMaxHp: bossPartHp,
      bossLeftBroken: false,
      bossRightBroken: false,
      useInstanced,
      rig,
    });
  }

  private stepSimulation(dt: number) {
    const diffSpec = DIFFICULTY_MAP[this.difficulty];
    if (this.isHostOrSolo()) {
      this.elapsedSec += dt;
      if (this.gameMode === 'endless') {
        this.wave = 1 + Math.floor(this.elapsedSec / 25);
      }
    }

    const outfitSpec = OUTFIT_MAP[this.outfit];
    const weaponSpec = WEAPON_MAP[this.weapon];
    const weaponLv = this.meta.weaponLevels?.[this.weapon] ?? 0;
    const chipBonuses = computeEquippedChipBonuses(this.meta);
    const sk = this.skills;

    if (this.swapBuffTimer > 0) this.swapBuffTimer = Math.max(0, this.swapBuffTimer - dt);
    if (this.defenseRepairCd > 0) this.defenseRepairCd = Math.max(0, this.defenseRepairCd - dt);
    if (this.bossKillCamTimer > 0) this.bossKillCamTimer = Math.max(0, this.bossKillCamTimer - dt);

    const activeSyns = computeActiveSynergies(this.skills, this.weapon, this.secondaryWeapon);
    const getSynTier = (id: 'fire' | 'ice' | 'lightning' | 'mech' | 'fury') =>
      activeSyns.find((s) => s.id === id)?.tier ?? 0;

    const dmgMult =
      (1 +
        (this.meta.metaLevels.attack ?? 0) * 0.08 +
        (outfitSpec.bonus.damage ?? 0) +
        chipBonuses.damagePct +
        (sk.damage ?? 0) * 0.24 +
        (sk.oc_rof ?? 0) * 0.08 +
        (sk.oc_area ?? 0) * 0.15 +
        (getSynTier('fury') >= 3 ? 0.3 : getSynTier('fury') >= 1 ? 0.15 : 0) +
        this.shrineDmgBonus) *
      (1 + weaponLv * 0.12) *
      (this.synergyBuffTimer > 0 ? 1.25 : 1) *
      (this.swapBuffTimer > 0 ? 1.22 : 1) *
      (this.gameMode === 'daily' && this.dailySpec ? this.dailySpec.playerDmgMult : 1);
    const activeSp = this.getActiveStarPower();
    const comboBonus = this.comboCount >= 200 ? 0.2 : this.comboCount >= 100 ? 0.15 : this.comboCount >= 50 ? 0.1 : this.comboCount >= 20 ? 0.05 : 0;
    const speedMult =
      (1 +
        (this.meta.metaLevels.agility ?? 0) * 0.045 +
        (outfitSpec.bonus.speed ?? 0) +
        (sk.boots ?? 0) * 0.14 +
        (getSynTier('fury') >= 1 ? 0.08 : 0) +
        (weaponSpec.moveSpeedBonus ?? 0) +
        (this.overdriveBuffTimer > 0 ? 0.15 : 0) +
        (this.bioSpeedTimer > 0 ? 0.25 : 0));
    const critChance = Math.min(
      0.95,
      0.08 +
        (this.meta.metaLevels.crit_dmg ?? 0) * 0.015 +
        (outfitSpec.bonus.crit ?? 0) +
        chipBonuses.critPct +
        (sk.crit ?? 0) * 0.12 +
        (sk.oc_crit ?? 0) * 0.05 +
        (getSynTier('lightning') >= 1 ? 0.1 : 0) +
        (this.swapBuffTimer > 0 ? 0.3 : 0) +
        (weaponSpec.id === 'dual_smg' && weaponLv >= 3 ? 0.14 : 0) +
        comboBonus,
    );
    const ultChargeMult = 1 + (this.meta.metaLevels.ult_charge ?? 0) * 0.11 + chipBonuses.ultPct + (sk.oc_cd ?? 0) * 0.12;
    const gadgetCdMult = Math.max(
      0.32,
      1 -
        (this.meta.metaLevels.gadget_cd ?? 0) * 0.04 -
        chipBonuses.gadgetCdrPct -
        (sk.oc_cd ?? 0) * 0.06 -
        (getSynTier('mech') >= 3 ? 0.25 : getSynTier('mech') >= 2 ? 0.14 : 0) -
        (getSynTier('ice') >= 3 ? 0.15 : 0),
    );
    if (this.synergyBuffTimer > 0) this.synergyBuffTimer = Math.max(0, this.synergyBuffTimer - dt);
    if (this.bossSkillCalloutTimer > 0) this.bossSkillCalloutTimer = Math.max(0, this.bossSkillCalloutTimer - dt);
    for (let i = this.hitArcs.length - 1; i >= 0; i -= 1) {
      this.hitArcs[i].life -= dt;
      if (this.hitArcs[i].life <= 0) this.hitArcs.splice(i, 1);
    }

    // Legendary Chip Perk: Storm Relay (auto lightning bolt every 10s applying Shock!)
    if (!this.downed && chipBonuses.perks.includes('auto_bolt') && this.zombies.length > 0) {
      this.autoBoltCd -= dt;
      if (this.autoBoltCd <= 0) {
        this.autoBoltCd = 10.0;
        const target = this.zombies
          .filter((z) => z.hp > 0 && Math.hypot(z.x - this.px, z.z - this.pz) < 20)
          .sort((a, b) => b.hp - a.hp)[0];
        if (target) {
          this.vfx.spawnSkyBeam(target.x, target.z, 2.2, '#C084FC', 0.45);
          this.vfx.spawnBeam(this.px, 1.5, this.pz, target.x, 1.2, target.z, '#C084FC', true, 0.25);
          playTeslaSound();
          const boltDmg = (95 + this.wave * 24) * dmgMult;
          this.applyElementToZombie(target, 'lightning', boltDmg);
          this.damageZombie(target, boltDmg, true, 0, 0, this.coop?.selfId, true, true, 'tesla', true);
        }
      }
    }
    const pickupRadius =
      4.2 * (1 + (this.meta.metaLevels.greed ?? 0) * 0.15 + (outfitSpec.bonus.pickup ?? 0) + (sk.magnet ?? 0) * 0.45);
    const goldMult =
      (1 + (this.meta.metaLevels.greed ?? 0) * 0.08 + comboBonus) *
      (this.bloodMoonTimer > 0 ? 2.0 : 1.0) *
      (this.blackoutTimer > 0 ? 2.5 : 1.0) *
      diffSpec.goldMult *
      computeContractGoldMult(this.activeContracts);

    // Dynamic Weather Evolution (Endless & Defense: 75s Clear -> 135s Thunderstorm -> 135s Blood Moon -> 135s Dawn -> 135s Clear!)
    if (this.gameMode === 'endless' || this.gameMode === 'defense') {
      const cycle = this.elapsedSec < 75 ? 0 : (Math.floor((this.elapsedSec - 75) / 135) + 1) % 4;
      const nextW: 'clear' | 'storm' | 'blood_moon' | 'dawn' =
        this.bloodMoonTimer > 0 ? 'blood_moon' : cycle === 1 ? 'storm' : cycle === 2 ? 'blood_moon' : cycle === 3 ? 'dawn' : 'clear';
      if (nextW !== this.weatherKind) {
        this.weatherKind = nextW;
        if (nextW === 'storm') {
          this.statusBanner = '⛈ 动态天气【暴雨雷鸣】：闪电频繁劈落 · 雷系技能伤害 +20%！';
          this.statusBannerTimer = 3.2;
          playThunderCrack();
        } else if (nextW === 'dawn') {
          this.statusBanner = '🌅 动态天气【黎明破晓】：晨光照亮废土！';
          this.statusBannerTimer = 2.6;
        }
      }
    }
    this.rainPoints.visible = this.weatherKind === 'storm' && this.mode === 'combat';
    if (this.rainPoints.visible) {
      this.rainPoints.position.set(this.camX, 0, this.camZ);
      const posAttr = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i += 1) {
        let ry = posAttr.getY(i) - dt * 26;
        if (ry < 0) ry = 18;
        posAttr.setY(i, ry);
      }
      posAttr.needsUpdate = true;
      this.lightningCd -= dt;
      if (this.lightningCd <= 0) {
        this.lightningCd = 5.5 + Math.random() * 5.5;
        this.lightningFlash = 1.0;
        playThunderCrack();
      }
    }
    if (this.lightningFlash > 0) this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);

    // Dynamic Mid-Run Events (Blackout Flashlight Night OR Timed Bomb Defusal!)
    if ((this.gameMode === 'endless' || this.gameMode === 'defense') && this.isHostOrSolo()) {
      if (this.elapsedSec >= this.nextMidEventAt && this.blackoutTimer <= 0 && !this.bombEvent.active) {
        this.nextMidEventAt = this.elapsedSec + 68;
        if (Math.random() < 0.5) {
          this.blackoutTimer = 20;
          playBlackoutPowerDown();
          this.statusBanner = '🌑 危机事件【断电夜战 20s】：手电光束开启 · 全场金币 ×2.5！';
          this.statusBannerTimer = 3.8;
        } else {
          const ang = Math.random() * Math.PI * 2;
          const [bx, bz] = this.pushOutOfObstacles(this.px + Math.cos(ang) * 14, this.pz + Math.sin(ang) * 14, 1.8);
          this.bombEvent = { active: true, x: bx, z: bz, timer: 20, progress: 0 };
          this.bombBeacon.position.set(bx, 0, bz);
          this.bombBeacon.visible = true;
          playBossSiren();
          this.statusBanner = '💣 危机事件【限时拆弹 20s】：冲进红圈拆除核弹赢取遗物 + 220G！';
          this.statusBannerTimer = 3.8;
        }
      }
    }

    if (this.blackoutTimer > 0) {
      this.blackoutTimer = Math.max(0, this.blackoutTimer - dt);
      this.hemiLight.intensity = 0.22 + this.lightningFlash * 1.4;
      this.keyLight.intensity = 0.24 + this.lightningFlash * 2.2;
      const fx = Math.sin(this.yaw);
      const fz = Math.cos(this.yaw);
      this.flashlight.intensity = 46;
      this.flashlight.position.set(this.px - fx * 0.35, 2.75, this.pz - fz * 0.35);
      this.flashlightTarget.position.set(this.px + fx * 16, 0.2, this.pz + fz * 16);
      this.flashlightFill.intensity = 7;
      this.flashlightFill.position.set(this.px, 2.6, this.pz);
    } else {
      this.flashlight.intensity = 0;
      this.flashlightFill.intensity = 0;
      const baseKey = this.settings.lightingMood === 'day' ? 2.45 : this.settings.lightingMood === 'dusk' ? 1.85 : 1.45;
      const baseHemi = this.settings.lightingMood === 'day' ? 1.45 : this.settings.lightingMood === 'dusk' ? 1.05 : 0.95;
      this.keyLight.intensity = baseKey + this.lightningFlash * 2.0 + (this.weatherKind === 'dawn' ? 0.35 : 0);
      this.hemiLight.intensity = baseHemi + this.lightningFlash * 1.1;
    }

    if (this.bombEvent.active) {
      this.bombEvent.timer -= dt;
      this.bombBeacon.rotation.y += dt * 3.2;
      if (!this.downed && Math.hypot(this.px - this.bombEvent.x, this.pz - this.bombEvent.z) <= 3.1) {
        this.bombEvent.progress += dt;
        if (this.bombEvent.progress >= 2.4) {
          this.bombEvent.active = false;
          this.bombBeacon.visible = false;
          this.goldEarned += 220;
          const relicPool: InRunRelicId[] = ['flame_dash', 'full_hp_rof', 'devil_pact', 'vamp_fang'].filter(
            (r) => !this.inRunRelics.has(r as InRunRelicId),
          ) as InRunRelicId[];
          const pickedRelic = relicPool.length > 0 ? relicPool[Math.floor(Math.random() * relicPool.length)] : null;
          if (pickedRelic) {
            this.inRunRelics.add(pickedRelic);
            if (pickedRelic === 'devil_pact') {
              this.maxHp = Math.max(40, Math.round(this.maxHp * 0.8));
              this.hp = Math.min(this.hp, this.maxHp);
              this.shrineDmgBonus += 0.35;
            }
          }
          this.vfx.spawnShockwave(this.bombEvent.x, this.bombEvent.z, 7.0, '#4ADE80', 0.45);
          playLevelUpFanfare();
          this.statusBanner = pickedRelic
            ? `✅ 拆弹成功！+220G & 获得局内遗物【${IN_RUN_RELIC_MAP[pickedRelic].nameZh}】！`
            : '✅ 拆弹成功！获得战利赏金 +220G！';
          this.statusBannerTimer = 3.5;
        }
      }
      if (this.bombEvent.active && this.bombEvent.timer <= 0) {
        this.bombEvent.active = false;
        this.bombBeacon.visible = false;
        this.vfx.spawnCinematicExplosion(this.bombEvent.x, this.bombEvent.z, 8.0, '#EF4444');
        this.addShake(0.75);
        playExplosionSound();
        if (!this.downed && Math.hypot(this.px - this.bombEvent.x, this.pz - this.bombEvent.z) < 9.5) {
          this.applySelfDamage(Math.round(this.maxHp * 0.32), this.bombEvent.x, this.bombEvent.z);
        }
      }
    }

    // Interactive Arena Traps (Electric Grid / Harbor Gantry Crane Drop / Auto Heavy Turret Bunker!)
    for (const tr of this.arena.traps) {
      tr.beacon.rotation.y += dt * 2.5;
      if (tr.cd > 0) tr.cd = Math.max(0, tr.cd - dt);
      if (tr.activeTimer > 0) {
        tr.activeTimer = Math.max(0, tr.activeTimer - dt);
        if (tr.kind === 'electric_grid' && Math.random() < dt * 8) {
          this.vfx.spawnShockwave(tr.targetX, tr.targetZ, tr.radius, '#38BDF8', 0.25);
          for (const z of this.zombies) {
            if (!z.dead && z.hp > 0 && Math.hypot(z.x - tr.targetX, z.z - tr.targetZ) <= tr.radius) {
              this.applyElementToZombie(z, 'lightning', 55 + this.wave * 18);
              this.damageZombie(z, 48 + this.wave * 16, false, 0, 0, this.coop?.selfId, false, false, 'barrel', true);
            }
          }
        }
      }
      tr.ring.visible = tr.cd <= 0 || tr.activeTimer > 0;
      if (!this.downed && tr.cd <= 0 && Math.hypot(this.px - tr.x, this.pz - tr.z) <= 2.4) {
        tr.cd = tr.maxCd;
        if (tr.kind === 'electric_grid') {
          tr.activeTimer = 7.5;
          playElectricGridSound();
          this.vfx.spawnShockwave(tr.targetX, tr.targetZ, tr.radius, '#38BDF8', 0.45);
          this.statusBanner = '⚡ 高压电网已通电 7.5 秒 · 持续电击范围内尸潮！';
          this.statusBannerTimer = 2.6;
        } else if (tr.kind === 'crane_drop') {
          this.vfx.spawnCinematicExplosion(tr.targetX, tr.targetZ, tr.radius, '#F97316');
          this.vfx.spawnShockwave(tr.targetX, tr.targetZ, tr.radius * 1.1, '#FACC15', 0.48);
          playExplosionSound();
          this.addShake(0.8);
          for (const z of this.zombies) {
            if (!z.dead && z.hp > 0 && Math.hypot(z.x - tr.targetX, z.z - tr.targetZ) <= tr.radius + z.r) {
              this.damageZombie(z, 420 + this.wave * 85, true, 0, 0, this.coop?.selfId, true, true, 'barrel', true);
            }
          }
          this.statusBanner = '⚓ 龙门吊车集装箱砸落清屏！';
          this.statusBannerTimer = 2.6;
        } else if (tr.kind === 'turret_bunker') {
          tr.activeTimer = 8.0;
          const rig = this.turretPool.pop() ?? buildTurret3D();
          rig.root.position.set(tr.x, 0, tr.z);
          rig.root.scale.setScalar(1.3);
          rig.root.visible = true;
          if (!rig.root.parent) this.scene.add(rig.root);
          this.turrets.push({ x: tr.x, z: tr.z, life: 14, fireCd: 0.12, yaw: 0, rig });
          playSupplyOpen();
          this.statusBanner = '🔫 掩体重机枪阵地已启动 14 秒！';
          this.statusBannerTimer = 2.6;
        }
      }
    }

    // Subway Map Passing 3D Train Hazard (warns 2.4s with flashing signals, then crushes zombies AND damages players on track!)
    if (this.arena.subwayTrain && this.mode === 'combat') {
      const trn = this.arena.subwayTrain;
      const setSignals = (hex: string) => {
        if (!trn.signalLights) return;
        for (const m of trn.signalLights) m.color.set(hex);
      };
      if (trn.active) {
        setSignals('#EF4444');
        trn.x += trn.dir * 54 * dt;
        trn.group.position.set(trn.x, 0, trn.trackZ);
        for (const z of this.zombies) {
          if (!z.dead && z.hp > 0 && Math.abs(z.z - trn.trackZ) < 2.65 && Math.abs(z.x - trn.x) < 19.2) {
            this.damageZombie(z, 9999, true, trn.dir * 26, 0, this.coop?.selfId, true, true, 'barrel', true);
          }
        }
        // Train collision damage + heavy sideways knockback to players caught on the tracks!
        if (!this.downed && this.trainHitCd <= 0 && Math.abs(this.pz - trn.trackZ) < 2.35 && Math.abs(this.px - trn.x) < 19.2) {
          this.trainHitCd = 1.05;
          const trainDmg = Math.max(95, Math.round(this.maxHp * 0.82));
          this.applySelfDamage(trainDmg, trn.x, trn.trackZ, { isHeavyHazard: true });
          const pushSign = this.pz >= trn.trackZ ? 1 : -1;
          const [knx, knz] = this.pushOutOfObstacles(this.px + trn.dir * 2.8, trn.trackZ + pushSign * 3.8, 0.7);
          this.px = knx;
          this.pz = knz;
          this.vfx.spawnBurst(this.px, 1.2, this.pz, '#FACC15', 22, 11.5, 1.25);
          this.vfx.spawnShockwave(this.px, this.pz, 4.8, '#EF4444', 0.38);
          this.addShake(0.95);
          playExplosionSound();
          this.floatDmgs.push({
            x: this.px,
            y: 2.5,
            z: this.pz,
            text: `🚆 列车撞击 -${trainDmg}!`,
            color: '#EF4444',
            crit: true,
            scale: 1.32,
            life: 1.05,
            maxLife: 1.05,
          });
        }
        if (Math.abs(trn.x) > ARENA_HALF + 32) {
          trn.active = false;
          trn.group.visible = false;
          trn.cd = 15.5;
          setSignals('#22C55E');
        }
      } else if (trn.warnTimer > 0) {
        trn.warnTimer -= dt;
        const flashOn = Math.sin(this.time * 24) > 0;
        trn.warnStrip.visible = flashOn;
        setSignals(flashOn ? '#EF4444' : '#7F1D1D');
        if (trn.warnTimer <= 0) {
          trn.warnStrip.visible = false;
          trn.active = true;
          trn.x = trn.dir > 0 ? -ARENA_HALF - 26 : ARENA_HALF + 26;
          trn.group.position.set(trn.x, 0, trn.trackZ);
          trn.group.visible = true;
          this.addShake(0.45);
        }
      } else {
        setSignals('#22C55E');
        trn.cd -= dt;
        if (trn.cd <= 0) {
          trn.trackZ = Math.random() < 0.5 ? -12 : 12;
          trn.dir = Math.random() < 0.5 ? 1 : -1;
          trn.warnStrip.position.z = trn.trackZ;
          trn.warnTimer = 2.4;
          playTrainHorn();
          this.statusBanner = `🚇 警告：地铁列车 2.4 秒后通过 ${trn.trackZ < 0 ? '北轨' : '南轨'} · 立即撤离铁轨！`;
          this.statusBannerTimer = 2.8;
        }
      }
    }

    // Buildings & containers remain 100% solid (no transparency/fading). Track occlusion only for subtle 2D player outline behind tall walls.
    let playerBehindOccluder = false;
    for (const oc of this.arena.buildingOccluders) {
      const zReach = oc.h * 1.55 + 5.0;
      const occluded =
        Math.abs(this.px - oc.x) < oc.hx + 4.2 &&
        this.pz < oc.z + oc.hz + 1.0 &&
        this.pz > oc.z - oc.hz - zReach;
      if (occluded) playerBehindOccluder = true;
      if (oc.faded) {
        oc.faded = false;
        for (const m of oc.materials) {
          m.transparent = false;
          m.opacity = 1.0;
          m.depthWrite = true;
          m.needsUpdate = true;
        }
      }
    }
    this.playerOccluded = playerBehindOccluder;
    if (this.bloodMoonTimer > 0) this.bloodMoonTimer = Math.max(0, this.bloodMoonTimer - dt);
    for (let i = this.clientSniperLines.length - 1; i >= 0; i -= 1) {
      this.clientSniperLines[i].life -= dt;
      if (this.clientSniperLines[i].life <= 0) this.clientSniperLines.splice(i, 1);
    }

    // Tick Combo, Perfect Dodge buff, Star Power buffs, Low-HP Heartbeat & Pin bubbles
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
        this.comboMilestoneReached = 0;
      }
    }
    if (this.perfectDodgeBuffTimer > 0) this.perfectDodgeBuffTimer = Math.max(0, this.perfectDodgeBuffTimer - dt);
    if (this.overdriveBuffTimer > 0) this.overdriveBuffTimer = Math.max(0, this.overdriveBuffTimer - dt);
    if (this.bioSpeedTimer > 0) this.bioSpeedTimer = Math.max(0, this.bioSpeedTimer - dt);
    if (this.manualAimIdleTimer > 0) {
      this.manualAimIdleTimer = Math.max(0, this.manualAimIdleTimer - dt);
      if (this.manualAimIdleTimer <= 0) this.manualAimActive = false;
    }
    if (!this.downed && this.hp / Math.max(1, this.maxHp) < 0.28) {
      this.heartbeatCd -= dt;
      if (this.heartbeatCd <= 0) {
        this.heartbeatCd = 0.92;
        playHeartbeatSound();
      }
    }
    for (let i = this.pinBubbles.length - 1; i >= 0; i -= 1) {
      this.pinBubbles[i].life -= dt;
      if (this.pinBubbles[i].peerId === 'self') {
        this.pinBubbles[i].x = this.px;
        this.pinBubbles[i].z = this.pz;
      } else if (this.pinBubbles[i].peerId !== 'lobby') {
        const rp = this.remotePeers.get(this.pinBubbles[i].peerId);
        if (rp) {
          this.pinBubbles[i].x = rp.x;
          this.pinBubbles[i].z = rp.z;
        }
      }
      if (this.pinBubbles[i].life <= 0) this.pinBubbles.splice(i, 1);
    }

    // Tick per-item Field Black Market cooldowns
    for (const k of Object.keys(this.blackMarketCds) as BlackMarketItemId[]) {
      const rem = this.blackMarketCds[k] ?? 0;
      if (rem > 0) this.blackMarketCds[k] = Math.max(0, rem - dt);
    }

    // Animate Stage Mode 3D Biome Scenery Elements (rotating holo rings, floating lava embers, frost runes!)
    if (this.gameMode === 'stage') {
      for (let i = 0; i < this.stageBiomes.animatedParts.length; i += 1) {
        const part = this.stageBiomes.animatedParts[i];
        part.rotation.z += dt * (i % 2 === 0 ? 1.1 : -1.1);
        part.rotation.y += dt * 0.9;
      }
    }

    // 1. Player Movement & Active Tactical Dash (disabled while downed in co-op)
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.playerChillTimer = Math.max(0, this.playerChillTimer - dt);
    this.playerAcidTimer = Math.max(0, this.playerAcidTimer - dt);
    this.playerHazardTick = Math.max(0, this.playerHazardTick - dt);

    // Check enemy ground hazards (bubbling green Acid Pools, Cryo Spike Zones, Magma Fire Pools)
    let hazardSlowMult = this.playerChillTimer > 0 ? 0.74 : 1;
    if (!this.downed && this.dashTimer <= 0) {
      let hazardHitDmg = 0;
      let hazardTint = '';
      for (const ac of this.vfx.acidPools) {
        if (ac.enemyDps > 0 && Math.hypot(this.px - ac.x, this.pz - ac.z) <= ac.r + 0.35) {
          hazardSlowMult = Math.min(hazardSlowMult, 0.84);
          this.playerAcidTimer = Math.max(this.playerAcidTimer, 0.75);
          hazardHitDmg = Math.max(hazardHitDmg, Math.round(ac.enemyDps * 0.48));
          hazardTint = '#84CC16';
        }
      }
      for (const fr of this.vfx.frostPools) {
        if ((fr.enemyDps ?? 0) > 0 && Math.hypot(this.px - fr.x, this.pz - fr.z) <= fr.r + 0.35) {
          hazardSlowMult = Math.min(hazardSlowMult, 0.72);
          this.playerChillTimer = Math.max(this.playerChillTimer, 0.65);
          hazardHitDmg = Math.max(hazardHitDmg, Math.round((fr.enemyDps ?? 0) * 0.45));
          hazardTint = '#38BDF8';
        }
      }
      for (const fp of this.vfx.firePools) {
        if ((fp.enemyDps ?? 0) > 0 && Math.hypot(this.px - fp.x, this.pz - fp.z) <= fp.r + 0.35) {
          hazardHitDmg = Math.max(hazardHitDmg, Math.round((fp.enemyDps ?? 0) * 0.5));
          hazardTint = '#F97316';
        }
      }
      if (hazardHitDmg > 0 && this.playerHazardTick <= 0) {
        this.playerHazardTick = 0.5;
        if (hazardTint === '#84CC16') playAcidSizzle();
        this.vfx.spawnBurst(this.px, 0.55, this.pz, hazardTint, 4, 3.8, 0.72);
        this.applySelfDamage(hazardHitDmg);
      }
    }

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
      // Ultimate Passive Time Weight (40%): scales with Fusion Reactor upgrade & Tactical Chips!
      this.ultCharge = Math.min(100, this.ultCharge + dt * 1.42 * ultChargeMult);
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
      // Gamepad API Support (Left stick move, Right stick manual aim, A/RT dash, Y/LB ult, Start pause)
      if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
        const pads = navigator.getGamepads();
        const gp = pads ? Array.from(pads).find((p) => p && p.connected) : null;
        if (gp) {
          const lx = gp.axes[0] ?? 0;
          const ly = gp.axes[1] ?? 0;
          if (Math.hypot(lx, ly) > 0.18) {
            mx += lx;
            mz += ly;
          }
          const rx = gp.axes[2] ?? 0;
          const ry = gp.axes[3] ?? 0;
          if (Math.hypot(rx, ry) > 0.25) {
            this.manualAimWorldX = this.px + rx * 10;
            this.manualAimWorldZ = this.pz + ry * 10;
            this.manualAimActive = true;
            this.manualAimIdleTimer = 1.6;
          }
          const dashPressed = Boolean(gp.buttons[0]?.pressed || gp.buttons[7]?.pressed);
          if (dashPressed && !this.gpPrevDash) this.triggerDash();
          this.gpPrevDash = dashPressed;
          const ultPressed = Boolean(gp.buttons[3]?.pressed || gp.buttons[4]?.pressed);
          if (ultPressed && !this.gpPrevUlt) this.triggerUltimate();
          this.gpPrevUlt = ultPressed;
          const pausePressed = Boolean(gp.buttons[9]?.pressed);
          if (pausePressed && !this.gpPrevPause) this.setPaused(!this.paused);
          this.gpPrevPause = pausePressed;
        }
      }
    }
    const mLen = Math.hypot(mx, mz);
    if (this.dashTimer > 0 && !this.downed) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      const [nx, nz] = this.moveWithObstacles(this.px, this.pz, this.px + this.dashDirX * 27 * dt, this.pz + this.dashDirZ * 27 * dt, 0.65);
      this.px = nx;
      this.pz = nz;
      this.walkPhase += dt * 22;
      this.moving = true;
      this.standStillTimer = 0;
      this.dashGhostTick -= dt;
      if (this.dashGhostTick <= 0) {
        this.dashGhostTick = 0.052;
        this.vfx.spawnDashGhost(this.px, this.pz, this.yaw, this.perfectDodgeBuffTimer > 0 ? '#FACC15' : '#38BDF8', 0.28);
        if (this.inRunRelics.has('flame_dash')) {
          this.vfx.spawnFirePool(this.px, this.pz, 2.2, 34 * dmgMult, 2.8);
        }
      }
      // Star Power: Ninja Shadow Draw — dashing through zombies cleaves them with heavy neon slash AoE!
      if (activeSp === 'ninja_slash') {
        for (const z of this.zombies) {
          if (z.hp <= 0 || z.hitFlash > 0) continue;
          if (Math.hypot(z.x - this.px, z.z - this.pz) <= z.r + 2.5) {
            this.vfx.spawnBurst(z.x, 1.1, z.z, '#EC4899', 6, 8, 0.9);
            playSawCleave();
            this.damageZombie(z, 95 * dmgMult, true, this.dashDirX * 10, this.dashDirZ * 10, this.coop?.selfId, true, true, 'starpower', true);
          }
        }
      }
      this.vfx.spawnBurst(this.px, 0.85, this.pz, '#38BDF8', 2, 2.5, 0.72);
    } else if (mLen > 0.01) {
      const spd = 8.4 * speedMult * hazardSlowMult;
      const [nx, nz] = this.moveWithObstacles(this.px, this.pz, this.px + (mx / mLen) * spd * dt, this.pz + (mz / mLen) * spd * dt, 0.65);
      this.px = nx;
      this.pz = nz;
      this.walkPhase += dt * 13.5;
      this.moving = true;
      this.standStillTimer = 0;
    } else if (this.autoBattle && !this.downed) {
      // =========================================================================
      // ADMIN-GRANTED FULL AUTONOMOUS AI AUTOPILOT (Kite, Dodge, Farm XP/Medkits,
      // Capture Objectives, Defuse Bombs, Warp Portals, Cast Ult & Hot-Swap!)
      // =========================================================================
      this.autoBattleOrbitFlipCd -= dt;
      if (this.autoBattleOrbitFlipCd <= 0) {
        this.autoBattleOrbitFlipCd = 6.5 + Math.random() * 5.0;
        this.autoBattleOrbitSign = Math.random() < 0.5 ? 1 : -1;
      }
      this.autoBattleSwapCd = Math.max(0, this.autoBattleSwapCd - dt);
      this.autoBattleDefenseCd = Math.max(0, this.autoBattleDefenseCd - dt);

      let ax = 0;
      let az = 0;
      let dangerLevel = 0;
      let urgentDash = false;
      let closeEnemies = 0;
      let bossNearby = false;

      // 1) Evade incoming enemy projectiles (perpendicular + backward dodge!)
      for (const ep of this.enemyBullets) {
        const dx = this.px - ep.x;
        const dz = this.pz - ep.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.05 && d < 8.5) {
          const w = ((8.5 - d) / 8.5) ** 2 * 3.8;
          // Perpendicular side-step relative to bullet velocity
          const bSpd = Math.hypot(ep.vx, ep.vz) || 1;
          const bnx = ep.vx / bSpd;
          const bnz = ep.vz / bSpd;
          const cross = dx * bnz - dz * bnx;
          const sideSign = cross >= 0 ? 1 : -1;
          ax += (dx / d) * w * 0.65 + -bnz * sideSign * w * 0.95;
          az += (dz / d) * w * 0.65 + bnx * sideSign * w * 0.95;
          dangerLevel += w;
          if (d < 3.35) urgentDash = true;
        }
      }

      // 2) Evade Mortar / Sky-Strike red blast zones
      for (const mzz of this.mortarZones) {
        const dx = this.px - mzz.x;
        const dz = this.pz - mzz.z;
        const d = Math.hypot(dx, dz);
        const safeR = mzz.r + 2.6;
        if (d < safeR) {
          const ux = d > 0.05 ? dx / d : Math.cos(this.time * 3);
          const uz = d > 0.05 ? dz / d : Math.sin(this.time * 3);
          const w = ((safeR - d) / safeR + 0.4) * 5.2;
          ax += ux * w;
          az += uz * w;
          dangerLevel += w;
          if (mzz.life < 0.48 && d < mzz.r + 1.2) urgentDash = true;
        }
      }

      // 3) Evade enemy ground hazard pools (acid / cryo / magma)
      for (const ac of this.vfx.acidPools) {
        if (ac.enemyDps <= 0) continue;
        const dx = this.px - ac.x;
        const dz = this.pz - ac.z;
        const d = Math.hypot(dx, dz);
        if (d < ac.r + 2.2) {
          const ux = d > 0.05 ? dx / d : 1;
          const uz = d > 0.05 ? dz / d : 0;
          ax += ux * 3.4;
          az += uz * 3.4;
          dangerLevel += 1.6;
        }
      }
      for (const fr of this.vfx.frostPools) {
        if ((fr.enemyDps ?? 0) <= 0) continue;
        const dx = this.px - fr.x;
        const dz = this.pz - fr.z;
        const d = Math.hypot(dx, dz);
        if (d < fr.r + 2.2) {
          const ux = d > 0.05 ? dx / d : 1;
          const uz = d > 0.05 ? dz / d : 0;
          ax += ux * 3.2;
          az += uz * 3.2;
          dangerLevel += 1.4;
        }
      }
      for (const fp of this.vfx.firePools) {
        if ((fp.enemyDps ?? 0) <= 0) continue;
        const dx = this.px - fp.x;
        const dz = this.pz - fp.z;
        const d = Math.hypot(dx, dz);
        if (d < fp.r + 2.2) {
          const ux = d > 0.05 ? dx / d : 1;
          const uz = d > 0.05 ? dz / d : 0;
          ax += ux * 3.4;
          az += uz * 3.4;
          dangerLevel += 1.6;
        }
      }

      // 4) Evade Subway Express Train when warning or passing
      if (this.arena.subwayTrain && (this.arena.subwayTrain.active || this.arena.subwayTrain.warnTimer > 0)) {
        const trn = this.arena.subwayTrain;
        const dzTrn = this.pz - trn.trackZ;
        if (Math.abs(dzTrn) < 5.0) {
          const sign = dzTrn >= 0 ? 1 : -1;
          az += sign * 9.0;
          dangerLevel += 5.0;
          if (Math.abs(dzTrn) < 3.0) urgentDash = true;
        }
      }

      // 5) Repulsion from zombies + Boss telegraphs & smooth tangential kiting
      let nearestZDist = Infinity;
      let nearestZX = this.px;
      let nearestZZ = this.pz;
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const dx = this.px - z.x;
        const dz = this.pz - z.z;
        const d = Math.hypot(dx, dz);
        if (d < nearestZDist) {
          nearestZDist = d;
          nearestZX = z.x;
          nearestZZ = z.z;
        }
        if (d < 15) closeEnemies += 1;
        if (z.kind === 'boss' && d < 24) bossNearby = true;

        const keepDist = z.kind === 'boss' ? 12.5 : z.kind === 'bomber' ? 10.5 : 9.2;
        if (d > 0.05 && d < keepDist) {
          const mult =
            z.kind === 'boss'
              ? 3.6
              : z.kind === 'bomber'
                ? 3.2
                : z.kind === 'brute' || z.kind === 'pyro_juggernaut'
                  ? 2.2
                  : z.kind === 'runner' || z.kind === 'phantom'
                    ? 1.9
                    : 1.25;
          const w = ((keepDist - d) / keepDist) ** 2 * mult;
          ax += (dx / d) * w;
          az += (dz / d) * w;
          // Tangential orbit component so AI circles cleanly around hordes instead of backing into walls
          ax += (-dz / d) * this.autoBattleOrbitSign * w * 0.42;
          az += (dx / d) * this.autoBattleOrbitSign * w * 0.42;
          dangerLevel += w;
        }
        if (z.kind === 'boss') {
          if (z.bossSlamTimer > 0 && z.bossSlamTimer < 0.42 && d < 9.2) urgentDash = true;
          if (z.bossTelegraph > 0 && z.bossTelegraph < 0.38 && d < 7.2) urgentDash = true;
          if ((z.bossLaserPhase === 'warn' || z.bossLaserPhase === 'fire') && d < 16) {
            ax += (-dz / (d || 1)) * 4.0;
            az += (dx / (d || 1)) * 4.0;
            dangerLevel += 2.5;
          }
        }
        if (d < z.r + 2.05) urgentDash = true;
      }

      // 6) Smooth arena edge & obstacle avoidance so autopilot never gets trapped in corners
      const edgeLimit = ARENA_HALF - 7.0;
      if (this.px > edgeLimit) ax -= (this.px - edgeLimit) * 0.85;
      else if (this.px < -edgeLimit) ax += (-edgeLimit - this.px) * 0.85;
      if (this.pz > edgeLimit) az -= (this.pz - edgeLimit) * 0.85;
      else if (this.pz < -edgeLimit) az += (-edgeLimit - this.pz) * 0.85;

      for (const ob of this.arena.obstacles) {
        const ox = this.px - ob.x;
        const oz = this.pz - ob.z;
        const rx = ob.hx + 2.1;
        const rz = ob.hz + 2.1;
        if (Math.abs(ox) < rx && Math.abs(oz) < rz) {
          const d = Math.hypot(ox, oz) || 1;
          ax += (ox / d) * 2.2;
          az += (oz / d) * 2.2;
        }
      }

      // 7) Smart Farming & Objective Seeking (Medkits, Magnets, Chests, XP, Gold, Portal, Bomb, Supply, Traps!)
      const hpRatio = this.hp / Math.max(1, this.maxHp);
      const goalScale = dangerLevel > 3.8 ? 0.28 : dangerLevel > 1.8 ? 0.65 : 1.0;
      let goalX = 0;
      let goalZ = 0;
      let goalWeight = 0;

      if (this.gameMode === 'stage' && this.stagePhase === 'clear') {
        goalX = 0;
        goalZ = 0;
        goalWeight = 3.2;
      } else if (this.bombEvent.active && hpRatio > 0.36) {
        goalX = this.bombEvent.x;
        goalZ = this.bombEvent.z;
        goalWeight = 2.6;
      } else if (this.gameMode === 'stage' && this.shrineState.active && !this.shrineState.used && hpRatio > 0.4) {
        goalX = this.shrineState.x;
        goalZ = this.shrineState.z;
        goalWeight = 2.2;
      } else if (this.supplyState.active && hpRatio > 0.42) {
        goalX = this.supplyState.x;
        goalZ = this.supplyState.z;
        goalWeight = 2.0;
      } else {
        // Pick best safe pickup: Medkit (if hurt) > Magnet/Chest > nearby XP/Gold
        let bestPkScore = 0;
        for (const pk of this.pickups) {
          const pd = Math.hypot(pk.x - this.px, pk.z - this.pz);
          if (pd > 24) continue;
          let val = 0;
          if (pk.kind === 'medkit') {
            val = hpRatio < 0.78 ? (1.15 - hpRatio) * 42 : 0;
          } else if (pk.kind === 'magnet') {
            val = 34;
          } else if (pk.kind === 'chest') {
            val = 32;
          } else if (pk.kind === 'gold') {
            val = 14;
          } else if (pk.kind === 'xp') {
            val = 11;
          }
          if (val <= 0) continue;
          const sc = val / (pd + 2.5);
          if (sc > bestPkScore) {
            bestPkScore = sc;
            goalX = pk.x;
            goalZ = pk.z;
            goalWeight = pk.kind === 'medkit' && hpRatio < 0.55 ? 3.2 : pk.kind === 'magnet' || pk.kind === 'chest' ? 2.4 : 1.55;
          }
        }
        // Trigger ready arena traps when zombies are active
        if (goalWeight < 1.5 && closeEnemies >= 4) {
          for (const tr of this.arena.traps) {
            if (tr.cd <= 0 && Math.hypot(tr.x - this.px, tr.z - this.pz) < 14) {
              goalX = tr.x;
              goalZ = tr.z;
              goalWeight = 1.8;
              break;
            }
          }
        }
      }

      if (goalWeight > 0) {
        const gx = goalX - this.px;
        const gz = goalZ - this.pz;
        const gd = Math.hypot(gx, gz);
        if (gd > 0.6) {
          ax += (gx / gd) * goalWeight * goalScale;
          az += (gz / gd) * goalWeight * goalScale;
        }
      } else if (this.gameMode === 'defense') {
        // Orbit around the central Extraction Tower so zombies stay focused and cleared
        const distCenter = Math.hypot(this.px, this.pz);
        if (distCenter > 12.5) {
          ax += (-this.px / distCenter) * 1.6;
          az += (-this.pz / distCenter) * 1.6;
        }
      } else if (nearestZDist > 14 && nearestZDist < Infinity) {
        // Approach distant zombies so auto-fire stays in range and keeps farming XP!
        const zx = nearestZX - this.px;
        const zz = nearestZZ - this.pz;
        ax += (zx / nearestZDist) * 1.15;
        az += (zz / nearestZDist) * 1.15;
      }

      // 8) Auto-Dash / Perfect Dodge on imminent threat
      const aLen = Math.hypot(ax, az);
      if (urgentDash && this.dashCd <= 0) {
        const dashX = aLen > 0.1 ? ax / aLen : Math.cos(this.time * 4);
        const dashZ = aLen > 0.1 ? az / aLen : Math.sin(this.time * 4);
        this.triggerDash(dashX, dashZ);
      }

      // 9) Apply smooth full-speed autonomous movement
      if (aLen > 0.08) {
        const autoSpd = 8.4 * speedMult * hazardSlowMult * 0.96;
        const [nx, nz] = this.moveWithObstacles(this.px, this.pz, this.px + (ax / aLen) * autoSpd * dt, this.pz + (az / aLen) * autoSpd * dt, 0.65);
        this.px = nx;
        this.pz = nz;
        this.walkPhase += dt * 13.0;
        this.moving = true;
        this.standStillTimer = 0;
      } else {
        this.moving = false;
        this.standStillTimer += dt;
      }

      // 10) Smart Auto-Ultimate, Dual-Weapon Hot-Swap & Defense Tower upkeep
      if (
        this.ultCharge >= 100 &&
        this.ultBuffTimer <= 0 &&
        this.ultTasks.length === 0 &&
        (bossNearby || closeEnemies >= 5 || (hpRatio < 0.55 && closeEnemies >= 2))
      ) {
        this.triggerUltimate();
      }
      if (this.secondaryWeapon && this.swapBuffTimer <= 0 && this.autoBattleSwapCd <= 0 && closeEnemies >= 2) {
        this.autoBattleSwapCd = 9.5;
        this.swapWeapon();
      }
      if (this.gameMode === 'defense' && this.autoBattleDefenseCd <= 0) {
        if (this.defenseTowerHp < this.defenseTowerMaxHp * 0.65 && this.goldEarned >= 120) {
          this.autoBattleDefenseCd = 5.0;
          this.repairDefenseTower();
        } else if (this.goldEarned >= 260 && this.turrets.length < 4) {
          this.autoBattleDefenseCd = 7.0;
          this.deployDefenseTurret();
        }
      }
    } else if (this.settings.autoAvoid && !this.downed) {
      // Unified Smart Auto-Avoid (toggleable in Settings): automatically kites away from nearby
      // zombies and incoming enemy projectiles whenever manual movement input is released!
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
      for (const ep of this.enemyBullets) {
        const dx = this.px - ep.x;
        const dz = this.pz - ep.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.05 && d < 6.5) {
          const weight = ((6.5 - d) / 6.5) ** 2 * 1.9;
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
        const autoSpd = 8.4 * speedMult * hazardSlowMult * 0.85;
        const [nx, nz] = this.moveWithObstacles(this.px, this.pz, this.px + (ax / aLen) * autoSpd * dt, this.pz + (az / aLen) * autoSpd * dt, 0.65);
        this.px = nx;
        this.pz = nz;
        this.walkPhase += dt * 11.5;
        this.moving = true;
        this.standStillTimer = 0;
      } else {
        this.moving = false;
        this.standStillTimer += dt;
      }
    } else {
      this.moving = false;
      this.standStillTimer += dt;
    }

    // Optional Auto-Ultimate Assist (toggleable in Settings)
    if (
      !this.downed &&
      this.settings.autoUlt &&
      this.ultCharge >= 100 &&
      !this.choosingSkill &&
      this.zombies.some((z) => z.hp > 0 && Math.hypot(z.x - this.px, z.z - this.pz) < 16)
    ) {
      this.triggerUltimate();
    }

    // Stage Mode Tactical Shrine Encounter + Chapter Biome Environmental Hazards!
    if (this.gameMode === 'stage') {
      if (this.shrineState.active && !this.shrineState.used) {
        this.stageShrine.crystal.rotation.y += dt * 2.4;
        this.stageShrine.crystal.position.y = 1.95 + Math.sin(this.time * 3.6) * 0.16;
        this.stageShrine.ring.scale.setScalar(1 + Math.sin(this.time * 5.0) * 0.06);
        if (!this.downed && Math.hypot(this.px - this.shrineState.x, this.pz - this.shrineState.z) <= 3.1) {
          this.shrineState.progress += dt;
          if (this.shrineState.progress >= 1.5) {
            this.shrineState.used = true;
            this.stageShrine.root.visible = false;
            this.vfx.spawnShockwave(this.shrineState.x, this.shrineState.z, 7.5, '#FACC15', 0.55);
            this.vfx.spawnBurst(this.shrineState.x, 1.8, this.shrineState.z, '#FEF08A', 26, 9.5, 1.2);
            playLevelUpFanfare();
            triggerHaptic([20, 30, 40], this.settings.hapticsEnabled);
            if (this.shrineState.kind === 'blessing') {
              this.shrineDmgBonus += 0.18;
              this.inRunRelics.add('full_hp_rof');
              this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.4));
              this.statusBanner = `✨ 圣光祭坛：回血 40% · 全伤 +18% · 获得遗物【${IN_RUN_RELIC_MAP.full_hp_rof.nameZh}】！`;
              this.statusBannerTimer = 3.6;
            } else if (this.shrineState.kind === 'blood_altar') {
              // Devil Pact trade: -20% Max HP for +35% permanent damage + Flame Dash relic!
              this.shrineDmgBonus += 0.35;
              this.inRunRelics.add('devil_pact');
              this.inRunRelics.add('flame_dash');
              this.maxHp = Math.max(40, Math.round(this.maxHp * 0.8));
              this.hp = Math.min(this.maxHp, this.hp);
              this.statusBanner = '😈 恶魔交易：最大生命 -20% → 全伤 +35% + 【烈焰推进器】！';
              this.statusBannerTimer = 3.8;
              this.triggerSkillDraft();
            } else {
              for (let g = 0; g < 6; g += 1) {
                const ga = (g / 6) * Math.PI * 2;
                this.spawnPickup('gold', this.shrineState.x + Math.cos(ga) * 1.5, this.shrineState.z + Math.sin(ga) * 1.5, 15);
              }
              this.inRunRelics.add('vamp_fang');
              this.ultCharge = 100;
              this.statusBanner = `🏆 战备神龛：大招满充能 + 遗物【${IN_RUN_RELIC_MAP.vamp_fang.nameZh}】！`;
              this.statusBannerTimer = 3.6;
            }
            if (this.coop?.isHost) {
              this.callbacks.onCoopSend?.(
                {
                  t: 'enemy_fx',
                  k: 'shrine_claim',
                  x: this.shrineState.x,
                  z: this.shrineState.z,
                  text: this.statusBanner,
                },
                'relay',
              );
            }
          }
        } else {
          this.shrineState.progress = Math.max(0, this.shrineState.progress - dt * 0.6);
        }
      }

      // Chapter 2 Lava Geysers & Chapter 3 Blizzard Frost Zones (damages/slows zombies too!)
      if (this.stagePhase === 'combat' && this.isHostOrSolo()) {
        const { chapter } = stageIndexToCoord(this.stageIndex);
        if (chapter === 2 || chapter === 3) {
          this.biomeHazardCd -= dt;
          if (this.biomeHazardCd <= 0) {
            this.biomeHazardCd = chapter === 2 ? 7.5 : 8.5;
            const hx = Math.max(-ARENA_HALF + 8, Math.min(ARENA_HALF - 8, this.px + (Math.random() - 0.5) * 18));
            const hz = Math.max(-ARENA_HALF + 8, Math.min(ARENA_HALF - 8, this.pz + (Math.random() - 0.5) * 18));
            if (chapter === 2) {
              // Crimson Forge: Volcanic Lava Geyser telegraphed via Mortar zone!
              this.spawnMortarZone(hx, hz, hx, hz, Math.round(18 * diffSpec.dmgMult));
              this.ultTasks.push({
                delay: 1.15,
                run: () => {
                  if (!this.running) return;
                  this.vfx.spawnFirePool(hx, hz, 3.6, 36 + this.wave * 10, 4.5);
                },
              });
            } else {
              // Cryo Citadel: Blizzard Frost Nova slowing zombies & applying brittle!
              this.vfx.spawnFrostPool(hx, hz, 5.2, 4.8);
              this.vfx.spawnShockwave(hx, hz, 5.4, '#7DD3FC', 0.45);
              playCryoShatter();
              for (const z of this.zombies) {
                if (z.hp > 0 && Math.hypot(z.x - hx, z.z - hz) <= 5.2 + z.r) {
                  z.slowTimer = Math.max(z.slowTimer, 3.0);
                  z.brittleMult = Math.max(z.brittleMult, 1.25);
                }
              }
            }
          }
        }
      }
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
    this.hardInvuln = Math.max(0, this.hardInvuln - dt);
    this.bossSkillInvuln = Math.max(0, this.bossSkillInvuln - dt);
    this.trainHitCd = Math.max(0, this.trainHitCd - dt);
    this.defenseAlertCd = Math.max(0, this.defenseAlertCd - dt);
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
            this.runCoopRevives += 1;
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

    // Animate Soul Knight–style 3D Warp Portal whenever active (both Host & Co-op clients!)
    if (this.stagePortal.root.visible) {
      this.stagePortal.vortex.rotation.z = this.time * 2.4;
      this.stagePortal.outerRing.rotation.z = -this.time * 1.1;
      const pScale = 1 + Math.sin(this.time * 5.2) * 0.05;
      this.stagePortal.groundZone.scale.setScalar(pScale);
    }

    if (this.isHostOrSolo()) {
      if (this.medkitDropCd > 0) this.medkitDropCd = Math.max(0, this.medkitDropCd - dt);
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

      if (this.gameMode === 'stage') {
        // Soul Knight–style Stage Mode progression (1-1 through 3-3, Solo & Co-op!)
        if (this.stagePhase === 'combat') {
          const aliveZombies = this.zombies.filter((z) => z.hp > 0).length;
          const coopCapBoost = this.coop ? this.remotePeers.size * 8 : 0;
          const maxOnField = Math.min(54, 18 + this.stageIndex * 3 + coopCapBoost);
          this.spawnCd -= dt;
          if (this.stageToSpawn > 0 && this.spawnCd <= 0 && aliveZombies < maxOnField) {
            const batch = Math.min(this.stageToSpawn, Math.min(4, 1 + Math.floor(this.stageIndex / 2)));
            for (let b = 0; b < batch; b += 1) {
              if (this.zombies.length >= maxOnField) break;
              this.spawnZombie();
              this.stageToSpawn -= 1;
            }
            this.spawnCd = Math.max(0.45, 1.35 - this.stageIndex * 0.08);
          }

          if (this.stageToSpawn <= 0 && aliveZombies === 0) {
            const { chapter, floor } = stageIndexToCoord(this.stageIndex);
            const chSpec = STAGE_CHAPTERS[chapter - 1];
            this.stageCleared = Math.max(this.stageCleared, this.stageIndex);
            const chapterBonus = floor === 3 ? Math.round(chSpec.clearBonusGold * diffSpec.goldMult) : 0;
            if (chapterBonus > 0) this.goldEarned += chapterBonus;

            if (this.stageIndex >= TOTAL_STAGE_FLOORS) {
              this.stagePhase = 'victory';
              const winBanner = `全关卡制霸 · 通关 3-3【${chSpec.nameZh}】！`;
              this.statusBanner = winBanner;
              this.statusBannerTimer = 4.0;
              this.broadcastStageState(winBanner, chapterBonus);
              if (this.coop?.isHost) {
                this.callbacks.onCoopSend?.(
                  { t: 'squad_over', sec: Math.floor(this.elapsedSec), wave: this.wave, victory: true },
                  'broadcast',
                );
              }
              this.finishRun(true);
              return;
            } else {
              this.stagePhase = 'clear';
              this.stagePortal.root.visible = true;
              this.stagePortalTimer = 0;
              this.stagePortalInCount = 0;
              this.stagePortalNeeded = Math.max(1, this.getAlivePlayers().length);
              this.vfx.spawnShockwave(0, 0, 9.0, chSpec.themeColor, 0.65);
              this.vfx.spawnBurst(0, 1.8, 0, '#38BDF8', 24, 9.5, 1.2);
              // Spawn celebratory Gold + Medkit around central portal + free Skill Draft!
              for (let g = 0; g < 5; g += 1) {
                const ga = (g / 5) * Math.PI * 2;
                this.spawnPickup('gold', Math.cos(ga) * 3.8, Math.sin(ga) * 3.8, 12 + chapter * 6);
              }
              this.spawnPickup('medkit', 0, 3.6, Math.round(this.maxHp * 0.28));
              const clearBanner =
                floor === 3
                  ? `第 ${formatStageCode(chapter, floor)} 关通关！获得章节赏金 +${chapterBonus}G · 前往中央传送门！`
                  : `第 ${formatStageCode(chapter, floor)} 关清空！前往中央传送门进入下一层！`;
              this.statusBanner = clearBanner;
              this.statusBannerTimer = 4.0;
              this.broadcastStageState(clearBanner, chapterBonus);
              this.triggerSkillDraft();
            }
          }
        } else if (this.stagePhase === 'clear') {
          const alivePlayers = this.getAlivePlayers();
          const needed = Math.max(1, alivePlayers.length);
          let inPortal = 0;
          for (const pl of alivePlayers) {
            if (Math.hypot(pl.x, pl.z) <= 3.85) inPortal += 1;
          }
          this.stagePortalInCount = inPortal;
          this.stagePortalNeeded = needed;

          if (inPortal >= needed) {
            // All alive players inside portal -> snappy warp!
            if (this.stagePortalTimer <= 0 || this.stagePortalTimer > 1.0) {
              this.stagePortalTimer = 0.95;
            }
            this.stagePortalTimer -= dt;
          } else if (inPortal > 0) {
            // At least 1 squadmate inside portal in co-op -> 5s countdown so nobody gets stuck!
            if (this.stagePortalTimer <= 0) {
              this.stagePortalTimer = 5.0;
            }
            this.stagePortalTimer -= dt;
          } else {
            this.stagePortalTimer = 0;
          }

          if (inPortal > 0 && this.stagePortalTimer <= 0) {
            this.setupStageFloor(this.stageIndex + 1, false);
          }
        }

        if (this.coop?.isHost) {
          this.stageSyncCd -= dt;
          if (this.stageSyncCd <= 0) {
            this.stageSyncCd = 0.35;
            this.broadcastStageState();
          }
        }
      } else if (this.gameMode === 'boss_rush') {
        const aliveBosses = this.zombies.filter((z) => z.hp > 0 && z.kind === 'boss').length;
        if (aliveBosses === 0) {
          if (this.bossRushRound >= 4) {
            this.statusBanner = `🏆 Boss 车轮战通关！总耗时 ${Math.floor(this.elapsedSec)} 秒！`;
            this.statusBannerTimer = 4.0;
            this.finishRun(true);
            return;
          }
          // Heal 45% + offer skill pick & advance to next Boss Rush round!
          this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.45));
          this.goldEarned += 350;
          this.spawnBossRushRound(this.bossRushRound + 1);
          this.triggerSkillDraft();
        }
      } else if (this.gameMode === 'defense') {
        // Defense / Extraction Mode: survive 180s protecting the Central Relay Tower!
        this.defenseTower.core.rotation.y += dt * 2.2;
        this.defenseTower.core.position.y = 5.4 + Math.sin(this.time * 3.5) * 0.22;
        this.defenseTower.ring.rotation.z -= dt * 0.9;
        if (this.elapsedSec >= this.defenseTargetSec) {
          this.statusBanner = '🚁 撤离直升机已抵达 · 据点守卫战胜利！';
          this.statusBannerTimer = 4.0;
          this.finishRun(true);
          return;
        }
        if (this.defenseTowerHp <= 0) {
          this.statusBanner = '💥 撤离信号塔被摧毁 · 防守失败！';
          this.statusBannerTimer = 3.5;
          this.finishRun(false);
          return;
        }
        this.wave = 1 + Math.floor(this.elapsedSec / 28);
        this.spawnCd -= dt;
        const maxDef = Math.min(110, Math.round((30 + this.wave * 12) * diffSpec.spawnMult));
        if (this.spawnCd <= 0 && this.zombies.length < maxDef) {
          for (let b = 0; b < 3; b += 1) {
            if (this.zombies.length >= maxDef) break;
            this.spawnZombie();
          }
          this.spawnCd = Math.max(0.28, 0.95 - this.wave * 0.08);
        }
        if (this.elapsedSec >= this.nextBossAt) {
          this.nextBossAt += 65;
          this.bossBannerTimer = 3.4;
          this.spawnZombie('boss');
          playBossSiren();
        }
      } else if (this.gameMode === 'training') {
        // Training Sandbox: peaceful unless user spawns zombies via UI controls
      } else {
        // Endless & Daily Challenge Mode: Host/Solo Spawns Zombies, Encirclement Surges & Periodic Boss
        if (this.gameMode === 'daily' && this.dailySpec && this.elapsedSec >= this.dailySpec.targetSec) {
          this.statusBanner = `🏆 今日挑战【${this.dailySpec.titleZh}】通关！+${this.dailySpec.rewardGold}G`;
          this.statusBannerTimer = 4.0;
          this.finishRun(true);
          return;
        }
        this.spawnCd -= dt;
        const coopCapBoost = this.coop ? this.remotePeers.size * 12 : 0;
        const maxZombies = Math.min(220, Math.round((32 + this.wave * 14) * diffSpec.spawnMult) + coopCapBoost);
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
          if (this.activeContracts.includes('twin_boss')) {
            this.spawnZombie('boss');
          }
          playBossSiren();
        }

        // Endless Mode Random Wave Modifiers every 3 waves (Wave 3, 6, 9, 12...)!
        if (this.wave >= 3 && this.wave % 3 === 0 && this.wave !== this.lastWaveEventWave) {
          this.lastWaveEventWave = this.wave;
          const pool: WaveEventId[] = ['blood_moon', 'bomber_feast', 'gold_goblin', 'double_supply'];
          const picked = pool[Math.floor(Math.random() * pool.length)];
          let evtBanner = '';
          if (picked === 'blood_moon') {
            this.bloodMoonTimer = 20;
            evtBanner = '🌕 随机事件【血月狂潮】：全怪提速 20s · 金币掉落 ×2！';
          } else if (picked === 'bomber_feast') {
            evtBanner = '💣 随机事件【油桶盛宴】：大量自爆怪来袭 · 打爆连锁清屏！';
            for (let k = 0; k < 7; k += 1) {
              this.spawnZombie('bomber', (k / 7) * Math.PI * 2, 16 + Math.random() * 3);
            }
          } else if (picked === 'gold_goblin') {
            evtBanner = '👑 随机事件【黄金哥布林】：3 只暴富金尸出现 · 速杀抢金币！';
            for (let k = 0; k < 3; k += 1) {
              this.spawnZombie('runner', (k / 3) * Math.PI * 2 + 0.5, 14.5);
              const g = this.zombies[this.zombies.length - 1];
              if (g) {
                g.isGoblin = true;
                g.hp = Math.round(g.hp * 2.4);
                g.maxHp = g.hp;
                g.speed *= 1.18;
                applyGoldenGoblinStyle(g.rig, true);
              }
            }
          } else {
            evtBanner = '📦 随机事件【空投支援】：战术空投立即降落战场！';
            this.supplyCd = Math.min(this.supplyCd, 0.2);
          }
          this.statusBanner = evtBanner;
          this.statusBannerTimer = 3.8;
          playBossSiren();
          if (this.coop?.isHost) {
            this.callbacks.onCoopSend?.({ t: 'enemy_fx', k: 'wave_event', kind: picked, text: evtBanner }, 'relay');
          }
        }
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

    // 3. Smart Targeting & Aiming Priority (Nearest / Prioritize Boss & Elites / PC Manual Pointer!)
    const effRange = weaponSpec.range * (activeSp === 'agent_pierce' ? 1.22 : 1);
    const aimMode = this.settings.aimPriority;
    let nearest: ActiveZombie | null = null;
    let bestScore = Infinity;
    if (!this.downed) {
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        const dx = z.x - this.px;
        const dz = z.z - this.pz;
        const d = Math.hypot(dx, dz);
        if (d > effRange + 4) continue;
        const clear = d <= 0.05 || this.raycastObstacleDist(this.px, this.pz, dx / d, dz / d, d) >= d - z.r;
        let score = d + (clear ? 0 : 12);
        if (aimMode === 'boss') {
          if (z.kind === 'boss') score -= 18;
          else if (z.kind === 'shaman' || z.kind === 'sniper') score -= 11;
          else if (z.kind === 'brute' || z.kind === 'bomber' || z.kind === 'shielder') score -= 6.5;
        }
        if (score < bestScore) {
          bestScore = score;
          nearest = z;
        }
      }
    }
    const nearestDist = nearest ? Math.hypot(nearest.x - this.px, nearest.z - this.pz) : Infinity;
    if (!this.autoBattle && aimMode === 'manual' && this.manualAimActive && !this.downed) {
      const targetYaw = Math.atan2(this.manualAimWorldX - this.px, this.manualAimWorldZ - this.pz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 24);
    } else if (nearest) {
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
    const canFireNow = (Boolean(nearest) || (aimMode === 'manual' && this.manualAimActive)) && !this.downed;
    this.firingNow = canFireNow;
    const isHighNoon = this.ultBuffKind === 'cowboy' && this.ultBuffTimer > 0;
    const isForcedCrit = isHighNoon || this.perfectDodgeBuffTimer > 0 || this.quickdrawShotsLeft > 0;
    const activeCritChance = isForcedCrit ? 1.0 : critChance;
    if (this.fireCd <= 0 && canFireNow && this.playerRig && !this.downed) {
      if (this.quickdrawShotsLeft > 0) this.quickdrawShotsLeft -= 1;
      const modMinigunRof = weaponSpec.id === 'minigun' && weaponLv >= 3 ? 1.18 : 1;
      const spRofMult =
        (activeSp === 'riot_fortress' && this.standStillTimer >= 0.7 ? 1.32 : 1) *
        (this.overdriveBuffTimer > 0 ? 1.3 : 1) *
        (this.inRunRelics.has('full_hp_rof') && this.hp >= this.maxHp * 0.85 ? 1.28 : 1);
      const rof =
        weaponSpec.fireRate *
        (1 + weaponLv * 0.04) *
        modMinigunRof *
        spRofMult *
        (this.swapBuffTimer > 0 ? 1.25 : 1) *
        (getSynTier('fury') >= 3 ? 1.25 : 1) *
        (1 + (sk.rapidfire ?? 0) * 0.22 + (sk.oc_rof ?? 0) * 0.1) *
        (isHighNoon ? 2.4 : 1);
      this.fireCd = 1 / rof;
      this.recoil = 1;
      this.muzzleFlash = 1;
      this.rifleShotCounter += 1;

      this.playerRig.root.updateMatrixWorld(true);
      this.playerRig.weaponModel.muzzle.getWorldPosition(this.tmpMuzzle);
      const mx0 = this.tmpMuzzle.x;
      const my0 = this.tmpMuzzle.y;
      const mz0 = this.tmpMuzzle.z;
      const hasOffhand = Boolean(this.playerRig.offhandModel);
      if (this.playerRig.offhandModel) {
        this.playerRig.offhandModel.muzzle.getWorldPosition(this.tmpOffMuzzle);
      }
      const omx0 = hasOffhand ? this.tmpOffMuzzle.x : mx0;
      const omy0 = hasOffhand ? this.tmpOffMuzzle.y : my0;
      const omz0 = hasOffhand ? this.tmpOffMuzzle.z : mz0;

      const aimX = Math.sin(this.yaw);
      const aimZ = Math.cos(this.yaw);
      const extraModPellets =
        (weaponSpec.id === 'shotgun' && weaponLv >= 3 ? 2 : 0) +
        (weaponSpec.id === 'swarm_missile' && weaponLv >= 3 ? 2 : 0);
      const totalPellets = weaponSpec.pellets + extraModPellets + (sk.multishot ?? 0);
      const extraModPierce =
        ((weaponSpec.id === 'dual_smg' || weaponSpec.id === 'minigun') && weaponLv >= 3 ? 1 : 0) +
        (activeSp === 'agent_pierce' ? 1 : 0);
      const totalPierce = weaponSpec.pierce + extraModPierce + (sk.pierce ?? 0) + (isHighNoon ? 4 : 0);
      const isHeavyGun =
        weaponSpec.id === 'shotgun' ||
        weaponSpec.id === 'railgun' ||
        weaponSpec.id === 'plasma' ||
        weaponSpec.id === 'singularity' ||
        weaponSpec.id === 'swarm_missile';
      const tracerColor = weaponLv >= MAX_WEAPON_LEVEL ? '#FACC15' : weaponSpec.color;

      this.vfx.flashMuzzleLight(mx0, my0 + 0.3, mz0, tracerColor, isHeavyGun ? 10.5 : weaponSpec.isFlame ? 8.2 : 6.8);
      if (!weaponSpec.isFlame) {
        this.vfx.spawnMuzzleBlast(mx0, my0, mz0, aimX, aimZ, tracerColor, isHeavyGun);
        if (hasOffhand) {
          this.vfx.spawnMuzzleBlast(omx0, omy0, omz0, aimX, aimZ, tracerColor, false);
        }
      }
      if (!weaponSpec.isBeam && !weaponSpec.isFlame && weaponSpec.id !== 'plasma' && !weaponSpec.isVoid && !weaponSpec.isArc) {
        this.vfx.spawnShellCasing(mx0, my0, mz0, aimX, aimZ);
        if (hasOffhand) {
          this.vfx.spawnShellCasing(omx0, omy0, omz0, aimX, aimZ);
        }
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
          this.vfx.spawnBeam(mx0, my0, mz0, mx0 + ux * beamLen, my0, mz0 + uz * beamLen, tracerColor, true, 0.22);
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
              // Railgun Lv.3 Mod: Superconductor triggers 3.2m EMP shockwave on first hit!
              if (hits === 0 && weaponLv >= 3) {
                this.vfx.spawnShockwave(z.x, z.z, 3.2, '#38BDF8', 0.3);
                for (const oz of this.zombies) {
                  if (oz.hp <= 0 || oz.id === z.id) continue;
                  if (Math.hypot(oz.x - z.x, oz.z - z.z) <= 3.2 + oz.r) {
                    this.damageZombie(oz, weaponSpec.damage * 0.45 * dmgMult, false, 0, 0, this.coop?.selfId, false, false);
                  }
                }
              }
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
        // True Volumetric 3D Flame Cone Stream (Lv.3 Mod: +30% range & chance to leave burning napalm pools!)
        const coneRange = weaponSpec.range * (weaponLv >= 3 ? 1.3 : 1) + (sk.pierce ?? 0) * 0.7;
        const centerObst = Math.max(1.6, this.raycastObstacleDist(mx0, mz0, aimX, aimZ, coneRange));
        this.vfx.spawnFlameJet(mx0, my0, mz0, aimX, aimZ, centerObst);
        const coneHalfCos = Math.cos(0.42 + (sk.multishot ?? 0) * 0.05);
        const flameDmg = weaponSpec.damage * (1 + (sk.multishot ?? 0) * 0.25) * dmgMult;
        if (weaponLv >= 3 && Math.random() < 0.22) {
          const pxPool = mx0 + aimX * Math.min(centerObst * 0.65, 6.5);
          const pzPool = mz0 + aimZ * Math.min(centerObst * 0.65, 6.5);
          this.vfx.spawnFirePool(pxPool, pzPool, 2.4, flameDmg * 0.8, 2.4);
        }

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
          this.applyElementToZombie(z, 'fire', flameDmg);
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
        const rifleExplosiveProc = weaponSpec.id === 'rifle' && weaponLv >= 3 && this.rifleShotCounter % 4 === 0;
        const splashMult =
          (weaponSpec.id === 'plasma' && weaponLv >= 3 ? 1.35 : 1) *
          (weaponSpec.id === 'swarm_missile' && weaponLv >= 3 ? 1.25 : 1);
        const effSplash = rifleExplosiveProc ? 2.4 : weaponSpec.splashRadius * splashMult;
        for (let i = 0; i < totalPellets; i += 1) {
          const useOffhand = hasOffhand && i % 2 === 1;
          const handCount = hasOffhand ? (useOffhand ? Math.floor(totalPellets / 2) : Math.ceil(totalPellets / 2)) : totalPellets;
          const handIdx = hasOffhand ? Math.floor(i / 2) : i;
          const fan =
            hasOffhand
              ? handCount > 1
                ? (handIdx - (handCount - 1) / 2) * 0.08 + (Math.random() - 0.5) * 0.04
                : (Math.random() - 0.5) * 0.07
              : totalPellets > 1
                ? (i - (totalPellets - 1) / 2) * (weaponSpec.spread / Math.max(1, totalPellets - 1) + 0.035)
                : (Math.random() - 0.5) * weaponSpec.spread;
          const a = this.yaw + fan;
          const ux = Math.sin(a);
          const uz = Math.cos(a);
          const isOrb = effSplash > 0 || Boolean(weaponSpec.isArc) || Boolean(weaponSpec.isVoid);
          const sx0 = useOffhand ? omx0 : mx0;
          const sy0 = useOffhand ? omy0 : my0;
          const sz0 = useOffhand ? omz0 : mz0;
          const bMesh = this.acquireBulletMesh(rifleExplosiveProc ? '#FB923C' : tracerColor, isOrb);
          bMesh.position.set(sx0, sy0, sz0);
          bMesh.rotation.set(Math.PI / 2, 0, -a);
          if (weaponSpec.isVoid) bMesh.scale.setScalar(1.9);
          else bMesh.scale.setScalar(1.0);

          this.bullets.push({
            x: sx0,
            z: sz0,
            vx: ux * weaponSpec.bulletSpeed,
            vz: uz * weaponSpec.bulletSpeed,
            damage: weaponSpec.damage * dmgMult * (rifleExplosiveProc ? 1.45 : 1),
            crit: (weaponSpec.isVoid && weaponLv >= 3) || Math.random() < activeCritChance,
            pierceLeft: totalPierce,
            hitIds: new Set(),
            knockback: weaponSpec.knockback,
            splashRadius: effSplash,
            life: weaponSpec.range / weaponSpec.bulletSpeed,
            heavy: isHeavyGun || rifleExplosiveProc,
            isOrb,
            ignites: Boolean(weaponSpec.isFlame) || (weaponSpec.id === 'shotgun' && weaponLv >= 3),
            isArc: Boolean(weaponSpec.isArc),
            arcChains: weaponSpec.isArc ? (weaponLv >= 3 ? 5 : 3) : 0,
            arcSlow: Boolean(weaponSpec.isArc && weaponLv >= 3),
            isHoming: Boolean(weaponSpec.isHoming),
            isVoid: Boolean(weaponSpec.isVoid),
            voidPullR: weaponSpec.isVoid ? (weaponLv >= 3 ? 7.3 : 5.2) : 0,
            voidTickCd: 0.18,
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
              'sawblade',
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
            source: 'drone',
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
    const moloEvolved = !this.downed && (sk.evo_molotov ?? 0) > 0;
    if (moloLv > 0 || moloEvolved) {
      this.molotovCd -= dt;
      if (this.molotovCd <= 0 && this.zombies.length > 0) {
        this.molotovCd = (moloEvolved ? 1.55 : Math.max(1.8, 3.9 - moloLv * 0.35)) * gadgetCdMult;
        const throws = moloEvolved ? 4 : Math.min(3, Math.ceil(moloLv / 2));
        const nearby = this.zombies.filter((z) => z.hp > 0 && Math.hypot(z.x - this.px, z.z - this.pz) < 19);
        const pool = nearby.length > 0 ? nearby : this.zombies;
        for (let t = 0; t < throws; t += 1) {
          const target = pool[Math.floor(Math.random() * pool.length)];
          if (!target) continue;
          const tx = target.x;
          const tz = target.z;
          const r = moloEvolved ? 5.3 : 3.0 + moloLv * 0.38;
          const fireDps = (moloEvolved ? 115 : 28 + moloLv * 13) * dmgMult;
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
            this.vfx.spawnFirePool(tx, tz, r, fireDps, moloEvolved ? 5.5 : 4.2);
            if (moloEvolved) {
              this.vfx.spawnCinematicExplosion(tx, tz, r * 0.9, '#FB923C');
            } else {
              this.vfx.spawnShockwave(tx, tz, r * 1.1, '#F97316', 0.36);
              this.vfx.spawnBurst(tx, 0.6, tz, '#FEF08A', 10, 7.5, 1.0);
              this.vfx.flashBlastLight(tx, 2.0, tz, '#F97316', 7.5);
            }
            playExplosionSound();
            for (const z of this.zombies) {
              if (z.hp <= 0) continue;
              if (Math.hypot(z.x - tx, z.z - tz) <= r + z.r) {
                z.burnTimer = Math.max(z.burnTimer, moloEvolved ? 4.2 : 2.6);
                z.burnDps = Math.max(z.burnDps, fireDps * 0.65);
                this.applyElementToZombie(z, 'fire', fireDps);
                if (moloEvolved) {
                  this.damageZombie(z, 68 * dmgMult, Math.random() < critChance, 0, 0, this.coop?.selfId, true, true, 'molotov', true);
                }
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
        this.teslaCd = (teslaEvolved ? 0.8 : Math.max(1.2, 2.9 - teslaLv * 0.3)) * gadgetCdMult;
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
          this.applyElementToZombie(bestZ, 'lightning', tDmg);
          this.damageZombie(bestZ, tDmg, Math.random() < critChance, 0, 0, this.coop?.selfId, true, true, 'tesla', true);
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

    // 4b. Deployable 3D Auto-Turret & Aegis Fortress Evolution
    const turretLv = this.downed ? 0 : sk.turret ?? 0;
    const turretEvolved = !this.downed && (sk.evo_turret ?? 0) > 0;
    const ownedTurrets = this.turrets.reduce((n, tr) => n + (tr.cosmetic ? 0 : 1), 0);
    if (turretLv > 0 || turretEvolved) {
      const maxTurrets = turretEvolved ? 4 : Math.min(3, 1 + Math.floor(turretLv / 2));
      this.turretCd -= dt;
      if (this.turretCd <= 0 && ownedTurrets < maxTurrets) {
        this.turretCd = (turretEvolved ? 4.2 : Math.max(5.5, 11.5 - turretLv * 1.1)) * gadgetCdMult;
        const rig = this.turretPool.pop() ?? buildTurret3D();
        rig.root.position.set(this.px, 0, this.pz);
        rig.root.scale.setScalar(turretEvolved ? 1.25 : 1.0);
        rig.root.visible = true;
        if (!rig.root.parent) this.scene.add(rig.root);
        this.vfx.spawnShockwave(this.px, this.pz, turretEvolved ? 3.4 : 2.2, turretEvolved ? '#FACC15' : '#22D3EE', 0.3);
        const tLife = turretEvolved ? 26 : 18;
        this.turrets.push({ x: this.px, z: this.pz, life: tLife, fireCd: 0.2, yaw: this.yaw, rig });
        if (this.coop) {
          this.callbacks.onCoopSend?.(
            { t: 'p_fx', k: 'turret', x: Math.round(this.px * 10) / 10, z: Math.round(this.pz * 10) / 10, life: tLife },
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
        tr.rig.root.scale.setScalar(1.0);
        if (this.turretPool.length < 10) this.turretPool.push(tr.rig);
        else this.scene.remove(tr.rig.root);
        this.turrets.splice(i, 1);
        continue;
      }
      let bestZ: ActiveZombie | null = null;
      let bestD = turretEvolved ? 22 : 17;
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
          tr.fireCd = tr.cosmetic
            ? 0.3
            : turretEvolved
              ? 0.14
              : Math.max(0.18, 0.36 - Math.max(1, turretLv) * 0.032);
          const dLen = Math.hypot(dx, dz) || 1;
          const bMesh = this.acquireBulletMesh(turretEvolved ? '#FACC15' : '#38BDF8', turretEvolved);
          bMesh.position.set(tr.x, 1.0, tr.z);
          bMesh.rotation.set(Math.PI / 2, 0, -tr.yaw);
          bMesh.scale.setScalar(1.0);
          this.vfx.spawnDirectionalBurst(tr.x + (dx / dLen) * 0.6, 1.02, tr.z + (dz / dLen) * 0.6, dx / dLen, dz / dLen, turretEvolved ? '#FACC15' : '#7DD3FC', 2, 7.5, 0.65);
          this.bullets.push({
            x: tr.x,
            z: tr.z,
            vx: (dx / dLen) * (turretEvolved ? 38 : 34),
            vz: (dz / dLen) * (turretEvolved ? 38 : 34),
            damage: tr.cosmetic ? 0 : (turretEvolved ? 52 : 20 + Math.max(1, turretLv) * 7) * dmgMult,
            crit: tr.cosmetic ? false : Math.random() < critChance,
            pierceLeft: turretEvolved ? 1 : 0,
            hitIds: new Set(),
            knockback: tr.cosmetic ? 0 : turretEvolved ? 5.2 : 2.5,
            splashRadius: turretEvolved ? 2.1 : 0,
            life: 0.72,
            cosmetic: Boolean(tr.cosmetic),
            isOrb: turretEvolved,
            source: 'turret',
            mesh: bMesh,
          });
        }
      }
    }

    // 4c. Cryo Liquid-Nitrogen Grenade & Absolute Blizzard Evolution
    const cryoLv = this.downed ? 0 : sk.cryo ?? 0;
    const cryoEvolved = !this.downed && (sk.evo_cryo ?? 0) > 0;
    if (cryoLv > 0 || cryoEvolved) {
      this.cryoCd -= dt;
      if (this.cryoCd <= 0 && this.zombies.length > 0) {
        this.cryoCd = (cryoEvolved ? 2.1 : Math.max(2.4, 4.9 - cryoLv * 0.45)) * gadgetCdMult;
        const candidates = this.zombies.filter((z) => z.hp > 0 && Math.hypot(z.x - this.px, z.z - this.pz) < 19);
        const throws = cryoEvolved ? 2 : 1;
        for (let t = 0; t < throws; t += 1) {
          const target = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : null;
          if (!target) continue;
          const tx = target.x;
          const tz = target.z;
          const r = cryoEvolved ? 6.4 : 3.8 + cryoLv * 0.45;
          const brittle = cryoEvolved ? 1.65 : 1.2 + cryoLv * 0.07;
          const cryoDmg = (cryoEvolved ? 115 : 34 + cryoLv * 15) * dmgMult;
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
            this.vfx.spawnFrostPool(tx, tz, r, cryoEvolved ? 5.2 : 3.6);
            this.vfx.spawnShockwave(tx, tz, r * 1.15, '#7DD3FC', 0.48);
            this.vfx.spawnBurst(tx, 0.9, tz, '#BAE6FD', cryoEvolved ? 26 : 18, 9.2, 1.25);
            this.vfx.flashBlastLight(tx, 2.2, tz, '#38BDF8', 9.5);
            playCryoShatter();
            for (const z of this.zombies) {
              if (z.hp <= 0) continue;
              if (Math.hypot(z.x - tx, z.z - tz) <= r + z.r) {
                z.slowTimer = Math.max(z.slowTimer, cryoEvolved ? 5.2 : 3.8);
                z.brittleMult = Math.max(z.brittleMult, brittle);
                this.applyElementToZombie(z, 'ice', cryoDmg);
                this.damageZombie(z, cryoDmg, cryoEvolved && Math.random() < critChance, 0, 0, this.coop?.selfId, true, cryoEvolved, 'cryo', true);
              }
            }
          });
        }
      }
    }

    // 4d. Orbital Satellite Sky Laser & Star-Breaker Evolution
    const orbitalLv = this.downed ? 0 : sk.orbital ?? 0;
    const orbitalEvolved = !this.downed && (sk.evo_orbital ?? 0) > 0;
    if (orbitalLv > 0 || orbitalEvolved) {
      this.orbitalCd -= dt;
      if (this.orbitalCd <= 0 && this.zombies.length > 0) {
        const ranked = [...this.zombies]
          .filter((z) => z.hp > 0 && Math.hypot(z.x - this.px, z.z - this.pz) <= 24)
          .sort((a, b) => {
            const sa = a.hp + (a.kind === 'boss' ? 99999 : a.kind === 'brute' ? 500 : 0);
            const sb = b.hp + (b.kind === 'boss' ? 99999 : b.kind === 'brute' ? 500 : 0);
            return sb - sa;
          });
        if (ranked.length > 0) {
          this.orbitalCd = (orbitalEvolved ? 2.4 : Math.max(2.5, 5.5 - orbitalLv * 0.52)) * gadgetCdMult;
          const strikeCount = orbitalEvolved ? 3 : 1;
          for (let s = 0; s < strikeCount; s += 1) {
            const bestTarget = ranked[s] ?? ranked[0];
            const tx = bestTarget.x + (s > 0 && !ranked[s] ? (Math.random() - 0.5) * 4 : 0);
            const tz = bestTarget.z + (s > 0 && !ranked[s] ? (Math.random() - 0.5) * 4 : 0);
            const strikeR = orbitalEvolved ? 4.3 : 2.4 + orbitalLv * 0.28;
            this.vfx.spawnSkyBeam(tx, tz, strikeR, orbitalEvolved ? '#FACC15' : '#38BDF8', orbitalEvolved ? 0.72 : 0.58);
            if (orbitalEvolved) this.vfx.spawnShockwave(tx, tz, strikeR * 1.35, '#38BDF8', 0.42);
            if (this.coop) {
              this.callbacks.onCoopSend?.(
                {
                  t: 'p_fx',
                  k: 'orbital',
                  x: Math.round(tx * 10) / 10,
                  z: Math.round(tz * 10) / 10,
                  r: Math.round(strikeR * 10) / 10,
                },
                'relay',
              );
            }
            for (const z of this.zombies) {
              if (z.hp <= 0) continue;
              if (Math.hypot(z.x - tx, z.z - tz) <= strikeR + z.r) {
                this.damageZombie(
                  z,
                  (orbitalEvolved ? 260 : 130 + orbitalLv * 48) * dmgMult,
                  Math.random() < critChance,
                  0,
                  0,
                  this.coop?.selfId,
                  true,
                  true,
                  'orbital',
                  true,
                );
              }
            }
          }
          playOrbitalStrike();
          this.addShake(orbitalEvolved ? 0.58 : 0.42);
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

    // 6. Bullets & Collisions (including Homing Missiles, Arc Chain Lightning & Gravity Singularity!)
    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const b = this.bullets[i];
      const prevX = b.x;
      const prevZ = b.z;

      // Homing Swarm Missiles smoothly curve toward the nearest alive zombie!
      if (b.isHoming && !b.cosmetic && this.zombies.length > 0) {
        let bestZ: ActiveZombie | null = null;
        let bestD = 20;
        for (const z of this.zombies) {
          if (z.hp <= 0) continue;
          const d = Math.hypot(z.x - b.x, z.z - b.z);
          if (d < bestD) {
            bestD = d;
            bestZ = z;
          }
        }
        if (bestZ) {
          const spd = Math.hypot(b.vx, b.vz) || 22;
          const curA = Math.atan2(b.vx, b.vz);
          const tgtA = Math.atan2(bestZ.x - b.x, bestZ.z - b.z);
          let da = tgtA - curA;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          const nextA = curA + Math.max(-dt * 7.2, Math.min(dt * 7.2, da));
          b.vx = Math.sin(nextA) * spd;
          b.vz = Math.cos(nextA) * spd;
          b.mesh.rotation.set(Math.PI / 2, 0, -nextA);
        }
        // Exhaust smoke & ember trail behind curving Swarm Missiles!
        if (Math.random() < dt * 26) {
          this.vfx.spawnVolumetricPuff({
            x: b.x,
            y: 1.0,
            z: b.z,
            vy: 0.4,
            startScale: 0.25,
            endScale: 0.88,
            duration: 0.22,
            isSmoke: false,
            colorHex: '#FB7185',
            opacity: 0.72,
          });
        }
      }

      // Singularity Black Hole orb pulls nearby zombies inward & pulses gravity crush damage!
      if (b.isVoid && !b.cosmetic) {
        const pullR = b.voidPullR ?? 5.2;
        b.mesh.rotation.y += dt * 7;
        b.voidTickCd = (b.voidTickCd ?? 0.2) - dt;
        const doTick = b.voidTickCd <= 0;
        if (doTick) {
          b.voidTickCd = 0.22;
          this.vfx.spawnShockwave(b.x, b.z, pullR * 0.78, '#A855F7', 0.24);
          this.vfx.spawnBurst(b.x, 1.0, b.z, '#FACC15', 5, 5.5, 0.85);
        }
        for (const z of this.zombies) {
          if (z.hp <= 0) continue;
          const dx = b.x - z.x;
          const dz = b.z - z.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.2 && d <= pullR + z.r) {
            const pullForce = z.kind === 'boss' ? 2.2 : 11.5;
            z.vx += (dx / d) * pullForce * dt * 6;
            z.vz += (dz / d) * pullForce * dt * 6;
            if (doTick) {
              this.damageZombie(z, b.damage * 0.28, false, 0, 0, this.coop?.selfId, true, false);
            }
          }
        }
      }

      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      b.mesh.position.x = b.x;
      b.mesh.position.z = b.z;

      let remove = b.life <= 0 || Math.abs(b.x) > ARENA_HALF || Math.abs(b.z) > ARENA_HALF;
      if (b.isVoid && b.life <= 0 && !b.cosmetic) {
        this.explodeAt(b.x, b.z, b.splashRadius || 5.2, b.damage, '#A855F7', true);
      }

      if (!remove) {
        const midX = (prevX + b.x) * 0.5;
        const midZ = (prevZ + b.z) * 0.5;
        if (this.hitsObstacle(midX, midZ, 0.14) || this.hitsObstacle(b.x, b.z, 0.14)) {
          if (!b.cosmetic && b.splashRadius > 0) {
            this.explodeAt(prevX, prevZ, b.splashRadius, b.damage, b.isVoid ? '#A855F7' : '#E879F9', true);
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
            if (!b.isVoid) {
              remove = true;
              break;
            }
          }
        }
      }

      if (!remove && !b.cosmetic && !b.isVoid) {
        for (const z of this.zombies) {
          if (z.hp <= 0 || b.hitIds.has(z.id)) continue;
          if (Math.hypot(z.x - b.x, z.z - b.z) <= z.r + 0.38) {
            b.hitIds.add(z.id);
            const blen = Math.hypot(b.vx, b.vz) || 1;
            if (b.splashRadius > 0) {
              this.explodeAt(b.x, b.z, b.splashRadius, b.damage, b.isHoming ? '#FB7185' : '#E879F9', true, b.source ?? 'primary');
              if (this.weapon === 'plasma' && (this.meta.weaponLevels?.plasma ?? 0) >= 3) {
                this.vfx.spawnFirePool(b.x, b.z, b.splashRadius * 0.62, b.damage * 0.45, 3.0);
              }
              remove = true;
              break;
            }
            if (b.ignites) {
              z.burnTimer = 2.6;
              z.burnDps = Math.max(z.burnDps, b.damage * 0.55);
              this.applyElementToZombie(z, 'fire', b.damage);
            }
            if (b.isArc) {
              this.applyElementToZombie(z, 'lightning', b.damage);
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
              b.source ?? 'primary',
              b.pierceLeft > 0 || Boolean(b.isArc),
            );
            // Arc Storm Cannon chain lightning jump on hit!
            if (b.isArc && (b.arcChains ?? 0) > 0) {
              const visited = new Set<number>([z.id]);
              let ax = z.x;
              let az = z.z;
              for (let c = 0; c < (b.arcChains ?? 3); c += 1) {
                let nextZ: ActiveZombie | null = null;
                let bestD = 7.5;
                for (const oz of this.zombies) {
                  if (oz.hp <= 0 || visited.has(oz.id)) continue;
                  const d = Math.hypot(oz.x - ax, oz.z - az);
                  if (d < bestD) {
                    bestD = d;
                    nextZ = oz;
                  }
                }
                if (!nextZ) break;
                visited.add(nextZ.id);
                this.vfx.spawnBeam(ax, 1.15, az, nextZ.x, 1.15, nextZ.z, '#22D3EE', true, 0.16);
                if (b.arcSlow) nextZ.slowTimer = Math.max(nextZ.slowTimer, 1.4);
                this.damageZombie(nextZ, b.damage * 0.62, Math.random() < critChance, 0, 0, this.coop?.selfId, true, false);
                ax = nextZ.x;
                az = nextZ.z;
              }
            }
            if (b.pierceLeft > 0) b.pierceLeft -= 1;
            else {
              remove = true;
              break;
            }
          }
        }
      }

      if (remove) {
        b.mesh.scale.setScalar(1.0);
        this.releaseBulletMesh(b.mesh, b.isOrb);
        this.bullets.splice(i, 1);
      }
    }

    // 6b. Enemy Ranged Acid / Frost / Sniper / Boss Projectiles (segment-vs-circle anti-tunneling hit detection!)
    for (let i = this.enemyBullets.length - 1; i >= 0; i -= 1) {
      const ep = this.enemyBullets[i];
      const prevX = ep.x;
      const prevZ = ep.z;
      ep.x += ep.vx * dt;
      ep.z += ep.vz * dt;
      ep.life -= dt;
      ep.mesh.position.x = ep.x;
      ep.mesh.position.z = ep.z;
      ep.trailTick -= dt;
      if (ep.trailTick <= 0) {
        ep.trailTick = ep.kind === 'acid' ? 0.055 : ep.kind === 'frost' ? 0.065 : 0.09;
        const tCol =
          ep.kind === 'acid' ? '#84CC16' : ep.kind === 'frost' ? '#7DD3FC' : ep.kind === 'sniper' ? '#F43F5E' : '#FB923C';
        this.vfx.spawnBurst(ep.x, 0.95, ep.z, tCol, 1, 1.8, 0.55);
      }

      let rm = ep.life <= 0 || Math.abs(ep.x) > ARENA_HALF || Math.abs(ep.z) > ARENA_HALF;
      let hitTarget = false;
      if (!rm && this.hitsObstacle(ep.x, ep.z, ep.r * 0.55)) {
        rm = true;
      }
      if (!rm && !this.downed) {
        const segX = ep.x - prevX;
        const segZ = ep.z - prevZ;
        const segLenSq = segX * segX + segZ * segZ;
        const t = segLenSq > 1e-6 ? Math.max(0, Math.min(1, ((this.px - prevX) * segX + (this.pz - prevZ) * segZ) / segLenSq)) : 1;
        const cx = prevX + segX * t;
        const cz = prevZ + segZ * t;
        if (Math.hypot(this.px - cx, this.pz - cz) <= ep.r + 0.68) {
          this.applySelfDamage(ep.damage, prevX, prevZ, { isHeavyHazard: ep.kind === 'boss' || ep.kind === 'sniper' });
          if (ep.kind === 'frost') this.playerChillTimer = Math.max(this.playerChillTimer, 1.8);
          if (ep.kind === 'acid') {
            this.playerAcidTimer = Math.max(this.playerAcidTimer, 1.6);
            playAcidSizzle();
          }
          hitTarget = true;
          rm = true;
        }
      }
      if (rm) {
        if (ep.kind === 'acid') {
          const acidDps = Math.round(10 * DIFFICULTY_MAP[this.difficulty].dmgMult);
          this.vfx.spawnAcidPool(ep.x, ep.z, 2.25, 4.0, acidDps);
          playAcidSizzle();
          if (this.coop?.isHost) {
            this.callbacks.onCoopSend?.({ t: 'enemy_fx', k: 'acid_pool', x: Math.round(ep.x * 10) / 10, z: Math.round(ep.z * 10) / 10 }, 'relay');
          }
        } else if (ep.kind === 'frost') {
          const frostDps = Math.round(9 * DIFFICULTY_MAP[this.difficulty].dmgMult);
          this.vfx.spawnFrostPool(ep.x, ep.z, 2.55, 3.6, frostDps);
          playCryoShatter();
          if (this.coop?.isHost) {
            this.callbacks.onCoopSend?.({ t: 'enemy_fx', k: 'frost_pool', x: Math.round(ep.x * 10) / 10, z: Math.round(ep.z * 10) / 10 }, 'relay');
          }
        } else if (hitTarget || ep.life > 0) {
          this.vfx.spawnBurst(ep.x, 1.0, ep.z, ep.kind === 'sniper' ? '#F43F5E' : '#FB923C', 6, 6, 0.9);
        }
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
        this.vfx.spawnFirePool(mz.x, mz.z, 2.0, 0, 2.8, Math.round(12 * DIFFICULTY_MAP[this.difficulty].dmgMult));
        this.addShake(0.38);
        playExplosionSound();
        if (!this.downed && Math.hypot(this.px - mz.x, this.pz - mz.z) <= mz.r + 0.52) {
          this.applySelfDamage(mz.dmg, mz.x, mz.z, { isHeavyHazard: true });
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
      this.zombies = this.zombies.filter((z) => !z.dead && z.hp > 0);
      const aliveTargets = this.getAlivePlayers();
      for (let i = 0; i < this.zombies.length; i += 1) {
        const z = this.zombies[i];
        if (z.dead || z.hp <= 0) continue;
        z.hitFlash = Math.max(0, z.hitFlash - dt);
        z.hitSquash = Math.max(0, z.hitSquash - dt * 7.5);
        if (z.shockTimer > 0) z.shockTimer = Math.max(0, z.shockTimer - dt);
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

        // Chase nearest alive player in the squad (or Central Extraction Tower in Defense Mode)!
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
        if (this.gameMode === 'defense') {
          // Defense Mode: zombies relentlessly march to destroy the Central Crystal Tower (0, 0),
          // only peeling off if a player is right in their face blocking the path!
          const towerD = Math.hypot(z.x, z.z);
          const chasePlayer = bestD < 5.2 && bestD < towerD * 0.65;
          if (!chasePlayer) {
            tx = 0;
            tz = 0;
            bestD = towerD;
            if (towerD <= z.r + 2.65) {
              this.defenseTowerHp = Math.max(0, this.defenseTowerHp - z.damage * dt * 0.78);
              if (Math.random() < dt * 4.5) {
                this.vfx.spawnBurst(z.x * 0.55, 1.4, z.z * 0.55, '#F43F5E', 3, 5.2, 0.75);
              }
              if (this.defenseAlertCd <= 0) {
                this.defenseAlertCd = 4.2;
                this.statusBanner = '⚠ 警告：丧尸正在攻击中央撤离水晶塔！快回防！';
                this.statusBannerTimer = 2.4;
              }
            }
          }
        }

        // Affixed Elite: Vortex gently pulls nearby player toward the elite!
        if (z.affix === 'vortex' && !this.downed && this.dashTimer <= 0) {
          const vdx = z.x - this.px;
          const vdz = z.z - this.pz;
          const vd = Math.hypot(vdx, vdz);
          if (vd > 1.8 && vd < 10.5) {
            const [vnx, vnz] = this.pushOutOfObstacles(this.px + (vdx / vd) * 2.4 * dt, this.pz + (vdz / vd) * 2.4 * dt, 0.65);
            this.px = vnx;
            this.pz = vnz;
          }
        }

        const dx = tx - z.x;
        const dz = tz - z.z;
        const dist = Math.hypot(dx, dz) || 1;
        z.yaw = Math.atan2(dx, dz);

        let spd = z.speed * (z.slowTimer > 0 ? 0.5 : 1) * (this.bloodMoonTimer > 0 ? 1.2 : 1);
        if (z.kind === 'boss') {
          // 50% HP Boss Phase 2 Cut-In + Enrage Roar!
          if (!z.bossEnraged && z.hp < z.maxHp * 0.5) {
            z.bossEnraged = true;
            z.speed *= 1.16;
            this.vfx.spawnSkyBeam(z.x, z.z, 2.8, '#EF4444', 0.72);
            this.vfx.spawnCinematicExplosion(z.x, z.z, 7.2, '#EF4444');
            this.addShake(0.85);
            this.triggerHitstop(0.055);
            playBossPhase2Roar();
            triggerHaptic([35, 30, 55], this.settings.hapticsEnabled);
            const bName =
              this.gameMode === 'stage'
                ? STAGE_CHAPTERS[stageIndexToCoord(this.stageIndex).chapter - 1].bossNameZh
                : BOSS_NAMES[z.bossVariant % BOSS_NAMES.length];
            this.statusBanner = `⚠️ ${bName} 进入狂暴二阶段！技能全面强化！`;
            this.statusBannerTimer = 3.4;
            for (let s = 0; s < 5; s += 1) {
              const sa = (s / 5) * Math.PI * 2 + Math.random() * 0.3;
              this.spawnZombie(s === 0 ? 'bomber' : 'runner', sa, 9 + Math.random() * 3);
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
              const laserLen = Math.max(0.8, this.raycastObstacleDist(z.x, z.z, ux, uz, 22, true));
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
              const laserLen = Math.max(0.8, this.raycastObstacleDist(z.x, z.z, fux, fuz, 22, true));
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
              // Segment collision check against local player (only blocked by tall buildings/cars, bypassed by Dash i-frames!)
              if (!this.downed) {
                const pxRel = this.px - z.x;
                const pzRel = this.pz - z.z;
                const proj = Math.max(0, Math.min(laserLen, pxRel * fux + pzRel * fuz));
                const perp = Math.hypot(pxRel - fux * proj, pzRel - fuz * proj);
                if (perp <= 1.18) {
                  this.applySelfDamage(Math.round(z.damage * 0.95), z.x, z.z, { isHeavyHazard: true });
                }
              }
              if (z.bossLaserTimer <= 0) {
                z.bossLaserPhase = 'none';
                this.bossLaserBeamGroup.visible = false;
                this.bossLaserOrb.visible = false;
              }
            }
          } else if (z.bossSlamTimer > 0) {
            // NEW BOSS SKILL 1: Seismic Slam — Expanding 9.0m Telegraphed Shockwave Slam!
            spd *= 0.12;
            z.bossSlamTimer -= dt;
            const pct = 1 - Math.max(0, z.bossSlamTimer / z.bossSlamMax);
            this.bossSlamRing.visible = true;
            this.bossSlamRing.position.set(z.x, 0.14, z.z);
            this.bossSlamRing.scale.setScalar(0.2 + pct * 0.85);
            if (z.bossSlamTimer <= 0) {
              this.bossSlamRing.visible = false;
              const slamR = 9.0;
              this.vfx.spawnCinematicExplosion(z.x, z.z, slamR * 0.72, '#EF4444');
              this.vfx.spawnShockwave(z.x, z.z, slamR, '#FACC15', 0.45);
              this.vfx.spawnShockwave(z.x, z.z, slamR * 1.15, '#DC2626', 0.6);
              this.addShake(0.75);
              playExplosionSound();
              // Radial rock shard projectiles!
              const shards = z.bossEnraged ? 12 : 8;
              const pSpd = 10.5 * diffSpec.speedMult;
              for (let k = 0; k < shards; k += 1) {
                const a = (k / shards) * Math.PI * 2;
                this.spawnEnemyProjectile(z.x, z.z, Math.cos(a) * pSpd, Math.sin(a) * pSpd, Math.round(z.damage * 0.7), true);
              }
              // Chapter-Unique Boss Signature Aftermath on Slam!
              if (this.gameMode === 'stage') {
                const { chapter } = stageIndexToCoord(this.stageIndex);
                if (chapter === 2) {
                  this.vfx.spawnFirePool(z.x, z.z, 4.8, 0, 4.0);
                } else if (chapter === 3) {
                  this.vfx.spawnFrostPool(z.x, z.z, 6.2, 4.2);
                  playCryoShatter();
                }
              }
              if (!this.downed && Math.hypot(this.px - z.x, this.pz - z.z) <= slamR + 0.5) {
                this.applySelfDamage(Math.round(z.damage * 1.25), z.x, z.z, { isHeavyHazard: true });
              }
            }
          } else if (z.bossSpiralLeft > 0) {
            // Spiral Bullet Hell Rings (Dual counter-rotating arms when Enraged!)
            spd *= 0.35;
            z.bossSpiralCd -= dt;
            if (z.bossSpiralCd <= 0) {
              const count = z.bossEnraged ? 18 : 12;
              const offset = z.bossSpiralLeft * (z.bossEnraged ? -0.32 : 0.24);
              const pSpd = 9.4 * diffSpec.speedMult;
              for (let k = 0; k < count; k += 1) {
                const a = offset + (k / count) * Math.PI * 2;
                this.spawnEnemyProjectile(z.x, z.z, Math.cos(a) * pSpd, Math.sin(a) * pSpd, Math.round(z.damage * 0.65), true);
              }
              z.bossSpiralLeft -= 1;
              z.bossSpiralCd = 0.44;
            }
          } else if (z.bossTelegraph > 0) {
            // Heavy Charge Telegraph -> High-Speed Rush
            z.bossTelegraph -= dt;
            spd *= 0.18;
            if (z.bossTelegraph <= 0) {
              z.vx += (dx / dist) * 22;
              z.vz += (dz / dist) * 22;
              z.bossChargeActiveTimer = 0.62;
              this.vfx.spawnShockwave(z.x, z.z, 5.2, '#EF4444', 0.38);
              this.addShake(0.45);
              playZombieGroan('boss');
            }
          } else {
            if ((z.bossChargeActiveTimer ?? 0) > 0) {
              z.bossChargeActiveTimer = Math.max(0, (z.bossChargeActiveTimer ?? 0) - dt);
              if (!this.downed && Math.hypot(this.px - z.x, this.pz - z.z) <= z.r + 1.05) {
                this.applySelfDamage(Math.round(z.damage * 1.15), z.x, z.z, { isHeavyHazard: true });
                z.bossChargeActiveTimer = 0;
              }
            }
            // Expanded 7-Skill Boss Arsenal (Laser, Mortar, Spiral, Charge, Seismic Slam, Sky-Strike Cross, Horde Summon!)
            z.bossSkillCd -= dt;
            if (z.bossSkillCd <= 0 && dist < 23) {
              z.bossSkillCd = z.bossEnraged ? 2.55 : 3.55;
              const roll = Math.random();
              const canSummon = z.hp < z.maxHp * 0.72 && this.zombies.length < 48;
              const pick =
                canSummon && roll < 0.15
                  ? 'summon'
                  : roll < 0.32
                    ? 'seismic'
                    : roll < 0.49
                      ? 'sky_strike'
                      : roll < 0.66
                        ? 'laser'
                        : roll < 0.80
                          ? 'mortar'
                          : roll < 0.91
                            ? 'spiral'
                            : 'charge';

              if (pick === 'seismic') {
                z.bossSlamMax = z.bossEnraged ? 0.82 : 0.98;
                z.bossSlamTimer = z.bossSlamMax;
                this.bossSkillCallout = '⚠ 蓄力：核熔震地冲击';
                this.bossSkillCalloutTimer = 1.6;
                playLaserCharge();
                this.vfx.spawnShockwave(z.x, z.z, 9.0, '#EF4444', 0.55);
                if (this.coop?.isHost) {
                  this.callbacks.onCoopSend?.({ t: 'enemy_fx', k: 'boss_slam', x: Math.round(z.x * 10) / 10, z: Math.round(z.z * 10) / 10 }, 'relay');
                }
              } else if (pick === 'sky_strike') {
                // NEW BOSS SKILL 2: Crimson Cross Sky-Strike Pillars locked onto player's cross axes!
                this.bossSkillCallout = '⚠ 蓄力：十字天基轨道炮';
                this.bossSkillCalloutTimer = 1.6;
                playMortarLaunch();
                const offsets: [number, number][] = [
                  [0, 0],
                  [4.4, 0],
                  [-4.4, 0],
                  [0, 4.4],
                  [0, -4.4],
                ];
                for (const [ox, oz] of offsets) {
                  const sx = Math.max(-ARENA_HALF + 3, Math.min(ARENA_HALF - 3, tx + ox));
                  const sz = Math.max(-ARENA_HALF + 3, Math.min(ARENA_HALF - 3, tz + oz));
                  this.spawnMortarZone(z.x, z.z, sx, sz, Math.round(z.damage * 0.95));
                  this.ultTasks.push({
                    delay: 1.08,
                    run: () => {
                      if (!this.running) return;
                      this.vfx.spawnSkyBeam(sx, sz, 2.3, '#EF4444', 0.48);
                      playOrbitalStrike();
                    },
                  });
                }
              } else if (pick === 'summon') {
                // NEW BOSS SKILL 3: Horde Summon Roar!
                this.vfx.spawnShockwave(z.x, z.z, 8.2, '#A855F7', 0.55);
                this.vfx.spawnBurst(z.x, 1.8, z.z, '#EF4444', 18, 9, 1.1);
                playBossSiren();
                const count = z.bossEnraged ? 5 : 4;
                for (let s = 0; s < count; s += 1) {
                  const sa = (s / count) * Math.PI * 2 + Math.random() * 0.3;
                  const skind: ZombieKind = s === 0 ? 'bloater' : 'runner';
                  this.spawnZombie(skind, sa, 5.5 + Math.random() * 2.5);
                }
              } else if (pick === 'laser' && !z.bossRightBroken) {
                const sweepDir = Math.random() < 0.5 ? 1 : -1;
                z.bossLaserPhase = 'warn';
                z.bossLaserTimer = 0.9;
                z.bossLaserSweepDir = sweepDir;
                z.bossLaserAngle = Math.atan2(dx, dz) - sweepDir * 0.58;
                this.bossSkillCallout = '⚠ 蓄力：猩红激光横扫';
                this.bossSkillCalloutTimer = 2.0;
                playLaserCharge();
              } else if (pick === 'mortar' && !z.bossLeftBroken) {
                const shells = z.bossEnraged ? 6 : 4;
                this.bossSkillCallout = '⚠ 蓄力：熔核迫击炮齐射';
                this.bossSkillCalloutTimer = 1.6;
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
                z.bossTelegraph = 0.76;
              }
            }
          }
        } else if (z.kind === 'bloater') {
          z.spitCd -= dt;
          if (z.spitCd <= 0 && dist < 16 && dist > 3.2) {
            z.spitCd = this.difficulty === 'nightmare' ? 2.4 : this.difficulty === 'hard' ? 3.1 : 3.9;
            const pSpd = 9.4 * diffSpec.speedMult;
            this.vfx.spawnBurst(z.x, 1.25, z.z, '#84CC16', 7, 5.2, 0.85);
            this.spawnEnemyProjectile(z.x, z.z, (dx / dist) * pSpd, (dz / dist) * pSpd, Math.round(z.damage * 0.8), 'acid');
          }
        } else if (z.kind === 'brute') {
          z.spitCd -= dt;
          if (z.spitCd <= 0 && dist < 3.6) {
            z.spitCd = 4.2;
            this.vfx.spawnShockwave(z.x, z.z, 3.8, '#818CF8', 0.36);
            this.vfx.spawnBurst(z.x, 0.4, z.z, '#CBD5E1', 8, 5.5, 0.85);
            if (!this.downed && dist < 3.4) {
              this.applySelfDamage(Math.round(z.damage * 0.75));
              this.addShake(0.28);
            }
          }
        } else if (z.kind === 'cryo_mage') {
          // Cryo Weaver: keeps mid-range & launches crystalline Frost Orbs that erupt into 3D Ice Spike Slow Zones!
          if (dist < 11.5) spd *= 0.28;
          z.spitCd -= dt;
          if (z.spitCd <= 0 && dist < 17.5 && dist > 3.2) {
            z.spitCd = this.difficulty === 'nightmare' ? 3.0 : this.difficulty === 'hard' ? 3.8 : 4.6;
            const pSpd = 10.6 * diffSpec.speedMult;
            this.vfx.spawnBurst(z.x, 1.7, z.z, '#7DD3FC', 8, 5.8, 0.9);
            this.spawnEnemyProjectile(z.x, z.z, (dx / dist) * pSpd, (dz / dist) * pSpd, Math.round(z.damage * 0.85), 'frost');
          }
        } else if (z.kind === 'phantom') {
          // Phantom Stalker: Shadow Blink teleport with glowing violet afterimage & rift beam!
          z.spitCd -= dt;
          if (z.spitCd <= 0 && dist > 5.0 && dist < 15.5) {
            z.spitCd = this.difficulty === 'nightmare' ? 2.8 : 3.6;
            const blinkDist = Math.min(5.6, dist - 2.2);
            const flankAngle = Math.atan2(dz, dx) + (Math.random() < 0.5 ? 0.35 : -0.35);
            const [bx, bz] = this.pushOutOfObstacles(z.x + Math.cos(flankAngle) * blinkDist, z.z + Math.sin(flankAngle) * blinkDist, z.r);
            this.vfx.spawnShadowBlink(z.x, z.z, bx, bz, z.yaw);
            playShadowBlink();
            if (this.coop?.isHost) {
              this.callbacks.onCoopSend?.(
                {
                  t: 'enemy_fx',
                  k: 'phantom_blink',
                  x: Math.round(z.x * 10) / 10,
                  z: Math.round(z.z * 10) / 10,
                  x1: Math.round(bx * 10) / 10,
                  z1: Math.round(bz * 10) / 10,
                },
                'relay',
              );
            }
            z.x = bx;
            z.z = bz;
          }
        } else if (z.kind === 'pyro_juggernaut') {
          // Magma Juggernaut: lobs arcing molten mortar shells that leave blazing enemy lava pools!
          if (dist < 8.5) spd *= 0.45;
          z.spitCd -= dt;
          if (z.spitCd <= 0 && dist < 17.5 && dist > 3.5) {
            z.spitCd = this.difficulty === 'nightmare' ? 3.8 : 4.8;
            playMortarLaunch();
            this.vfx.spawnBurst(z.x, 2.2, z.z, '#FB923C', 9, 6.2, 0.95);
            const mxPos = Math.max(-ARENA_HALF + 3, Math.min(ARENA_HALF - 3, tx + (Math.random() - 0.5) * 2.4));
            const mzPos = Math.max(-ARENA_HALF + 3, Math.min(ARENA_HALF - 3, tz + (Math.random() - 0.5) * 2.4));
            this.spawnMortarZone(z.x, z.z, mxPos, mzPos, Math.round(z.damage * 0.85));
          }
        } else if (z.kind === 'bomber') {
          // Volatile Bomber: self-detonates if rushing point-blank!
          if (dist < 1.95 && !z.dead) {
            z.dead = true;
            z.hp = 0;
            this.scene.remove(z.rig.root);
            releaseZombieRig3D(z.rig);
            this.spawnDeathEffects('bomber', z.x, z.z);
            continue;
          }
        } else if (z.kind === 'shaman') {
          // Blood Shaman: keeps mid-range & channels green-violet healing pulse + tether beams for nearby horde!
          if (dist < 9.5) spd *= 0.25;
          z.shamanHealCd = (z.shamanHealCd ?? 2.8) - dt;
          if (z.shamanHealCd <= 0 && dist < 19) {
            z.shamanHealCd = this.difficulty === 'nightmare' ? 3.6 : 4.8;
            this.vfx.spawnShockwave(z.x, z.z, 7.6, '#A855F7', 0.48);
            this.vfx.spawnShockwave(z.x, z.z, 6.2, '#4ADE80', 0.42);
            this.vfx.spawnBurst(z.x, 1.8, z.z, '#4ADE80', 9, 5.2, 0.88);
            playShamanHealSound();
            if (this.coop?.isHost) {
              this.callbacks.onCoopSend?.({ t: 'enemy_fx', k: 'shaman_heal', x: Math.round(z.x * 10) / 10, z: Math.round(z.z * 10) / 10 }, 'relay');
            }
            let beamCount = 0;
            for (const oz of this.zombies) {
              if (oz.dead || oz.hp <= 0 || oz.id === z.id) continue;
              if (Math.hypot(oz.x - z.x, oz.z - z.z) <= 7.6) {
                const heal = Math.round(oz.maxHp * (oz.kind === 'boss' ? 0.04 : 0.2));
                oz.hp = Math.min(oz.maxHp, oz.hp + heal);
                if (beamCount < 5) {
                  this.vfx.spawnBeam(z.x, 1.75, z.z, oz.x, 1.0, oz.z, '#4ADE80', false, 0.34);
                  beamCount += 1;
                }
              }
            }
          }
        } else if (z.kind === 'sniper') {
          // Cyber Sniper: stops at range, draws 1.15s crimson lock-on laser, then fires high-speed rail bolt + crimson beam!
          if ((z.sniperAimTimer ?? 0) > 0) {
            spd *= 0.05;
            z.sniperAimTimer = (z.sniperAimTimer ?? 0) - dt;
            if ((z.sniperAimTimer ?? 0) > 0.35) {
              z.sniperTargetX = tx;
              z.sniperTargetZ = tz;
            }
            if ((z.sniperAimTimer ?? 0) <= 0) {
              const sdx = (z.sniperTargetX ?? tx) - z.x;
              const sdz = (z.sniperTargetZ ?? tz) - z.z;
              const sd = Math.hypot(sdx, sdz) || 1;
              const ux = sdx / sd;
              const uz = sdz / sd;
              const pSpd = 23.5 * diffSpec.speedMult;
              this.spawnEnemyProjectile(z.x, z.z, ux * pSpd, uz * pSpd, Math.round(z.damage * 1.15), 'sniper');
              this.vfx.spawnBeam(z.x, 1.25, z.z, z.x + ux * 18, 1.1, z.z + uz * 18, '#F43F5E', true, 0.2);
              this.vfx.spawnBurst(z.x, 1.25, z.z, '#F43F5E', 10, 8.5, 0.9);
              playLaserFire();
            }
          } else {
            if (dist < 13.5) spd *= 0.25;
            z.spitCd -= dt;
            if (z.spitCd <= 0 && dist < 21 && dist > 4.5) {
              z.spitCd = this.difficulty === 'nightmare' ? 3.2 : 4.4;
              z.sniperAimTimer = 1.15;
              z.sniperTargetX = tx;
              z.sniperTargetZ = tz;
              playSniperLockSound();
              if (this.coop?.isHost) {
                this.callbacks.onCoopSend?.(
                  {
                    t: 'enemy_fx',
                    k: 'sniper_lock',
                    x: Math.round(z.x * 10) / 10,
                    z: Math.round(z.z * 10) / 10,
                    x1: Math.round(tx * 10) / 10,
                    z1: Math.round(tz * 10) / 10,
                  },
                  'relay',
                );
              }
            }
          }
        }

        const [nx, nz] = this.moveWithObstacles(z.x, z.z, z.x + ((dx / dist) * spd + z.vx) * dt, z.z + ((dz / dist) * spd + z.vz) * dt, z.r * 0.85);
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
        // Re-clamp zombie outside buildings/containers after crowd separation so crowds never shove zombies through walls!
        const [czx, czz] = this.pushOutOfObstacles(z.x, z.z, z.r * 0.85);
        z.x = czx;
        z.z = czz;

        if (z.useInstanced) {
          if (z.rig.root.visible) z.rig.root.visible = false;
        } else {
          if (!z.rig.root.visible) z.rig.root.visible = true;
          if (z.rig.root.parent !== this.scene) this.scene.add(z.rig.root);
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
            burning: z.burnTimer > 0,
            chilled: z.slowTimer > 0,
            brittle: z.brittleMult > 1,
          });
        }
      }
      // Sync InstancedMesh batch horde in 4 total draw calls!
      const instItems: Array<{
        x: number;
        z: number;
        yaw: number;
        kind: 'walker' | 'runner';
        walkPhase: number;
        hitFlash: number;
        hitSquash: number;
        burning: boolean;
        chilled: boolean;
      }> = [];
      for (const z of this.zombies) {
        if (!z.dead && z.hp > 0 && z.useInstanced && (z.kind === 'walker' || z.kind === 'runner')) {
          instItems.push({
            x: z.x,
            z: z.z,
            yaw: z.yaw,
            kind: z.kind,
            walkPhase: z.walkPhase,
            hitFlash: z.hitFlash,
            hitSquash: z.hitSquash,
            burning: z.burnTimer > 0,
            chilled: z.slowTimer > 0,
          });
        }
      }
      this.hordeInstancer.sync(instItems);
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
        if (z.shockTimer > 0) z.shockTimer = Math.max(0, z.shockTimer - dt);
        z.x += (z.targetX - z.x) * Math.min(1, dt * 11);
        z.z += (z.targetZ - z.z) * Math.min(1, dt * 11);
        let dy = z.targetYaw - z.yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        z.yaw += dy * Math.min(1, dt * 12);
        z.walkPhase += dt * (z.kind === 'runner' ? 14 : 7.5);
        if (z.useInstanced) {
          if (z.rig.root.visible) z.rig.root.visible = false;
        } else {
          if (!z.rig.root.visible) z.rig.root.visible = true;
          if (z.rig.root.parent !== this.scene) this.scene.add(z.rig.root);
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
            burning: z.burnTimer > 0,
            chilled: z.slowTimer > 0,
            brittle: z.brittleMult > 1,
          });
        }
      }
      // Sync InstancedMesh batch horde in 4 total draw calls!
      const instItems: Array<{
        x: number;
        z: number;
        yaw: number;
        kind: 'walker' | 'runner';
        walkPhase: number;
        hitFlash: number;
        hitSquash: number;
        burning: boolean;
        chilled: boolean;
      }> = [];
      for (const z of this.zombies) {
        if (!z.dead && z.hp > 0 && z.useInstanced && (z.kind === 'walker' || z.kind === 'runner')) {
          instItems.push({
            x: z.x,
            z: z.z,
            yaw: z.yaw,
            kind: z.kind,
            walkPhase: z.walkPhase,
            hitFlash: z.hitFlash,
            hitSquash: z.hitSquash,
            burning: z.burnTimer > 0,
            chilled: z.slowTimer > 0,
          });
        }
      }
      this.hordeInstancer.sync(instItems);
    }

    // Contact Damage to local player
    if (!this.downed && this.invuln <= 0) {
      for (const z of this.zombies) {
        if (z.hp <= 0) continue;
        if (Math.hypot(this.px - z.x, this.pz - z.z) < z.r + 0.65) {
          if (z.affix === 'vampiric') {
            z.hp = Math.min(z.maxHp, z.hp + Math.round(z.maxHp * 0.12));
            this.vfx.spawnBurst(z.x, 1.2, z.z, '#F43F5E', 6, 4.5, 0.8);
          }
          this.applySelfDamage(z.damage, z.x, z.z);
          if (!this.running) return;
          break;
        }
      }
    }

    // 8. Pickups & Level-Up (hover cleanly above grass/sidewalks!)
    let leveledUp = false;
    for (let i = this.pickups.length - 1; i >= 0; i -= 1) {
      const pk = this.pickups[i];
      if (pk.life !== undefined) {
        pk.life -= dt;
        if (pk.life <= 0) {
          this.vfx.releasePickupMesh(pk.kind, pk.mesh);
          this.pickups.splice(i, 1);
          continue;
        }
        pk.mesh.visible = pk.life > 6 || Math.sin(this.time * 18) > -0.2;
      }
      pk.mesh.rotation.y += dt * 3.2;
      pk.mesh.position.y = 0.08 + Math.sin(this.time * 4.5 + pk.phase) * 0.1;

      if (!this.downed) {
        const dx = this.px - pk.x;
        const dz = this.pz - pk.z;
        const dist = Math.hypot(dx, dz) || 1;
        const isMedkit = pk.kind === 'medkit';
        const needsHeal = this.hp < this.maxHp;
        // Preserve medkits on the ground at full HP so players never accidentally waste them!
        if (isMedkit && !needsHeal) {
          pk.magnetized = false;
          continue;
        }
        const effectiveRadius = isMedkit
          ? this.hp < this.maxHp * 0.96
            ? Math.min(pickupRadius, 4.2)
            : 1.15
          : pickupRadius;
        if (dist < effectiveRadius || pk.magnetized) {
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
              const xpUltBoost = Math.min(20, Math.max(2.0, (pk.value / Math.max(25, this.xpNext)) * 22 * ultChargeMult));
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
            const spHealMult = activeSp === 'hazmat_regen' ? 1.4 : 1.0;
            const effectiveVal = Math.round(pk.value * spHealMult);
            const healed = Math.max(1, Math.min(this.maxHp - this.hp, effectiveVal));
            this.hp = Math.min(this.maxHp, this.hp + effectiveVal);
            if (activeSp === 'hazmat_regen') this.bioSpeedTimer = 3.0;
            this.vfx.spawnShockwave(this.px, this.pz, 2.6, '#4ADE80', 0.34);
            this.vfx.spawnBurst(this.px, 1.1, this.pz, '#4ADE80', 14, 6.2);
            this.floatDmgs.push({
              x: this.px,
              y: 2.3,
              z: this.pz,
              text: `+${Math.round(healed)} HP`,
              color: '#4ADE80',
              crit: false,
              life: 0.95,
              maxLife: 0.95,
            });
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

    // 8b. Tactical Supply Drop Event (Full Solo & Co-op Sync! Any alive squadmate can capture!)
    if (this.supplyState.active) {
      this.supplyDropRig.ring.scale.setScalar(1 + Math.sin(this.time * 5.5) * 0.05);
    }
    if (this.isHostOrSolo()) {
      if (!this.supplyState.active) {
        this.supplyCd -= dt;
        if (this.supplyCd <= 0) {
          const alive = this.getAlivePlayers();
          const anchor = alive.length > 0 ? alive[Math.floor(Math.random() * alive.length)] : { x: this.px, z: this.pz };
          const sa = Math.random() * Math.PI * 2;
          const sd = 13 + Math.random() * 7;
          const [sx, sz] = this.pushOutOfObstacles(anchor.x + Math.cos(sa) * sd, anchor.z + Math.sin(sa) * sd, 1.5);
          this.supplyState.active = true;
          this.supplyState.x = sx;
          this.supplyState.z = sz;
          this.supplyState.progress = 0;
          this.supplySyncCd = 0;
          this.supplyDropRig.root.position.set(sx, 0, sz);
          this.supplyDropRig.root.visible = true;
          this.vfx.spawnShockwave(sx, sz, 4.5, '#22C55E', 0.45);
          this.statusBanner = this.coop ? '战术空投已降落 · 全队前往绿圈占领！' : '战术空投已降落 · 前往绿圈占领！';
          this.statusBannerTimer = 3.2;
          if (this.coop?.isHost) {
            this.callbacks.onCoopSend?.(
              { t: 'supply_evt', op: 'spawn', x: Math.round(sx * 10) / 10, z: Math.round(sz * 10) / 10 },
              'broadcast',
            );
          }
        }
      } else {
        // Count alive players inside the capture zone (Host OR any Co-op teammate!)
        const alive = this.getAlivePlayers();
        let capturers = 0;
        for (const pl of alive) {
          if (Math.hypot(pl.x - this.supplyState.x, pl.z - this.supplyState.z) <= 3.4) capturers += 1;
        }
        const prevProg = this.supplyState.progress;
        if (capturers > 0) {
          this.supplyState.progress += dt * (1 + (capturers - 1) * 0.45);
          if (this.supplyState.progress >= this.supplyState.reqTime) {
            const ox = this.supplyState.x;
            const oz = this.supplyState.z;
            this.supplyState.active = false;
            this.supplyState.progress = 0;
            this.supplyDropRig.root.visible = false;
            this.supplyCd = this.doubleSupplyActive ? 22 : 42;
            playSupplyOpen();
            const supplyHeal = Math.round(40 * (1 + (this.meta.metaLevels.medic ?? 0) * 0.12));
            if (!this.downed) this.hp = Math.min(this.maxHp, this.hp + supplyHeal);
            this.vfx.spawnShockwave(ox, oz, 6.2, '#22C55E', 0.45);
            this.vfx.spawnBurst(ox, 1.1, oz, '#4ADE80', 22, 8.5, 1.1);
            const dropCount = this.doubleSupplyActive ? 6 : 3;
            for (let g = 0; g < dropCount; g += 1) {
              const ga = (g / dropCount) * Math.PI * 2;
              this.spawnPickup('gold', ox + Math.cos(ga) * 1.15, oz + Math.sin(ga) * 1.15, 6);
            }
            this.statusBanner = this.coop
              ? `小队空投开启 · +${supplyHeal} HP & 免费强化！`
              : `空投开启 · +${supplyHeal} HP & 免费强化！`;
            this.statusBannerTimer = 2.6;
            if (this.coop?.isHost) {
              this.callbacks.onCoopSend?.(
                {
                  t: 'supply_evt',
                  op: 'open',
                  x: Math.round(ox * 10) / 10,
                  z: Math.round(oz * 10) / 10,
                  heal: supplyHeal,
                  drops: dropCount,
                },
                'broadcast',
              );
            }
            leveledUp = true;
          }
        } else {
          this.supplyState.progress = Math.max(0, this.supplyState.progress - dt * 0.45);
        }
        if (this.coop?.isHost && this.supplyState.active) {
          this.supplySyncCd -= dt;
          if (this.supplySyncCd <= 0 && (capturers > 0 || prevProg > 0)) {
            this.supplySyncCd = 0.25;
            this.callbacks.onCoopSend?.(
              {
                t: 'supply_evt',
                op: 'prog',
                x: Math.round(this.supplyState.x * 10) / 10,
                z: Math.round(this.supplyState.z * 10) / 10,
                prog: Math.round(this.supplyState.progress * 100) / 100,
              },
              'broadcast',
            );
          }
        }
      }
    }

    if (leveledUp) {
      this.triggerSkillDraft();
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
            aura: this.currentAura,
            wLv: this.meta.weaponLevels?.[this.weapon] ?? 0,
            moving: this.moving,
            firing: this.firingNow,
            downed: this.downed,
            shield: this.shieldActive,
            saw: sawCount,
            sawE: sawEvolved,
            drn: droneCount,
            drnE: droneEvolved,
            ult: Math.min(100, Math.floor(this.ultCharge)),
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
          const zList: [number, number, number, number, number, number, number, number][] = [];
          for (let i = 0; i < Math.min(this.zombies.length, 70); i += 1) {
            const z = this.zombies[i];
            if (z.hp <= 0) continue;
            const flags =
              (z.burnTimer > 0 ? 1 : 0) |
              (z.slowTimer > 0 ? 2 : 0) |
              (z.brittleMult > 1 ? 4 : 0) |
              (z.bossEnraged ? 8 : 0) |
              (z.isGoblin ? 16 : 0);
            zList.push([
              z.id,
              ZOMBIE_KINDS.indexOf(z.kind),
              Math.round(z.x * 10),
              Math.round(z.z * 10),
              Math.round(z.yaw * 100),
              Math.ceil(z.hp),
              Math.ceil(z.maxHp),
              flags,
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

    // Lobby teammate name tags & playful hero emote bubble over 3D models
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
      for (const pb of this.pinBubbles) {
        if (pb.peerId !== 'lobby') continue;
        const [bx, by, bvis] = project(0, 2.65, 0);
        if (!bvis) continue;
        const alpha = Math.min(1, pb.life * 2.5);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '900 13px sans-serif';
        const tw = ctx.measureText(pb.text).width + 24;
        const rx = bx - tw / 2;
        const ry = by - 20;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#090D18';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(rx, ry, tw, 28, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#090D18';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pb.text, bx, ry + 14);
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    // Reusable Brawl-style Off-Screen Directional Edge Arrow Helper with meter distance!
    const drawEdgeArrow = (tx: number, tz: number, label: string, fillCol: string, rimCol: string) => {
      const refX = this.camX;
      const refZ = this.camZ;
      const dx = tx - refX;
      const dz = tz - refZ;
      const distM = Math.round(Math.hypot(dx, dz));
      const ang = Math.atan2(dz, dx);
      const padX = 42;
      const padTop = 74;
      const padBot = 54;
      const ix = Math.max(padX, Math.min(w - padX, w / 2 + Math.cos(ang) * (w * 0.44)));
      const iy = Math.max(padTop, Math.min(h - padBot, h / 2 + Math.sin(ang) * (h * 0.42)));

      ctx.save();
      // Rotating directional chevron tip
      ctx.save();
      ctx.translate(ix + Math.cos(ang) * 20, iy + Math.sin(ang) * 20);
      ctx.rotate(ang);
      ctx.fillStyle = rimCol;
      ctx.strokeStyle = '#090D18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-5, -6);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = fillCol;
      ctx.strokeStyle = '#090D18';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ix, iy, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ix, iy, 13.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, ix, iy - 3);
      ctx.fillStyle = '#FEF08A';
      ctx.font = '800 8px var(--font-mono), sans-serif';
      ctx.fillText(`${distM}m`, ix, iy + 7);
      ctx.restore();
    };

    // 1. X-Ray Silhouette Highlight (when player walks behind tall buildings/containers) + Overhead Player HP Bar
    const isNarrowView = w < 520;
    if (this.playerOccluded && !this.downed) {
      const [pcx, pcy, pcVis] = project(this.px, 0.95, this.pz);
      if (pcVis) {
        ctx.save();
        ctx.strokeStyle = '#38BDF8';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(pcx, pcy, isNarrowView ? 15 : 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Crisp directional aim arrow on X-Ray ring
        const [afx, afy] = project(this.px + Math.sin(this.yaw) * 1.4, 0.95, this.pz + Math.cos(this.yaw) * 1.4);
        const aimAng = Math.atan2(afy - pcy, afx - pcx);
        ctx.translate(pcx + Math.cos(aimAng) * (isNarrowView ? 19 : 23), pcy + Math.sin(aimAng) * (isNarrowView ? 19 : 23));
        ctx.rotate(aimAng);
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#090D18';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, -5);
        ctx.lineTo(-4, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    const [psx, psy, pvis] = project(this.px, 2.25, this.pz);
    if (pvis) {
      const bw = isNarrowView ? 40 : 50;
      const bh = isNarrowView ? 5.5 : 6.5;
      const bx = psx - bw / 2;
      const by = psy - bh / 2;
      ctx.fillStyle = 'rgba(9, 13, 24, 0.9)';
      ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      const ratio = Math.max(0, Math.min(1, this.hp / Math.max(1, this.maxHp)));
      ctx.fillStyle = this.downed ? '#E5A93C' : ratio > 0.35 ? '#22C55E' : '#EF4444';
      ctx.fillRect(bx, by, bw * ratio, bh);
      // Short overhead player status tag when Corroded / Chilled
      if (this.settings.statusVignette && !this.downed && (this.playerAcidTimer > 0 || this.playerChillTimer > 0)) {
        const isAcid = this.playerAcidTimer >= this.playerChillTimer;
        ctx.font = '900 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.strokeStyle = 'rgba(0,0,0,0.9)';
        ctx.lineWidth = 3;
        const stTxt = isAcid ? '☣ 腐蚀' : '❄ 冰缓';
        ctx.strokeText(stTxt, psx, by - 4);
        ctx.fillStyle = isAcid ? '#A3E635' : '#7DD3FC';
        ctx.fillText(stTxt, psx, by - 4);
      }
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

    // 3. Zombie Health Bars + Elite Affix Tags + Offscreen Boss Edge Indicator
    for (const z of this.zombies) {
      if (z.dead || z.hp <= 0) continue;
      if (z.kind !== 'boss' && z.kind !== 'brute' && z.kind !== 'pyro_juggernaut' && !z.affix && z.hp >= z.maxHp) continue;
      const barY = z.kind === 'boss' ? 4.4 : z.kind === 'brute' || z.kind === 'pyro_juggernaut' ? 2.85 : 2.1;
      const [sx, sy, vis] = project(z.x, barY, z.z);
      if (vis && sx >= -20 && sx <= w + 20 && sy >= -20 && sy <= h + 20) {
        const bw = z.kind === 'boss' ? (isNarrowView ? 66 : 78) : z.kind === 'brute' ? (isNarrowView ? 34 : 42) : (isNarrowView ? 22 : 28);
        const bh = z.kind === 'boss' ? (isNarrowView ? 6 : 7) : (isNarrowView ? 4 : 4.5);
        ctx.fillStyle = 'rgba(12, 15, 20, 0.82)';
        ctx.fillRect(sx - bw / 2 - 1, sy - bh / 2 - 1, bw + 2, bh + 2);
        ctx.fillStyle = z.kind === 'boss' ? '#E5A93C' : z.affix ? ELITE_AFFIX_META[z.affix].color : '#DC2626';
        ctx.fillRect(sx - bw / 2, sy - bh / 2, bw * Math.max(0, z.hp / z.maxHp), bh);
        if (z.affix) {
          const af = ELITE_AFFIX_META[z.affix];
          ctx.font = '900 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.strokeStyle = 'rgba(0,0,0,0.92)';
          ctx.lineWidth = 3;
          const afTxt = `${af.icon}${af.nameZh}`;
          ctx.strokeText(afTxt, sx, sy - bh / 2 - 3);
          ctx.fillStyle = af.color;
          ctx.fillText(afTxt, sx, sy - bh / 2 - 3);
        }
      } else if (z.kind === 'boss') {
        drawEdgeArrow(z.x, z.z, 'BOSS', '#B91C1C', '#FACC15');
      }
      // Cyber Sniper Crimson Lock-On Laser Sightline!
      if (z.kind === 'sniper' && (z.sniperAimTimer ?? 0) > 0 && z.sniperTargetX !== undefined && z.sniperTargetZ !== undefined) {
        const [x0, y0, v0] = project(z.x, 1.25, z.z);
        const [x1, y1, v1] = project(z.sniperTargetX, 1.0, z.sniperTargetZ);
        if (v0 && v1) {
          const urgent = (z.sniperAimTimer ?? 0) < 0.35;
          ctx.save();
          ctx.strokeStyle = urgent ? '#FEF08A' : '#F43F5E';
          ctx.lineWidth = urgent ? 3 : 1.6;
          ctx.setLineDash(urgent ? [] : [6, 4]);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Co-op Guest synced Sniper crimson laser sightlines!
    for (const sl of this.clientSniperLines) {
      const [x0, y0, v0] = project(sl.x0, 1.25, sl.z0);
      const [x1, y1, v1] = project(sl.x1, 1.0, sl.z1);
      if (v0 && v1) {
        const urgent = sl.life < 0.35;
        ctx.save();
        ctx.strokeStyle = urgent ? '#FEF08A' : '#F43F5E';
        ctx.lineWidth = urgent ? 3 : 1.6;
        ctx.setLineDash(urgent ? [] : [6, 4]);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3a. Downed Co-op Teammates Off-Screen SOS Edge Arrows & Medkits (when HP < 85%)!
    for (const rp of this.remotePeers.values()) {
      if (!rp.downed) continue;
      const [rx, ry, rvis] = project(rp.x, 1.4, rp.z);
      if (!rvis || rx < 20 || rx > w - 20 || ry < 20 || ry > h - 20) {
        drawEdgeArrow(rp.x, rp.z, '救人', '#D97706', '#FEF08A');
      }
    }
    if (!this.downed && this.hp / Math.max(1, this.maxHp) < 0.85) {
      let nearestMed: ActivePickup | null = null;
      let medDist = Infinity;
      for (const pk of this.pickups) {
        if (pk.kind !== 'medkit') continue;
        const d = Math.hypot(pk.x - this.px, pk.z - this.pz);
        if (d < medDist) {
          medDist = d;
          nearestMed = pk;
        }
      }
      if (nearestMed) {
        const [mx2, my2, mvis] = project(nearestMed.x, 0.7, nearestMed.z);
        if (!mvis || mx2 < 20 || mx2 > w - 20 || my2 < 20 || my2 > h - 20) {
          drawEdgeArrow(nearestMed.x, nearestMed.z, '+血', '#16A34A', '#86EFAC');
        }
      }
    }

    // 3a-2. Stage Mode Tactical Shrine Encounter Label / Off-Screen Gold Edge Arrow
    if (this.shrineState.active && !this.shrineState.used) {
      const [sx2, sy2, svis] = project(this.shrineState.x, 2.8, this.shrineState.z);
      const sLbl =
        this.shrineState.kind === 'blessing'
          ? '✨ 圣光祭坛'
          : this.shrineState.kind === 'blood_altar'
            ? '🩸 猩红血契'
            : '🏆 战备神龛';
      if (svis && sx2 >= 24 && sx2 <= w - 24 && sy2 >= 24 && sy2 <= h - 24) {
        ctx.font = '900 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.strokeStyle = 'rgba(0,0,0,0.9)';
        ctx.lineWidth = 3.2;
        ctx.strokeText(sLbl, sx2, sy2 - 6);
        ctx.fillStyle = '#FACC15';
        ctx.fillText(sLbl, sx2, sy2 - 6);
        if (this.shrineState.progress > 0) {
          const bw = 60;
          ctx.fillStyle = 'rgba(12, 15, 20, 0.85)';
          ctx.fillRect(sx2 - bw / 2 - 1, sy2 - 4, bw + 2, 7);
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(sx2 - bw / 2, sy2 - 3, bw * Math.min(1, this.shrineState.progress / 1.5), 5);
        }
      } else {
        drawEdgeArrow(this.shrineState.x, this.shrineState.z, '祭坛', '#7C3AED', '#FACC15');
      }
    }

    // 3a-3. Floating 3D Comic Speech Bubbles for Co-op Tactical Pins!
    for (const pb of this.pinBubbles) {
      if (pb.peerId === 'lobby') continue;
      const [bx, by, bvis] = project(pb.x, 2.85, pb.z);
      if (!bvis) continue;
      const alpha = Math.min(1, pb.life * 2.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 12px sans-serif';
      const tw = ctx.measureText(pb.text).width + 20;
      const rx = bx - tw / 2;
      const ry = by - 22;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#090D18';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(rx, ry, tw, 25, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pb.color;
      ctx.fillRect(rx + 4, ry + 4, 4, 17);
      ctx.fillStyle = '#090D18';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pb.text, bx + 2, ry + 13);
      ctx.restore();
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
        drawEdgeArrow(this.supplyState.x, this.supplyState.z, '空投', '#15803D', '#86EFAC');
      }
    }

    // 3c. Stage Mode Active 3D Warp Portal Label / Off-Screen Cyan Edge Beacon
    // + Interactive Trap Labels, Bomb Defusal Beacon & Defense Tower HUD!
    for (const tr of this.arena.traps) {
      if (tr.cd > 0 && tr.activeTimer <= 0) continue;
      const [tx2, ty2, tvis] = project(tr.x, 2.2, tr.z);
      if (!tvis || tx2 < 16 || tx2 > w - 16 || ty2 < 16 || ty2 > h - 16) continue;
      ctx.font = '900 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.strokeStyle = 'rgba(0,0,0,0.92)';
      ctx.lineWidth = 3;
      const lbl =
        tr.activeTimer > 0
          ? `⚡ 运行中 ${tr.activeTimer.toFixed(0)}s`
          : tr.kind === 'electric_grid'
            ? '⚡ 踩下通电'
            : tr.kind === 'crane_drop'
              ? '⚓ 吊车砸落'
              : '🔫 机枪掩体';
      ctx.strokeText(lbl, tx2, ty2);
      ctx.fillStyle = tr.kind === 'crane_drop' ? '#FB923C' : tr.kind === 'turret_bunker' ? '#FACC15' : '#38BDF8';
      ctx.fillText(lbl, tx2, ty2);
    }
    if (this.bombEvent.active) {
      const [bx2, by2, bvis] = project(this.bombEvent.x, 2.3, this.bombEvent.z);
      if (bvis && bx2 >= 20 && bx2 <= w - 20 && by2 >= 20 && by2 <= h - 20) {
        ctx.font = '900 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.strokeStyle = 'rgba(0,0,0,0.92)';
        ctx.lineWidth = 3.2;
        const bTxt = `💣 拆弹 ${Math.ceil(this.bombEvent.timer)}s`;
        ctx.strokeText(bTxt, bx2, by2 - 6);
        ctx.fillStyle = '#FB7185';
        ctx.fillText(bTxt, bx2, by2 - 6);
        const bw = 56;
        ctx.fillStyle = 'rgba(12,15,20,0.85)';
        ctx.fillRect(bx2 - bw / 2 - 1, by2 - 4, bw + 2, 6);
        ctx.fillStyle = '#4ADE80';
        ctx.fillRect(bx2 - bw / 2, by2 - 3, bw * Math.min(1, this.bombEvent.progress / 2.4), 4);
      } else {
        drawEdgeArrow(this.bombEvent.x, this.bombEvent.z, '拆弹', '#DC2626', '#FEF08A');
      }
    }
    if (this.gameMode === 'defense') {
      const [dx2, dy2, dvis] = project(0, 6.2, 0);
      if (dvis && dx2 >= 20 && dx2 <= w - 20 && dy2 >= 20 && dy2 <= h - 20) {
        const bw = 76;
        ctx.font = '900 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.strokeStyle = 'rgba(0,0,0,0.9)';
        ctx.lineWidth = 3;
        ctx.strokeText(`🛡 信号塔 ${Math.ceil(this.defenseTowerHp)}/${this.defenseTowerMaxHp}`, dx2, dy2 - 6);
        ctx.fillStyle = '#7DD3FC';
        ctx.fillText(`🛡 信号塔 ${Math.ceil(this.defenseTowerHp)}/${this.defenseTowerMaxHp}`, dx2, dy2 - 6);
        ctx.fillStyle = 'rgba(12,15,20,0.88)';
        ctx.fillRect(dx2 - bw / 2 - 1, dy2 - 4, bw + 2, 7);
        ctx.fillStyle = this.defenseTowerHp / this.defenseTowerMaxHp > 0.35 ? '#38BDF8' : '#EF4444';
        ctx.fillRect(dx2 - bw / 2, dy2 - 3, bw * Math.max(0, this.defenseTowerHp / this.defenseTowerMaxHp), 5);
      } else {
        drawEdgeArrow(0, 0, '信号塔', '#0284C7', '#7DD3FC');
      }
    }
    if (this.gameMode === 'stage' && this.stagePhase === 'clear') {
      const [px2, py2, pVis] = project(0, 3.9, 0);
      const portalTxt = this.coop
        ? `传送门 (${this.stagePortalInCount}/${this.stagePortalNeeded})${this.stagePortalTimer > 0 ? ` ${Math.ceil(this.stagePortalTimer)}s` : ''}`
        : '进入传送门 → 下一关';
      if (pVis && px2 >= 24 && px2 <= w - 24 && py2 >= 24 && py2 <= h - 24) {
        ctx.font = '900 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.strokeStyle = 'rgba(0,0,0,0.9)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(portalTxt, px2, py2);
        ctx.fillStyle = '#38BDF8';
        ctx.fillText(portalTxt, px2, py2);
      } else {
        drawEdgeArrow(0, 0, '传送门', '#312E81', '#38BDF8');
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

    // 5. Crisp Floating Damage Numbers & Giant Hero Callouts (e.g. ⚡ 极限闪避!)
    for (const f of this.floatDmgs) {
      const isCallout = (f.scale ?? 1) > 1.05;
      if (!this.settings.damageNumbers && !isCallout) continue;
      const [sx, sy, vis] = project(f.x, f.y, f.z);
      if (!vis) continue;
      const progress = 1 - f.life / Math.max(0.01, f.maxLife);
      const alpha = Math.min(1, (f.life / f.maxLife) * 2.2);
      const pop = isCallout ? (progress < 0.14 ? 0.72 + (progress / 0.14) * 0.42 : 1.0 + Math.max(0, 0.14 - (progress - 0.14) * 0.45)) : 1;
      const basePx = isCallout
        ? Math.round((isNarrowView ? 17 : 21) * (f.scale ?? 1) * pop)
        : f.crit
          ? isNarrowView ? 15 : 18
          : isNarrowView ? 11 : 13;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = f.crit || isCallout
        ? `900 ${basePx}px var(--font-mono), "Microsoft YaHei", sans-serif`
        : `700 ${basePx}px var(--font-mono), sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (isCallout) {
        ctx.shadowColor = f.color;
        ctx.shadowBlur = 14;
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.92)';
      ctx.lineWidth = isCallout ? 5.5 : 3.5;
      ctx.lineJoin = 'round';
      ctx.strokeText(f.text, sx, sy);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, sx, sy);
      ctx.restore();
    }

    // 6. Low-HP / Hurt Red Vignette (toggleable via 受击提示!)
    if (this.settings.hitIndicator) {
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
    }

    // 6b. Screen-edge Green Acid / Blue Frost Status Vignette (toggleable via 状态暗角!)
    if (this.settings.statusVignette && !this.downed && this.playerAcidTimer > 0) {
      const aVig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.max(w, h) * 0.72);
      aVig.addColorStop(0, 'rgba(0,0,0,0)');
      aVig.addColorStop(1, `rgba(132, 204, 22, ${Math.min(0.32, this.playerAcidTimer * 0.25)})`);
      ctx.fillStyle = aVig;
      ctx.fillRect(0, 0, w, h);
    } else if (this.settings.statusVignette && !this.downed && this.playerChillTimer > 0) {
      const fVig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.max(w, h) * 0.72);
      fVig.addColorStop(0, 'rgba(0,0,0,0)');
      fVig.addColorStop(1, `rgba(56, 189, 248, ${Math.min(0.32, this.playerChillTimer * 0.22)})`);
      ctx.fillStyle = fVig;
      ctx.fillRect(0, 0, w, h);
    }

    // 6c. Directional Red Hit-Indicator Arcs pointing toward attacker (toggleable via 受击提示!)
    if (this.settings.hitIndicator && this.hitArcs.length > 0 && !this.downed) {
      const arcR = Math.min(w, h) * 0.22;
      for (const ha of this.hitArcs) {
        const alpha = Math.min(1, (ha.life / ha.maxLife) * 1.35);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#EF4444';
        ctx.shadowColor = '#EF4444';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, arcR, ha.angle - 0.36, ha.angle + 0.36);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 7. Boss Incoming / Co-op Status Banner (offset cleanly below Boss bar & hidden while Skill Dock is open!)
    const hs = this.hudScale;
    const hasBoss = this.zombies.some((z) => z.kind === 'boss' && z.hp > 0);
    const bannerY = this.hudOffsetY + (hasBoss ? (this.hudIsPortrait ? 196 : 162) : this.hudIsPortrait ? 94 : 78) * hs;
    if (this.statusBannerTimer > 0 && this.statusBanner && !this.choosingSkill) {
      const bw = Math.min(w - 24, 330 * hs);
      const bh = 30 * hs;
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.statusBannerTimer);
      ctx.fillStyle = 'rgba(13, 24, 52, 0.9)';
      ctx.fillRect(w / 2 - bw / 2, bannerY, bw, bh);
      ctx.fillStyle = '#FFD028';
      ctx.font = `800 ${Math.max(10, Math.round(13 * hs))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.statusBanner, w / 2, bannerY + bh / 2);
      ctx.restore();
    }

    // 8. Virtual Touch / Drag Joystick (Dynamic OR Fixed Bottom-Left Anchor!)
    if (this.joystick.active) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.joystick.ox, this.joystick.oy, 44 * hs, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = Math.max(1.5, 2 * hs);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(this.joystick.cx, this.joystick.cy, 17 * hs, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(229, 169, 60, 0.78)';
      ctx.fill();
      ctx.restore();
    } else if (this.settings.joystickMode === 'fixed' && !this.downed) {
      const fx = this.hudOffsetX + (this.hudIsPortrait ? 78 : 96) * hs;
      const fy = h - (this.hudIsPortrait ? 148 : 142) * hs;
      ctx.save();
      ctx.beginPath();
      ctx.arc(fx, fy, 42 * hs, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = Math.max(1.2, 1.6 * hs);
      ctx.setLineDash([5 * hs, 5 * hs]);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(fx, fy, 14 * hs, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(229, 169, 60, 0.34)';
      ctx.fill();
      ctx.restore();
    }

    // 9. Top-Left Circular Tactical Radar Minimap (圆形小地图 — proportionally synced 1:1 with HUD scale!)
    if (this.settings.showMinimap) {
      const rad = (this.hudIsPortrait ? 33 : 46) * hs;
      const cx = this.hudOffsetX + (this.hudIsPortrait ? 10 : 14) * hs + rad;
      const cy = this.hudOffsetY + (this.hudIsPortrait ? 10 : 12) * hs + rad;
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

      // Dropped Medkits on Radar (crisp emerald '+' cross so players can kite back to them!)
      ctx.fillStyle = '#4ADE80';
      for (const pk of this.pickups) {
        if (pk.kind !== 'medkit') continue;
        const mx = cx + (pk.x - centerX) * scale;
        const my = cy + (pk.z - centerZ) * scale;
        if ((mx - cx) * (mx - cx) + (my - cy) * (my - cy) > (rad - 3) * (rad - 3)) continue;
        ctx.fillRect(mx - 3, my - 1, 6, 2);
        ctx.fillRect(mx - 1, my - 3, 2, 6);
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
        if (z.isGoblin) {
          const clamped = d > rad - 5 ? (rad - 5) / (d || 1) : 1;
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(cx + dx * clamped, cy + dy * clamped, 3.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (z.kind === 'boss') {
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

      // Stage Mode Active Warp Portal Beacon on Minimap (clamped glowing cyan-indigo ring!)
      if (this.gameMode === 'stage' && this.stagePhase === 'clear') {
        const dx = (0 - centerX) * scale;
        const dy = (0 - centerZ) * scale;
        const d = Math.hypot(dx, dy);
        const clamped = d > rad - 6 ? (rad - 6) / (d || 1) : 1;
        const pxm = cx + dx * clamped;
        const pym = cy + dy * clamped;
        ctx.fillStyle = '#6366F1';
        ctx.beginPath();
        ctx.arc(pxm, pym, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.8;
        ctx.stroke();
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
      const arrowS = Math.max(0.75, hs);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-aimAngle + Math.PI);
      ctx.scale(arrowS, arrowS);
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
      ctx.lineWidth = Math.max(1.5, 2 * hs);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, rad + 2.5 * hs, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.lineWidth = Math.max(1.2, 1.5 * hs);
      ctx.stroke();
      // Crisp 'N' North badge
      const nBadgeR = Math.max(6, 7.5 * hs);
      ctx.fillStyle = 'rgba(15, 20, 28, 0.92)';
      ctx.beginPath();
      ctx.arc(cx, cy - rad, nBadgeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E5A93C';
      ctx.font = `900 ${Math.max(7, Math.round(8.5 * hs))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', cx, cy - rad + 0.5 * hs);
      ctx.restore();
    }

    ctx.restore();
  }

  private loop = (now: number) => {
    if (this.disposed || this.renderPaused) return;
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
      if (this.lobbyDemoTimer > 0 && this.lobbyDemoWeapon) {
        this.lobbyDemoTimer = Math.max(0, this.lobbyDemoTimer - dt);
        this.lobbyDemoFireCd -= dt;
        // Gentle sweeping aim INTO the screen (-Z, away from camera) during the 2.0s live fire demo!
        const sweepP = 1 - this.lobbyDemoTimer / 2.0;
        this.lobbyYaw = Math.PI + Math.sin(sweepP * Math.PI * 2) * 0.38;
        if (this.lobbyDemoFireCd <= 0) {
          const spec = WEAPON_MAP[this.lobbyDemoWeapon];
          this.emitLobbyDemoShot(this.lobbyDemoWeapon);
          const rate = spec ? Math.max(1.8, Math.min(11, spec.fireRate)) : 4;
          this.lobbyDemoFireCd = 1 / rate;
        }
        if (this.lobbyDemoTimer <= 0) {
          this.lobbyDemoWeapon = null;
          this.syncLobbyLoadout(this.meta.selectedOutfit, this.meta.selectedWeapon, false);
          this.lobbyYaw = 0.22;
          this.lobbyAutoSpin = true;
        }
      } else if (this.lobbyAutoSpin) {
        this.lobbyYaw += dt * 0.36;
      }
      this.recoil = Math.max(0, this.recoil - dt * 7);
      this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 14);
      if (this.lobbyEmoteTimer > 0) {
        this.lobbyEmoteTimer = Math.max(0, this.lobbyEmoteTimer - dt);
        this.lobbyYaw += dt * 9.5;
      }
      for (let i = this.pinBubbles.length - 1; i >= 0; i -= 1) {
        this.pinBubbles[i].life -= dt;
        if (this.pinBubbles[i].life <= 0) this.pinBubbles.splice(i, 1);
      }
      this.lobbyPad.rotation.y = -this.time * 0.3;
      if (this.playerRig) {
        const hopY = this.lobbyEmoteTimer > 0 ? Math.sin((this.lobbyEmoteTimer / 0.65) * Math.PI) * 0.52 : 0;
        this.playerRig.root.position.set(0, hopY, 0);
        this.playerRig.root.rotation.y = this.lobbyYaw;
        this.playerRig.root.rotation.x = 0;
        const idleFlash = (this.time % 3.6) < 0.06 || this.lobbyEmoteTimer > 0.45 ? 0.8 : 0;
        const activeFlash = this.lobbyDemoTimer > 0 ? this.muzzleFlash : idleFlash;
        const activeRecoil = this.lobbyDemoTimer > 0 ? this.recoil : idleFlash * 0.5;
        updateSurvivorRig3D(this.playerRig, {
          time: this.time,
          dt,
          walkPhase: 0,
          moving: false,
          recoil: activeRecoil,
          muzzleFlash: activeFlash,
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
      } else if (this.slowMoTimer > 0) {
        this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
        this.stepSimulation(dt * 0.28);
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
    const killZoom = this.bossKillCamTimer > 0 ? Math.sin((this.bossKillCamTimer / 0.65) * Math.PI) * 4.5 : 0;
    const combatCamX = this.camX + sx;
    const combatCamY = 20.5 + pf * 15.5 - killZoom;
    const combatCamZ = this.camZ + 17.5 + pf * 7.5 + sz - killZoom * 0.85;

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
    this.hordeInstancer.dispose();
    this.vfx.clearAll();
    this.renderer.dispose();
  }
}
