import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import CheckroomRoundedIcon from '@mui/icons-material/CheckroomRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import FullscreenExitRoundedIcon from '@mui/icons-material/FullscreenExitRounded';
import FullscreenRoundedIcon from '@mui/icons-material/FullscreenRounded';
import GpsFixedRoundedIcon from '@mui/icons-material/GpsFixedRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import MusicNoteRoundedIcon from '@mui/icons-material/MusicNoteRounded';
import MusicOffRoundedIcon from '@mui/icons-material/MusicOffRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import VolumeOffRoundedIcon from '@mui/icons-material/VolumeOffRounded';
import VolumeUpRoundedIcon from '@mui/icons-material/VolumeUpRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Link, useSearchParams } from 'react-router';

import { api, getJson } from '../../api/client';
import { useSession } from '../../hooks/usePermission';
import { useI18n } from '../../i18n';
import { loadArcadeForUser, useArcadeStore } from '../../store/arcade';
import { playArcadeSound } from '../../utils/arcadeAudio';
import {
  ArcadeRoomClient,
  type ArcadeServerMessage,
  type RoomPlayer,
  type RoomState,
} from '../../utils/arcadeRoom';
import { saveGuestMatch, shouldSubmitCloudMatch } from '../../utils/guestMatches';
import {
  ACHIEVEMENTS,
  AURA_MAP,
  BLACK_MARKET_ITEMS,
  CHALLENGE_CONTRACTS,
  CHIP_DRAW5_COST,
  CHIP_DRAW_COST,
  CHIP_PERK_META,
  CHIP_RARITY_META,
  CHIP_STAT_META,
  COOP_PINS,
  DEFAULT_KEYBINDS,
  DIFFICULTIES,
  DIFFICULTY_MAP,
  IN_RUN_RELIC_MAP,
  MAP_SPECS,
  MAX_WEAPON_LEVEL,
  META_UPGRADES,
  OUTFIT_MAP,
  PRE_RUN_SUPPLIES,
  PRE_RUN_SUPPLY_MAP,
  RUN_SKILL_MAP,
  SEASON_PASS_REWARDS,
  STAR_POWER_MAP,
  SYNERGY_MAP,
  TOTAL_STAGE_FLOORS,
  WEAPONS,
  WEAPON_MAP,
  WEAPON_SKIN_MAP,
  ZOMBIE_CODEX,
  computeContractGoldMult,
  computeEquippedChipBonuses,
  formatKeybindLabel,
  formatStageCode,
  generateDailyBounties,
  getBestiaryMasteryInfo,
  getBlackMarketItemCost,
  getMetaUpgradeCost,
  getSeasonLevelFromXp,
  getSkillEvolutionHint,
  getSkillShortSummary,
  getTodayDailyChallenge,
  getTodayDateKey,
  getWeaponUpgradeCost,
  loadZombieCheckpoint,
  loadZombieDifficulty,
  loadZombieGameMode,
  loadZombieMap,
  loadZombieSettings,
  presetToSettings,
  rollRandomChip,
  saveZombieCheckpoint,
  saveZombieDifficulty,
  saveZombieGameMode,
  saveZombieMap,
  saveZombieSettings,
  stageIndexToCoord,
  triggerHaptic,
  type AimPriority,
  type AuraId,
  type BlackMarketItemId,
  type ChipRarity,
  type ContractId,
  type DifficultyId,
  type GameModeId,
  type LightingMood,
  type LoadoutPreset,
  type MapId,
  type MetaUpgradeId,
  type OutfitId,
  type PreRunSupplyId,
  type QualityPreset,
  type RunSkillId,
  type RunSkillSpec,
  type ShadowQuality,
  type StarPowerId,
  type TacticalChip,
  type VfxDensity,
  type WeaponId,
  type WeaponSkinId,
  type ZombieBuildSnapshot,
  type ZombieGraphicsSettings,
  type ZombieKeybinds,
  type ZombieRunCheckpoint,
  type ZombieRunHistoryItem,
} from './data/config';
import {
  BRAWL_CYAN,
  BRAWL_CYAN_LIP,
  BRAWL_GREEN_LIP,
  BRAWL_HUD_BG,
  BRAWL_INK,
  BRAWL_MAGENTA_LIP,
  BRAWL_PANEL_BG,
  BRAWL_TEXT_OUTLINE,
  BRAWL_TEXT_OUTLINE_SM,
  BRAWL_YELLOW,
  BRAWL_YELLOW_LIP,
  BrawlCelebrationOverlay,
  BrawlGachaRevealModal,
  brawlBtnSx,
  type BrawlCelebrationEvent,
  type GachaRevealState,
} from './components/BrawlEffects';
import {
  loadLastSeenPatch,
  markPatchSeen,
  type PatchNoteEntry,
} from './data/changelog';
import { ArmoryModal } from './components/ArmoryModal';
import { BestiaryModal } from './components/BestiaryModal';
import { CareerModal } from './components/CareerModal';
import { ChangelogModal } from './components/ChangelogModal';
import { DailyBountiesList, EvolutionRecipesList } from './components/CodexAndBountiesPanel';
import { DebriefDpsPanel } from './components/DebriefDpsPanel';
import {
  BlackMarketSvgIcon,
  ChipStatSvgIcon,
  CoopPinSvgIcon,
  SkillSvgIcon,
} from './components/GameIcons';
import { HeroesModal } from './components/HeroesModal';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import {
  playBrawlUiPop,
  playUpgradeFanfare,
  stopZombieBgm,
  syncZombieBgm,
  unlockZombieBgm,
} from './engine/AudioSynth';
import {
  ZombieGameEngine3D,
  type CoopConfig,
  type CoopLobbyPeer,
  type CoopNetPacket,
  type CoopSquadMemberHud,
  type DamageSourceId,
  type HudSnapshot,
} from './engine/GameEngine';
import { downloadBattlePoster } from './utils/BattlePoster';

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function formatCompactGold(g: number): string {
  if (g >= 1_000_000) return `${(g / 1_000_000).toFixed(1)}M`;
  if (g >= 10_000) return `${(g / 1_000).toFixed(1)}k`;
  return `${g}`;
}

// Unified Proportional Game UI Scaler Reference Frames
// - Landscape (PC Desktop + Mobile Landscape unified): smoothly adapts reference frame
//   from 1240×698 on desktop/2K/4K down to 960×508 on mobile landscape so phone touch targets stay generous!
// - Portrait (Mobile Portrait): 380×680 virtual design canvas
const DESIGN_LAND_W = 1240;
const DESIGN_LAND_H = 698;
const DESIGN_PORT_W = 380;
const DESIGN_PORT_H = 680;

interface UiViewportMetrics {
  scale: number;
  isPortrait: boolean;
  virtW: number;
  virtH: number;
  offsetX: number;
  offsetY: number;
}

function computeUiViewportMetrics(sw: number, sh: number, offsetX = 0, offsetY = 0): UiViewportMetrics {
  const safeW = Math.max(280, sw);
  const safeH = Math.max(240, sh);
  const isPortrait = safeH > safeW * 1.03;
  let rawScale: number;
  if (isPortrait) {
    rawScale = Math.min(safeW / DESIGN_PORT_W, safeH / DESIGN_PORT_H);
  } else {
    // Smoothly boost mobile landscape scale (~+40% vs raw 720p) while keeping PC 1080p/2K/4K crisp & balanced
    const tMobile = Math.max(0, Math.min(1, (640 - safeH) / 200));
    const refW = DESIGN_LAND_W - tMobile * 280; // 1240 -> 960
    const refH = DESIGN_LAND_H - tMobile * 190; // 698 -> 508
    rawScale = Math.min(safeW / refW, safeH / refH);
  }
  const scale = Math.max(0.45, Math.min(3.5, rawScale));
  return {
    scale,
    isPortrait,
    virtW: safeW / scale,
    virtH: safeH / scale,
    offsetX,
    offsetY,
  };
}

function readOutfit(raw: unknown): OutfitId {
  return typeof raw === 'string' && raw in OUTFIT_MAP ? (raw as OutfitId) : 'agent';
}

function readWeapon(raw: unknown): WeaponId {
  return typeof raw === 'string' && raw in WEAPON_MAP ? (raw as WeaponId) : 'rifle';
}

function readDiff(raw: unknown): DifficultyId {
  return raw === 'normal' || raw === 'hard' || raw === 'nightmare' ? raw : 'normal';
}

function readAura(raw: unknown): AuraId {
  return typeof raw === 'string' && raw in AURA_MAP ? (raw as AuraId) : 'none';
}

function readMode(raw: unknown): GameModeId {
  if (raw === 'stage' || raw === 'boss_rush' || raw === 'daily' || raw === 'training' || raw === 'defense') return raw;
  return 'endless';
}

function readMap(raw: unknown): MapId {
  if (raw === 'subway' || raw === 'harbor') return raw;
  return 'city';
}

function readContracts(raw: unknown): ContractId[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set<string>(CHALLENGE_CONTRACTS.map((c) => c.id));
  return raw.filter((c): c is ContractId => typeof c === 'string' && valid.has(c));
}

type Phase = 'hangar' | 'playing' | 'paused' | 'gameover';
type LobbyPanel = null | 'weapons' | 'outfits' | 'upgrades' | 'chips' | 'prep' | 'missions' | 'leaderboard' | 'coop';

// Authentic Brawl Stars mobile game surfaces (solid cobalt colors safe for MUI bgcolor, plus gradients via BRAWL_PANEL_BG!)
const PANEL_BG = '#15254C';
const SURFACE_BG = '#1C3163';
const HUD_BG = BRAWL_HUD_BG;
const BORDER_SUBTLE = `2.5px solid ${BRAWL_INK}`;
const BORDER_ACTIVE = `2.5px solid ${BRAWL_YELLOW}`;
const ACCENT = BRAWL_YELLOW;
const ACCENT_DARK = BRAWL_INK;

const INITIAL_HUD: HudSnapshot = {
  hp: 100,
  maxHp: 100,
  xp: 0,
  xpNext: 30,
  level: 1,
  elapsedSec: 0,
  wave: 1,
  kills: 0,
  goldEarned: 0,
  bossHp: 0,
  bossMaxHp: 0,
  bossLeftPartPct: 0,
  bossRightPartPct: 0,
  bossName: '',
  bossEnraged: false,
  bossSkillCallout: '',
  bossBannerTitle: '',
  bossBannerSub: '',
  bossRushRound: 0,
  dailyChallengeTitle: '',
  dailyTargetSec: 0,
  liveDps: 0,
  trainingGodMode: false,
  inRunRelics: [],
  synergyBuffTimer: 0,
  activeWeapon: 'rifle',
  secondaryWeapon: null,
  swapBuffTimer: 0,
  activeSynergies: [],
  mapId: 'city',
  weatherKind: 'clear',
  blackoutTimer: 0,
  bombEventTimer: 0,
  bombEventProgress: 0,
  defenseTowerHp: 1000,
  defenseTowerMaxHp: 1000,
  defenseRemainingSec: 0,
  dashCd: 0,
  dashMaxCd: 3.2,
  outfit: 'agent',
  ultCharge: 50,
  ultActiveTimer: 0,
  shieldActive: false,
  supplyProgress: 0,
  difficulty: 'normal',
  downed: false,
  isCoop: false,
  spectatingId: null,
  spectatingName: '',
  spectatingHp: 0,
  spectatingMaxHp: 0,
  spectatingKills: 0,
  spectatingLevel: 1,
  spectatingWeapon: null,
  squad: [],
  skills: {},
  gameMode: 'endless',
  stageIndex: 1,
  stageCode: '1-1',
  stageChapterName: '霓虹废都',
  stagePhase: 'combat',
  stageRemaining: 0,
  stageTotal: 0,
  portalReady: false,
  portalInCount: 0,
  portalNeeded: 1,
  portalCountdown: 0,
  revivesLeft: 0,
  rerollCost: 80,
  banishesLeft: 3,
  blackMarketCounts: {},
  blackMarketCds: {},
  contracts: [],
  contractGoldMult: 1,
  comboCount: 0,
  comboTimer: 0,
  comboMaxTimer: 4.6,
  perfectDodgeActive: false,
  aimPriority: 'nearest',
  shrineActive: false,
  shrineLabel: '',
  shrineProgress: 0,
  activeStarPower: null,
  starPowerBuffTimer: 0,
};

export default function ZombieSurvivorGame() {
  const { locale, t, path } = useI18n();
  const isEn = locale === 'en';
  const [searchParams, setSearchParams] = useSearchParams();
  const session = useSession();
  const sessionUser = session.data?.user;

  const progress = useArcadeStore((s) => s.zombieProgress);
  const saveZombieProgress = useArcadeStore((s) => s.saveZombieProgress);
  const recordZombieRun = useArcadeStore((s) => s.recordZombieRun);
  const markPlayed = useArcadeStore((s) => s.markPlayed);
  const soundEnabled = useArcadeStore((s) => s.soundEnabled);
  const setSoundEnabled = useArcadeStore((s) => s.setSoundEnabled);

  const [phase, setPhase] = useState<Phase>('hangar');
  const [activePanel, setActivePanel] = useState<LobbyPanel>(null);
  const [difficulty, setDifficulty] = useState<DifficultyId>(() => loadZombieDifficulty());
  const [gameMode, setGameMode] = useState<GameModeId>(() => loadZombieGameMode());
  const [mapId, setMapId] = useState<MapId>(() => loadZombieMap());
  const [selectedSupplies, setSelectedSupplies] = useState<PreRunSupplyId[]>([]);
  const [selectedContracts, setSelectedContracts] = useState<ContractId[]>([]);
  const [prepSubTab, setPrepSubTab] = useState<'supplies' | 'contracts' | 'evolutions'>('supplies');
  const [missionsSubTab, setMissionsSubTab] = useState<'bounties' | 'achievements'>('bounties');
  const [bestiaryOpen, setBestiaryOpen] = useState(false);
  const [careerOpen, setCareerOpen] = useState(false);
  const [rebindingKey, setRebindingKey] = useState<null | keyof ZombieKeybinds>(null);
  const [blackMarketOpen, setBlackMarketOpen] = useState(false);
  const [summaryAnimPct, setSummaryAnimPct] = useState(1);
  const [chipBanner, setChipBanner] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<BrawlCelebrationEvent | null>(null);
  const [gachaReveal, setGachaReveal] = useState<GachaRevealState | null>(null);
  const [goldDelta, setGoldDelta] = useState<{ id: number; delta: number } | null>(null);
  const fxSeqRef = useRef(1);
  const celebTimerRef = useRef<number | null>(null);
  const goldTimerRef = useRef<number | null>(null);
  const prevPortalReadyRef = useRef(false);
  const [checkpoint, setCheckpoint] = useState<ZombieRunCheckpoint | null>(() => loadZombieCheckpoint());
  const [settings, setSettings] = useState<ZombieGraphicsSettings>(() => loadZombieSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [announcements, setAnnouncements] = useState<PatchNoteEntry[]>([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(false);
  const latestAnnouncementVer = announcements[0]?.version || '';
  const [hasUnreadPatch, setHasUnreadPatch] = useState(false);

  const fetchAnnouncements = useCallback(() => {
    setAnnouncementsLoading(true);
    void getJson<{
      latestVersion?: string;
      items?: {
        id: string;
        version: string;
        date: string;
        titleZh: string;
        titleEn: string;
        summaryZh?: string;
        summaryEn?: string;
        badgeZh?: string;
        badgeEn?: string;
        pinned?: boolean;
        items: PatchNoteEntry['items'];
      }[];
    }>('/arcade/announcements?game=zombie-survivor')
      .then((res) => {
        const list = Array.isArray(res.items) ? res.items : [];
        const mapped: PatchNoteEntry[] = list.map((r) => ({
          id: r.id,
          version: r.version,
          date: r.date,
          headlineZh: r.titleZh,
          headlineEn: r.titleEn || r.titleZh,
          summaryZh: r.summaryZh,
          summaryEn: r.summaryEn,
          badgeZh: r.badgeZh,
          badgeEn: r.badgeEn,
          pinned: r.pinned,
          items: Array.isArray(r.items) ? r.items : [],
        }));
        setAnnouncements(mapped);
        const topVer = res.latestVersion || mapped[0]?.version || '';
        setHasUnreadPatch(Boolean(topVer) && loadLastSeenPatch() !== topVer);
      })
      .catch(() => {
        setAnnouncements([]);
        setHasUnreadPatch(false);
      })
      .finally(() => setAnnouncementsLoading(false));
  }, []);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const openChangelog = useCallback(() => {
    setChangelogOpen(true);
    setHasUnreadPatch(false);
    if (latestAnnouncementVer) {
      markPatchSeen(latestAnnouncementVer);
    }
    playBrawlUiPop(1.15);
  }, [latestAnnouncementVer]);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [pseudoFullscreen, setPseudoFullscreen] = useState(false);
  const isFullscreen = nativeFullscreen || pseudoFullscreen;
  const uiFrameRef = useRef<HTMLDivElement | null>(null);
  const [uiMetrics, setUiMetrics] = useState<UiViewportMetrics>(() =>
    typeof window !== 'undefined'
      ? computeUiViewportMetrics(window.innerWidth, window.innerHeight)
      : computeUiViewportMetrics(DESIGN_LAND_W, DESIGN_LAND_H),
  );
  const uiMetricsRef = useRef<UiViewportMetrics>(uiMetrics);
  uiMetricsRef.current = uiMetrics;
  const isPortrait = uiMetrics.isPortrait;

  useEffect(() => {
    const el = uiFrameRef.current;
    const syncMetrics = () => {
      const target = uiFrameRef.current;
      const w = target ? target.clientWidth : window.innerWidth;
      const h = target ? target.clientHeight : window.innerHeight;
      const ox = target ? target.offsetLeft : 0;
      const oy = target ? target.offsetTop : 0;
      const next = computeUiViewportMetrics(w, h, ox, oy);
      uiMetricsRef.current = next;
      engineRef.current?.setHudMetrics(next.scale, next.isPortrait, next.offsetX, next.offsetY);
      setUiMetrics((prev) =>
        Math.abs(prev.scale - next.scale) < 0.002 &&
        prev.isPortrait === next.isPortrait &&
        Math.abs(prev.virtW - next.virtW) < 1 &&
        Math.abs(prev.virtH - next.virtH) < 1 &&
        prev.offsetX === next.offsetX &&
        prev.offsetY === next.offsetY
          ? prev
          : next,
      );
    };
    syncMetrics();
    const ro = el ? new ResizeObserver(syncMetrics) : null;
    if (el && ro) ro.observe(el);
    window.addEventListener('resize', syncMetrics);
    window.addEventListener('orientationchange', syncMetrics);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncMetrics);
      window.removeEventListener('orientationchange', syncMetrics);
    };
  }, []);
  const [freeView, setFreeView] = useState(false);
  const canAutoBattle = Boolean(sessionUser?.zombieAutoAssist);
  const [autoBattleEnabled, setAutoBattleEnabled] = useState(false);
  const [autoBattleAllowShop, setAutoBattleAllowShop] = useState(false);
  const [autoBattleConfirmOpen, setAutoBattleConfirmOpen] = useState(false);
  const wasPlayingBeforeAutoConfirmRef = useRef(false);
  const autoBattleRef = useRef(false);
  autoBattleRef.current = canAutoBattle && autoBattleEnabled;
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [levelChoices, setLevelChoices] = useState<RunSkillSpec[]>([]);
  const levelChoicesRef = useRef<RunSkillSpec[]>([]);
  levelChoicesRef.current = levelChoices;
  const [skillBarCollapsed, setSkillBarCollapsed] = useState(false);
  const [skillDetailOpen, setSkillDetailOpen] = useState(false);
  const [runSummary, setRunSummary] = useState<{
    elapsedSec: number;
    kills: number;
    wave: number;
    goldEarned: number;
    bonusGold: number;
    difficulty: DifficultyId;
    isCoop: boolean;
    squad: CoopSquadMemberHud[];
    isNewBest: boolean;
    gameMode: GameModeId;
    victory: boolean;
    stageCleared: number;
    contracts: ContractId[];
    damageBreakdown: Partial<Record<DamageSourceId, number>>;
    perfectDodges: number;
    bestCombo: number;
    ultsUsed: number;
    stageStarsEarned: number;
    bossRushClearSec?: number;
    dailyChallenge?: { dateKey: string; score: number; kills: number; timeSec: number; cleared: boolean };
  } | null>(null);

  const todayDailySpec = useMemo(() => getTodayDailyChallenge(), []);

  const claimableBestiaryCount = useMemo(() => {
    let cnt = 0;
    for (const z of ZOMBIE_CODEX) {
      const m = getBestiaryMasteryInfo(
        z.kind,
        progress.bestiaryKills?.[z.kind] ?? 0,
        progress.bestiaryClaimedTier?.[z.kind] ?? 0,
      );
      if (m.claimableTier !== null) cnt += 1;
    }
    return cnt;
  }, [progress.bestiaryKills, progress.bestiaryClaimedTier]);

  // Sleep main lobby 3D render loop while standalone 3D showcase modals are open to save GPU/battery!
  useEffect(() => {
    engineRef.current?.setRenderPaused(
      phase === 'hangar' && (bestiaryOpen || activePanel === 'weapons' || activePanel === 'outfits'),
    );
  }, [phase, bestiaryOpen, activePanel]);

  // Co-op Room State
  const [room, setRoom] = useState<RoomState | null>(null);
  const [joinCode, setJoinCode] = useState(() => (searchParams.get('room') ?? '').toUpperCase().slice(0, 8));
  const [playerName, setPlayerName] = useState(() => {
    try {
      return localStorage.getItem('anton-zombie-nick') || '';
    } catch {
      return '';
    }
  });
  const [coopBusy, setCoopBusy] = useState(false);
  const [coopError, setCoopError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const effectiveName = useMemo(() => {
    const trimmed = playerName.trim();
    if (trimmed) return trimmed.slice(0, 16);
    if (sessionUser?.displayName) return sessionUser.displayName.slice(0, 16);
    if (sessionUser?.username) return sessionUser.username.slice(0, 16);
    return isEn ? 'Survivor' : '幸存者';
  }, [isEn, playerName, sessionUser?.displayName, sessionUser?.username]);

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hudCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ZombieGameEngine3D | null>(null);
  const roomClientRef = useRef<ArcadeRoomClient | null>(null);
  const roomRef = useRef<RoomState | null>(null);
  const phaseRef = useRef<Phase>(phase);
  const hudRef = useRef<HudSnapshot>(hud);
  const settingsRef = useRef<ZombieGraphicsSettings>(settings);
  const difficultyRef = useRef<DifficultyId>(difficulty);
  const gameModeRef = useRef<GameModeId>(gameMode);
  const mapIdRef = useRef<MapId>(mapId);
  const selectedSuppliesRef = useRef<PreRunSupplyId[]>(selectedSupplies);
  const selectedContractsRef = useRef<ContractId[]>(selectedContracts);
  const effectiveNameRef = useRef(effectiveName);
  const recordZombieRunRef = useRef(recordZombieRun);
  const saveZombieProgressRef = useRef(saveZombieProgress);
  const archiveCoopMatchRef = useRef<
    (payload: {
      elapsedSec: number;
      kills: number;
      wave: number;
      difficulty: DifficultyId;
      squad: CoopSquadMemberHud[];
    }) => void
  >(() => {});
  const runLoggedRef = useRef(false);
  const runStartedAtRef = useRef<string>('');
  const wasPlayingBeforeSettingsRef = useRef(false);
  const joystickPtrIdRef = useRef<number>(-1);
  const lobbyDragPtrIdRef = useRef<number>(-1);
  const lobbyLastXRef = useRef<number>(0);
  const lobbyDownPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lobbyMovedRef = useRef<boolean>(false);

  roomRef.current = room;
  phaseRef.current = phase;
  hudRef.current = hud;
  settingsRef.current = settings;
  difficultyRef.current = difficulty;
  gameModeRef.current = gameMode;
  mapIdRef.current = mapId;
  selectedSuppliesRef.current = selectedSupplies;
  selectedContractsRef.current = selectedContracts;
  effectiveNameRef.current = effectiveName;
  recordZombieRunRef.current = recordZombieRun;
  saveZombieProgressRef.current = saveZombieProgress;

  useEffect(() => {
    markPlayed('zombie-survivor');
  }, [markPlayed]);

  // Dynamic Lobby / Combat / Boss BGM lifecycle + browser autoplay unlock
  const bossActive = hud.bossMaxHp > 0;
  useEffect(() => {
    const mode = phase === 'hangar' ? 'lobby' : phase === 'gameover' ? 'off' : 'combat';
    syncZombieBgm(mode, settings.bgmEnabled, bossActive);
  }, [phase, settings.bgmEnabled, bossActive]);

  useEffect(() => {
    const onGesture = () => unlockZombieBgm();
    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
      stopZombieBgm();
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setMeta(progress);
    // Sync loadout to room teammates whenever outfit/weapon changes
    if (roomRef.current && roomClientRef.current) {
      roomClientRef.current.sendFast({
        type: 'update_player',
        meta: {
          outfit: progress.selectedOutfit,
          weapon: progress.selectedWeapon,
          aura: progress.selectedAura,
          weaponLevel: progress.weaponLevels[progress.selectedWeapon] ?? 0,
        },
      });
    }
  }, [progress]);

  // Sync 3D Lobby Teammate Models whenever room roster updates
  useEffect(() => {
    if (!engineRef.current || phase !== 'hangar') return;
    if (!room) {
      engineRef.current.setCoopLobbyPeers([]);
      return;
    }
    const peers: CoopLobbyPeer[] = room.players
      .filter((p) => p.id !== room.selfId)
      .map((p) => ({
        id: p.id,
        slot: p.slot,
        name: p.name,
        outfit: readOutfit(p.meta.outfit),
        weapon: readWeapon(p.meta.weapon),
        aura: readAura(p.meta.aura),
        weaponLevel: typeof p.meta.weaponLevel === 'number' ? p.meta.weaponLevel : 0,
        ready: p.ready,
      }));
    engineRef.current.setCoopLobbyPeers(peers);
  }, [room, phase]);

  const archiveCoopMatch = useCallback(
    (payload: {
      elapsedSec: number;
      kills: number;
      wave: number;
      difficulty: DifficultyId;
      squad: CoopSquadMemberHud[];
    }) => {
      const r = roomRef.current;
      if (!r) return;
      const diffName = DIFFICULTY_MAP[payload.difficulty].nameZh;
      const sorted = [...payload.squad].sort((a, b) => b.kills - a.kills);
      const top = sorted[0];
      const summary = `${diffName}联机 · 存活 ${formatTimer(payload.elapsedSec)} · 第 ${payload.wave} 波 · 共 ${sorted.reduce((a, b) => a + b.kills, 0)} 杀`;
      const body = {
        game: 'zombie-survivor' as const,
        roomCode: r.code,
        winnerName: top?.name || effectiveNameRef.current,
        summary,
        players: sorted.map((p, idx) => ({
          id: p.id,
          name: p.name,
          score: p.kills,
          rank: idx + 1,
          isWinner: idx === 0,
        })),
        chatLogs: [],
        result: {
          difficulty: payload.difficulty,
          elapsedSec: payload.elapsedSec,
          wave: payload.wave,
        },
        startedAt: runStartedAtRef.current || new Date().toISOString(),
        endedAt: new Date().toISOString(),
      };
      const signedIn = Boolean(sessionUser);
      if (signedIn) {
        if (shouldSubmitCloudMatch(r.players, r.selfId, true)) {
          void api.post('/arcade/matches', body).catch(() => {});
        }
      } else {
        saveGuestMatch(body);
      }
    },
    [sessionUser],
  );
  archiveCoopMatchRef.current = archiveCoopMatch;

  // Mount unified Three.js 3D Engine ONCE for the whole page lifecycle
  useEffect(() => {
    const gl = glCanvasRef.current;
    const hudC = hudCanvasRef.current;
    const wrap = stageWrapRef.current;
    if (!gl || !hudC || !wrap) return;

    const engine = new ZombieGameEngine3D(
      gl,
      hudC,
      useArcadeStore.getState().zombieProgress,
      settingsRef.current,
      {
        onHudUpdate: (snap) => setHud(snap),
        onLevelUp: (_lv, choices) => {
          setLevelChoices(choices);
          setSkillBarCollapsed(false);
        },
        onCheckpointAutoSave: (cp) => {
          saveZombieCheckpoint(cp);
          setCheckpoint(cp);
        },
        onGameOver: (payload) => {
          const isTraining = payload.gameMode === 'training';
          const totalGold = isTraining ? 0 : payload.goldEarned + payload.bonusGold;
          const diffSpec = DIFFICULTY_MAP[payload.difficulty];
          const modeTag =
            payload.gameMode === 'stage'
              ? payload.victory
                ? '闯关通关'
                : '闯关'
              : payload.gameMode === 'boss_rush'
                ? payload.victory
                  ? 'Boss速通'
                  : 'Boss车轮战'
                : payload.gameMode === 'daily'
                  ? payload.victory
                    ? '每日通关'
                    : '每日挑战'
                  : payload.gameMode === 'defense'
                    ? payload.victory
                      ? '守卫通关'
                      : '据点守卫'
                    : '';
          const tag = `${diffSpec.nameZh}${modeTag}${payload.isCoop ? '联机' : ''}`;
          const latestBeforeRecord = useArcadeStore.getState().zombieProgress;
          const seasonXpGain = isTraining
            ? 0
            : Math.round(45 + payload.kills * 1.4 + payload.elapsedSec * 0.6 + (payload.victory ? 180 : 0));
          const equippedChipsSnap = latestBeforeRecord.chips
            .filter((c) => latestBeforeRecord.equippedChipIds.includes(c.id))
            .slice(0, 3)
            .map((c) => ({ rarity: c.rarity, stat: c.stat, value: c.value, ...(c.perk ? { perk: c.perk } : {}) }));
          const buildSnapshot: ZombieBuildSnapshot = {
            weapon: latestBeforeRecord.selectedWeapon,
            ...(latestBeforeRecord.secondaryWeapon ? { secondaryWeapon: latestBeforeRecord.secondaryWeapon } : {}),
            outfit: latestBeforeRecord.selectedOutfit,
            aura: latestBeforeRecord.selectedAura,
            ...(latestBeforeRecord.selectedStarPowers?.[latestBeforeRecord.selectedOutfit]
              ? { starPower: latestBeforeRecord.selectedStarPowers[latestBeforeRecord.selectedOutfit] }
              : {}),
            skills: payload.finalSkills ?? {},
            chips: equippedChipsSnap,
            mode: payload.gameMode,
            difficulty: payload.difficulty,
            timeSec: Math.round(payload.elapsedSec),
            kills: payload.kills,
            wave: payload.wave,
          };
          const historyEntry: ZombieRunHistoryItem = {
            at: new Date().toISOString(),
            mode: payload.gameMode,
            difficulty: payload.difficulty,
            mapId: payload.mapId ?? mapIdRef.current,
            weapon: latestBeforeRecord.selectedWeapon,
            outfit: latestBeforeRecord.selectedOutfit,
            timeSec: Math.round(payload.elapsedSec),
            kills: payload.kills,
            wave: payload.wave,
            gold: totalGold,
            victory: payload.victory,
            ...(payload.peakDps ? { peakDps: payload.peakDps } : {}),
          };
          const isNewBest =
            !isTraining && !runLoggedRef.current
              ? recordZombieRunRef.current(payload.elapsedSec, payload.kills, payload.wave, totalGold, tag, {
                  bestiaryKills: payload.bestiaryKills,
                  bossRushClearSec: payload.bossRushClearSec,
                  dailyChallenge: payload.dailyChallenge,
                  weaponKills: payload.weaponKills,
                  seasonXpGain,
                  buildSnapshot,
                  historyEntry,
                  defenseCleared: payload.gameMode === 'defense' && payload.victory,
                })
              : false;
          if (!isTraining && !runLoggedRef.current) {
            // Persist lifetime stats, daily bounties progress, stage 3-star ratings, bestiary kills & bestStage!
            const latest = useArcadeStore.getState().zombieProgress;
            const todayKey = getTodayDateKey();
            const curBounties =
              latest.dailyBounties?.dateKey === todayKey ? latest.dailyBounties : generateDailyBounties(todayKey);
            const updatedItems = curBounties.items.map((item) => {
              let add = 0;
              if (item.kind === 'kills') add = payload.kills;
              else if (item.kind === 'bosses') add = payload.bossesKilled;
              else if (item.kind === 'dodges') add = payload.perfectDodges;
              else if (item.kind === 'stages') add = payload.stageCleared;
              else if (item.kind === 'ult') add = payload.ultsUsed;
              const nextProg = item.kind === 'combo' ? Math.max(item.progress, payload.bestCombo) : item.progress + add;
              return { ...item, progress: nextProg };
            });
            const nextStageStars = { ...(latest.stageStars ?? {}) };
            if (payload.gameMode === 'stage' && payload.stageStarsEarned > 0) {
              const starKey = payload.victory ? 'campaign' : `ch${stageIndexToCoord(Math.max(1, payload.stageCleared)).chapter}`;
              nextStageStars[starKey] = Math.max(nextStageStars[starKey] ?? 0, payload.stageStarsEarned);
            }
            saveZombieProgressRef.current({
              ...latest,
              bestStage: Math.max(latest.bestStage, payload.stageCleared),
              dailyBounties: { dateKey: todayKey, items: updatedItems },
              stageStars: nextStageStars,
              stats: {
                ...latest.stats,
                totalKills: latest.stats.totalKills + payload.kills,
                bossesKilled: latest.stats.bossesKilled + payload.bossesKilled,
                stagesCleared: latest.stats.stagesCleared + payload.stageCleared,
                campaignsWon: latest.stats.campaignsWon + (payload.gameMode === 'stage' && payload.victory ? 1 : 0),
                coopRevives: latest.stats.coopRevives + payload.coopRevives,
                evolutionsUnlocked: latest.stats.evolutionsUnlocked + payload.evolutionsUnlocked,
                totalGoldEarned: latest.stats.totalGoldEarned + totalGold,
                perfectDodges: (latest.stats.perfectDodges ?? 0) + payload.perfectDodges,
                bestCombo: Math.max(latest.stats.bestCombo ?? 0, payload.bestCombo),
              },
            });
            if (payload.isCoop) {
              archiveCoopMatchRef.current(payload);
            }
          }
          runLoggedRef.current = true;
          if (!payload.isCoop && !isTraining) {
            saveZombieCheckpoint(null);
            setCheckpoint(null);
          }
          setLevelChoices([]);
          setSkillBarCollapsed(false);
          setBlackMarketOpen(false);
          setRunSummary({ ...payload, isNewBest });
          setPhase('gameover');
        },
        onCoopSend: (packet: CoopNetPacket, mode) => {
          roomClientRef.current?.sendFast({ type: mode, payload: packet });
        },
      },
    );
    engineRef.current = engine;
    const m = uiMetricsRef.current;
    engine.setHudMetrics(m.scale, m.isPortrait, m.offsetX, m.offsetY);
    engine.setAutoBattle(autoBattleRef.current);
    if (mapIdRef.current !== 'city') {
      engine.setMapId(mapIdRef.current);
    }

    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        engine.resize(width, height);
      }
    });
    obs.observe(wrap);

    return () => {
      obs.disconnect();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Launch run (Solo or Co-op, Endless or Stage Campaign!)
  const launchCombat = useCallback(
    (opts: {
      checkpoint?: ZombieRunCheckpoint | null;
      difficulty: DifficultyId;
      coop?: CoopConfig | null;
      gameMode?: GameModeId;
      mapId?: MapId;
      contracts?: ContractId[];
    }) => {
      const engine = engineRef.current;
      if (!engine) return;
      const runMode = opts.checkpoint?.gameMode ?? opts.gameMode ?? gameModeRef.current;
      const runMapId = opts.mapId ?? mapIdRef.current;
      const runContracts = opts.checkpoint?.contracts ?? opts.contracts ?? selectedContractsRef.current;

      // Deduct affordable pre-run supplies once when starting a fresh run
      let appliedSupplies: PreRunSupplyId[] = [];
      let latestProg = useArcadeStore.getState().zombieProgress;
      if (!opts.checkpoint && selectedSuppliesRef.current.length > 0) {
        let budget = latestProg.gold;
        let spent = 0;
        for (const sid of selectedSuppliesRef.current) {
          const c = PRE_RUN_SUPPLY_MAP[sid]?.cost ?? 0;
          if (budget >= c) {
            budget -= c;
            spent += c;
            appliedSupplies.push(sid);
          }
        }
        if (spent > 0) {
          latestProg = { ...latestProg, gold: latestProg.gold - spent };
          saveZombieProgressRef.current(latestProg);
        }
      }

      runLoggedRef.current = false;
      runStartedAtRef.current = new Date().toISOString();
      setRunSummary(null);
      setLevelChoices([]);
      setSkillBarCollapsed(false);
      setBlackMarketOpen(false);
      setSettingsOpen(false);
      setActivePanel(null);
      engine.setMeta(latestProg);
      engine.startRun(opts.checkpoint ?? null, opts.difficulty, opts.coop ?? null, {
        gameMode: runMode,
        mapId: runMapId,
        supplies: appliedSupplies,
        contracts: runContracts,
      });
      setPhase('playing');
      playArcadeSound('click');
    },
    [],
  );

  // Co-op WebSocket Client lifecycle
  const ensureRoomClient = useCallback(() => {
    if (roomClientRef.current) return roomClientRef.current;
    const client = new ArcadeRoomClient({
      onMessage: (msg: ArcadeServerMessage) => {
        if (msg.type === 'joined') {
          setCoopBusy(false);
          setCoopError(null);
          const nextRoom: RoomState = {
            code: msg.code,
            game: msg.game,
            selfId: msg.selfId,
            hostId: msg.hostId,
            players: msg.players,
            meta: msg.meta,
          };
          setRoom(nextRoom);
          setDifficulty(readDiff(msg.meta.difficulty));
          setGameMode(readMode(msg.meta.gameMode));
          if (msg.meta.mapId) {
            const m = readMap(msg.meta.mapId);
            setMapId(m);
            engineRef.current?.setMapId(m);
          }
          if (Array.isArray(msg.meta.contracts)) setSelectedContracts(readContracts(msg.meta.contracts));
          setSearchParams({ room: msg.code }, { replace: true });
          return;
        }
        if (msg.type === 'room_update' || msg.type === 'player_left') {
          setRoom((prev) => {
            if (!prev) return prev;
            const departedHost = prev.hostId !== msg.hostId;
            const updated: RoomState = {
              ...prev,
              hostId: msg.hostId,
              players: msg.players,
              meta: msg.meta,
            };
            if (phaseRef.current !== 'hangar') {
              const ids = new Set(msg.players.map((p) => p.id));
              engineRef.current?.updateCoopHost(msg.hostId === prev.selfId, ids, departedHost);
            }
            return updated;
          });
          setDifficulty(readDiff(msg.meta.difficulty));
          setGameMode(readMode(msg.meta.gameMode));
          if (msg.meta.mapId) {
            const m = readMap(msg.meta.mapId);
            setMapId(m);
            if (phaseRef.current === 'hangar') engineRef.current?.setMapId(m);
          }
          if (Array.isArray(msg.meta.contracts)) setSelectedContracts(readContracts(msg.meta.contracts));
          return;
        }
        if (msg.type === 'left') {
          setRoom(null);
          setSearchParams({}, { replace: true });
          return;
        }
        if (msg.type === 'error') {
          setCoopBusy(false);
          const map: Record<string, string> = {
            ROOM_NOT_FOUND: isEn ? 'Room not found' : '房间不存在或已解散',
            ROOM_FULL: isEn ? 'Room is full (4/4)' : '房间已满（最多 4 人）',
            INVALID_CODE: isEn ? 'Invalid room code' : '请输入有效房间号',
            GAME_MISMATCH: isEn ? 'Room belongs to another game' : '该房间属于其他游戏',
          };
          setCoopError(map[msg.code] ?? msg.message);
          return;
        }
        if (msg.type === 'broadcast') {
          const p = msg.payload as {
            t?: string;
            difficulty?: DifficultyId;
            gameMode?: GameModeId;
            mapId?: MapId;
            contracts?: ContractId[];
          } | null;
          if (p && p.t === 'coop_start') {
            const cur = roomRef.current;
            if (!cur) return;
            const runDiff = readDiff(p.difficulty ?? cur.meta.difficulty);
            const runMode = readMode(p.gameMode ?? cur.meta.gameMode);
            const runMap = readMap(p.mapId ?? cur.meta.mapId);
            const runContracts = readContracts(p.contracts ?? cur.meta.contracts);
            setDifficulty(runDiff);
            setGameMode(runMode);
            setMapId(runMap);
            setSelectedContracts(runContracts);
            const coopPeers: CoopLobbyPeer[] = cur.players.map((pl) => ({
              id: pl.id,
              slot: pl.slot,
              name: pl.name,
              outfit: readOutfit(pl.meta.outfit),
              weapon: readWeapon(pl.meta.weapon),
              aura: readAura(pl.meta.aura),
              weaponLevel: typeof pl.meta.weaponLevel === 'number' ? pl.meta.weaponLevel : 0,
              ready: pl.ready,
            }));
            launchCombat({
              difficulty: runDiff,
              gameMode: runMode,
              mapId: runMap,
              contracts: runContracts,
              coop: {
                selfId: cur.selfId,
                selfName: effectiveNameRef.current,
                isHost: cur.hostId === cur.selfId,
                peers: coopPeers,
              },
            });
            return;
          }
          engineRef.current?.handleCoopMessage(msg.from, msg.payload);
          return;
        }
        if (msg.type === 'relay') {
          engineRef.current?.handleCoopMessage(msg.from, msg.payload);
        }
      },
      onClose: () => {
        setCoopBusy(false);
        setRoom(null);
        // If WebSocket drops unexpectedly during an active co-op run, promote locally so gameplay never freezes!
        if (phaseRef.current !== 'hangar' && phaseRef.current !== 'gameover') {
          engineRef.current?.promoteToSoloFallback();
        }
      },
      onError: () => {
        setCoopBusy(false);
        setCoopError(isEn ? 'Unable to connect to co-op server' : '无法连接联机服务器，请确认后端已启动');
      },
    });
    roomClientRef.current = client;
    return client;
  }, [isEn, launchCombat, setSearchParams]);

  useEffect(() => {
    return () => {
      roomClientRef.current?.close();
      roomClientRef.current = null;
    };
  }, []);

  // Auto-open co-op modal if visited via ?room=CODE
  useEffect(() => {
    const code = (searchParams.get('room') ?? '').trim().toUpperCase();
    if (code.length >= 4 && !roomRef.current) {
      setJoinCode(code);
      setActivePanel('coop');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createCoopRoom = async () => {
    setCoopBusy(true);
    setCoopError(null);
    try {
      try {
        if (playerName.trim()) localStorage.setItem('anton-zombie-nick', playerName.trim());
      } catch {
        /* ignore */
      }
      await ensureRoomClient().send({
        type: 'create',
        game: 'zombie-survivor',
        name: effectiveName,
        meta: { difficulty, gameMode, mapId, contracts: selectedContracts },
        playerMeta: {
          outfit: progress.selectedOutfit,
          weapon: progress.selectedWeapon,
          aura: progress.selectedAura,
          weaponLevel: progress.weaponLevels[progress.selectedWeapon] ?? 0,
          ...(sessionUser?.username ? { username: sessionUser.username } : {}),
          ...(sessionUser?.avatarConfig ? { avatarConfig: sessionUser.avatarConfig } : {}),
        },
      });
    } catch {
      setCoopBusy(false);
    }
  };

  const joinCoopRoom = async () => {
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) {
      setCoopError(isEn ? 'Enter a 6-character room code' : '请输入 6 位房间号');
      return;
    }
    setCoopBusy(true);
    setCoopError(null);
    try {
      try {
        if (playerName.trim()) localStorage.setItem('anton-zombie-nick', playerName.trim());
      } catch {
        /* ignore */
      }
      await ensureRoomClient().send({
        type: 'join',
        game: 'zombie-survivor',
        code,
        name: effectiveName,
        playerMeta: {
          outfit: progress.selectedOutfit,
          weapon: progress.selectedWeapon,
          aura: progress.selectedAura,
          weaponLevel: progress.weaponLevels[progress.selectedWeapon] ?? 0,
          ...(sessionUser?.username ? { username: sessionUser.username } : {}),
          ...(sessionUser?.avatarConfig ? { avatarConfig: sessionUser.avatarConfig } : {}),
        },
      });
    } catch {
      setCoopBusy(false);
    }
  };

  const leaveCoopRoom = () => {
    roomClientRef.current?.sendFast({ type: 'leave' });
    setRoom(null);
    setSearchParams({}, { replace: true });
    engineRef.current?.setCoopLobbyPeers([]);
  };

  const toggleCoopReady = () => {
    if (!room) return;
    const me = room.players.find((p) => p.id === room.selfId);
    roomClientRef.current?.sendFast({ type: 'update_player', ready: !(me?.ready ?? false) });
    playArcadeSound('click');
  };

  const startCoopMatch = () => {
    if (!room || room.hostId !== room.selfId) return;
    roomClientRef.current?.sendFast({
      type: 'broadcast',
      payload: { t: 'coop_start', difficulty, gameMode, mapId, contracts: selectedContracts },
    });
  };

  const copyInviteLink = async () => {
    if (!room) return;
    const url = `${window.location.origin}${path('/arcade/zombie-survivor')}?room=${room.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const handleSelectDifficulty = (next: DifficultyId) => {
    if (room && room.hostId !== room.selfId) return;
    setDifficulty(next);
    saveZombieDifficulty(next);
    if (room && room.hostId === room.selfId) {
      roomClientRef.current?.sendFast({ type: 'update_room', meta: { difficulty: next, gameMode, mapId, contracts: selectedContracts } });
    }
    playArcadeSound('click');
  };

  const handleSelectGameMode = (next: GameModeId) => {
    if (room && room.hostId !== room.selfId) return;
    setGameMode(next);
    saveZombieGameMode(next);
    if (room && room.hostId === room.selfId) {
      roomClientRef.current?.sendFast({ type: 'update_room', meta: { difficulty, gameMode: next, mapId, contracts: selectedContracts } });
    }
    playArcadeSound('click');
  };

  const handleSelectMap = (next: MapId) => {
    if (room && room.hostId !== room.selfId) return;
    setMapId(next);
    saveZombieMap(next);
    engineRef.current?.setMapId(next);
    if (room && room.hostId === room.selfId) {
      roomClientRef.current?.sendFast({ type: 'update_room', meta: { difficulty, gameMode, mapId: next, contracts: selectedContracts } });
    }
    playBrawlUiPop(1.12);
  };

  const handleToggleContract = (id: ContractId) => {
    if (room && room.hostId !== room.selfId) return;
    const next = selectedContracts.includes(id)
      ? selectedContracts.filter((c) => c !== id)
      : [...selectedContracts, id];
    setSelectedContracts(next);
    if (room && room.hostId === room.selfId) {
      roomClientRef.current?.sendFast({ type: 'update_room', meta: { difficulty, gameMode, mapId, contracts: next } });
    }
    playArcadeSound('click');
  };

  const handleToggleSupply = (id: PreRunSupplyId) => {
    setSelectedSupplies((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
    playArcadeSound('click');
  };

  const updateSettings = useCallback((next: ZombieGraphicsSettings) => {
    setSettings(next);
    saveZombieSettings(next);
    engineRef.current?.applyGraphicsSettings(next);
    playArcadeSound('click');
  }, []);

  const openSettings = useCallback(() => {
    if (phaseRef.current === 'playing' && !roomRef.current) {
      wasPlayingBeforeSettingsRef.current = true;
      engineRef.current?.setPaused(true);
    } else {
      wasPlayingBeforeSettingsRef.current = false;
    }
    setSettingsOpen(true);
    playArcadeSound('click');
  }, []);

  const closeSettings = useCallback(() => {
    setSettingsOpen(false);
    if (wasPlayingBeforeSettingsRef.current && phaseRef.current === 'playing') {
      engineRef.current?.setPaused(false);
    }
    wasPlayingBeforeSettingsRef.current = false;
    playArcadeSound('click');
  }, []);

  const triggerCelebration = useCallback((title: string, subtitle?: string, color = BRAWL_YELLOW, major = false) => {
    const id = ++fxSeqRef.current;
    setCelebration({ id, title, subtitle, color, major });
    if (celebTimerRef.current !== null) window.clearTimeout(celebTimerRef.current);
    celebTimerRef.current = window.setTimeout(() => {
      setCelebration((cur) => (cur?.id === id ? null : cur));
    }, 1500);
  }, []);

  const flashGoldDelta = useCallback((delta: number) => {
    if (!delta) return;
    const id = ++fxSeqRef.current;
    setGoldDelta({ id, delta });
    if (goldTimerRef.current !== null) window.clearTimeout(goldTimerRef.current);
    goldTimerRef.current = window.setTimeout(() => {
      setGoldDelta((cur) => (cur?.id === id ? null : cur));
    }, 1150);
  }, []);

  // Celebrate when a Stage Mode floor clears and the 3D Warp Portal activates!
  useEffect(() => {
    if (phase === 'playing' && hud.gameMode === 'stage' && hud.portalReady && !prevPortalReadyRef.current) {
      triggerCelebration(
        isEn ? `STAGE ${hud.stageCode} CLEAR!` : `第 ${hud.stageCode} 关清空！`,
        isEn ? 'Enter the center portal for the next floor!' : '中央 3D 传送门已开启 · 进门挑战下一层！',
        '#38BDF8',
        true,
      );
    }
    prevPortalReadyRef.current = Boolean(phase === 'playing' && hud.portalReady);
  }, [phase, hud.gameMode, hud.portalReady, hud.stageCode, isEn, triggerCelebration]);

  const chooseSkill = useCallback(
    (skillId: RunSkillId) => {
      const sk = RUN_SKILL_MAP[skillId];
      setLevelChoices([]);
      setSkillBarCollapsed(false);
      setSkillDetailOpen(false);
      engineRef.current?.applySkillChoice(skillId);
      if (sk?.isEvolution) {
        triggerCelebration(
          isEn ? `EVOLUTION: ${sk.nameEn}!` : `超武觉醒 · ${sk.nameZh}！`,
          isEn ? 'Ultimate Super-Weapon Activated' : '毁灭级超武形态已激活！',
          '#FFD028',
          true,
        );
        playUpgradeFanfare(true);
      } else {
        playBrawlUiPop(1.2);
      }
    },
    [isEn, triggerCelebration],
  );

  // Sync Admin-granted Auto-Battle AI Autopilot strictly with user DB permission
  useEffect(() => {
    if (!canAutoBattle && autoBattleEnabled) {
      setAutoBattleEnabled(false);
      setAutoBattleAllowShop(false);
    }
    engineRef.current?.setAutoBattle(canAutoBattle && autoBattleEnabled);
  }, [canAutoBattle, autoBattleEnabled]);

  const requestToggleAutoBattle = useCallback(() => {
    if (!canAutoBattle) return;
    playBrawlUiPop(1.18);
    if (autoBattleEnabled) {
      setAutoBattleEnabled(false);
      setAutoBattleAllowShop(false);
      return;
    }
    if (phaseRef.current === 'playing' && !roomRef.current) {
      wasPlayingBeforeAutoConfirmRef.current = true;
      engineRef.current?.setPaused(true);
    } else {
      wasPlayingBeforeAutoConfirmRef.current = false;
    }
    setAutoBattleConfirmOpen(true);
  }, [canAutoBattle, autoBattleEnabled]);

  const confirmEnableAutoBattle = useCallback((allowShop: boolean) => {
    setAutoBattleAllowShop(allowShop);
    setAutoBattleEnabled(true);
    setAutoBattleConfirmOpen(false);
    if (wasPlayingBeforeAutoConfirmRef.current && phaseRef.current === 'playing') {
      engineRef.current?.setPaused(false);
    }
    wasPlayingBeforeAutoConfirmRef.current = false;
    playBrawlUiPop(1.25);
  }, []);

  const cancelAutoBattleConfirm = useCallback(() => {
    setAutoBattleConfirmOpen(false);
    if (wasPlayingBeforeAutoConfirmRef.current && phaseRef.current === 'playing') {
      engineRef.current?.setPaused(false);
    }
    wasPlayingBeforeAutoConfirmRef.current = false;
    playArcadeSound('click');
  }, []);

  // Autonomous AI Skill Drafting: depends ONLY on levelChoices reference (never on fast-changing hud.skills/hud.hp!),
  // so the 420ms timer is NEVER cancelled by HUD ticks and ALWAYS drafts the optimal skill — even on consecutive identical drafts!
  useEffect(() => {
    if (!canAutoBattle || !autoBattleEnabled || phase !== 'playing' || hud.downed || levelChoices.length === 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      const choices = levelChoicesRef.current;
      if (!choices.length) return;
      const curHud = hudRef.current;
      const hpRatio = curHud.hp / Math.max(1, curHud.maxHp);
      const tierBonus: Partial<Record<RunSkillId, number>> = {
        sawblade: 92,
        tesla: 88,
        orbital: 86,
        drone: 82,
        cryo: 78,
        multishot: 84,
        rapidfire: 80,
        damage: 76,
        crit: 74,
        pierce: 72,
        turret: 70,
        molotov: 68,
        shield: 66,
        magnet: 64,
        boots: 60,
        vitality: 56,
        oc_rof: 70,
        oc_crit: 68,
      };
      let best = choices[0];
      let bestScore = -Infinity;
      for (const sk of choices) {
        const cur = curHud.skills[sk.id] ?? 0;
        const evoHint = !sk.isEvolution ? getSkillEvolutionHint(sk.id, curHud.skills) : null;
        let sc = tierBonus[sk.id] ?? 50;
        if (sk.isEvolution) sc += 1000;
        if (evoHint?.hasPartner) sc += 420;
        if (hpRatio < 0.65 && (sk.id === 'vitality' || sk.id === 'shield')) sc += 320;
        if (cur > 0) sc += 45 + cur * 18;
        if (sc > bestScore) {
          bestScore = sc;
          best = sk;
        }
      }
      if (best) chooseSkill(best.id);
    }, 420);
    return () => window.clearTimeout(timer);
  }, [canAutoBattle, autoBattleEnabled, phase, hud.downed, levelChoices, chooseSkill]);

  // Autonomous AI Black Market Purchasing (ONLY runs if user explicitly consented to Black Market spending!)
  useEffect(() => {
    if (
      !canAutoBattle ||
      !autoBattleEnabled ||
      !autoBattleAllowShop ||
      phase !== 'playing' ||
      hud.downed ||
      autoBattleConfirmOpen ||
      settingsOpen
    ) {
      return;
    }
    let lastBuyAt = 0;
    const iv = window.setInterval(() => {
      const now = Date.now();
      if (now - lastBuyAt < 4000) return;
      const curHud = hudRef.current;
      if (curHud.downed || curHud.gameMode === 'training') return;
      const latestProg = useArcadeStore.getState().zombieProgress;
      const hpRatio = curHud.hp / Math.max(1, curHud.maxHp);
      const hasBoss = curHud.bossMaxHp > 0;

      const tryBuy = (itemId: BlackMarketItemId): boolean => {
        const item = BLACK_MARKET_ITEMS.find((i) => i.id === itemId);
        if (!item) return false;
        const bought = curHud.blackMarketCounts[itemId] ?? 0;
        const cd = curHud.blackMarketCds[itemId] ?? 0;
        const cost = getBlackMarketItemCost(item, bought);
        if (bought >= item.maxPerRun || cd > 0 || latestProg.gold < cost) return false;
        const ok = engineRef.current?.applyBlackMarketItem(itemId);
        if (!ok) return false;
        saveZombieProgress({ ...latestProg, gold: latestProg.gold - cost });
        flashGoldDelta(-cost);
        playUpgradeFanfare(false);
        triggerCelebration(
          isEn ? `AI SHOP: ${item.nameEn}` : `🤖 AI 购入黑市 · ${item.nameZh}`,
          isEn ? `-${cost}G · ${item.descEn}` : `-${cost}G · ${item.descZh}`,
          item.color,
          false,
        );
        lastBuyAt = now;
        return true;
      };

      // Priority 1: Emergency Heal when HP < 45%
      if (hpRatio < 0.45 && tryBuy('heal')) return;
      // Priority 2: Aegis Shield Surge when unshielded and under pressure
      if (!curHud.shieldActive && (hpRatio < 0.58 || (hasBoss && hpRatio < 0.76)) && tryBuy('shield_surge')) return;
      // Priority 3: Extra Revive Injector once wave >= 3 or Boss is up
      if (curHud.revivesLeft <= 0 && (curHud.wave >= 3 || hasBoss) && tryBuy('revive_kit')) return;
      // Priority 4: Heavy Sentry Turret Airdrop on Bosses or Wave 4+
      if ((hasBoss || curHud.wave >= 4) && tryBuy('turret_drop')) return;
      // Priority 5: Instant Ult Cell when ult < 45% during Boss or Wave 5+
      if (curHud.ultCharge < 45 && (hasBoss || curHud.wave >= 5) && tryBuy('full_ult')) return;
    }, 1200);
    return () => window.clearInterval(iv);
  }, [
    canAutoBattle,
    autoBattleEnabled,
    autoBattleAllowShop,
    phase,
    hud.downed,
    autoBattleConfirmOpen,
    settingsOpen,
    isEn,
    saveZombieProgress,
    flashGoldDelta,
    triggerCelebration,
  ]);

  const saveAndPause = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (!roomRef.current) {
      engine.setPaused(true);
      const cp = engine.exportCheckpoint();
      saveZombieCheckpoint(cp);
      setCheckpoint(cp);
    }
    setPhase('paused');
    playArcadeSound('click');
  }, []);

  const returnToBase = useCallback(
    (saveCurrent = false) => {
      const engine = engineRef.current;
      // Leaving an active co-op match must leave the WebSocket room immediately so the server
      // promotes a remaining teammate to Host and their match continues seamlessly!
      if (roomRef.current && phaseRef.current !== 'hangar' && phaseRef.current !== 'gameover') {
        roomClientRef.current?.sendFast({ type: 'leave' });
        setRoom(null);
        setSearchParams({}, { replace: true });
      }
      if (engine) {
        if (saveCurrent && !roomRef.current && phaseRef.current !== 'gameover') {
          const cp = engine.exportCheckpoint();
          saveZombieCheckpoint(cp);
          setCheckpoint(cp);
        }
        engine.returnToLobby();
      }
      setSettingsOpen(false);
      setLevelChoices([]);
      setSkillBarCollapsed(false);
      setRunSummary(null);
      setPhase('hangar');
      playArcadeSound('click');
    },
    [setSearchParams],
  );

  // Keyboard controls (including custom PC keybinds & keybind capture)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (rebindingKey && settingsOpen) {
        e.preventDefault();
        if (e.code !== 'Escape') {
          const next = {
            ...settingsRef.current,
            keybinds: { ...settingsRef.current.keybinds, [rebindingKey]: e.code },
          };
          updateSettings(next);
        }
        setRebindingKey(null);
        return;
      }
      const k = e.key.toLowerCase();
      const kb = settingsRef.current.keybinds ?? DEFAULT_KEYBINDS;
      if (phaseRef.current === 'playing' && hudRef.current.isCoop && hudRef.current.downed && !settingsOpen) {
        if (k === 'q' || k === 'arrowleft') {
          e.preventDefault();
          engineRef.current?.cycleSpectateTarget(-1);
          playArcadeSound('click');
          return;
        }
        if (k === 'e' || k === 'arrowright') {
          e.preventDefault();
          engineRef.current?.cycleSpectateTarget(1);
          playArcadeSound('click');
          return;
        }
      }
      if (phaseRef.current === 'playing' && !settingsOpen && !hudRef.current.downed) {
        if (e.code === kb.dash || (kb.dash === 'Space' && (k === ' ' || k === 'shift'))) {
          e.preventDefault();
          engineRef.current?.triggerDash();
          return;
        }
        if (e.code === kb.ult || (kb.ult === 'KeyF' && (k === 'f' || k === 'r'))) {
          e.preventDefault();
          engineRef.current?.triggerUltimate();
          return;
        }
        if (e.code === kb.swap) {
          e.preventDefault();
          engineRef.current?.swapWeapon();
          return;
        }
        if (e.code === kb.shop) {
          e.preventDefault();
          setBlackMarketOpen((v) => !v);
          playBrawlUiPop(1.1);
          return;
        }
      }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        engineRef.current?.setKey(k, true);
        if (phaseRef.current === 'playing' && !settingsOpen) e.preventDefault();
      }
      if (k === 'escape' || k === 'p') {
        if (settingsOpen) {
          closeSettings();
          return;
        }
        if (phaseRef.current === 'hangar' && activePanel) {
          setActivePanel(null);
          return;
        }
        if (phaseRef.current === 'hangar' && pseudoFullscreen) {
          setPseudoFullscreen(false);
          return;
        }
        if (phaseRef.current === 'playing') {
          saveAndPause();
        } else if (phaseRef.current === 'paused') {
          engineRef.current?.setPaused(false);
          setPhase('playing');
        }
      }
      if (phaseRef.current === 'playing' && levelChoices.length > 0 && !settingsOpen) {
        if (k === '1' && levelChoices[0]) chooseSkill(levelChoices[0].id);
        if (k === '2' && levelChoices[1]) chooseSkill(levelChoices[1].id);
        if (k === '3' && levelChoices[2]) chooseSkill(levelChoices[2].id);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      engineRef.current?.setKey(e.key.toLowerCase(), false);
    };
    const onBlur = () => engineRef.current?.clearKeys();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [activePanel, chooseSkill, closeSettings, levelChoices, pseudoFullscreen, rebindingKey, saveAndPause, settingsOpen, updateSettings]);

  // Mouse-wheel quick dual-weapon hot-swap in combat
  useEffect(() => {
    const wrap = stageWrapRef.current;
    if (!wrap) return;
    let lastWheel = 0;
    const onWheel = (e: WheelEvent) => {
      if (phaseRef.current !== 'playing' || settingsOpen || hudRef.current.downed) return;
      if (!hudRef.current.secondaryWeapon) return;
      const now = performance.now();
      if (now - lastWheel < 260) return;
      lastWheel = now;
      if (Math.abs(e.deltaY) >= 8) {
        engineRef.current?.swapWeapon();
      }
    };
    wrap.addEventListener('wheel', onWheel, { passive: true });
    return () => wrap.removeEventListener('wheel', onWheel);
  }, [settingsOpen]);

  useEffect(() => {
    type WebkitDoc = Document & { webkitFullscreenElement?: Element | null };
    const getFsEl = () => document.fullscreenElement ?? (document as WebkitDoc).webkitFullscreenElement ?? null;
    const onFs = () => {
      const active = getFsEl() === stageWrapRef.current;
      setNativeFullscreen(active);
      if (active) setPseudoFullscreen(false);
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
    };
  }, []);

  // Lock page scroll & sync 3D canvas viewport when iOS / Safari immersive pseudo-fullscreen is active
  useEffect(() => {
    if (!pseudoFullscreen) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    window.scrollTo(0, 1);

    const syncSize = () => {
      const wrap = stageWrapRef.current;
      if (wrap) engineRef.current?.resize(wrap.clientWidth, wrap.clientHeight);
    };
    const raf = window.requestAnimationFrame(syncSize);
    window.addEventListener('resize', syncSize);
    window.visualViewport?.addEventListener('resize', syncSize);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', syncSize);
      window.visualViewport?.removeEventListener('resize', syncSize);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
      window.requestAnimationFrame(syncSize);
    };
  }, [pseudoFullscreen]);

  const toggleFullscreen = async () => {
    const el = stageWrapRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    if (!el) return;

    type WebkitDoc = Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
      webkitFullscreenEnabled?: boolean;
    };
    const doc = document as WebkitDoc;
    const getFsEl = () => doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;

    // 1. Exit active pseudo-fullscreen (iPhone / iOS / WeChat immersive mode)
    if (pseudoFullscreen) {
      setPseudoFullscreen(false);
      playArcadeSound('click');
      return;
    }

    // 2. Exit active native / WebKit fullscreen
    if (getFsEl()) {
      try {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await Promise.resolve(doc.webkitExitFullscreen());
      } catch {
        /* ignore */
      }
      setNativeFullscreen(false);
      playArcadeSound('click');
      return;
    }

    // 3. Try native / Safari webkit Fullscreen API when supported; otherwise fall back to iOS immersive fullscreen!
    const nativeEnabled = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? true;
    const reqFn = el.requestFullscreen ?? el.webkitRequestFullscreen;
    if (nativeEnabled && typeof reqFn === 'function') {
      try {
        await Promise.resolve(reqFn.call(el));
        // Safari/iPadOS sometimes resolves without entering fullscreen on non-video elements -> verify & fallback
        window.setTimeout(() => {
          if (!getFsEl()) setPseudoFullscreen(true);
        }, 140);
        playArcadeSound('click');
        return;
      } catch {
        // Fall through to viewport-locked immersive fullscreen
      }
    }

    setPseudoFullscreen(true);
    playArcadeSound('click');
  };

  // Auto-pause solo run when tab/app goes to background & quietly refresh cloud save when returning to lobby!
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        if (phaseRef.current === 'playing' && !roomRef.current) {
          engineRef.current?.setPaused(true);
          setPhase('paused');
        }
      } else if (phaseRef.current === 'hangar' && sessionUser?.id) {
        void loadArcadeForUser(sessionUser.id);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [sessionUser?.id]);

  // Smooth 0.65s rolling count-up animation when Game Over / Victory debrief opens!
  useEffect(() => {
    if (phase !== 'gameover' || !runSummary) return;
    setSummaryAnimPct(0);
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 650);
      const ease = 1 - Math.pow(1 - p, 3);
      setSummaryAnimPct(ease);
      if (p < 1) raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, runSummary]);

  const toCanvasXY = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine || settingsOpen) return;
    if (phaseRef.current === 'hangar') {
      if (lobbyDragPtrIdRef.current !== -1) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      lobbyDragPtrIdRef.current = e.pointerId;
      lobbyLastXRef.current = e.clientX;
      lobbyDownPosRef.current = { x: e.clientX, y: e.clientY };
      lobbyMovedRef.current = false;
      return;
    }
    if (phaseRef.current === 'playing') {
      // Multi-touch safety: never let a 2nd finger hijack or reset an active movement thumb!
      if (joystickPtrIdRef.current !== -1) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const { x, y } = toCanvasXY(e);
      e.currentTarget.setPointerCapture(e.pointerId);
      joystickPtrIdRef.current = e.pointerId;
      if (settingsRef.current.joystickMode === 'fixed') {
        const m = uiMetricsRef.current;
        const ox = m.offsetX + (m.isPortrait ? 78 : 96) * m.scale;
        const oy = rect.height - (m.isPortrait ? 148 : 142) * m.scale;
        const maxR = 44 * m.scale;
        const vx = x - ox;
        const vy = y - oy;
        const dist = Math.hypot(vx, vy);
        const clamped = Math.min(dist, maxR);
        engine.joystick = {
          active: true,
          ox,
          oy,
          cx: dist > 4 ? ox + (vx / dist) * clamped : ox,
          cy: dist > 4 ? oy + (vy / dist) * clamped : oy,
          dx: dist > 4 ? vx / dist : 0,
          dy: dist > 4 ? vy / dist : 0,
        };
      } else {
        engine.joystick = { active: true, ox: x, oy: y, cx: x, cy: y, dx: 0, dy: 0 };
      }
    }
  };

  const onCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (lobbyDragPtrIdRef.current === e.pointerId) {
      const dx = e.clientX - lobbyLastXRef.current;
      lobbyLastXRef.current = e.clientX;
      if (Math.hypot(e.clientX - lobbyDownPosRef.current.x, e.clientY - lobbyDownPosRef.current.y) > 7) {
        lobbyMovedRef.current = true;
      }
      engine.dragLobbyRotate(dx);
      return;
    }
    if (phaseRef.current === 'playing' && settingsRef.current.aimPriority === 'manual' && e.pointerType === 'mouse') {
      engine.setManualAimScreen(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
    }
    if (joystickPtrIdRef.current === e.pointerId && engine.joystick.active) {
      const { x, y } = toCanvasXY(e);
      const j = engine.joystick;
      const vx = x - j.ox;
      const vy = y - j.oy;
      const dist = Math.hypot(vx, vy);
      if (dist > 4) {
        const clamped = Math.min(dist, 44 * uiMetricsRef.current.scale);
        j.cx = j.ox + (vx / dist) * clamped;
        j.cy = j.oy + (vy / dist) * clamped;
        j.dx = vx / dist;
        j.dy = vy / dist;
      } else {
        j.cx = j.ox;
        j.cy = j.oy;
        j.dx = 0;
        j.dy = 0;
      }
    }
  };

  const onCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (lobbyDragPtrIdRef.current === e.pointerId) {
      lobbyDragPtrIdRef.current = -1;
      if (!lobbyMovedRef.current && !activePanel) {
        engineRef.current?.triggerLobbyEmote();
      }
      engineRef.current?.resumeLobbySpin();
    }
    if (joystickPtrIdRef.current === e.pointerId) {
      joystickPtrIdRef.current = -1;
      if (engineRef.current) {
        engineRef.current.joystick.active = false;
        engineRef.current.joystick.dx = 0;
        engineRef.current.joystick.dy = 0;
      }
    }
  };

  const handleWeaponAction = (id: WeaponId) => {
    const spec = WEAPON_MAP[id];
    if (progress.unlockedWeapons.includes(id)) {
      saveZombieProgress({ ...progress, selectedWeapon: id });
      playBrawlUiPop(1.1);
      return;
    }
    if (progress.gold < spec.cost) return;
    saveZombieProgress({
      ...progress,
      gold: progress.gold - spec.cost,
      unlockedWeapons: [...progress.unlockedWeapons, id],
      selectedWeapon: id,
    });
    flashGoldDelta(-spec.cost);
    playUpgradeFanfare(true);
    triggerCelebration(
      isEn ? `NEW WEAPON: ${spec.nameEn}!` : `解锁新武器 · ${spec.nameZh}！`,
      isEn ? spec.tagEn : spec.tagZh,
      spec.color,
      true,
    );
  };

  const handleWeaponUpgrade = (id: WeaponId) => {
    const spec = WEAPON_MAP[id];
    if (!progress.unlockedWeapons.includes(id)) return;
    const curLv = progress.weaponLevels[id] ?? 0;
    if (curLv >= MAX_WEAPON_LEVEL) return;
    const cost = getWeaponUpgradeCost(spec, curLv);
    if (progress.gold < cost) return;
    const nextLv = curLv + 1;
    const nextWeaponLevels = { ...progress.weaponLevels, [id]: nextLv };
    const maxedCount = Object.values(nextWeaponLevels).filter((lv) => (lv ?? 0) >= MAX_WEAPON_LEVEL).length;
    saveZombieProgress({
      ...progress,
      gold: progress.gold - cost,
      weaponLevels: nextWeaponLevels,
      stats: { ...progress.stats, weaponsMaxed: Math.max(progress.stats.weaponsMaxed, maxedCount) },
    });
    flashGoldDelta(-cost);
    const isMajor = nextLv === 3 || nextLv >= MAX_WEAPON_LEVEL;
    playUpgradeFanfare(isMajor);
    triggerCelebration(
      nextLv >= MAX_WEAPON_LEVEL
        ? isEn ? `MASTERWORK GOLD · ${spec.nameEn}!` : `宗师镀金觉醒 · ${spec.nameZh}！`
        : nextLv === 3
          ? isEn ? `LV.3 MOD UNLOCKED!` : `Lv.3 专属特性改装解锁！`
          : isEn ? `${spec.nameEn} LV.${nextLv}!` : `${spec.nameZh} 升星至 Lv.${nextLv}！`,
      nextLv === 3 ? (isEn ? spec.modLv3En : spec.modLv3Zh) : isEn ? 'DMG +12% · Fire Rate +4%' : '伤害 +12% · 射速 +4%',
      nextLv >= MAX_WEAPON_LEVEL ? '#FFD028' : nextLv === 3 ? '#4ADE80' : '#38BDF8',
      isMajor,
    );
  };

  const handleOutfitAction = (id: OutfitId) => {
    const spec = OUTFIT_MAP[id];
    if (progress.unlockedOutfits.includes(id)) {
      saveZombieProgress({ ...progress, selectedOutfit: id });
      playBrawlUiPop(1.1);
      return;
    }
    if (progress.gold < spec.cost) return;
    saveZombieProgress({
      ...progress,
      gold: progress.gold - spec.cost,
      unlockedOutfits: [...progress.unlockedOutfits, id],
      selectedOutfit: id,
    });
    flashGoldDelta(-spec.cost);
    playUpgradeFanfare(true);
    triggerCelebration(
      isEn ? `NEW HERO: ${spec.nameEn}!` : `解锁英雄 · ${spec.nameZh}！`,
      isEn ? `Super: ${spec.ultNameEn}` : `超级技能【${spec.ultNameZh}】`,
      spec.ultColor,
      true,
    );
  };

  const handleAuraAction = (id: AuraId) => {
    const spec = AURA_MAP[id];
    if (progress.unlockedAuras.includes(id)) {
      saveZombieProgress({ ...progress, selectedAura: id });
      playBrawlUiPop(1.15);
      return;
    }
    if (progress.gold < spec.cost) return;
    saveZombieProgress({
      ...progress,
      gold: progress.gold - spec.cost,
      unlockedAuras: [...progress.unlockedAuras, id],
      selectedAura: id,
    });
    flashGoldDelta(-spec.cost);
    playUpgradeFanfare(true);
    triggerCelebration(
      isEn ? `NEW AURA: ${spec.nameEn}!` : `解锁光环 · ${spec.nameZh}！`,
      isEn ? spec.descEn : spec.descZh,
      spec.color,
      true,
    );
  };

  const handleMetaUpgrade = (id: MetaUpgradeId) => {
    const spec = META_UPGRADES.find((u) => u.id === id);
    if (!spec) return;
    const cur = progress.metaLevels[id] ?? 0;
    if (cur >= spec.maxLevel) return;
    const cost = getMetaUpgradeCost(spec, cur);
    if (progress.gold < cost) return;
    const nextLv = cur + 1;
    saveZombieProgress({
      ...progress,
      gold: progress.gold - cost,
      metaLevels: { ...progress.metaLevels, [id]: nextLv },
    });
    flashGoldDelta(-cost);
    playUpgradeFanfare(nextLv >= spec.maxLevel);
    triggerCelebration(
      isEn ? `${spec.nameEn} LV.${nextLv}!` : `${spec.nameZh} 升级至 Lv.${nextLv}！`,
      isEn ? spec.descEn : spec.descZh,
      spec.color,
      nextLv >= spec.maxLevel,
    );
  };

  const handleDrawChips = (count: 1 | 5) => {
    const cost = count === 5 ? CHIP_DRAW5_COST : CHIP_DRAW_COST;
    if (progress.gold < cost) return;
    if (progress.chips.length + count > 60) {
      setChipBanner(isEn ? 'Chip bag full (60/60) — synthesize chips first!' : '芯片背包已满（60/60），请先 3 合 1 升品！');
      return;
    }
    const rolled: TacticalChip[] = Array.from({ length: count }, () => rollRandomChip());
    const top = [...rolled].sort((a, b) => CHIP_RARITY_META[b.rarity].mult - CHIP_RARITY_META[a.rarity].mult)[0];
    saveZombieProgress({
      ...progress,
      gold: progress.gold - cost,
      chips: [...rolled, ...progress.chips],
    });
    flashGoldDelta(-cost);
    const rMeta = CHIP_RARITY_META[top.rarity];
    const sMeta = CHIP_STAT_META[top.stat];
    setChipBanner(
      count === 5
        ? isEn
          ? `5× Draw! Best: [${rMeta.nameEn}] ${sMeta.nameEn} +${top.value}${sMeta.unit}`
          : `五连抽完成！最高获得【${rMeta.nameZh}】${sMeta.fmt(top.value)}`
        : isEn
          ? `Obtained [${rMeta.nameEn}] ${sMeta.nameEn} +${top.value}${sMeta.unit}`
          : `获得【${rMeta.nameZh}】${sMeta.fmt(top.value)}`,
    );
    // Launch dramatic Starr-Drop style animated reveal modal!
    setGachaReveal({
      id: ++fxSeqRef.current,
      mode: count === 5 ? 'draw5' : 'draw1',
      chips: rolled,
      topRarity: top.rarity,
    });
  };

  const handleSynthesizeRarity = (rarity: ChipRarity) => {
    const nextRarity = CHIP_RARITY_META[rarity].next;
    if (!nextRarity) return;
    const equippedSet = new Set(progress.equippedChipIds);
    const unequipped = progress.chips.filter((c) => c.rarity === rarity && !equippedSet.has(c.id));
    if (unequipped.length < 3) return;
    const consumedIds = new Set(unequipped.slice(0, 3).map((c) => c.id));
    const upgraded = rollRandomChip(nextRarity);
    const remaining = progress.chips.filter((c) => !consumedIds.has(c.id));
    saveZombieProgress({
      ...progress,
      chips: [upgraded, ...remaining],
    });
    const rMeta = CHIP_RARITY_META[upgraded.rarity];
    const sMeta = CHIP_STAT_META[upgraded.stat];
    setChipBanner(
      isEn
        ? `Synthesized [${rMeta.nameEn}] ${sMeta.nameEn} +${upgraded.value}${sMeta.unit}!`
        : `3 合 1 升品成功！获得【${rMeta.nameZh}】${sMeta.fmt(upgraded.value)}`,
    );
    setGachaReveal({
      id: ++fxSeqRef.current,
      mode: 'synth',
      chips: [upgraded],
      topRarity: upgraded.rarity,
    });
  };

  const handleToggleEquipChip = (chipId: string) => {
    const isEquipped = progress.equippedChipIds.includes(chipId);
    if (isEquipped) {
      saveZombieProgress({
        ...progress,
        equippedChipIds: progress.equippedChipIds.filter((id) => id !== chipId),
      });
      playBrawlUiPop(0.9);
      return;
    }
    const next = [...progress.equippedChipIds.slice(0, 2), chipId];
    saveZombieProgress({
      ...progress,
      equippedChipIds: next,
    });
    playBrawlUiPop(1.25);
  };

  const handleClaimAchievement = (achId: string) => {
    const spec = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!spec || progress.claimedAchievements.includes(achId)) return;
    if (!spec.check(progress).done) return;
    saveZombieProgress({
      ...progress,
      gold: progress.gold + spec.rewardGold,
      claimedAchievements: [...progress.claimedAchievements, achId],
      stats: { ...progress.stats, totalGoldEarned: progress.stats.totalGoldEarned + spec.rewardGold },
    });
    flashGoldDelta(spec.rewardGold);
    playUpgradeFanfare(true);
    triggerCelebration(
      isEn ? `MEDAL CLAIMED +${spec.rewardGold}G!` : `领取勋章奖励 +${spec.rewardGold}G！`,
      isEn ? spec.titleEn : spec.titleZh,
      '#FFD028',
      true,
    );
  };

  const handleRerollSkills = () => {
    const cost = hud.rerollCost;
    if (progress.gold < cost) return;
    saveZombieProgress({ ...progress, gold: progress.gold - cost });
    flashGoldDelta(-cost);
    playBrawlUiPop(1.3);
    engineRef.current?.rerollSkillChoices();
  };

  const handleBanishSkill = (skillId: RunSkillId) => {
    if (hud.banishesLeft <= 0) return;
    playBrawlUiPop(0.8);
    engineRef.current?.banishSkillChoice(skillId);
  };

  const handleBuyBlackMarket = (itemId: BlackMarketItemId) => {
    const item = BLACK_MARKET_ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    const bought = hud.blackMarketCounts[itemId] ?? 0;
    const cd = hud.blackMarketCds[itemId] ?? 0;
    const cost = getBlackMarketItemCost(item, bought);
    if (bought >= item.maxPerRun || cd > 0 || progress.gold < cost) return;
    const ok = engineRef.current?.applyBlackMarketItem(itemId);
    if (!ok) return;
    saveZombieProgress({ ...progress, gold: progress.gold - cost });
    flashGoldDelta(-cost);
    setBlackMarketOpen(false);
    playUpgradeFanfare(false);
    triggerCelebration(
      isEn ? `${item.nameEn} DEPLOYED!` : `黑市支援 · ${item.nameZh}！`,
      isEn ? item.descEn : item.descZh,
      item.color,
      false,
    );
  };

  const handleStarPowerAction = (spId: StarPowerId) => {
    const spec = STAR_POWER_MAP[spId];
    if (!spec) return;
    const unlocked = progress.unlockedStarPowers ?? [];
    if (unlocked.includes(spId)) {
      saveZombieProgress({
        ...progress,
        selectedStarPowers: { ...(progress.selectedStarPowers ?? {}), [spec.outfitId]: spId },
      });
      playBrawlUiPop(1.2);
      return;
    }
    if (progress.gold < spec.cost) return;
    saveZombieProgress({
      ...progress,
      gold: progress.gold - spec.cost,
      unlockedStarPowers: [...unlocked, spId],
      selectedStarPowers: { ...(progress.selectedStarPowers ?? {}), [spec.outfitId]: spId },
    });
    flashGoldDelta(-spec.cost);
    playUpgradeFanfare(true);
    triggerHaptic([18, 25, 35], settings.hapticsEnabled);
    triggerCelebration(
      isEn ? `STAR POWER: ${spec.nameEn}!` : `星徽之力解锁 · ${spec.nameZh}！`,
      isEn ? spec.descEn : spec.descZh,
      spec.color,
      true,
    );
  };

  const handleSaveLoadoutPreset = (slotIdx: number) => {
    const slotId = `slot_${slotIdx + 1}`;
    const nextPreset: LoadoutPreset = {
      id: slotId,
      name: isEn ? `Set ${slotIdx + 1}` : `方案 ${slotIdx + 1}`,
      weapon: progress.selectedWeapon,
      outfit: progress.selectedOutfit,
      aura: progress.selectedAura,
      ...(progress.selectedStarPowers?.[progress.selectedOutfit]
        ? { starPower: progress.selectedStarPowers[progress.selectedOutfit] }
        : {}),
      chipIds: [...progress.equippedChipIds.slice(0, 3)],
    };
    const rest = (progress.loadoutPresets ?? []).filter((p) => p.id !== slotId);
    saveZombieProgress({ ...progress, loadoutPresets: [...rest, nextPreset] });
    playBrawlUiPop(1.25);
    triggerCelebration(isEn ? `PRESET ${slotIdx + 1} SAVED!` : `方案 ${slotIdx + 1} 已保存！`, undefined, '#38BDF8', false);
  };

  const handleApplyLoadoutPreset = (preset: LoadoutPreset) => {
    const nextWeapon = progress.unlockedWeapons.includes(preset.weapon) ? preset.weapon : progress.selectedWeapon;
    const nextOutfit = progress.unlockedOutfits.includes(preset.outfit) ? preset.outfit : progress.selectedOutfit;
    const nextAura = progress.unlockedAuras.includes(preset.aura) ? preset.aura : progress.selectedAura;
    const validChipSet = new Set(progress.chips.map((c) => c.id));
    const nextChips = preset.chipIds.filter((id) => validChipSet.has(id)).slice(0, 3);
    const nextStarPowers = { ...(progress.selectedStarPowers ?? {}) };
    if (preset.starPower && (progress.unlockedStarPowers ?? []).includes(preset.starPower)) {
      nextStarPowers[nextOutfit] = preset.starPower;
    }
    saveZombieProgress({
      ...progress,
      selectedWeapon: nextWeapon,
      selectedOutfit: nextOutfit,
      selectedAura: nextAura,
      selectedStarPowers: nextStarPowers,
      equippedChipIds: nextChips,
    });
    playUpgradeFanfare(false);
    triggerCelebration(isEn ? `APPLIED ${preset.name}!` : `已一键切换【${preset.name}】！`, undefined, '#4ADE80', false);
  };

  const handleAutoMergeAllChips = () => {
    const equippedSet = new Set(progress.equippedChipIds);
    let bag = [...progress.chips];
    let mergedCount = 0;
    const created: TacticalChip[] = [];
    for (const rar of ['common', 'rare', 'epic'] as ChipRarity[]) {
      const nextRar = CHIP_RARITY_META[rar].next;
      if (!nextRar) continue;
      while (true) {
        const candidates = bag.filter((c) => c.rarity === rar && !equippedSet.has(c.id));
        if (candidates.length < 3) break;
        const dropIds = new Set(candidates.slice(0, 3).map((c) => c.id));
        bag = bag.filter((c) => !dropIds.has(c.id));
        const up = rollRandomChip(nextRar);
        bag.unshift(up);
        created.push(up);
        mergedCount += 1;
      }
    }
    if (mergedCount === 0) return;
    saveZombieProgress({ ...progress, chips: bag });
    const top = [...created].sort((a, b) => CHIP_RARITY_META[b.rarity].mult - CHIP_RARITY_META[a.rarity].mult)[0];
    setChipBanner(
      isEn ? `Auto-merged ${mergedCount}× chips!` : `一键全合完成！共合成 ${mergedCount} 枚高阶芯片！`,
    );
    setGachaReveal({
      id: ++fxSeqRef.current,
      mode: 'synth',
      chips: created.slice(0, 5),
      topRarity: top.rarity,
    });
  };

  const handleAutoEquipBestChips = () => {
    if (progress.chips.length === 0) return;
    const best = [...progress.chips]
      .sort((a, b) => CHIP_RARITY_META[b.rarity].mult - CHIP_RARITY_META[a.rarity].mult || b.value - a.value)
      .slice(0, 3)
      .map((c) => c.id);
    saveZombieProgress({ ...progress, equippedChipIds: best });
    playBrawlUiPop(1.3);
    setChipBanner(isEn ? 'Equipped top 3 strongest chips!' : '已一键装配背包中最强 3 枚芯片！');
  };

  const handleClaimBounty = (bountyId: string) => {
    const todayKey = getTodayDateKey();
    const cur = progress.dailyBounties?.dateKey === todayKey ? progress.dailyBounties : generateDailyBounties(todayKey);
    const target = cur.items.find((i) => i.id === bountyId);
    if (!target || target.claimed || target.progress < target.target) return;
    const nextItems = cur.items.map((i) => (i.id === bountyId ? { ...i, claimed: true } : i));
    saveZombieProgress({
      ...progress,
      gold: progress.gold + target.rewardGold,
      dailyBounties: { dateKey: todayKey, items: nextItems },
      stats: { ...progress.stats, totalGoldEarned: progress.stats.totalGoldEarned + target.rewardGold },
    });
    flashGoldDelta(target.rewardGold);
    playUpgradeFanfare(true);
    triggerHaptic([20, 25, 35], settings.hapticsEnabled);
    triggerCelebration(
      isEn ? `BOUNTY +${target.rewardGold}G!` : `每日悬赏 +${target.rewardGold}G！`,
      isEn ? target.titleEn : target.titleZh,
      '#4ADE80',
      true,
    );
  };

  const handleSetSecondaryWeapon = (id: WeaponId) => {
    if (!progress.unlockedWeapons.includes(id) || id === progress.selectedWeapon) return;
    const nextSec = progress.secondaryWeapon === id ? undefined : id;
    saveZombieProgress({
      ...progress,
      ...(nextSec ? { secondaryWeapon: nextSec } : { secondaryWeapon: undefined }),
    });
    playBrawlUiPop(1.2);
    triggerCelebration(
      nextSec
        ? isEn
          ? `2ND WEAPON: ${WEAPON_MAP[id].nameEn}!`
          : `已装备副武器 · ${WEAPON_MAP[id].nameZh}！`
        : isEn
          ? 'Secondary Slot Cleared'
          : '已卸下副武器',
      nextSec ? (isEn ? 'Press Q or Scroll Wheel in combat to hot-swap!' : '局内按 Q 或滚轮即可极速热切换枪！') : undefined,
      '#C084FC',
      false,
    );
  };

  const handleSelectWeaponSkin = (weaponId: WeaponId, skinId: WeaponSkinId) => {
    const owned = new Set(progress.unlockedWeaponSkins ?? ['default']);
    owned.add('default');
    if (owned.has(skinId)) {
      saveZombieProgress({
        ...progress,
        selectedWeaponSkins: { ...(progress.selectedWeaponSkins ?? {}), [weaponId]: skinId },
      });
      playBrawlUiPop(1.18);
      return;
    }
    const sk = WEAPON_SKIN_MAP[skinId];
    if (!sk || progress.gold < sk.cost) return;
    saveZombieProgress({
      ...progress,
      gold: progress.gold - sk.cost,
      unlockedWeaponSkins: [...owned, skinId],
      selectedWeaponSkins: { ...(progress.selectedWeaponSkins ?? {}), [weaponId]: skinId },
    });
    flashGoldDelta(-sk.cost);
    playUpgradeFanfare(true);
    triggerCelebration(
      isEn ? `SKIN UNLOCKED: ${sk.nameEn}!` : `武器涂装解锁 · ${sk.nameZh}！`,
      undefined,
      sk.color,
      true,
    );
  };

  const handleClaimPassLevel = (level: number) => {
    const season = getSeasonLevelFromXp(progress.seasonXp ?? 0);
    const claimed = progress.claimedPassLevels ?? [];
    if (level > season.level || claimed.includes(level)) return;
    const reward = SEASON_PASS_REWARDS.find((r) => r.level === level);
    if (!reward) return;

    const nextClaimed = [...claimed, level].sort((a, b) => a - b);
    if (reward.kind === 'gold' && reward.gold) {
      saveZombieProgress({
        ...progress,
        gold: progress.gold + reward.gold,
        claimedPassLevels: nextClaimed,
        stats: { ...progress.stats, totalGoldEarned: progress.stats.totalGoldEarned + reward.gold },
      });
      flashGoldDelta(reward.gold);
      playUpgradeFanfare(false);
      triggerCelebration(isEn ? `PASS LV.${level} +${reward.gold}G!` : `通行证 Lv.${level} 领取 +${reward.gold}G！`, undefined, BRAWL_YELLOW, false);
    } else if (reward.kind === 'skin' && reward.skinId) {
      const owned = new Set(progress.unlockedWeaponSkins ?? ['default']);
      owned.add(reward.skinId);
      saveZombieProgress({
        ...progress,
        unlockedWeaponSkins: [...owned],
        selectedWeaponSkins: { ...(progress.selectedWeaponSkins ?? {}), [progress.selectedWeapon]: reward.skinId },
        claimedPassLevels: nextClaimed,
      });
      playUpgradeFanfare(true);
      triggerCelebration(isEn ? `PASS SKIN: ${reward.labelEn}!` : `通行证解锁 · ${reward.labelZh}！`, undefined, '#38BDF8', true);
    } else if (reward.kind === 'title' && reward.titleZh) {
      saveZombieProgress({
        ...progress,
        equippedTitle: reward.titleZh,
        claimedPassLevels: nextClaimed,
      });
      playUpgradeFanfare(true);
      triggerCelebration(isEn ? `TITLE UNLOCKED: ${reward.titleEn}!` : `荣耀称号解锁 · 【${reward.titleZh}】！`, undefined, '#C084FC', true);
    } else if (reward.kind === 'legendary_chip') {
      const chip = rollRandomChip('legendary');
      saveZombieProgress({
        ...progress,
        chips: [chip, ...progress.chips],
        claimedPassLevels: nextClaimed,
      });
      setGachaReveal({
        id: ++fxSeqRef.current,
        mode: 'draw1',
        chips: [chip],
        topRarity: 'legendary',
      });
      playUpgradeFanfare(true);
    }
  };

  const handleEquipTitle = (title: string) => {
    saveZombieProgress({ ...progress, equippedTitle: title });
    playBrawlUiPop(1.15);
  };

  const handleCopyBuild = (snap: ZombieBuildSnapshot) => {
    const nextWeapon = progress.unlockedWeapons.includes(snap.weapon) ? snap.weapon : progress.selectedWeapon;
    const nextSec =
      snap.secondaryWeapon && progress.unlockedWeapons.includes(snap.secondaryWeapon) && snap.secondaryWeapon !== nextWeapon
        ? snap.secondaryWeapon
        : progress.secondaryWeapon;
    const nextOutfit = progress.unlockedOutfits.includes(snap.outfit) ? snap.outfit : progress.selectedOutfit;
    const nextAura = snap.aura && progress.unlockedAuras.includes(snap.aura) ? snap.aura : progress.selectedAura;
    const nextSp = { ...(progress.selectedStarPowers ?? {}) };
    if (snap.starPower && (progress.unlockedStarPowers ?? []).includes(snap.starPower)) {
      nextSp[nextOutfit] = snap.starPower;
    }
    saveZombieProgress({
      ...progress,
      selectedWeapon: nextWeapon,
      ...(nextSec ? { secondaryWeapon: nextSec } : {}),
      selectedOutfit: nextOutfit,
      selectedAura: nextAura,
      selectedStarPowers: nextSp,
    });
    playUpgradeFanfare(true);
    triggerCelebration(
      isEn ? 'LEADERBOARD BUILD COPIED!' : '大佬配装已一键抄作业！',
      isEn
        ? `${OUTFIT_MAP[nextOutfit].nameEn} + ${WEAPON_MAP[nextWeapon].nameEn}`
        : `已套用你拥有的：${OUTFIT_MAP[nextOutfit].nameZh} + ${WEAPON_MAP[nextWeapon].nameZh}`,
      '#4ADE80',
      true,
    );
  };

  const cycleAimPriority = () => {
    const order: AimPriority[] = ['nearest', 'boss', 'manual'];
    const idx = order.indexOf(settings.aimPriority);
    const next = order[(idx + 1) % order.length];
    updateSettings({ ...settings, aimPriority: next });
    playBrawlUiPop(1.1);
  };

  const todayBounties = useMemo(() => {
    const todayKey = getTodayDateKey();
    return progress.dailyBounties?.dateKey === todayKey ? progress.dailyBounties : generateDailyBounties(todayKey);
  }, [progress.dailyBounties]);

  const claimableBountyCount = useMemo(
    () => todayBounties.items.filter((b) => !b.claimed && b.progress >= b.target).length,
    [todayBounties],
  );

  const claimableAchCount = useMemo(
    () =>
      ACHIEVEMENTS.filter((a) => !progress.claimedAchievements.includes(a.id) && a.check(progress).done).length +
      claimableBountyCount,
    [progress, claimableBountyCount],
  );
  const chipBonuses = useMemo(() => computeEquippedChipBonuses(progress), [progress]);
  const preRunSupplyCost = useMemo(
    () => selectedSupplies.reduce((sum, id) => sum + (PRE_RUN_SUPPLY_MAP[id]?.cost ?? 0), 0),
    [selectedSupplies],
  );
  const contractGoldMult = useMemo(() => computeContractGoldMult(selectedContracts), [selectedContracts]);

  const claimablePassCount = useMemo(() => {
    const season = getSeasonLevelFromXp(progress.seasonXp ?? 0);
    const claimed = new Set(progress.claimedPassLevels ?? []);
    return SEASON_PASS_REWARDS.filter((r) => r.level <= season.level && !claimed.has(r.level)).length;
  }, [progress.seasonXp, progress.claimedPassLevels]);

  const activeWeapon = WEAPON_MAP[progress.selectedWeapon];
  const activeOutfit = OUTFIT_MAP[progress.selectedOutfit];
  const activeDiff = DIFFICULTY_MAP[difficulty];
  const hudDiff = DIFFICULTY_MAP[hud.difficulty];
  const isHost = !room || room.hostId === room.selfId;
  const selfRoomPlayer: RoomPlayer | undefined = room?.players.find((p) => p.id === room.selfId);
  const allGuestsReady = !room || room.players.every((p) => p.id === room.hostId || p.ready);

  const acquiredSkills = Object.entries(hud.skills) as [RunSkillId, number][];
  const xpPct = Math.min(100, (hud.xp / Math.max(1, hud.xpNext)) * 100);
  const hpPct = Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100);
  const totalMetaLv = Object.values(progress.metaLevels).reduce((sum, n) => sum + (n ?? 0), 0);
  const survivorRankLv = Math.max(1, 1 + totalMetaLv + Math.floor(progress.bestKills / 25));
  const survivorTitle =
    survivorRankLv >= 16
      ? isEn ? 'LEGEND SLAYER' : '传奇清道夫'
      : survivorRankLv >= 8
        ? isEn ? 'WASTELAND HUNTER' : '废土猎手'
        : isEn ? 'SURVIVOR RANGER' : '末日游侠';
  const rankProgressPct = Math.min(100, ((progress.bestKills % 25) / 25) * 100 || (progress.bestTimeSec > 0 ? 45 : 15));

  const iconBtnSx = {
    width: { xs: 34, sm: 38 },
    height: { xs: 34, sm: 38 },
    borderRadius: 1.5,
    background: 'linear-gradient(180deg, #2563EB 0%, #1D4ED8 100%)',
    border: `2.5px solid ${BRAWL_INK}`,
    boxShadow: `inset 0 2px 0 rgba(255,255,255,0.34), 0 3px 0 #1E3A8A, 0 5px 10px rgba(0,0,0,0.45)`,
    color: '#FFFFFF',
    transition: 'transform 0.08s ease, box-shadow 0.08s ease',
    '&:hover': { filter: 'brightness(1.1)', background: 'linear-gradient(180deg, #3B82F6 0%, #1D4ED8 100%)' },
    '&:active': { transform: 'translateY(2px) scale(0.95)', boxShadow: `0 1px 0 #1E3A8A` },
  };

  return (
    <Box
      ref={stageWrapRef}
      sx={{
        position: pseudoFullscreen ? 'fixed' : 'relative',
        inset: pseudoFullscreen ? 0 : undefined,
        zIndex: pseudoFullscreen ? 1400 : undefined,
        width: pseudoFullscreen ? '100vw' : '100%',
        maxWidth: isFullscreen ? 'none' : 1340,
        mx: pseudoFullscreen ? 0 : 'auto',
        height: isFullscreen ? '100dvh' : { xs: 'calc(100dvh - 104px)', md: 'min(82vh, 760px)' },
        minHeight: isFullscreen ? '100dvh' : { xs: 460, md: 610 },
        borderRadius: isFullscreen ? 0 : { xs: 1, sm: 1.5 },
        overflow: 'hidden',
        bgcolor: '#0D1016',
        border: isFullscreen ? 'none' : '1px solid rgba(255, 255, 255, 0.1)',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        touchAction: 'none',
        color: '#F3F4F6',
        // Custom Brawl-themed slim scrollbars across all Zombie Survivor modals & panels (no native OS scrollbars)
        '& *::-webkit-scrollbar': {
          width: 6,
          height: 6,
        },
        '& *::-webkit-scrollbar-track': {
          background: 'rgba(8, 13, 28, 0.52)',
          borderRadius: 999,
          margin: '4px 0',
        },
        '& *::-webkit-scrollbar-thumb': {
          background: 'linear-gradient(180deg, rgba(56, 189, 248, 0.72) 0%, rgba(37, 99, 235, 0.85) 100%)',
          borderRadius: 999,
          border: '1.5px solid rgba(11, 18, 33, 0.85)',
        },
        '& *::-webkit-scrollbar-thumb:hover': {
          background: 'linear-gradient(180deg, #FFE14D 0%, #F59E0B 100%)',
        },
        '& *::-webkit-scrollbar-button': {
          display: 'none',
          width: 0,
          height: 0,
        },
        '& *::-webkit-scrollbar-corner': {
          background: 'transparent',
        },
        '@supports not selector(::-webkit-scrollbar)': {
          '& *': {
            scrollbarWidth: 'thin',
            scrollbarColor: 'rgba(56, 189, 248, 0.7) rgba(8, 13, 28, 0.45)',
          },
        },
      }}
    >
      {/* Layer 0: Live Full-Viewport Three.js 3D Scene */}
      <Box
        component="canvas"
        ref={glCanvasRef}
        sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
      />

      {/* Layer 1: 2D World-Space HUD Canvas */}
      <Box
        component="canvas"
        ref={hudCanvasRef}
        onPointerDown={onCanvasPointerDown}
        onPointerMove={onCanvasPointerMove}
        onPointerUp={onCanvasPointerUp}
        onPointerCancel={onCanvasPointerUp}
        sx={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          display: 'block',
          touchAction: 'none',
          cursor: phase === 'hangar' ? 'grab' : 'crosshair',
          '&:active': { cursor: phase === 'hangar' ? 'grabbing' : 'crosshair' },
        }}
      />

      {/* Subtle top & bottom gradient scrim for typography legibility */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'linear-gradient(180deg, rgba(10,12,16,0.55) 0%, rgba(10,12,16,0) 16%, rgba(10,12,16,0) 76%, rgba(10,12,16,0.72) 100%)',
        }}
      />

      {/* Layer 2: Safe-Area Proportionally Scaled Game UI Canvas (Unified Landscape 1280×720 + Portrait 420×760) */}
      <Box
        ref={uiFrameRef}
        sx={{
          position: 'absolute',
          top: 'env(safe-area-inset-top, 0px)',
          left: 'env(safe-area-inset-left, 0px)',
          right: 'env(safe-area-inset-right, 0px)',
          bottom: 'env(safe-area-inset-bottom, 0px)',
          zIndex: 10,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: `${uiMetrics.virtW}px`,
            height: `${uiMetrics.virtH}px`,
            transform: `scale(${uiMetrics.scale})`,
            transformOrigin: 'top left',
            pointerEvents: 'none',
          }}
        >
      {/* =====================================================================
          AAA LIVE-3D GAME LOBBY (UNIFIED LANDSCAPE 1280×720 & PORTRAIT 420×760)
      ===================================================================== */}
      {phase === 'hangar' ? (
        <>
          {/* TOP BAR: Unified Landscape (single row) | Portrait (clean 2-row header with zero overlap) */}
          <Stack
            direction={isPortrait ? 'column' : 'row'}
            spacing={isPortrait ? 0.65 : 0}
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              px: isPortrait ? 1.25 : 2,
              py: isPortrait ? 1.1 : 1.35,
              zIndex: 10,
              alignItems: isPortrait ? 'stretch' : 'flex-start',
              justifyContent: 'space-between',
              gap: isPortrait ? 0.65 : 0.75,
              pointerEvents: 'none',
            }}
          >
            {/* Row 1 (or Left Group in Landscape): Back + Avatar Profile Card (+ Quick Chips in Landscape) */}
            <Stack
              direction="row"
              spacing={isPortrait ? 0.6 : 1}
              sx={{
                alignItems: 'center',
                justifyContent: isPortrait ? 'space-between' : 'flex-start',
                pointerEvents: 'auto',
                minWidth: 0,
              }}
            >
              <Stack direction="row" spacing={isPortrait ? 0.6 : 1} sx={{ alignItems: 'center', minWidth: 0 }}>
                <Tooltip title={isEn ? 'Back to Arcade' : '返回游乐场'}>
                  <IconButton component={Link} to={path('/arcade')} size="small" aria-label={isEn ? 'Back' : '返回'} sx={iconBtnSx}>
                    <ArrowBackRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>

                {/* Brawl Stars–Style Chunky Trophy Profile Card */}
                <Stack
                  direction="row"
                  spacing={isPortrait ? 0.7 : 1}
                  sx={{
                    alignItems: 'center',
                    pr: isPortrait ? 1.1 : 1.65,
                    pl: 0.5,
                    py: 0.45,
                    borderRadius: 1.75,
                    background: 'linear-gradient(180deg, #1E40AF 0%, #172554 100%)',
                    border: `2.5px solid ${BRAWL_INK}`,
                    boxShadow: `inset 0 2px 0 rgba(255,255,255,0.28), 0 4px 0 ${BRAWL_INK}, 0 6px 14px rgba(0,0,0,0.45)`,
                    minWidth: 0,
                  }}
                >
                  <Box
                    sx={{
                      position: 'relative',
                      width: isPortrait ? 34 : 42,
                      height: isPortrait ? 34 : 42,
                      borderRadius: 1.25,
                      overflow: 'hidden',
                      background: `linear-gradient(180deg, ${activeOutfit.accent} 0%, ${activeOutfit.primary} 100%)`,
                      border: `2.5px solid ${BRAWL_INK}`,
                      boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.35)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Typography sx={{ fontWeight: 900, fontSize: isPortrait ? '0.86rem' : '1rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, mb: 0.65 }}>
                      {effectiveName.slice(0, 1).toUpperCase()}
                    </Typography>
                    <Box
                      sx={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: 0,
                        bgcolor: BRAWL_YELLOW,
                        borderTop: `1.5px solid ${BRAWL_INK}`,
                        textAlign: 'center',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.52rem',
                        fontWeight: 900,
                        color: BRAWL_INK,
                        lineHeight: 1.3,
                      }}
                    >
                      LV.{survivorRankLv}
                    </Box>
                  </Box>

                  <Box sx={{ minWidth: isPortrait ? 72 : 136, maxWidth: isPortrait ? 112 : 186 }}>
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                      <Typography sx={{ fontSize: isPortrait ? '0.74rem' : '0.84rem', fontWeight: 900, color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.15 }} noWrap>
                        {effectiveName}
                      </Typography>
                      {!isPortrait ? (
                        <Typography sx={{ fontSize: '0.64rem', fontWeight: 900, color: progress.equippedTitle ? '#E9D5FF' : BRAWL_YELLOW, textShadow: BRAWL_TEXT_OUTLINE_SM }} noWrap>
                          {progress.equippedTitle ? `【${progress.equippedTitle}】` : survivorTitle}
                        </Typography>
                      ) : null}
                    </Stack>
                    <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: isPortrait ? '0.56rem' : '0.64rem', fontWeight: 800, color: '#BAE6FD', mt: 0.15 }} noWrap>
                      {progress.bestTimeSec > 0
                        ? isEn
                          ? `🏆 ${formatTimer(progress.bestTimeSec)} · ${progress.bestKills}K`
                          : `🏆 ${formatTimer(progress.bestTimeSec)} · ${progress.bestKills}杀`
                        : isEn
                          ? 'BRAWL SURVIVOR 3D'
                          : '丧尸乱斗 3D'}
                    </Typography>
                    <Box sx={{ mt: 0.3, height: 6, borderRadius: 99, bgcolor: BRAWL_INK, p: '1px', overflow: 'hidden' }}>
                      <Box
                        sx={{
                          height: '100%',
                          borderRadius: 99,
                          width: `${rankProgressPct}%`,
                          background: 'linear-gradient(90deg, #38BDF8 0%, #FFD028 100%)',
                        }}
                      />
                    </Box>
                  </Box>
                </Stack>
              </Stack>

              {/* In Portrait: place Resource/Settings pills cleanly on Row 1 Right! */}
              {isPortrait ? (
                <Stack direction="row" spacing={0.55} sx={{ alignItems: 'center', flexShrink: 0 }}>
                  <Box sx={{ position: 'relative' }}>
                    <Box
                      sx={{
                        height: 34,
                        px: 1,
                        borderRadius: 1.5,
                        background: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
                        border: `2.5px solid ${BRAWL_INK}`,
                        boxShadow: `inset 0 2px 0 rgba(255,255,255,0.18), 0 3px 0 ${BRAWL_INK}`,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.45,
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.74rem',
                        fontWeight: 900,
                        color: '#FFFFFF',
                        textShadow: BRAWL_TEXT_OUTLINE_SM,
                      }}
                    >
                      <Box
                        sx={{
                          width: 17,
                          height: 17,
                          borderRadius: '50%',
                          background: 'radial-gradient(circle at 30% 30%, #FFFBEB 0%, #FFD028 55%, #D97706 100%)',
                          border: `1.5px solid ${BRAWL_INK}`,
                          color: BRAWL_INK,
                          fontSize: '0.6rem',
                          fontWeight: 900,
                          textShadow: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        G
                      </Box>
                      <span>{formatCompactGold(progress.gold)}</span>
                    </Box>
                    {goldDelta ? (
                      <Typography
                        key={goldDelta.id}
                        sx={{
                          position: 'absolute',
                          top: '105%',
                          right: 4,
                          pointerEvents: 'none',
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 900,
                          fontSize: '0.84rem',
                          color: goldDelta.delta > 0 ? '#4ADE80' : '#FB7185',
                          textShadow: BRAWL_TEXT_OUTLINE,
                          whiteSpace: 'nowrap',
                          animation: 'brawlGoldFloat 1.1s ease-out forwards',
                          '@keyframes brawlGoldFloat': {
                            '0%': { opacity: 1, transform: 'translateY(0) scale(1.2)' },
                            '100%': { opacity: 0, transform: 'translateY(22px) scale(0.95)' },
                          },
                        }}
                      >
                        {goldDelta.delta > 0 ? `+${goldDelta.delta}G` : `${goldDelta.delta}G`}
                      </Typography>
                    ) : null}
                  </Box>
                  <Tooltip title={isEn ? 'Menu & Settings' : '菜单与设置'}>
                    <IconButton size="small" onPointerDown={(e) => e.stopPropagation()} onClick={openSettings} aria-label={isEn ? 'Menu & Settings' : '菜单与设置'} sx={iconBtnSx}>
                      <SettingsRoundedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={isFullscreen ? t.arcadeExitFullscreen : t.arcadeFullscreen}>
                    <IconButton size="small" onPointerDown={(e) => e.stopPropagation()} onClick={() => void toggleFullscreen()} aria-label={isFullscreen ? t.arcadeExitFullscreen : t.arcadeFullscreen} sx={iconBtnSx}>
                      {isFullscreen ? <FullscreenExitRoundedIcon fontSize="small" /> : <FullscreenRoundedIcon fontSize="small" />}
                    </IconButton>
                  </Tooltip>
                </Stack>
              ) : null}

              {/* Landscape Quick Chips inline next to Profile Card */}
              {!isPortrait ? (
                <>
                  {/* Quick Co-op Mode Sticker Chip */}
                  <Box
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setActivePanel(activePanel === 'coop' ? null : 'coop');
                      playBrawlUiPop(1.05);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setActivePanel(activePanel === 'coop' ? null : 'coop');
                    }}
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      px: 1.25,
                      py: 0.55,
                      borderRadius: 1.5,
                      cursor: 'pointer',
                      flexShrink: 0,
                      background: room
                        ? 'linear-gradient(180deg, #22C55E 0%, #16A34A 100%)'
                        : 'linear-gradient(180deg, #0EA5E9 0%, #0369A1 100%)',
                      border: `2.5px solid ${BRAWL_INK}`,
                      boxShadow: `inset 0 2px 0 rgba(255,255,255,0.35), 0 4px 0 ${room ? '#14532D' : '#0C4A6E'}`,
                      '&:active': { transform: 'translateY(2px) scale(0.96)' },
                    }}
                  >
                    <GroupsRoundedIcon sx={{ fontSize: 18, color: '#FFFFFF' }} />
                    <Typography sx={{ fontSize: '0.62rem', fontWeight: 900, color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.1, mt: 0.1, whiteSpace: 'nowrap' }}>
                      {room ? `${room.players.length}/4人` : isEn ? 'SQUAD' : '多人联机'}
                    </Typography>
                  </Box>

                  {/* Update Announcement / Patch Notes Button */}
                  <Tooltip
                    title={
                      latestAnnouncementVer
                        ? isEn ? `Patch Notes (${latestAnnouncementVer})` : `版本更新公告 (${latestAnnouncementVer})`
                        : isEn ? 'Patch Notes' : '版本更新公告'
                    }
                  >
                    <Box
                      role="button"
                      tabIndex={0}
                      onClick={openChangelog}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') openChangelog();
                      }}
                      sx={{
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        px: 1.15,
                        py: 0.55,
                        borderRadius: 1.5,
                        cursor: 'pointer',
                        background: 'linear-gradient(180deg, #F59E0B 0%, #D97706 100%)',
                        border: `2.5px solid ${BRAWL_INK}`,
                        boxShadow: `inset 0 2px 0 rgba(255,255,255,0.38), 0 4px 0 #78350F`,
                        '&:active': { transform: 'translateY(2px) scale(0.96)' },
                        flexShrink: 0,
                      }}
                    >
                      {hasUnreadPatch ? (
                        <Box
                          sx={{
                            position: 'absolute',
                            top: -6,
                            right: -6,
                            px: 0.45,
                            py: 0.06,
                            borderRadius: 99,
                            bgcolor: '#EF4444',
                            border: `1.5px solid ${BRAWL_INK}`,
                            fontSize: '0.5rem',
                            fontWeight: 900,
                            color: '#FFFFFF',
                            lineHeight: 1.2,
                            boxShadow: '0 0 8px rgba(239, 68, 68, 0.85)',
                          }}
                        >
                          NEW
                        </Box>
                      ) : null}
                      <Typography sx={{ fontSize: '0.96rem', lineHeight: 1 }}>📢</Typography>
                      <Typography sx={{ fontSize: '0.62rem', fontWeight: 900, color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.1, mt: 0.1 }}>
                        {isEn ? 'NEWS' : '更新公告'}
                      </Typography>
                    </Box>
                  </Tooltip>

                  {/* Free Survivor Season Pass & Career Stats Button */}
                  <Tooltip title={isEn ? 'Season Pass (Lv.1-30), Career & History' : '免费赛季通行证 · 枪械击杀榜 · 近期战绩'}>
                    <Box
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setCareerOpen(true);
                        playBrawlUiPop(1.15);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setCareerOpen(true);
                      }}
                      sx={{
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        px: 1.05,
                        py: 0.55,
                        borderRadius: 1.5,
                        cursor: 'pointer',
                        background: 'linear-gradient(180deg, #A855F7 0%, #7E22CE 100%)',
                        border: `2.5px solid ${BRAWL_INK}`,
                        boxShadow: `inset 0 2px 0 rgba(255,255,255,0.35), 0 4px 0 #4C1D95`,
                        '&:active': { transform: 'translateY(2px) scale(0.96)' },
                        flexShrink: 0,
                      }}
                    >
                      {claimablePassCount > 0 ? (
                        <Box
                          sx={{
                            position: 'absolute',
                            top: -6,
                            right: -6,
                            px: 0.45,
                            py: 0.06,
                            borderRadius: 99,
                            bgcolor: '#EF4444',
                            border: `1.5px solid ${BRAWL_INK}`,
                            fontSize: '0.5rem',
                            fontWeight: 900,
                            color: '#FFFFFF',
                            lineHeight: 1.2,
                          }}
                        >
                          +{claimablePassCount}
                        </Box>
                      ) : null}
                      <Typography sx={{ fontSize: '0.94rem', lineHeight: 1 }}>🎖</Typography>
                      <Typography sx={{ fontSize: '0.6rem', fontWeight: 900, color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.1, mt: 0.1, whiteSpace: 'nowrap' }}>
                        {isEn ? 'PASS' : '赛季·生涯'}
                      </Typography>
                    </Box>
                  </Tooltip>
                </>
              ) : null}
            </Stack>

            {/* Portrait Row 2: Compact 4-Chip Quick Bar (Co-op / News / Season Pass / Armory Count) */}
            {isPortrait ? (
              <Stack direction="row" spacing={0.65} sx={{ pointerEvents: 'auto', alignItems: 'center' }}>
                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActivePanel(activePanel === 'coop' ? null : 'coop');
                    playBrawlUiPop(1.05);
                  }}
                  sx={{
                    flex: 1,
                    height: 32,
                    px: 0.75,
                    borderRadius: 1.25,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 0.4,
                    background: room ? 'linear-gradient(180deg, #22C55E 0%, #16A34A 100%)' : 'linear-gradient(180deg, #0EA5E9 0%, #0369A1 100%)',
                    border: `2px solid ${BRAWL_INK}`,
                    boxShadow: `0 3px 0 ${room ? '#14532D' : '#0C4A6E'}`,
                  }}
                >
                  <GroupsRoundedIcon sx={{ fontSize: 15, color: '#FFFFFF' }} />
                  <Typography sx={{ fontSize: '0.6rem', fontWeight: 900, color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, whiteSpace: 'nowrap' }}>
                    {room ? `${room.players.length}/4人` : isEn ? 'SQUAD' : '多人联机'}
                  </Typography>
                </Box>
                <Box
                  role="button"
                  tabIndex={0}
                  onClick={openChangelog}
                  sx={{
                    position: 'relative',
                    flex: 1,
                    height: 32,
                    px: 0.75,
                    borderRadius: 1.25,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 0.35,
                    background: 'linear-gradient(180deg, #F59E0B 0%, #D97706 100%)',
                    border: `2px solid ${BRAWL_INK}`,
                    boxShadow: '0 3px 0 #78350F',
                  }}
                >
                  {hasUnreadPatch ? (
                    <Box sx={{ position: 'absolute', top: -5, right: -4, px: 0.4, borderRadius: 99, bgcolor: '#EF4444', border: `1.5px solid ${BRAWL_INK}`, fontSize: '0.46rem', fontWeight: 900, color: '#FFFFFF' }}>
                      NEW
                    </Box>
                  ) : null}
                  <Typography sx={{ fontSize: '0.78rem', lineHeight: 1 }}>📢</Typography>
                  <Typography sx={{ fontSize: '0.6rem', fontWeight: 900, color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, whiteSpace: 'nowrap' }}>
                    {isEn ? 'NEWS' : '更新公告'}
                  </Typography>
                </Box>
                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setCareerOpen(true);
                    playBrawlUiPop(1.15);
                  }}
                  sx={{
                    position: 'relative',
                    flex: 1,
                    height: 32,
                    px: 0.75,
                    borderRadius: 1.25,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 0.35,
                    background: 'linear-gradient(180deg, #A855F7 0%, #7E22CE 100%)',
                    border: `2px solid ${BRAWL_INK}`,
                    boxShadow: '0 3px 0 #4C1D95',
                  }}
                >
                  {claimablePassCount > 0 ? (
                    <Box sx={{ position: 'absolute', top: -5, right: -4, px: 0.4, borderRadius: 99, bgcolor: '#EF4444', border: `1.5px solid ${BRAWL_INK}`, fontSize: '0.46rem', fontWeight: 900, color: '#FFFFFF' }}>
                      +{claimablePassCount}
                    </Box>
                  ) : null}
                  <Typography sx={{ fontSize: '0.76rem', lineHeight: 1 }}>🎖</Typography>
                  <Typography sx={{ fontSize: '0.6rem', fontWeight: 900, color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, whiteSpace: 'nowrap' }}>
                    {isEn ? 'PASS' : '赛季·生涯'}
                  </Typography>
                </Box>
                <Box
                  onClick={() => {
                    setActivePanel(activePanel === 'weapons' ? null : 'weapons');
                    playBrawlUiPop(1.05);
                  }}
                  sx={{
                    height: 32,
                    px: 0.9,
                    borderRadius: 1.25,
                    background: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
                    border: `2px solid ${BRAWL_INK}`,
                    boxShadow: `0 3px 0 ${BRAWL_INK}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.45,
                    cursor: 'pointer',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68rem',
                    fontWeight: 900,
                    color: '#38BDF8',
                    flexShrink: 0,
                  }}
                >
                  <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: '#38BDF8', border: `1.5px solid ${BRAWL_INK}`, transform: 'rotate(45deg)' }} />
                  <span>{progress.unlockedWeapons.length}/{WEAPONS.length}</span>
                </Box>
              </Stack>
            ) : null}

            {/* Top-Right (Landscape): Chunky Brawl Resource Pills + Animated Gold Delta + Beveled Utility Strip */}
            {!isPortrait ? (
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', pointerEvents: 'auto', flexShrink: 0 }}>
              {/* Glossy Gold Coin Pill + Floating Delta Popup */}
              <Box sx={{ position: 'relative' }}>
                <Box
                  sx={{
                    height: 36,
                    px: 1.45,
                    borderRadius: 1.5,
                    background: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
                    border: `2.5px solid ${BRAWL_INK}`,
                    boxShadow: `inset 0 2px 0 rgba(255,255,255,0.18), 0 3px 0 ${BRAWL_INK}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.6,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.88rem',
                    fontWeight: 900,
                    color: '#FFFFFF',
                    textShadow: BRAWL_TEXT_OUTLINE_SM,
                  }}
                >
                  <Box
                    sx={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: 'radial-gradient(circle at 30% 30%, #FFFBEB 0%, #FFD028 55%, #D97706 100%)',
                      border: `2px solid ${BRAWL_INK}`,
                      color: BRAWL_INK,
                      fontSize: '0.68rem',
                      fontWeight: 900,
                      textShadow: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    G
                  </Box>
                  <span>{progress.gold}</span>
                </Box>

                {goldDelta ? (
                  <Typography
                    key={goldDelta.id}
                    sx={{
                      position: 'absolute',
                      top: '105%',
                      right: 4,
                      pointerEvents: 'none',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 900,
                      fontSize: '0.9rem',
                      color: goldDelta.delta > 0 ? '#4ADE80' : '#FB7185',
                      textShadow: BRAWL_TEXT_OUTLINE,
                      whiteSpace: 'nowrap',
                      animation: 'brawlGoldFloat 1.1s ease-out forwards',
                      '@keyframes brawlGoldFloat': {
                        '0%': { opacity: 1, transform: 'translateY(0) scale(1.2)' },
                        '100%': { opacity: 0, transform: 'translateY(22px) scale(0.95)' },
                      },
                    }}
                  >
                    {goldDelta.delta > 0 ? `+${goldDelta.delta}G` : `${goldDelta.delta}G`}
                  </Typography>
                ) : null}
              </Box>

              {/* Armory Unlocked Pill */}
              <Box
                onClick={() => {
                  setActivePanel(activePanel === 'weapons' ? null : 'weapons');
                  playBrawlUiPop(1.05);
                }}
                sx={{
                  display: 'flex',
                  height: 36,
                  px: 1.3,
                  borderRadius: 1.5,
                  background: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
                  border: `2.5px solid ${BRAWL_INK}`,
                  boxShadow: `inset 0 2px 0 rgba(255,255,255,0.18), 0 3px 0 ${BRAWL_INK}`,
                  alignItems: 'center',
                  gap: 0.6,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.8rem',
                  fontWeight: 900,
                  color: '#38BDF8',
                  textShadow: BRAWL_TEXT_OUTLINE_SM,
                  '&:hover': { filter: 'brightness(1.12)' },
                }}
              >
                <Box sx={{ width: 10, height: 10, borderRadius: '2px', bgcolor: '#38BDF8', border: `1.5px solid ${BRAWL_INK}`, transform: 'rotate(45deg)' }} />
                <span>
                  {progress.unlockedWeapons.length}/{WEAPONS.length}
                </span>
              </Box>

              <Tooltip title={isEn ? 'Menu & Settings' : '菜单与设置'}>
                <IconButton
                  size="small"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={openSettings}
                  aria-label={isEn ? 'Menu & Settings' : '菜单与设置'}
                  sx={iconBtnSx}
                >
                  <SettingsRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>

              <Tooltip title={isFullscreen ? t.arcadeExitFullscreen : t.arcadeFullscreen}>
                <IconButton
                  size="small"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => void toggleFullscreen()}
                  aria-label={isFullscreen ? t.arcadeExitFullscreen : t.arcadeFullscreen}
                  sx={iconBtnSx}
                >
                  {isFullscreen ? <FullscreenExitRoundedIcon fontSize="small" /> : <FullscreenRoundedIcon fontSize="small" />}
                </IconButton>
              </Tooltip>
            </Stack>
            ) : null}
          </Stack>

          {/* LEFT BRAWL STARS STICKER SHOWCASE COLUMN (Unified Landscape + Compact Portrait) */}
          {!activePanel ? (
            <Stack
              spacing={isPortrait ? 0.5 : 0.65}
              sx={{
                display: 'flex',
                position: 'absolute',
                top: isPortrait ? 104 : 72,
                left: isPortrait ? 10 : 14,
                width: isPortrait ? 138 : 194,
                zIndex: 9,
                pointerEvents: 'auto',
              }}
            >
              {/* Row 1: Outfits & Armory */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: isPortrait ? 0.55 : 0.8 }}>
                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActivePanel('outfits');
                    playBrawlUiPop(1.05);
                  }}
                  sx={{
                    ...brawlBtnSx('#38BDF8', '#0284C7', '#075985', '#FFFFFF'),
                    position: 'relative',
                    p: isPortrait ? 0.65 : 0.9,
                    height: isPortrait ? 48 : 60,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <CheckroomRoundedIcon sx={{ fontSize: isPortrait ? 16 : 20, color: '#FEF08A' }} />
                  <Typography sx={{ fontWeight: 900, fontSize: isPortrait ? '0.64rem' : '0.74rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                    {isEn ? 'HEROES' : '英雄涂装'}
                  </Typography>
                </Box>

                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActivePanel('weapons');
                    playBrawlUiPop(1.1);
                  }}
                  sx={{
                    ...brawlBtnSx('#FB7185', '#E11D48', '#881337', '#FFFFFF'),
                    position: 'relative',
                    p: isPortrait ? 0.65 : 0.9,
                    height: isPortrait ? 48 : 60,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <Box
                    sx={{
                      position: 'absolute',
                      top: -6,
                      right: -6,
                      px: 0.55,
                      py: 0.08,
                      borderRadius: 99,
                      bgcolor: BRAWL_YELLOW,
                      border: `2px solid ${BRAWL_INK}`,
                      fontSize: '0.54rem',
                      fontWeight: 900,
                      color: BRAWL_INK,
                      textShadow: 'none',
                    }}
                  >
                    {WEAPONS.length}枪
                  </Box>
                  <GpsFixedRoundedIcon sx={{ fontSize: isPortrait ? 16 : 20, color: '#FFFBEB' }} />
                  <Typography sx={{ fontWeight: 900, fontSize: isPortrait ? '0.64rem' : '0.74rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                    {isEn ? 'ARMORY' : '枪械工坊'}
                  </Typography>
                </Box>
              </Box>

              {/* Row 2: Dedicated Talents Block & Dedicated Chip Gacha Block! */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: isPortrait ? 0.55 : 0.8 }}>
                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActivePanel('upgrades');
                    playBrawlUiPop(1.05);
                  }}
                  sx={{
                    ...brawlBtnSx('#3B82F6', '#1D4ED8', '#172554', '#FFFFFF'),
                    position: 'relative',
                    p: isPortrait ? 0.65 : 0.9,
                    height: isPortrait ? 50 : 62,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <ShieldRoundedIcon sx={{ fontSize: isPortrait ? 16 : 20, color: BRAWL_YELLOW }} />
                  <Box>
                    <Typography sx={{ fontWeight: 900, fontSize: isPortrait ? '0.64rem' : '0.74rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.1 }}>
                      {isEn ? 'TALENTS' : '永久天赋'}
                    </Typography>
                    <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.52rem', color: '#BAE6FD', textShadow: 'none' }}>
                      Lv.{totalMetaLv}/80
                    </Typography>
                  </Box>
                </Box>

                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActivePanel('chips');
                    playBrawlUiPop(1.18);
                  }}
                  sx={{
                    ...brawlBtnSx('#E879F9', '#9333EA', '#581C87', '#FFFFFF'),
                    position: 'relative',
                    p: isPortrait ? 0.65 : 0.9,
                    height: isPortrait ? 50 : 62,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <Box
                    sx={{
                      position: 'absolute',
                      top: -6,
                      right: -6,
                      px: 0.55,
                      py: 0.08,
                      borderRadius: 99,
                      bgcolor: '#FFD028',
                      border: `2px solid ${BRAWL_INK}`,
                      fontSize: '0.54rem',
                      fontWeight: 900,
                      color: BRAWL_INK,
                      textShadow: 'none',
                    }}
                  >
                    {progress.equippedChipIds.length}/3
                  </Box>
                  <Typography sx={{ fontSize: isPortrait ? '0.9rem' : '1.1rem', lineHeight: 1, color: '#FEF08A', textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                    ★
                  </Typography>
                  <Box>
                    <Typography sx={{ fontWeight: 900, fontSize: isPortrait ? '0.64rem' : '0.74rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.1 }}>
                      {isEn ? 'CHIPS' : '芯片盲盒'}
                    </Typography>
                    <Typography sx={{ fontSize: '0.52rem', color: '#F5D0FE', textShadow: 'none' }}>
                      {isEn ? 'Gacha & 3→1' : '抽奖·3合1'}
                    </Typography>
                  </Box>
                </Box>
              </Box>

              {/* Row 3: Featured Saved Checkpoint (if any) */}
              {!room && checkpoint ? (
                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => launchCombat({ checkpoint, difficulty: checkpoint.difficulty ?? difficulty })}
                  sx={{
                    ...brawlBtnSx('#4ADE80', '#16A34A', '#14532D', '#FFFFFF'),
                    p: isPortrait ? 0.65 : 0.95,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <Box
                    sx={{
                      display: 'inline-block',
                      px: 0.65,
                      py: 0.08,
                      mb: 0.25,
                      borderRadius: 99,
                      bgcolor: BRAWL_YELLOW,
                      border: `1.5px solid ${BRAWL_INK}`,
                      fontSize: '0.54rem',
                      fontWeight: 900,
                      color: BRAWL_INK,
                      textShadow: 'none',
                    }}
                  >
                    {isEn ? 'RESUME SAVED' : '存档可继续'}
                  </Box>
                  <Typography sx={{ fontWeight: 900, fontSize: isPortrait ? '0.7rem' : '0.82rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                    {isEn ? `W${checkpoint.wave} · ${formatTimer(checkpoint.elapsedSec)}` : `第 ${checkpoint.wave} 波 · ${formatTimer(checkpoint.elapsedSec)}`}
                  </Typography>
                </Box>
              ) : null}

              {/* Row 3/4: Dedicated Prep (Supplies/Contracts/Recipes) & Dedicated Missions (Bounties/Achievements)! */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: isPortrait ? 0.55 : 0.8 }}>
                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActivePanel('prep');
                    playBrawlUiPop(1.05);
                  }}
                  sx={{
                    ...brawlBtnSx('#F59E0B', '#D97706', '#78350F', '#FFFFFF'),
                    position: 'relative',
                    p: isPortrait ? 0.65 : 0.85,
                    height: isPortrait ? 48 : 58,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  {selectedSupplies.length + selectedContracts.length > 0 ? (
                    <Box
                      sx={{
                        position: 'absolute',
                        top: -6,
                        right: -6,
                        px: 0.55,
                        py: 0.08,
                        borderRadius: 99,
                        bgcolor: '#22C55E',
                        border: `2px solid ${BRAWL_INK}`,
                        fontSize: '0.54rem',
                        fontWeight: 900,
                        color: BRAWL_INK,
                        textShadow: 'none',
                      }}
                    >
                      {selectedSupplies.length + selectedContracts.length}
                    </Box>
                  ) : null}
                  <Typography sx={{ fontSize: isPortrait ? '0.85rem' : '1rem', lineHeight: 1 }}>⚔️</Typography>
                  <Box>
                    <Typography sx={{ fontWeight: 900, fontSize: isPortrait ? '0.62rem' : '0.72rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.1 }}>
                      {isEn ? 'PREP' : '战前备战'}
                    </Typography>
                    <Typography sx={{ fontSize: '0.5rem', color: '#FEF3C7', textShadow: 'none' }} noWrap>
                      {isEn ? 'Gear · Recipes' : '补给·契约·配方'}
                    </Typography>
                  </Box>
                </Box>

                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActivePanel('missions');
                    playBrawlUiPop(1.08);
                  }}
                  sx={{
                    ...brawlBtnSx('#FB923C', '#EA580C', '#7C2D12', '#FFFFFF'),
                    position: 'relative',
                    p: isPortrait ? 0.65 : 0.85,
                    height: isPortrait ? 48 : 58,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  {claimableBountyCount + claimableAchCount > 0 ? (
                    <Box
                      sx={{
                        position: 'absolute',
                        top: -6,
                        right: -6,
                        px: 0.55,
                        py: 0.08,
                        borderRadius: 99,
                        bgcolor: '#EF4444',
                        border: `2px solid ${BRAWL_INK}`,
                        fontSize: '0.56rem',
                        fontWeight: 900,
                        color: '#FFFFFF',
                        textShadow: 'none',
                      }}
                    >
                      +{claimableBountyCount + claimableAchCount}
                    </Box>
                  ) : null}
                  <Typography sx={{ fontSize: isPortrait ? '0.85rem' : '1rem', lineHeight: 1 }}>🎯</Typography>
                  <Box>
                    <Typography sx={{ fontWeight: 900, fontSize: isPortrait ? '0.62rem' : '0.72rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.1 }}>
                      {isEn ? 'MISSIONS' : '悬赏·成就'}
                    </Typography>
                    <Typography sx={{ fontSize: '0.5rem', color: '#FFEDD5', textShadow: 'none' }} noWrap>
                      {isEn ? 'Daily & Medals' : '每日任务·勋章'}
                    </Typography>
                  </Box>
                </Box>
              </Box>

              {/* Row 5: Standalone 3D Zombie Bestiary & Standalone Global Leaderboard! */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: isPortrait ? 0.55 : 0.8 }}>
                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setBestiaryOpen(true);
                    playBrawlUiPop(1.14);
                  }}
                  sx={{
                    ...brawlBtnSx('#4ADE80', '#16A34A', '#14532D', '#FFFFFF'),
                    position: 'relative',
                    p: isPortrait ? 0.65 : 0.85,
                    height: isPortrait ? 48 : 58,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <Box
                    sx={{
                      position: 'absolute',
                      top: -6,
                      right: -6,
                      px: 0.55,
                      py: 0.08,
                      borderRadius: 99,
                      bgcolor: claimableBestiaryCount > 0 ? '#EF4444' : BRAWL_YELLOW,
                      border: `2px solid ${BRAWL_INK}`,
                      fontSize: '0.54rem',
                      fontWeight: 900,
                      color: claimableBestiaryCount > 0 ? '#FFFFFF' : BRAWL_INK,
                      textShadow: 'none',
                    }}
                  >
                    {claimableBestiaryCount > 0 ? `+${claimableBestiaryCount}赏金` : `${ZOMBIE_CODEX.length}种`}
                  </Box>
                  <Typography sx={{ fontSize: isPortrait ? '0.85rem' : '1rem', lineHeight: 1 }}>🧟</Typography>
                  <Box>
                    <Typography sx={{ fontWeight: 900, fontSize: isPortrait ? '0.62rem' : '0.72rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.1 }}>
                      {isEn ? 'BESTIARY' : '丧尸图鉴'}
                    </Typography>
                    <Typography sx={{ fontSize: '0.5rem', color: '#DCFCE7', textShadow: 'none' }} noWrap>
                      {isEn ? '3D Live Demo' : '3D 招式演示'}
                    </Typography>
                  </Box>
                </Box>

                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActivePanel('leaderboard');
                    playBrawlUiPop(1.08);
                  }}
                  sx={{
                    ...brawlBtnSx('#22D3EE', '#0284C7', '#075985', '#FFFFFF'),
                    position: 'relative',
                    p: isPortrait ? 0.65 : 0.85,
                    height: isPortrait ? 48 : 58,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <Typography sx={{ fontSize: isPortrait ? '0.85rem' : '1rem', lineHeight: 1 }}>🏆</Typography>
                  <Box>
                    <Typography sx={{ fontWeight: 900, fontSize: isPortrait ? '0.62rem' : '0.72rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.1 }}>
                      {isEn ? 'RANKINGS' : '全服排行'}
                    </Typography>
                    <Typography sx={{ fontSize: '0.5rem', color: '#E0F2FE', textShadow: 'none' }} noWrap>
                      {isEn ? 'Top Survivors' : '存活·击杀·闯关'}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Stack>
          ) : null}

          {/* RIGHT-SIDE FLOATING FREE-VIEW CAMERA TOGGLE PILL */}
          {!activePanel ? (
            <Box
              role="button"
              tabIndex={0}
              onClick={() => {
                const next = !freeView;
                setFreeView(next);
                engineRef.current?.setLobbyAutoSpin(!next);
                playArcadeSound('click');
              }}
              sx={{
                display: 'flex',
                position: 'absolute',
                right: 0,
                top: isPortrait ? '36%' : '50%',
                transform: 'translateY(-50%)',
                zIndex: 9,
                pointerEvents: 'auto',
                pl: isPortrait ? 0.9 : 1.25,
                pr: isPortrait ? 1.1 : 1.5,
                py: isPortrait ? 0.55 : 0.75,
                borderTopLeftRadius: 999,
                borderBottomLeftRadius: 999,
                bgcolor: 'rgba(14, 18, 26, 0.72)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.16)',
                borderRight: 'none',
                cursor: 'pointer',
                alignItems: 'center',
                gap: 0.65,
                '&:hover': { borderColor: ACCENT },
              }}
            >
              <ChevronLeftRoundedIcon sx={{ fontSize: 16, color: freeView ? ACCENT : '#CBD5E1' }} />
              <Box sx={{ textAlign: 'center' }}>
                <Typography sx={{ fontSize: '0.64rem', fontWeight: 800, color: freeView ? ACCENT : '#F1F5F9', lineHeight: 1.1 }}>
                  {freeView ? (isEn ? 'Free Cam' : '自由视角') : isEn ? 'Showcase' : '自动展示'}
                </Typography>
                <Typography sx={{ fontSize: '0.52rem', color: '#94A3B8', lineHeight: 1.1 }}>
                  {isEn ? 'Drag 3D' : '可拖拽旋转'}
                </Typography>
              </Box>
            </Box>
          ) : null}

          {/* BOTTOM SIGNATURE BRAWL ACTION DOCK (Unified Landscape Right-Aligned | Portrait Full-Width Zero-Overlap) */}
          <Box
            sx={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              px: isPortrait ? 1.25 : 2.25,
              pb: isPortrait ? 1.25 : 1.6,
              pt: isPortrait ? 1.5 : 2.5,
              zIndex: 12,
              background: 'linear-gradient(0deg, rgba(10,13,20,0.92) 0%, rgba(10,13,20,0.52) 65%, rgba(10,13,20,0) 100%)',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: isPortrait ? 'stretch' : 'flex-end',
              pointerEvents: 'none',
            }}
          >
            {/* Bottom Play Deck: Landscape horizontal row | Portrait clean vertical stack */}
            <Stack
              direction={isPortrait ? 'column' : 'row'}
              spacing={isPortrait ? 0.65 : 1.2}
              sx={{
                width: isPortrait ? '100%' : 'auto',
                alignItems: isPortrait ? 'stretch' : 'flex-end',
                justifyContent: 'flex-end',
                pointerEvents: 'auto',
              }}
            >
              <Stack spacing={0.5} sx={{ alignItems: isPortrait ? 'stretch' : 'flex-end', pb: isPortrait ? 0 : 0.2, maxWidth: isPortrait ? '100%' : 480 }}>
                {/* Mode-specific Contextual Preview Banner (Daily Mutator / Boss Rush Best / Training Info) */}
                {gameMode === 'daily' ? (
                  <Box
                    sx={{
                      px: 1.05,
                      py: 0.35,
                      borderRadius: 1,
                      bgcolor: 'rgba(15, 23, 42, 0.88)',
                      border: `2px solid #F59E0B`,
                      boxShadow: `0 3px 0 ${BRAWL_INK}`,
                      maxWidth: 390,
                    }}
                  >
                    <Typography sx={{ fontSize: '0.62rem', fontWeight: 900, color: '#FEF08A', lineHeight: 1.25 }}>
                      📅 {isEn ? `Daily (${todayDailySpec.dateKey}): ${todayDailySpec.titleEn}` : `今日挑战 (${todayDailySpec.dateKey}) · ${todayDailySpec.titleZh}`}
                    </Typography>
                    <Typography sx={{ fontSize: '0.56rem', color: '#CBD5E1', lineHeight: 1.2 }}>
                      {isEn ? todayDailySpec.descEn : todayDailySpec.descZh}
                    </Typography>
                  </Box>
                ) : gameMode === 'boss_rush' ? (
                  <Box
                    sx={{
                      px: 1.05,
                      py: 0.32,
                      borderRadius: 1,
                      bgcolor: 'rgba(15, 23, 42, 0.88)',
                      border: `2px solid #F43F5E`,
                      boxShadow: `0 3px 0 ${BRAWL_INK}`,
                    }}
                  >
                    <Typography sx={{ fontSize: '0.62rem', fontWeight: 900, color: '#FDA4AF', lineHeight: 1.25 }}>
                      ⚡ {isEn ? '4-Round Boss Gauntlet · Start Lv.8 + 1500G' : '4 轮 Boss 车轮战 · 开局 Lv.8 + 1500G'}
                      {progress.bossRushBestSec && progress.bossRushBestSec > 0
                        ? ` · ${isEn ? 'Best' : '最快'} ${formatTimer(progress.bossRushBestSec)}`
                        : ''}
                    </Typography>
                  </Box>
                ) : gameMode === 'training' ? (
                  <Box
                    sx={{
                      px: 1.05,
                      py: 0.32,
                      borderRadius: 1,
                      bgcolor: 'rgba(15, 23, 42, 0.88)',
                      border: `2px solid #10B981`,
                      boxShadow: `0 3px 0 ${BRAWL_INK}`,
                    }}
                  >
                    <Typography sx={{ fontSize: '0.62rem', fontWeight: 900, color: '#6EE7B7', lineHeight: 1.25 }}>
                      🎯 {isEn ? 'Free Sandbox · Spawn Bosses, Max Evolutions & Live DPS' : '自由试炼靶场 · 随时刷怪/满配超武/无敌/实时 DPS 测试'}
                    </Typography>
                  </Box>
                ) : gameMode === 'defense' ? (
                  <Box
                    sx={{
                      px: 1.05,
                      py: 0.32,
                      borderRadius: 1,
                      bgcolor: 'rgba(15, 23, 42, 0.88)',
                      border: `2px solid #22D3EE`,
                      boxShadow: `0 3px 0 ${BRAWL_INK}`,
                    }}
                  >
                    <Typography sx={{ fontSize: '0.62rem', fontWeight: 900, color: '#67E8F9', lineHeight: 1.25 }}>
                      🛡 {isEn ? 'Protect Central Extraction Tower for 180s · Spend Gold to Repair & Deploy Turrets!' : '死守中央撤离信号塔 180 秒！可消耗金币修塔与架设防卫机枪塔！'}
                    </Typography>
                  </Box>
                ) : null}

                {/* 3D Battle Map Selector Strip (Neon Ruins / Subway Hub / Cargo Harbor) */}
                <Stack direction="row" spacing={0.45} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', justifyContent: isPortrait ? 'flex-start' : 'flex-end' }}>
                  {MAP_SPECS.map((mp) => {
                    const sel = mapId === mp.id;
                    const locked = Boolean(room) && !isHost;
                    return (
                      <Tooltip key={mp.id} title={isEn ? mp.descEn : mp.descZh}>
                        <Box
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            if (!locked) handleSelectMap(mp.id);
                          }}
                          sx={{
                            px: isPortrait ? 0.78 : 0.8,
                            py: 0.26,
                            borderRadius: 0.9,
                            cursor: locked ? 'not-allowed' : 'pointer',
                            opacity: locked && !sel ? 0.45 : 1,
                            bgcolor: sel ? 'rgba(30, 58, 138, 0.94)' : 'rgba(15, 23, 42, 0.82)',
                            border: `2px solid ${sel ? mp.color : BRAWL_INK}`,
                            boxShadow: `0 2px 0 ${BRAWL_INK}`,
                            fontSize: isPortrait ? '0.6rem' : '0.64rem',
                            fontWeight: 900,
                            color: sel ? '#FFFFFF' : '#94A3B8',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {mp.icon} {isEn ? mp.nameEn : mp.nameZh}
                        </Box>
                      </Tooltip>
                    );
                  })}
                  {canAutoBattle ? (
                    <Tooltip
                      title={
                        isEn
                          ? 'Admin-Granted AI Autopilot: auto kite, farm XP, cast skills & dodge until defeat'
                          : '管理员特权 · 开启后全自动打怪、刷经验、自动选技能、放大招与极限闪避，直到阵亡'
                      }
                    >
                      <Box
                        role="button"
                        tabIndex={0}
                        onClick={requestToggleAutoBattle}
                        sx={{
                          px: 0.8,
                          py: 0.26,
                          borderRadius: 0.9,
                          cursor: 'pointer',
                          background: autoBattleEnabled
                            ? 'linear-gradient(180deg, #06B6D4 0%, #0284C7 100%)'
                            : 'rgba(15, 23, 42, 0.85)',
                          border: `2px solid ${autoBattleEnabled ? BRAWL_YELLOW : '#38BDF8'}`,
                          boxShadow: autoBattleEnabled
                            ? `0 2px 0 ${BRAWL_INK}, 0 0 12px rgba(34, 211, 238, 0.55)`
                            : `0 2px 0 ${BRAWL_INK}`,
                          fontSize: isPortrait ? '0.6rem' : '0.64rem',
                          fontWeight: 900,
                          color: '#FFFFFF',
                          textShadow: BRAWL_TEXT_OUTLINE_SM,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        🤖 {isEn ? (autoBattleEnabled ? 'AI: ON' : 'AI: OFF') : autoBattleEnabled ? '自动托管:开' : '自动托管:关'}
                      </Box>
                    </Tooltip>
                  ) : null}
                </Stack>

                {/* Brawl 6-Mode Switcher Pills (Endless / Stage / Defense / Boss Rush / Daily / Training) */}
                <Stack direction="row" spacing={0.42} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', justifyContent: isPortrait ? 'flex-start' : 'flex-end' }}>
                  {(
                    [
                      { id: 'endless' as const, zh: '无尽', en: 'ENDLESS', grad: 'linear-gradient(180deg, #38BDF8 0%, #0284C7 100%)' },
                      {
                        id: 'stage' as const,
                        zh: progress.bestStage > 0 ? `闯关 ${formatStageCode(stageIndexToCoord(progress.bestStage).chapter, stageIndexToCoord(progress.bestStage).floor)}` : '闯关',
                        en: 'STAGE',
                        grad: 'linear-gradient(180deg, #818CF8 0%, #4F46E5 100%)',
                      },
                      { id: 'defense' as const, zh: '🛡守卫', en: 'DEFENSE', grad: 'linear-gradient(180deg, #22D3EE 0%, #0891B2 100%)' },
                      { id: 'boss_rush' as const, zh: '⚡Boss战', en: 'BOSS RUSH', grad: 'linear-gradient(180deg, #FB7185 0%, #E11D48 100%)' },
                      { id: 'daily' as const, zh: '📅每日', en: 'DAILY', grad: 'linear-gradient(180deg, #FBBF24 0%, #D97706 100%)' },
                      { id: 'training' as const, zh: '🎯靶场', en: 'SANDBOX', grad: 'linear-gradient(180deg, #34D399 0%, #059669 100%)' },
                    ] as const
                  ).map((m) => {
                    const sel = gameMode === m.id;
                    const coopBlocked = Boolean(room) && (m.id === 'boss_rush' || m.id === 'daily' || m.id === 'training');
                    const locked = (Boolean(room) && !isHost) || coopBlocked;
                    return (
                      <Box
                        key={m.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (!locked) {
                            handleSelectGameMode(m.id);
                            playBrawlUiPop(1.15);
                          }
                        }}
                        sx={{
                          px: isPortrait ? 0.72 : 0.95,
                          py: 0.28,
                          borderRadius: 1,
                          transform: 'skewX(-10deg)',
                          cursor: locked ? 'not-allowed' : 'pointer',
                          opacity: locked && !sel ? 0.42 : 1,
                          background: sel ? m.grad : 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
                          border: `2px solid ${sel ? '#FFFFFF' : BRAWL_INK}`,
                          boxShadow: `0 3px 0 ${BRAWL_INK}`,
                          fontSize: isPortrait ? '0.6rem' : '0.66rem',
                          fontWeight: 900,
                          color: '#FFFFFF',
                          textShadow: BRAWL_TEXT_OUTLINE_SM,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <Box sx={{ transform: 'skewX(10deg)' }}>{isEn ? m.en : m.zh}</Box>
                      </Box>
                    );
                  })}
                  {selectedContracts.length > 0 ? (
                    <Box
                      onClick={() => setActivePanel('prep')}
                      sx={{
                        px: 0.75,
                        py: 0.3,
                        borderRadius: 1,
                        transform: 'skewX(-10deg)',
                        cursor: 'pointer',
                        background: 'linear-gradient(180deg, #F43F5E 0%, #BE123C 100%)',
                        border: `2px solid ${BRAWL_INK}`,
                        boxShadow: `0 3px 0 ${BRAWL_INK}`,
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.62rem',
                        fontWeight: 900,
                        color: '#FFFBEB',
                        textShadow: BRAWL_TEXT_OUTLINE_SM,
                      }}
                    >
                      <Box sx={{ transform: 'skewX(10deg)' }}>契约 {contractGoldMult.toFixed(1)}×G</Box>
                    </Box>
                  ) : null}
                </Stack>

                {/* Skewed Chunky Difficulty Sticker Deck (+ inline Portrait Play Row!) */}
                {!isPortrait ? (
                <Stack direction="row" spacing={0.6} sx={{ alignItems: 'flex-end' }}>
                  {DIFFICULTIES.map((d) => {
                    const selected = difficulty === d.id;
                    const locked = Boolean(room) && !isHost;
                    const bgGrad =
                      d.id === 'normal'
                        ? 'linear-gradient(180deg, #4ADE80 0%, #16A34A 100%)'
                        : d.id === 'hard'
                          ? 'linear-gradient(180deg, #FB923C 0%, #D97706 100%)'
                          : 'linear-gradient(180deg, #FB7185 0%, #DC2626 100%)';
                    return (
                      <Tooltip key={d.id} title={isEn ? d.subEn : d.subZh}>
                        <Box
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            if (!locked) {
                              handleSelectDifficulty(d.id);
                              playBrawlUiPop(1.08);
                            }
                          }}
                          sx={{
                            minWidth: 72,
                            height: selected ? 44 : 38,
                            px: 1.2,
                            borderRadius: 1,
                            transform: 'skewX(-10deg)',
                            background: selected ? bgGrad : 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
                            border: `2.5px solid ${selected ? '#FFFFFF' : BRAWL_INK}`,
                            boxShadow: selected
                              ? `inset 0 2px 0 rgba(255,255,255,0.38), 0 4px 0 ${BRAWL_INK}`
                              : `0 3px 0 ${BRAWL_INK}`,
                            cursor: locked ? 'not-allowed' : 'pointer',
                            opacity: locked && !selected ? 0.45 : 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.12s ease',
                          }}
                        >
                          <Box sx={{ transform: 'skewX(10deg)', textAlign: 'center' }}>
                            <Typography sx={{ fontWeight: 900, fontSize: '0.82rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.05 }}>
                              {isEn ? d.nameEn : d.nameZh}
                            </Typography>
                            <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.56rem', fontWeight: 900, color: selected ? '#FEF08A' : '#94A3B8', lineHeight: 1.1 }}>
                              {d.goldMult}×G
                            </Typography>
                          </Box>
                        </Box>
                      </Tooltip>
                    );
                  })}
                </Stack>
                ) : null}
              </Stack>

              {/* Portrait Row: Difficulty Left + Giant Play Button Right | Landscape: Giant Play Button inline */}
              <Stack
                direction="row"
                spacing={isPortrait ? 0.75 : 0}
                sx={{
                  alignItems: 'flex-end',
                  justifyContent: isPortrait ? 'space-between' : 'flex-end',
                  width: isPortrait ? '100%' : 'auto',
                }}
              >
                {isPortrait ? (
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'flex-end' }}>
                    {DIFFICULTIES.map((d) => {
                      const selected = difficulty === d.id;
                      const locked = Boolean(room) && !isHost;
                      const bgGrad =
                        d.id === 'normal'
                          ? 'linear-gradient(180deg, #4ADE80 0%, #16A34A 100%)'
                          : d.id === 'hard'
                            ? 'linear-gradient(180deg, #FB923C 0%, #D97706 100%)'
                            : 'linear-gradient(180deg, #FB7185 0%, #DC2626 100%)';
                      return (
                        <Box
                          key={d.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            if (!locked) {
                              handleSelectDifficulty(d.id);
                              playBrawlUiPop(1.08);
                            }
                          }}
                          sx={{
                            minWidth: 56,
                            height: selected ? 44 : 38,
                            px: 0.85,
                            borderRadius: 1,
                            transform: 'skewX(-10deg)',
                            background: selected ? bgGrad : 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
                            border: `2.5px solid ${selected ? '#FFFFFF' : BRAWL_INK}`,
                            boxShadow: selected ? `inset 0 2px 0 rgba(255,255,255,0.38), 0 4px 0 ${BRAWL_INK}` : `0 3px 0 ${BRAWL_INK}`,
                            cursor: locked ? 'not-allowed' : 'pointer',
                            opacity: locked && !selected ? 0.45 : 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Box sx={{ transform: 'skewX(10deg)', textAlign: 'center' }}>
                            <Typography sx={{ fontWeight: 900, fontSize: '0.72rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.05 }}>
                              {isEn ? d.nameEn : d.nameZh}
                            </Typography>
                            <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.52rem', fontWeight: 900, color: selected ? '#FEF08A' : '#94A3B8', lineHeight: 1.1 }}>
                              {d.goldMult}×G
                            </Typography>
                          </Box>
                        </Box>
                      );
                    })}
                  </Stack>
                ) : null}

              {/* ICONIC BRAWL STARS GIANT GOLDEN-YELLOW SKEWED "PLAY / 开始战斗" HERO BUTTON! */}
              {(() => {
                const isDisabled = Boolean(room && isHost && !allGuestsReady);
                const mainLabel = room
                  ? isHost
                    ? allGuestsReady
                      ? isEn ? 'PLAY!' : gameMode === 'stage' ? '联机闯关' : '开始联机'
                      : isEn ? 'WAIT' : '待准备'
                    : selfRoomPlayer?.ready
                      ? isEn ? 'READY!' : '已准备'
                      : isEn ? 'READY' : '点击准备'
                  : isEn
                    ? gameMode === 'stage'
                      ? 'STAGE!'
                      : gameMode === 'boss_rush'
                        ? 'BOSS RUSH'
                        : gameMode === 'daily'
                          ? 'DAILY!'
                          : gameMode === 'training'
                            ? 'SANDBOX'
                            : 'PLAY!'
                    : gameMode === 'stage'
                      ? '开始闯关'
                      : gameMode === 'defense'
                        ? '据点守卫'
                        : gameMode === 'boss_rush'
                          ? 'Boss 车轮战'
                          : gameMode === 'daily'
                            ? '每日挑战'
                            : gameMode === 'training'
                              ? '进入靶场'
                              : '开始战斗';
                const modeSubZh =
                  gameMode === 'stage'
                    ? '3章9关'
                    : gameMode === 'defense'
                      ? '守塔180s'
                      : gameMode === 'boss_rush'
                        ? '4轮Boss'
                        : gameMode === 'daily'
                          ? todayDailySpec.titleZh
                          : gameMode === 'training'
                            ? '自由测试'
                            : '无尽';
                const subLabel = room
                  ? `${room.players.length}/4人 · ${activeDiff.nameZh}`
                  : preRunSupplyCost > 0 && gameMode !== 'training'
                    ? `${activeDiff.nameZh} · -${preRunSupplyCost}G`
                    : `${activeDiff.nameZh} · ${modeSubZh}`;
                const onStartClick = room
                  ? isHost
                    ? startCoopMatch
                    : toggleCoopReady
                  : () => launchCombat({ difficulty, gameMode, contracts: selectedContracts });
                const isReadyGreen = Boolean(room && !isHost && selfRoomPlayer?.ready);
                return (
                  <Box
                    component="button"
                    type="button"
                    disabled={isDisabled}
                    onClick={onStartClick}
                    sx={{
                      position: 'relative',
                      overflow: 'hidden',
                      minWidth: isPortrait ? 136 : 162,
                      height: isPortrait ? 60 : 74,
                      px: isPortrait ? 1.8 : 2.5,
                      borderRadius: 2,
                      transform: 'skewX(-10deg)',
                      border: `3px solid ${BRAWL_INK}`,
                      background: isDisabled
                        ? 'linear-gradient(180deg, #475569 0%, #334155 100%)'
                        : isReadyGreen
                          ? 'linear-gradient(180deg, #4ADE80 0%, #16A34A 100%)'
                          : 'linear-gradient(180deg, #FFE853 0%, #FFC300 55%, #F59E0B 100%)',
                      boxShadow: isDisabled
                        ? `0 4px 0 ${BRAWL_INK}`
                        : isReadyGreen
                          ? `inset 0 4px 0 rgba(255,255,255,0.45), 0 6px 0 #14532D, 0 10px 24px rgba(34,197,94,0.45)`
                          : `inset 0 4px 0 rgba(255,255,255,0.6), 0 6px 0 #B45309, 0 10px 26px rgba(255, 195, 0, 0.5)`,
                      cursor: isDisabled ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      transition: 'transform 0.08s ease, box-shadow 0.08s ease, filter 0.12s ease',
                      '&:hover': !isDisabled ? { filter: 'brightness(1.06)' } : undefined,
                      '&:active': !isDisabled
                        ? {
                            transform: 'skewX(-10deg) translateY(4px) scale(0.97)',
                            boxShadow: `inset 0 2px 0 rgba(255,255,255,0.35), 0 2px 0 ${isReadyGreen ? '#14532D' : '#B45309'}`,
                          }
                        : undefined,
                    }}
                  >
                    {/* Sweeping glossy light sheen across the Play button! */}
                    {!isDisabled ? (
                      <Box
                        sx={{
                          position: 'absolute',
                          top: 0,
                          bottom: 0,
                          width: '42%',
                          background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.5) 50%, transparent 100%)',
                          animation: 'brawlPlaySheen 2.8s ease-in-out infinite',
                          '@keyframes brawlPlaySheen': {
                            '0%': { left: '-60%' },
                            '45%': { left: '130%' },
                            '100%': { left: '130%' },
                          },
                          pointerEvents: 'none',
                        }}
                      />
                    ) : null}
                    <Box sx={{ transform: 'skewX(10deg)', position: 'relative', zIndex: 1, textAlign: 'center' }}>
                      <Typography
                        sx={{
                          fontWeight: 900,
                          fontSize: isPortrait ? '1.08rem' : '1.34rem',
                          color: '#FFFFFF',
                          textShadow: BRAWL_TEXT_OUTLINE,
                          letterSpacing: '0.05em',
                          lineHeight: 1.05,
                        }}
                      >
                        {mainLabel}
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: isPortrait ? '0.56rem' : '0.66rem',
                          fontWeight: 900,
                          color: isReadyGreen ? '#ECFDF5' : '#451A03',
                          mt: 0.2,
                        }}
                      >
                        {subLabel}
                      </Typography>
                    </Box>
                  </Box>
                );
              })()}
              </Stack>
            </Stack>
          </Box>

          {/* CENTERED BRAWL STARS ROYAL-BLUE MODAL WITH CLICK-OUTSIDE BACKDROP */}
          {activePanel && activePanel !== 'weapons' && activePanel !== 'outfits' ? (
            <Box
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                setActivePanel(null);
                playBrawlUiPop(0.88);
              }}
              sx={{
                position: 'absolute',
                inset: 0,
                zIndex: 18,
                pointerEvents: 'auto',
                bgcolor: 'rgba(6, 10, 22, 0.56)',
                backdropFilter: 'blur(3px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                p: isPortrait ? 1.5 : 2.5,
              }}
            >
              <Box
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                sx={{
                  width: '100%',
                  maxWidth: activePanel === 'coop' ? 460 : 620,
                  maxHeight: '86%',
                  display: 'flex',
                  flexDirection: 'column',
                  borderRadius: 2.25,
                  background: BRAWL_PANEL_BG,
                  border: `3px solid ${BRAWL_INK}`,
                  boxShadow: `inset 0 3px 0 rgba(255,255,255,0.22), 0 8px 0 ${BRAWL_INK}, 0 18px 42px rgba(0,0,0,0.72)`,
                  overflow: 'hidden',
                  animation: 'brawlModalPop 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
                  '@keyframes brawlModalPop': {
                    '0%': { opacity: 0, transform: 'scale(0.9) translateY(14px)' },
                    '100%': { opacity: 1, transform: 'scale(1) translateY(0)' },
                  },
                }}
              >
              <Stack
                direction="row"
                sx={{
                  px: 1.85,
                  py: 1.05,
                  background: 'linear-gradient(180deg, #2563EB 0%, #1D4ED8 100%)',
                  borderBottom: `3px solid ${BRAWL_INK}`,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Typography sx={{ fontWeight: 900, fontSize: '0.96rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, letterSpacing: '0.03em' }}>
                  {activePanel === 'upgrades'
                    ? isEn ? `Permanent Talents (${totalMetaLv}/80)` : `永久天赋强化 (${totalMetaLv}/80)`
                    : activePanel === 'chips'
                      ? isEn ? `Tactical Chip Gacha (${progress.equippedChipIds.length}/3)` : `战术芯片盲盒 (${progress.equippedChipIds.length}/3 已装备)`
                      : activePanel === 'prep'
                        ? isEn ? 'Pre-Run Prep & Super-Weapon Recipes' : '战前备战 · 挑战契约 · 超武配方'
                        : activePanel === 'missions'
                          ? isEn ? 'Daily Bounties & Career Achievements' : '每日悬赏 · 生涯成就'
                          : activePanel === 'leaderboard'
                            ? isEn ? 'Global Cloud Leaderboard' : '🏆 全服云端排行榜'
                            : isEn ? 'Online Co-op (2–4P)' : '联机合作房间 (2–4人)'}
                </Typography>
                <IconButton size="small" onClick={() => setActivePanel(null)} sx={{ color: '#9CA3AF' }}>
                  <CloseRoundedIcon fontSize="small" />
                </IconButton>
              </Stack>

              <Box
                sx={{
                  p: 1.5,
                  overflowY: 'auto',
                }}
              >
                {activePanel === 'upgrades' ? (
                  <Stack spacing={0.85}>
                    {META_UPGRADES.map((u) => {
                      const lv = progress.metaLevels[u.id] ?? 0;
                      const maxed = lv >= u.maxLevel;
                      const cost = getMetaUpgradeCost(u, lv);
                      const canAfford = progress.gold >= cost;
                      return (
                        <Stack
                          key={u.id}
                          direction="row"
                          sx={{
                            p: 1.1,
                            borderRadius: 1,
                            bgcolor: SURFACE_BG,
                            border: BORDER_SUBTLE,
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 1.25,
                          }}
                        >
                          <Box sx={{ flex: 1 }}>
                            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mb: 0.25 }}>
                              <Typography sx={{ fontWeight: 800, fontSize: '0.82rem' }}>
                                {isEn ? u.nameEn : u.nameZh}
                              </Typography>
                              <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: ACCENT }}>
                                {lv}/{u.maxLevel}
                              </Typography>
                            </Stack>
                            <Typography sx={{ fontSize: '0.68rem', color: '#9CA3AF', mb: 0.45 }}>
                              {isEn ? u.descEn : u.descZh}
                            </Typography>
                            <Stack direction="row" spacing={0.3} sx={{ maxWidth: 210 }}>
                              {Array.from({ length: u.maxLevel }).map((_, i) => (
                                <Box
                                  key={i}
                                  sx={{
                                    flex: 1,
                                    height: 4,
                                    bgcolor: i < lv ? u.color : 'rgba(255,255,255,0.12)',
                                  }}
                                />
                              ))}
                            </Stack>
                          </Box>

                          <Button
                            size="small"
                            disabled={maxed || !canAfford}
                            onClick={() => handleMetaUpgrade(u.id)}
                            sx={{
                              ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK),
                              minWidth: 82,
                              height: 32,
                              fontSize: '0.72rem',
                            }}
                          >
                            {maxed ? 'MAX' : `${cost}G`}
                          </Button>
                        </Stack>
                      );
                    })}
                  </Stack>
                ) : null}

                {activePanel === 'chips' ? (
                  <Stack spacing={0.9}>
                        {/* Chip Gacha Roll Controls (Brawl Starr-Drop Buttons!) */}
                        <Stack direction="row" spacing={0.9}>
                          <Button
                            fullWidth
                            size="small"
                            disabled={progress.gold < CHIP_DRAW_COST}
                            onClick={() => handleDrawChips(1)}
                            sx={{
                              ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK),
                              height: 40,
                              fontSize: '0.78rem',
                            }}
                          >
                            {isEn ? `★ Draw 1× (${CHIP_DRAW_COST}G)` : `★ 单抽盲盒 ${CHIP_DRAW_COST}G`}
                          </Button>
                          <Button
                            fullWidth
                            size="small"
                            disabled={progress.gold < CHIP_DRAW5_COST}
                            onClick={() => handleDrawChips(5)}
                            sx={{
                              ...brawlBtnSx('#E879F9', '#9333EA', '#581C87', '#FFFFFF'),
                              height: 40,
                              fontSize: '0.78rem',
                            }}
                          >
                            {isEn ? `✦ 5× Mega (${CHIP_DRAW5_COST}G)` : `✦ 五连开箱 ${CHIP_DRAW5_COST}G`}
                          </Button>
                        </Stack>

                        {chipBanner ? (
                          <Box sx={{ px: 1, py: 0.6, borderRadius: 0.75, bgcolor: 'rgba(56, 189, 248, 0.14)', border: '1px solid rgba(56, 189, 248, 0.4)' }}>
                            <Typography sx={{ fontSize: '0.7rem', fontWeight: 800, color: '#BAE6FD' }}>{chipBanner}</Typography>
                          </Box>
                        ) : null}

                        {/* Active Chip Summary + 3-to-1 Merge Buttons */}
                        <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5, alignItems: 'center', justifyContent: 'space-between' }}>
                          <Typography sx={{ fontSize: '0.66rem', color: '#94A3B8' }}>
                            {isEn
                              ? `Equipped: DMG+${Math.round(chipBonuses.damagePct * 100)}% CRIT+${Math.round(chipBonuses.critPct * 100)}% HP+${chipBonuses.hpFlat}`
                              : `已生效：伤+${Math.round(chipBonuses.damagePct * 100)}% · 暴+${Math.round(chipBonuses.critPct * 100)}% · 充+${Math.round(chipBonuses.ultPct * 100)}% · 血+${chipBonuses.hpFlat}`}
                          </Typography>
                          <Stack direction="row" spacing={0.45} sx={{ flexWrap: 'wrap', gap: 0.45 }}>
                            <Button
                              size="small"
                              disabled={progress.chips.length === 0}
                              onClick={handleAutoEquipBestChips}
                              sx={{
                                minWidth: 0,
                                px: 0.75,
                                height: 22,
                                fontSize: '0.62rem',
                                fontWeight: 900,
                                color: '#FEF08A',
                                bgcolor: 'rgba(250, 204, 21, 0.2)',
                                border: '1px solid rgba(250, 204, 21, 0.6)',
                              }}
                            >
                              {isEn ? '★ Auto Equip' : '★ 最强装配'}
                            </Button>
                            <Button
                              size="small"
                              disabled={progress.chips.length < 3}
                              onClick={handleAutoMergeAllChips}
                              sx={{
                                minWidth: 0,
                                px: 0.75,
                                height: 22,
                                fontSize: '0.62rem',
                                fontWeight: 900,
                                color: '#E9D5FF',
                                bgcolor: 'rgba(168, 85, 247, 0.24)',
                                border: '1px solid rgba(192, 132, 252, 0.65)',
                              }}
                            >
                              {isEn ? '⚡ Merge All' : '⚡ 一键全合'}
                            </Button>
                            {(['common', 'rare', 'epic'] as ChipRarity[]).map((rar) => {
                              const equippedSet = new Set(progress.equippedChipIds);
                              const cnt = progress.chips.filter((c) => c.rarity === rar && !equippedSet.has(c.id)).length;
                              const meta = CHIP_RARITY_META[rar];
                              return (
                                <Button
                                  key={rar}
                                  size="small"
                                  disabled={cnt < 3}
                                  onClick={() => handleSynthesizeRarity(rar)}
                                  sx={{
                                    minWidth: 0,
                                    px: 0.75,
                                    height: 22,
                                    fontSize: '0.62rem',
                                    fontWeight: 800,
                                    color: meta.color,
                                    bgcolor: meta.bg,
                                    border: `1px solid ${meta.color}66`,
                                    '&.Mui-disabled': { opacity: 0.35, color: '#94A3B8', borderColor: 'rgba(255,255,255,0.1)' },
                                  }}
                                >
                                  {meta.nameZh}3合1({cnt})
                                </Button>
                              );
                            })}
                          </Stack>
                        </Stack>

                        {progress.chips.length === 0 ? (
                          <Box sx={{ p: 2, textAlign: 'center', borderRadius: 1, bgcolor: SURFACE_BG, border: BORDER_SUBTLE }}>
                            <Typography sx={{ fontSize: '0.74rem', color: '#94A3B8' }}>
                              {isEn
                                ? 'No chips yet! Spend Gold above to roll Tactical Chips (equip up to 3).'
                                : '暂无战术芯片！消耗金币抽取随机品质芯片（绿/蓝/紫/金），3 枚同品可 100% 合成升品，最多同时装配 3 枚！'}
                            </Typography>
                          </Box>
                        ) : (
                          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.65 }}>
                            {[...progress.chips]
                              .sort((a, b) => {
                                const ae = progress.equippedChipIds.includes(a.id) ? 1 : 0;
                                const be = progress.equippedChipIds.includes(b.id) ? 1 : 0;
                                if (ae !== be) return be - ae;
                                return CHIP_RARITY_META[b.rarity].mult - CHIP_RARITY_META[a.rarity].mult;
                              })
                              .map((c) => {
                                const eq = progress.equippedChipIds.includes(c.id);
                                const rMeta = CHIP_RARITY_META[c.rarity];
                                const sMeta = CHIP_STAT_META[c.stat];
                                return (
                                  <Box
                                    key={c.id}
                                    onClick={() => handleToggleEquipChip(c.id)}
                                    sx={{
                                      p: 0.85,
                                      borderRadius: 0.9,
                                      cursor: 'pointer',
                                      bgcolor: eq ? rMeta.bg : SURFACE_BG,
                                      border: eq ? `1.5px solid ${rMeta.color}` : BORDER_SUBTLE,
                                    }}
                                  >
                                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.2 }}>
                                      <Stack direction="row" spacing={0.45} sx={{ alignItems: 'center' }}>
                                        <ChipStatSvgIcon stat={c.stat} size={17} color={rMeta.color} />
                                        <Typography sx={{ fontSize: '0.64rem', fontWeight: 900, color: rMeta.color }}>
                                          {isEn ? rMeta.nameEn : rMeta.nameZh}
                                        </Typography>
                                      </Stack>
                                      <Typography sx={{ fontSize: '0.6rem', fontWeight: 800, color: eq ? '#FDE68A' : '#64748B' }}>
                                        {eq ? (isEn ? 'EQUIPPED' : '已装备') : isEn ? 'Equip' : '点击装备'}
                                      </Typography>
                                    </Stack>
                                    <Typography sx={{ fontSize: '0.74rem', fontWeight: 800, color: '#F3F4F6' }}>
                                      {isEn ? `${sMeta.nameEn} +${c.value}${sMeta.unit}` : sMeta.fmt(c.value)}
                                    </Typography>
                                    {c.perk && CHIP_PERK_META[c.perk] ? (
                                      <Box
                                        sx={{
                                          mt: 0.4,
                                          px: 0.55,
                                          py: 0.18,
                                          borderRadius: 0.65,
                                          bgcolor: 'rgba(250, 204, 21, 0.16)',
                                          border: '1px solid rgba(250, 204, 21, 0.55)',
                                        }}
                                      >
                                        <Typography sx={{ fontSize: '0.58rem', fontWeight: 900, color: '#FEF08A', lineHeight: 1.25 }}>
                                          ✨ {isEn ? CHIP_PERK_META[c.perk].nameEn : CHIP_PERK_META[c.perk].nameZh} · {isEn ? CHIP_PERK_META[c.perk].descEn : CHIP_PERK_META[c.perk].descZh}
                                        </Typography>
                                      </Box>
                                    ) : null}
                                  </Box>
                                );
                              })}
                          </Box>
                        )}
                  </Stack>
                ) : null}

                {activePanel === 'prep' ? (
                  <Stack spacing={1}>
                    <Stack direction="row" spacing={0.55}>
                      {(
                        [
                          { id: 'supplies' as const, zh: `战前补给${selectedSupplies.length ? ` (${selectedSupplies.length})` : ''}`, en: 'Supplies' },
                          { id: 'contracts' as const, zh: `挑战契约${selectedContracts.length ? ` (${selectedContracts.length})` : ''}`, en: 'Contracts' },
                          { id: 'evolutions' as const, zh: '超武合成配方', en: 'Evolutions' },
                        ] as const
                      ).map((tab) => (
                        <Button
                          key={tab.id}
                          size="small"
                          onClick={() => setPrepSubTab(tab.id)}
                          sx={{
                            flex: 1,
                            minWidth: 0,
                            px: 0.5,
                            height: 32,
                            fontSize: '0.72rem',
                            fontWeight: 900,
                            borderRadius: 1,
                            color: prepSubTab === tab.id ? ACCENT_DARK : '#CBD5E1',
                            bgcolor: prepSubTab === tab.id ? ACCENT : SURFACE_BG,
                            border: prepSubTab === tab.id ? BORDER_ACTIVE : BORDER_SUBTLE,
                          }}
                        >
                          {isEn ? tab.en : tab.zh}
                        </Button>
                      ))}
                    </Stack>

                    {prepSubTab === 'supplies' ? (
                      <Stack spacing={0.75}>
                        <Typography sx={{ fontSize: '0.68rem', color: '#94A3B8' }}>
                          {isEn
                            ? 'Optional consumables deducted when launching a match.'
                            : `勾选后将在开局自动扣费生效（当前预计消耗：${preRunSupplyCost}G）`}
                        </Typography>
                        {PRE_RUN_SUPPLIES.map((s) => {
                          const checked = selectedSupplies.includes(s.id);
                          return (
                            <Stack
                              key={s.id}
                              direction="row"
                              onClick={() => handleToggleSupply(s.id)}
                              sx={{
                                p: 1.05,
                                borderRadius: 1,
                                cursor: 'pointer',
                                bgcolor: checked ? 'rgba(229, 169, 60, 0.14)' : SURFACE_BG,
                                border: checked ? BORDER_ACTIVE : BORDER_SUBTLE,
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 1,
                              }}
                            >
                              <Box>
                                <Typography sx={{ fontWeight: 800, fontSize: '0.8rem', color: s.color }}>
                                  {checked ? '✓ ' : ''}{isEn ? s.nameEn : s.nameZh}
                                </Typography>
                                <Typography sx={{ fontSize: '0.68rem', color: '#CBD5E1', mt: 0.15 }}>
                                  {isEn ? s.descEn : s.descZh}
                                </Typography>
                              </Box>
                              <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', fontWeight: 900, color: ACCENT, flexShrink: 0 }}>
                                {s.cost}G
                              </Typography>
                            </Stack>
                          );
                        })}
                      </Stack>
                    ) : null}

                    {prepSubTab === 'contracts' ? (
                      <Stack spacing={0.75}>
                        <Typography sx={{ fontSize: '0.68rem', color: '#FCA5A5' }}>
                          {isEn
                            ? `Stack risk modifiers for bonus Gold (Current: ${contractGoldMult.toFixed(2)}×)`
                            : `高风险高回报契约（联机由房主统一配置 · 当前总金币倍率：${contractGoldMult.toFixed(2)}×）`}
                        </Typography>
                        {CHALLENGE_CONTRACTS.map((c) => {
                          const checked = selectedContracts.includes(c.id);
                          const locked = Boolean(room) && !isHost;
                          return (
                            <Stack
                              key={c.id}
                              direction="row"
                              onClick={() => {
                                if (!locked) handleToggleContract(c.id);
                              }}
                              sx={{
                                p: 1.05,
                                borderRadius: 1,
                                cursor: locked ? 'not-allowed' : 'pointer',
                                opacity: locked && !checked ? 0.5 : 1,
                                bgcolor: checked ? 'rgba(239, 68, 68, 0.16)' : SURFACE_BG,
                                border: checked ? '1px solid rgba(248, 113, 113, 0.7)' : BORDER_SUBTLE,
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 1,
                              }}
                            >
                              <Box>
                                <Typography sx={{ fontWeight: 800, fontSize: '0.8rem', color: c.color }}>
                                  {checked ? '✓ ' : ''}{isEn ? c.nameEn : c.nameZh}
                                </Typography>
                                <Typography sx={{ fontSize: '0.68rem', color: '#CBD5E1', mt: 0.15 }}>
                                  {isEn ? c.descEn : c.descZh}
                                </Typography>
                              </Box>
                              <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', fontWeight: 900, color: '#4ADE80', flexShrink: 0 }}>
                                +{Math.round(c.goldBonus * 100)}%G
                              </Typography>
                            </Stack>
                          );
                        })}
                      </Stack>
                    ) : null}

                    {prepSubTab === 'evolutions' ? <EvolutionRecipesList isEn={isEn} /> : null}
                  </Stack>
                ) : null}

                {activePanel === 'missions' ? (
                  <Stack spacing={1}>
                    <Stack direction="row" spacing={0.65}>
                      {(
                        [
                          { id: 'bounties' as const, zh: `每日悬赏${claimableBountyCount ? ` (+${claimableBountyCount})` : ''}`, en: 'Daily Bounties' },
                          { id: 'achievements' as const, zh: `生涯成就${claimableAchCount ? ` (+${claimableAchCount})` : ''}`, en: 'Achievements' },
                        ] as const
                      ).map((tab) => (
                        <Button
                          key={tab.id}
                          size="small"
                          onClick={() => setMissionsSubTab(tab.id)}
                          sx={{
                            flex: 1,
                            minWidth: 0,
                            px: 0.5,
                            height: 32,
                            fontSize: '0.74rem',
                            fontWeight: 900,
                            borderRadius: 1,
                            color: missionsSubTab === tab.id ? ACCENT_DARK : '#CBD5E1',
                            bgcolor: missionsSubTab === tab.id ? ACCENT : SURFACE_BG,
                            border: missionsSubTab === tab.id ? BORDER_ACTIVE : BORDER_SUBTLE,
                          }}
                        >
                          {isEn ? tab.en : tab.zh}
                        </Button>
                      ))}
                    </Stack>

                    {missionsSubTab === 'bounties' ? (
                      <DailyBountiesList
                        isEn={isEn}
                        bounties={todayBounties.items}
                        onClaimBounty={handleClaimBounty}
                      />
                    ) : null}

                    {missionsSubTab === 'achievements' ? (
                      <Stack spacing={0.75}>
                        {ACHIEVEMENTS.map((a) => {
                          const st = a.check(progress);
                          const claimed = progress.claimedAchievements.includes(a.id);
                          const pct = Math.min(100, (st.current / Math.max(1, st.target)) * 100);
                          return (
                            <Stack
                              key={a.id}
                              direction="row"
                              sx={{
                                p: 1.0,
                                borderRadius: 1,
                                bgcolor: st.done && !claimed ? 'rgba(229, 169, 60, 0.14)' : SURFACE_BG,
                                border: st.done && !claimed ? BORDER_ACTIVE : BORDER_SUBTLE,
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 1,
                              }}
                            >
                              <Box sx={{ flex: 1 }}>
                                <Stack direction="row" spacing={0.7} sx={{ alignItems: 'center' }}>
                                  <Typography sx={{ fontWeight: 800, fontSize: '0.78rem', color: st.done ? a.badgeColor : '#E2E8F0' }}>
                                    {isEn ? a.titleEn : a.titleZh}
                                  </Typography>
                                  <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: '#94A3B8' }}>
                                    {Math.min(st.current, st.target)}/{st.target}
                                  </Typography>
                                </Stack>
                                <Typography sx={{ fontSize: '0.66rem', color: '#9CA3AF', mb: 0.4 }}>
                                  {isEn ? a.descEn : a.descZh}
                                </Typography>
                                <Box sx={{ height: 4, maxWidth: 190, bgcolor: 'rgba(255,255,255,0.1)' }}>
                                  <Box sx={{ height: '100%', width: `${pct}%`, bgcolor: a.badgeColor }} />
                                </Box>
                              </Box>
                              <Button
                                size="small"
                                disabled={!st.done || claimed}
                                onClick={() => handleClaimAchievement(a.id)}
                                sx={{
                                  ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK),
                                  minWidth: 78,
                                  height: 30,
                                  fontSize: '0.7rem',
                                }}
                              >
                                {claimed ? (isEn ? 'Claimed' : '已领取') : `+${a.rewardGold}G`}
                              </Button>
                            </Stack>
                          );
                        })}
                      </Stack>
                    ) : null}
                  </Stack>
                ) : null}

                {activePanel === 'leaderboard' ? (
                  <LeaderboardPanel
                    isEn={isEn}
                    currentUsername={sessionUser?.username}
                    onCopyBuild={handleCopyBuild}
                  />
                ) : null}

                {activePanel === 'coop' ? (
                  <Stack spacing={1.25}>
                    {coopError ? (
                      <Box sx={{ px: 1.25, py: 0.8, borderRadius: 1, bgcolor: 'rgba(185,28,28,0.28)', border: '1px solid rgba(239,68,68,0.45)' }}>
                        <Typography sx={{ fontSize: '0.74rem', color: '#FCA5A5' }}>{coopError}</Typography>
                      </Box>
                    ) : null}

                    {!room ? (
                      <>
                        <TextField
                          size="small"
                          label={isEn ? 'Nickname' : '联机昵称'}
                          value={playerName}
                          placeholder={effectiveName}
                          onChange={(e) => setPlayerName(e.target.value.slice(0, 16))}
                          sx={{
                            '& .MuiInputBase-root': { color: '#F3F4F6', bgcolor: SURFACE_BG, fontSize: '0.84rem' },
                            '& .MuiInputLabel-root': { color: '#9CA3AF', fontSize: '0.8rem' },
                            '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.16)' },
                          }}
                        />

                        <Button
                          variant="contained"
                          disabled={coopBusy}
                          onClick={() => void createCoopRoom()}
                          sx={{
                            height: 38,
                            borderRadius: 1,
                            fontWeight: 800,
                            color: ACCENT_DARK,
                            bgcolor: ACCENT,
                            boxShadow: 'none',
                            '&:hover': { bgcolor: '#F0B84D', boxShadow: 'none' },
                          }}
                        >
                          {isEn ? 'Create Co-op Room' : '创建联机房间'}
                        </Button>

                        <Stack direction="row" spacing={0.85}>
                          <TextField
                            size="small"
                            fullWidth
                            placeholder={isEn ? 'Room code (e.g. A7K2M9)' : '输入 6 位房间号'}
                            value={joinCode}
                            onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
                            sx={{
                              '& .MuiInputBase-root': {
                                color: '#F3F4F6',
                                bgcolor: SURFACE_BG,
                                fontFamily: 'var(--font-mono)',
                                fontSize: '0.86rem',
                              },
                              '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.16)' },
                            }}
                          />
                          <Button
                            variant="outlined"
                            disabled={coopBusy}
                            onClick={() => void joinCoopRoom()}
                            sx={{
                              minWidth: 92,
                              borderRadius: 1,
                              color: '#F3F4F6',
                              borderColor: 'rgba(255,255,255,0.28)',
                              fontWeight: 700,
                            }}
                          >
                            {isEn ? 'Join' : '加入'}
                          </Button>
                        </Stack>
                      </>
                    ) : (
                      <>
                        <Stack
                          direction="row"
                          sx={{
                            p: 1.15,
                            borderRadius: 1,
                            bgcolor: SURFACE_BG,
                            border: BORDER_SUBTLE,
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Box>
                            <Typography sx={{ fontSize: '0.68rem', color: '#9CA3AF' }}>
                              {isEn ? 'ROOM CODE' : '房间号'}
                            </Typography>
                            <Typography sx={{ fontFamily: 'var(--font-mono)', fontWeight: 900, fontSize: '1.08rem', color: ACCENT, letterSpacing: '0.1em' }}>
                              {room.code}
                            </Typography>
                          </Box>
                          <Button
                            size="small"
                            startIcon={<ContentCopyRoundedIcon sx={{ fontSize: 14 }} />}
                            onClick={() => void copyInviteLink()}
                            sx={{ color: '#E5E7EB', bgcolor: 'rgba(255,255,255,0.08)', fontSize: '0.74rem', fontWeight: 700 }}
                          >
                            {copiedCode ? (isEn ? 'Copied' : '已复制链接') : isEn ? 'Invite Link' : '复制邀请链接'}
                          </Button>
                        </Stack>

                        {/* Squad Roster */}
                        <Stack spacing={0.6}>
                          {room.players.map((pl) => {
                            const plIsHost = pl.id === room.hostId;
                            const plWeapon = WEAPON_MAP[readWeapon(pl.meta.weapon)];
                            const plOutfit = OUTFIT_MAP[readOutfit(pl.meta.outfit)];
                            return (
                              <Stack
                                key={pl.id}
                                direction="row"
                                sx={{
                                  px: 1.15,
                                  py: 0.8,
                                  borderRadius: 1,
                                  bgcolor: SURFACE_BG,
                                  border: pl.id === room.selfId ? BORDER_ACTIVE : BORDER_SUBTLE,
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                }}
                              >
                                <Box>
                                  <Typography sx={{ fontWeight: 800, fontSize: '0.8rem', color: '#F3F4F6' }}>
                                    {pl.name} {plIsHost ? (isEn ? '(Host)' : '(房主)') : ''}
                                  </Typography>
                                  <Typography sx={{ fontSize: '0.68rem', color: '#9CA3AF' }}>
                                    {isEn ? `${plWeapon.nameEn} · ${plOutfit.nameEn}` : `${plWeapon.nameZh} · ${plOutfit.nameZh}`}
                                  </Typography>
                                </Box>
                                <Typography
                                  sx={{
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    color: plIsHost || pl.ready ? '#4ADE80' : '#9CA3AF',
                                  }}
                                >
                                  {plIsHost ? (isEn ? 'Host' : '房主') : pl.ready ? (isEn ? 'Ready' : '已准备') : isEn ? 'Not Ready' : '未准备'}
                                </Typography>
                              </Stack>
                            );
                          })}
                        </Stack>

                        <Stack direction="row" spacing={0.85} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF' }}>
                            {isEn
                              ? `Difficulty: ${activeDiff.nameEn} · Stand near downed allies to revive`
                              : `难度：${activeDiff.nameZh} · 队友倒地靠近可救援`}
                          </Typography>
                          <Button size="small" color="error" onClick={leaveCoopRoom} sx={{ fontWeight: 700, fontSize: '0.74rem' }}>
                            {isEn ? 'Leave' : '离开'}
                          </Button>
                        </Stack>
                      </>
                    )}
                  </Stack>
                ) : null}
              </Box>
            </Box>
            </Box>
          ) : null}
        </>
      ) : (
        /* =====================================================================
           MINIMAL AUTHENTIC IN-COMBAT GAME HUD
        ===================================================================== */
        <>
          {/* Top-Edge Thin 4px XP Bar */}
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 4,
              bgcolor: 'rgba(15, 18, 24, 0.9)',
              zIndex: 12,
              pointerEvents: 'none',
            }}
          >
            <Box sx={{ height: '100%', width: `${xpPct}%`, bgcolor: '#38BDF8', transition: 'width 0.14s ease-out' }} />
          </Box>

          {/* Top-Left: Right of Minimap in Unified Landscape | Compact Horizontal Strip below Minimap in Portrait */}
          <Stack
            spacing={isPortrait ? 0.35 : 0.5}
            sx={{
              position: 'absolute',
              top: isPortrait ? 82 : 12,
              left: isPortrait ? 10 : 116,
              right: isPortrait ? 102 : 'auto',
              zIndex: 11,
              pointerEvents: 'none',
              maxWidth: isPortrait ? 'none' : 196,
              maxHeight: isPortrait ? 54 : 'none',
              overflowY: isPortrait ? 'auto' : 'visible',
            }}
          >
            <Stack direction="row" spacing={0.55} sx={{ alignItems: 'center', flexWrap: isPortrait ? 'wrap' : 'nowrap' }}>
              <Box
                sx={{
                  px: isPortrait ? 0.75 : 1,
                  py: isPortrait ? 0.15 : 0.25,
                  borderRadius: 0.75,
                  bgcolor: HUD_BG,
                  border: BORDER_SUBTLE,
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 900,
                  fontSize: isPortrait ? '0.68rem' : '0.78rem',
                  color: '#38BDF8',
                  flexShrink: 0,
                }}
              >
                LV.{hud.level}
              </Box>
              <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: isPortrait ? '0.6rem' : '0.68rem', color: '#D1D5DB', textShadow: '0 1px 4px #000', flexShrink: 0 }}>
                {hud.xp}/{hud.xpNext}
              </Typography>
              {isPortrait && hud.activeSynergies && hud.activeSynergies.length > 0 ? (
                <Stack direction="row" spacing={0.3} useFlexGap sx={{ flexWrap: 'wrap', pointerEvents: 'auto' }}>
                  {hud.activeSynergies.slice(0, 4).map((syn) => {
                    const sp = SYNERGY_MAP[syn.id];
                    if (!sp) return null;
                    return (
                      <Box
                        key={syn.id}
                        sx={{
                          px: 0.4,
                          py: 0.05,
                          borderRadius: 0.65,
                          bgcolor: syn.tier > 0 ? 'rgba(15, 23, 42, 0.92)' : 'rgba(15, 23, 42, 0.55)',
                          border: `1.5px solid ${syn.tier > 0 ? sp.color : 'rgba(148,163,184,0.3)'}`,
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.48rem',
                          fontWeight: 900,
                          color: syn.tier > 0 ? sp.color : '#94A3B8',
                        }}
                      >
                        {sp.icon}
                        {syn.count}
                        {syn.tier > 0 ? `★${syn.tier}` : ''}
                      </Box>
                    );
                  })}
                </Stack>
              ) : null}
            </Stack>

            {acquiredSkills.length > 0 ? (
              <Stack direction="row" spacing={isPortrait ? 0.35 : 0.4} useFlexGap sx={{ flexWrap: 'wrap', pointerEvents: 'auto' }}>
                {acquiredSkills.map(([sid, lv]) => {
                  const sk = RUN_SKILL_MAP[sid];
                  const isMax = Boolean(sk.isEvolution) || lv >= sk.maxLevel;
                  return (
                    <Tooltip
                      key={sid}
                      title={`${isEn ? sk.nameEn : sk.nameZh} (${sk.isEvolution ? '超武' : `Lv.${lv}/${sk.maxLevel}`}) · ${isEn ? sk.descEn(lv) : sk.descZh(lv)}`}
                      placement="right"
                    >
                      <Box
                        sx={{
                          position: 'relative',
                          width: isPortrait ? 22 : 26,
                          height: isPortrait ? 22 : 26,
                          borderRadius: 0.9,
                          bgcolor: sk.isEvolution ? 'rgba(146, 64, 14, 0.88)' : 'rgba(13, 24, 52, 0.82)',
                          border: `2px solid ${isMax ? BRAWL_YELLOW : sk.color}`,
                          boxShadow: `0 2px 0 ${BRAWL_INK}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <SkillSvgIcon id={sid} size={isPortrait ? 14 : 17} color={sk.isEvolution ? BRAWL_YELLOW : sk.color} />
                        <Box
                          sx={{
                            position: 'absolute',
                            right: -3,
                            bottom: -3,
                            px: 0.3,
                            borderRadius: 0.5,
                            bgcolor: isMax ? BRAWL_YELLOW : '#0F172A',
                            border: `1px solid ${BRAWL_INK}`,
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.46rem',
                            fontWeight: 900,
                            color: isMax ? BRAWL_INK : '#E2E8F0',
                            lineHeight: 1.15,
                          }}
                        >
                          {sk.isEvolution ? '★' : lv}
                        </Box>
                      </Box>
                    </Tooltip>
                  );
                })}
              </Stack>
            ) : null}

            {!isPortrait && hud.activeSynergies && hud.activeSynergies.length > 0 ? (
              <Stack direction="row" spacing={0.35} useFlexGap sx={{ flexWrap: 'wrap', pointerEvents: 'auto' }}>
                {hud.activeSynergies.map((syn) => {
                  const sp = SYNERGY_MAP[syn.id];
                  if (!sp) return null;
                  const activeTier = syn.tier > 0 ? sp.tiers[syn.tier - 1] : null;
                  const nextTier = syn.tier === 0 ? sp.tiers[0] : syn.tier === 1 ? sp.tiers[1] : syn.tier === 2 ? sp.tiers[2] : null;
                  return (
                    <Tooltip
                      key={syn.id}
                      placement="right"
                      title={
                        `${sp.icon} ${isEn ? sp.nameEn : sp.nameZh} (${syn.count}) — ` +
                        (activeTier ? (isEn ? activeTier.en : activeTier.zh) : isEn ? 'Need 2 to activate' : '凑齐 2 件激活羁绊') +
                        (nextTier ? ` | Next(${nextTier.count}): ${isEn ? nextTier.en : nextTier.zh}` : '')
                      }
                    >
                      <Box
                        sx={{
                          px: 0.5,
                          py: 0.1,
                          borderRadius: 0.75,
                          bgcolor: syn.tier > 0 ? 'rgba(15, 23, 42, 0.92)' : 'rgba(15, 23, 42, 0.55)',
                          border: `1.5px solid ${syn.tier > 0 ? sp.color : 'rgba(148,163,184,0.3)'}`,
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.54rem',
                          fontWeight: 900,
                          color: syn.tier > 0 ? sp.color : '#94A3B8',
                        }}
                      >
                        {sp.icon}
                        {syn.count}
                        {syn.tier > 0 ? `★${syn.tier}` : ''}
                      </Box>
                    </Tooltip>
                  );
                })}
              </Stack>
            ) : null}

            {hud.inRunRelics.length > 0 ? (
              <Stack direction="row" spacing={0.4} useFlexGap sx={{ flexWrap: 'wrap', pointerEvents: 'auto' }}>
                {hud.inRunRelics.map((rid) => {
                  const relic = IN_RUN_RELIC_MAP[rid];
                  if (!relic) return null;
                  return (
                    <Tooltip
                      key={rid}
                      title={`${isEn ? relic.nameEn : relic.nameZh} · ${isEn ? relic.descEn : relic.descZh}`}
                      placement="right"
                    >
                      <Box
                        sx={{
                          px: 0.55,
                          py: 0.12,
                          borderRadius: 0.85,
                          bgcolor: 'rgba(88, 28, 135, 0.85)',
                          border: `1.5px solid ${relic.color}`,
                          boxShadow: `0 2px 0 ${BRAWL_INK}`,
                          fontSize: '0.56rem',
                          fontWeight: 900,
                          color: '#FEF08A',
                        }}
                      >
                        ✦ {isEn ? relic.nameEn : relic.nameZh}
                      </Box>
                    </Tooltip>
                  );
                })}
              </Stack>
            ) : null}

            {hud.isCoop && hud.squad.length > 1 ? (
              <Stack spacing={0.4} sx={{ pt: 0.35, pointerEvents: hud.downed ? 'auto' : 'none' }}>
                {hud.squad
                  .filter((m) => !m.isSelf)
                  .map((m) => {
                    const watching = hud.downed && hud.spectatingId === m.id;
                    const ultPct = Math.min(100, Math.max(0, Math.round(m.ultCharge ?? 0)));
                    const ultReady = ultPct >= 100 && !m.downed;
                    return (
                      <Box
                        key={m.id}
                        onClick={
                          hud.downed && !m.downed
                            ? () => {
                                engineRef.current?.setSpectateTarget(m.id);
                                playArcadeSound('click');
                              }
                            : undefined
                        }
                        sx={{
                          width: 142,
                          px: 0.75,
                          py: 0.35,
                          borderRadius: 0.75,
                          bgcolor: HUD_BG,
                          border: watching ? BORDER_ACTIVE : m.downed ? '1px solid rgba(239, 68, 68, 0.5)' : ultReady ? '1.5px solid #FACC15' : BORDER_SUBTLE,
                          cursor: hud.downed && !m.downed ? 'pointer' : 'default',
                          '&:hover': hud.downed && !m.downed ? { borderColor: ACCENT } : undefined,
                        }}
                      >
                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.2, gap: 0.4 }}>
                          <Typography sx={{ fontSize: '0.64rem', fontWeight: 700, color: watching ? ACCENT : m.downed ? '#F87171' : '#E5E7EB' }} noWrap>
                            {watching ? `▶ ${m.name}` : m.name}
                          </Typography>
                          <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: ultReady ? '#FACC15' : '#9CA3AF', flexShrink: 0 }}>
                            {m.downed ? '倒地' : ultReady ? '⚡满' : `${m.kills}杀`}
                          </Typography>
                        </Stack>
                        <Box sx={{ height: 3, bgcolor: 'rgba(255,255,255,0.14)', mb: 0.25 }}>
                          <Box
                            sx={{
                              height: '100%',
                              width: `${Math.min(100, (m.hp / Math.max(1, m.maxHp)) * 100)}%`,
                              bgcolor: m.downed ? '#EF4444' : '#38BDF8',
                            }}
                          />
                        </Box>
                        <Box sx={{ height: 2.5, bgcolor: 'rgba(255,255,255,0.1)' }}>
                          <Box
                            sx={{
                              height: '100%',
                              width: `${ultPct}%`,
                              bgcolor: ultReady ? '#FACC15' : '#A855F7',
                            }}
                          />
                        </Box>
                      </Box>
                    );
                  })}
              </Stack>
            ) : null}
          </Stack>

          {/* Top-Center: Wave Banner (+ Portrait-safe separated Event/Boss Stack below LV/Skills!) */}
          <Stack
            spacing={0.5}
            sx={{
              position: 'absolute',
              top: 10,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 20,
              alignItems: 'center',
              pointerEvents: 'none',
              maxWidth: isPortrait ? 228 : 440,
            }}
          >
            <Box
              sx={{
                px: isPortrait ? 1.4 : 1.85,
                py: isPortrait ? 0.36 : 0.45,
                borderRadius: 1.5,
                transform: 'skewX(-10deg)',
                background: hud.portalReady
                  ? 'linear-gradient(180deg, #0EA5E9 0%, #4F46E5 100%)'
                  : 'linear-gradient(180deg, #1E3A8A 0%, #0F172A 100%)',
                border: `2.5px solid ${hud.portalReady ? '#7DD3FC' : BRAWL_INK}`,
                boxShadow: `inset 0 2px 0 rgba(255,255,255,0.28), 0 4px 0 ${BRAWL_INK}`,
                textAlign: 'center',
              }}
            >
              <Box sx={{ transform: 'skewX(10deg)' }}>
                {hud.gameMode === 'stage' ? (
                  <>
                    <Typography
                      sx={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 900,
                        fontSize: isPortrait ? '0.84rem' : '1.04rem',
                        lineHeight: 1.15,
                        color: '#FFFFFF',
                        textShadow: BRAWL_TEXT_OUTLINE_SM,
                      }}
                    >
                      {isEn ? `STAGE ${hud.stageCode}` : `第 ${hud.stageCode} 关 · ${hud.stageChapterName}`}
                    </Typography>
                    <Typography
                      sx={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: isPortrait ? '0.6rem' : '0.66rem',
                        color: hud.portalReady ? '#FEF08A' : '#BAE6FD',
                        fontWeight: 900,
                        textShadow: BRAWL_TEXT_OUTLINE_SM,
                      }}
                    >
                      {hud.portalReady
                        ? hud.isCoop
                          ? `★ 传送门已开启 (${hud.portalInCount}/${hud.portalNeeded})${hud.portalCountdown > 0 ? ` · ${hud.portalCountdown}s` : ''}`
                          : isEn
                            ? '★ PORTAL OPEN · ENTER CENTER'
                            : '★ 传送门已开启 · 前往中央'
                        : isEn
                          ? `Enemies ${hud.stageRemaining}/${hud.stageTotal} · ${formatTimer(hud.elapsedSec)}`
                          : `剩余敌人 ${hud.stageRemaining}/${hud.stageTotal} · ${formatTimer(hud.elapsedSec)}`}
                    </Typography>
                  </>
                ) : hud.gameMode === 'boss_rush' ? (
                  <>
                    <Typography
                      sx={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 900,
                        fontSize: isPortrait ? '0.82rem' : '1.04rem',
                        lineHeight: 1.15,
                        color: '#FDA4AF',
                        textShadow: BRAWL_TEXT_OUTLINE_SM,
                      }}
                    >
                      ⚡ {isEn ? `BOSS RUSH ${hud.bossRushRound}/4` : `Boss 车轮战 · 第 ${hud.bossRushRound}/4 轮`}
                    </Typography>
                    <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: isPortrait ? '0.6rem' : '0.66rem', color: BRAWL_YELLOW, fontWeight: 900, textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                      ⏱ {formatTimer(hud.elapsedSec)} · {hudDiff.nameZh}
                    </Typography>
                  </>
                ) : hud.gameMode === 'daily' ? (
                  <>
                    <Typography
                      sx={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 900,
                        fontSize: isPortrait ? '0.8rem' : '1.02rem',
                        lineHeight: 1.15,
                        color: '#FEF08A',
                        textShadow: BRAWL_TEXT_OUTLINE_SM,
                      }}
                    >
                      📅 {hud.dailyChallengeTitle || (isEn ? 'DAILY CHALLENGE' : '每日挑战')}
                    </Typography>
                    <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: isPortrait ? '0.6rem' : '0.66rem', color: '#BAE6FD', fontWeight: 900, textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                      {isEn
                        ? `Survive ${formatTimer(Math.max(0, hud.dailyTargetSec - hud.elapsedSec))} · W${hud.wave}`
                        : `距通关 ${formatTimer(Math.max(0, hud.dailyTargetSec - hud.elapsedSec))} · 第 ${hud.wave} 波`}
                    </Typography>
                  </>
                ) : hud.gameMode === 'defense' ? (
                  <>
                    <Typography
                      sx={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 900,
                        fontSize: isPortrait ? '0.8rem' : '1.02rem',
                        lineHeight: 1.15,
                        color: '#67E8F9',
                        textShadow: BRAWL_TEXT_OUTLINE_SM,
                      }}
                    >
                      🛡 {isEn ? `EXTRACT ${formatTimer(hud.defenseRemainingSec)}` : `撤离守卫 · 剩余 ${formatTimer(hud.defenseRemainingSec)}`}
                    </Typography>
                    <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: isPortrait ? '0.6rem' : '0.66rem', color: hud.defenseTowerHp < hud.defenseTowerMaxHp * 0.35 ? '#FCA5A5' : '#A7F3D0', fontWeight: 900, textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                      {isEn ? 'TOWER HP' : '信号塔耐久'} {hud.defenseTowerHp}/{hud.defenseTowerMaxHp}
                    </Typography>
                  </>
                ) : hud.gameMode === 'training' ? (
                  <>
                    <Typography
                      sx={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 900,
                        fontSize: isPortrait ? '0.8rem' : '1.02rem',
                        lineHeight: 1.15,
                        color: '#6EE7B7',
                        textShadow: BRAWL_TEXT_OUTLINE_SM,
                      }}
                    >
                      🎯 {isEn ? 'TRAINING SANDBOX' : '自由试炼靶场'}
                    </Typography>
                    <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: isPortrait ? '0.6rem' : '0.68rem', color: BRAWL_YELLOW, fontWeight: 900, textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                      DPS: {Math.round(hud.liveDps).toLocaleString()} {hud.trainingGodMode ? '· 🛡无敌' : ''}
                    </Typography>
                  </>
                ) : (
                  <>
                    <Typography
                      sx={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 900,
                        fontSize: isPortrait ? '0.96rem' : '1.15rem',
                        lineHeight: 1.1,
                        color: '#FFFFFF',
                        textShadow: BRAWL_TEXT_OUTLINE_SM,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatTimer(hud.elapsedSec)}
                    </Typography>
                    <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: isPortrait ? '0.6rem' : '0.66rem', color: BRAWL_YELLOW, fontWeight: 900, textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                      {isEn ? `W${hud.wave} · ${hudDiff.nameEn}` : `第 ${hud.wave} 波 · ${hudDiff.nameZh}`}
                      {hud.contracts.length > 0 ? ` · ${hud.contractGoldMult.toFixed(1)}×G` : ''}
                    </Typography>
                  </>
                )}
                {isPortrait ? (
                  <Typography
                    sx={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.58rem',
                      color: '#FEF08A',
                      fontWeight: 900,
                      mt: 0.1,
                    }}
                  >
                    {hud.kills}杀 · +{formatCompactGold(hud.goldEarned)}G
                  </Typography>
                ) : null}
              </Box>
            </Box>
          </Stack>

          {/* Upper-Center Event & Boss Stack: directly below Wave Banner in Landscape | safely below LV/Skills strip in Portrait! */}
          <Stack
            spacing={0.45}
            sx={{
              position: 'absolute',
              top: isPortrait ? 146 : 68,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 19,
              alignItems: 'center',
              pointerEvents: 'none',
              width: isPortrait ? 316 : 400,
            }}
          >
            {/* Defense Mode Quick Gold Actions (Repair Tower / Deploy Defense Turret) */}
            {hud.gameMode === 'defense' && !hud.downed && phase === 'playing' ? (
              <Stack direction="row" spacing={0.55} sx={{ pointerEvents: 'auto' }}>
                <Button
                  size="small"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    engineRef.current?.repairDefenseTower();
                  }}
                  sx={{
                    ...brawlBtnSx('#4ADE80', '#16A34A', BRAWL_GREEN_LIP, '#FFFFFF'),
                    height: 26,
                    px: 0.85,
                    fontSize: '0.62rem',
                  }}
                >
                  🔧 {isEn ? 'Repair 120G' : '修塔 120G'}
                </Button>
                <Button
                  size="small"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    engineRef.current?.deployDefenseTurret();
                  }}
                  sx={{
                    ...brawlBtnSx('#38BDF8', '#0284C7', '#075985', '#FFFFFF'),
                    height: 26,
                    px: 0.85,
                    fontSize: '0.62rem',
                  }}
                >
                  🗼 {isEn ? 'Turret 160G' : '架炮 160G'}
                </Button>
              </Stack>
            ) : null}

            {/* Dynamic Weather / Blackout Night / Timed Bomb Event Pills */}
            {canAutoBattle && autoBattleEnabled && phase === 'playing' && !hud.downed ? (
              <Box
                sx={{
                  px: 1.0,
                  py: 0.16,
                  borderRadius: 99,
                  background: 'linear-gradient(90deg, rgba(6, 182, 212, 0.92) 0%, rgba(16, 185, 129, 0.92) 100%)',
                  border: `1.5px solid ${BRAWL_YELLOW}`,
                  boxShadow: `0 2px 0 ${BRAWL_INK}, 0 0 12px rgba(34, 211, 238, 0.45)`,
                  fontSize: '0.58rem',
                  fontWeight: 900,
                  color: '#FFFFFF',
                  textShadow: BRAWL_TEXT_OUTLINE_SM,
                  whiteSpace: 'nowrap',
                }}
              >
                🤖{' '}
                {isEn
                  ? autoBattleAllowShop
                    ? 'AI AUTOPILOT · SKILLS / DODGE / AUTO SHOP'
                    : 'AI AUTOPILOT · SKILLS / DODGE (NO SHOP)'
                  : autoBattleAllowShop
                    ? 'AI 全自动托管中 · 自动选技 / 闪避 / 已授权黑市'
                    : 'AI 全自动托管中 · 自动选技 / 闪避（不买黑市）'}
              </Box>
            ) : null}
            {hud.weatherKind === 'storm' || hud.blackoutTimer > 0 || hud.bombEventTimer > 0 ? (
              <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', justifyContent: 'center' }}>
                {hud.weatherKind === 'storm' ? (
                  <Box
                    sx={{
                      px: 0.9,
                      py: 0.18,
                      borderRadius: 1,
                      bgcolor: 'rgba(14, 116, 144, 0.88)',
                      border: `1.5px solid #67E8F9`,
                      fontSize: '0.6rem',
                      fontWeight: 900,
                      color: '#E0F2FE',
                    }}
                  >
                    ⛈ {isEn ? 'STORM · +20% Lightning DMG' : '暴雨雷鸣 · 雷电伤害 +20%'}
                  </Box>
                ) : null}
                {hud.blackoutTimer > 0 ? (
                  <Box
                    sx={{
                      px: 0.9,
                      py: 0.18,
                      borderRadius: 1,
                      bgcolor: 'rgba(30, 27, 75, 0.92)',
                      border: `1.5px solid #FACC15`,
                      fontSize: '0.6rem',
                      fontWeight: 900,
                      color: '#FEF08A',
                    }}
                  >
                    🔦 {isEn ? `BLACKOUT ${Math.ceil(hud.blackoutTimer)}s · 2.5× GOLD` : `断电夜战 ${Math.ceil(hud.blackoutTimer)}s · 金币 2.5×`}
                  </Box>
                ) : null}
                {hud.bombEventTimer > 0 ? (
                  <Box
                    sx={{
                      px: 0.9,
                      py: 0.18,
                      borderRadius: 1,
                      bgcolor: 'rgba(153, 27, 27, 0.92)',
                      border: `1.5px solid #FB923C`,
                      fontSize: '0.6rem',
                      fontWeight: 900,
                      color: '#FFEDD5',
                    }}
                  >
                    💣 {isEn ? `DEFUSE ${Math.ceil(hud.bombEventTimer)}s (${Math.round(hud.bombEventProgress * 100)}%)` : `限时拆弹 ${Math.ceil(hud.bombEventTimer)}s (${Math.round(hud.bombEventProgress * 100)}%)`}
                  </Box>
                ) : null}
              </Stack>
            ) : null}

            {hud.synergyBuffTimer > 0 ? (
              <Box
                sx={{
                  px: 1.35,
                  py: 0.3,
                  borderRadius: 1,
                  transform: 'skewX(-10deg)',
                  background: 'linear-gradient(180deg, #FACC15 0%, #EA580C 100%)',
                  border: `2px solid ${BRAWL_INK}`,
                  boxShadow: `0 3px 0 ${BRAWL_INK}, 0 0 18px rgba(250, 204, 21, 0.7)`,
                }}
              >
                <Typography sx={{ transform: 'skewX(10deg)', fontSize: '0.68rem', fontWeight: 900, color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                  ⚡ {isEn ? `TACTICAL SYNERGY +25% DMG (${hud.synergyBuffTimer.toFixed(1)}s)` : `战术连携激活！全队伤害 +25% (${hud.synergyBuffTimer.toFixed(1)}s)`}
                </Typography>
              </Box>
            ) : null}

            {hud.bossMaxHp > 0 ? (
              <Box
                sx={{
                  width: isPortrait ? 300 : 340,
                  px: 1,
                  py: 0.45,
                  borderRadius: 0.9,
                  bgcolor: 'rgba(24, 12, 14, 0.92)',
                  border: `2px solid ${hud.bossEnraged ? '#FACC15' : 'rgba(220, 38, 38, 0.8)'}`,
                  boxShadow: `0 3px 0 ${BRAWL_INK}`,
                }}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.28 }}>
                  <Typography sx={{ fontSize: '0.68rem', fontWeight: 900, color: hud.bossEnraged ? '#FACC15' : '#FCA5A5' }}>
                    {hud.bossName || (isEn ? 'BOSS' : '尸潮领主')}
                    {hud.bossEnraged ? (isEn ? ' [ENRAGED]' : ' [狂暴二阶段]') : ''}
                  </Typography>
                  <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: '#F3F4F6' }}>
                    {hud.bossHp}/{hud.bossMaxHp}
                  </Typography>
                </Stack>
                <Box sx={{ position: 'relative', height: 7, borderRadius: 99, bgcolor: 'rgba(255,255,255,0.14)', overflow: 'hidden' }}>
                  <Box
                    sx={{
                      height: '100%',
                      width: `${Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%`,
                      bgcolor: hud.bossEnraged ? '#F97316' : '#DC2626',
                      transition: 'width 0.08s linear',
                    }}
                  />
                  {/* 50% Enrage Phase Threshold Tick */}
                  <Box
                    sx={{
                      position: 'absolute',
                      left: '50%',
                      top: 0,
                      bottom: 0,
                      width: 2,
                      bgcolor: '#FEF08A',
                      boxShadow: '0 0 6px #FACC15',
                    }}
                  />
                </Box>
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', mt: 0.26 }}>
                  <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.54rem', fontWeight: 900, color: hud.bossLeftPartPct > 0 ? '#FDA4AF' : '#64748B' }}>
                    {isEn ? 'L-Mortar' : '左迫击炮'}: {hud.bossLeftPartPct > 0 ? `${hud.bossLeftPartPct}%` : isEn ? 'BROKEN' : '已破坏'}
                  </Typography>
                  <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.54rem', fontWeight: 900, color: hud.bossRightPartPct > 0 ? '#7DD3FC' : '#64748B' }}>
                    {isEn ? 'R-Laser' : '右激光臂'}: {hud.bossRightPartPct > 0 ? `${hud.bossRightPartPct}%` : isEn ? 'BROKEN' : '已破坏'}
                  </Typography>
                </Stack>
                {hud.bossSkillCallout ? (
                  <Typography
                    sx={{
                      mt: 0.22,
                      fontSize: '0.62rem',
                      fontWeight: 900,
                      color: '#FEF08A',
                      textAlign: 'center',
                      textShadow: BRAWL_TEXT_OUTLINE_SM,
                    }}
                  >
                    {hud.bossSkillCallout}
                  </Typography>
                ) : null}
              </Box>
            ) : null}

            {/* Comic Boss Arrival Intro Banner */}
            {hud.bossBannerTitle ? (
              <Box
                sx={{
                  mt: 0.25,
                  px: 1.85,
                  py: 0.42,
                  borderRadius: 1.4,
                  transform: 'skewX(-10deg)',
                  background: 'linear-gradient(180deg, #DC2626 0%, #7F1D1D 100%)',
                  border: `2.5px solid ${BRAWL_YELLOW}`,
                  boxShadow: `0 4px 0 ${BRAWL_INK}, 0 0 24px rgba(220, 38, 38, 0.7)`,
                  textAlign: 'center',
                }}
              >
                <Box sx={{ transform: 'skewX(10deg)' }}>
                  <Typography sx={{ fontWeight: 900, fontSize: isPortrait ? '0.86rem' : '0.98rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE }}>
                    ☠ {hud.bossBannerTitle}
                  </Typography>
                  {hud.bossBannerSub ? (
                    <Typography sx={{ fontSize: '0.58rem', fontWeight: 900, color: '#FEF08A', textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                      {hud.bossBannerSub}
                    </Typography>
                  ) : null}
                </Box>
              </Box>
            ) : null}
          </Stack>

          {/* Floating Training Sandbox Control Toolbar (only active in training mode!) */}
          {hud.gameMode === 'training' && phase === 'playing' ? (
            <Box
              onPointerDown={(e) => e.stopPropagation()}
              sx={{
                position: 'absolute',
                left: isPortrait ? 10 : 16,
                bottom: isPortrait ? 84 : 92,
                zIndex: 15,
                p: 0.75,
                borderRadius: 1.5,
                bgcolor: 'rgba(11, 18, 33, 0.88)',
                border: `2px solid #10B981`,
                boxShadow: `0 4px 0 ${BRAWL_INK}`,
                maxWidth: isPortrait ? 244 : 290,
                pointerEvents: 'auto',
              }}
            >
              <Typography sx={{ fontSize: '0.6rem', fontWeight: 900, color: '#6EE7B7', mb: 0.45 }}>
                🎯 {isEn ? 'SANDBOX CONTROLS' : '靶场控制台 · 一键刷怪 / 满配'}
              </Typography>
              <Stack direction="row" spacing={0.4} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {(
                  [
                    { label: isEn ? '6× Horde' : '尸群×6', onClick: () => engineRef.current?.trainingSpawnZombie('walker', 6), col: '#334155' },
                    { label: isEn ? 'Bloater' : '酸液胖子', onClick: () => engineRef.current?.trainingSpawnZombie('bloater', 2), col: '#3F6212' },
                    { label: isEn ? 'Phantom' : '暗影刺客', onClick: () => engineRef.current?.trainingSpawnZombie('phantom', 2), col: '#581C87' },
                    { label: isEn ? 'Frost' : '冰霜巫师', onClick: () => engineRef.current?.trainingSpawnZombie('cryo_mage', 2), col: '#075985' },
                    { label: isEn ? 'Pyro' : '熔岩火魔', onClick: () => engineRef.current?.trainingSpawnZombie('pyro_juggernaut', 2), col: '#9A3412' },
                    { label: isEn ? 'Boss' : '尸潮Boss', onClick: () => engineRef.current?.trainingSpawnZombie('boss', 1), col: '#991B1B' },
                    { label: isEn ? 'Max Build' : '满配超武', onClick: () => engineRef.current?.trainingGrantMaxBuild(), col: '#B45309' },
                    {
                      label: hud.trainingGodMode ? (isEn ? 'God: ON' : '无敌:开') : isEn ? 'God: OFF' : '无敌:关',
                      onClick: () => engineRef.current?.trainingSetGodMode(!hud.trainingGodMode),
                      col: hud.trainingGodMode ? '#15803D' : '#1E293B',
                    },
                    { label: isEn ? 'Clear' : '清场', onClick: () => engineRef.current?.trainingClearZombies(), col: '#475569' },
                  ] as const
                ).map((btn) => (
                  <Box
                    key={btn.label}
                    component="button"
                    type="button"
                    onClick={() => {
                      btn.onClick();
                      playBrawlUiPop(1.1);
                    }}
                    sx={{
                      px: 0.7,
                      py: 0.32,
                      borderRadius: 0.8,
                      bgcolor: btn.col,
                      border: `1.5px solid ${BRAWL_INK}`,
                      color: '#FFFFFF',
                      fontSize: '0.6rem',
                      fontWeight: 900,
                      cursor: 'pointer',
                      '&:hover': { filter: 'brightness(1.18)' },
                    }}
                  >
                    {btn.label}
                  </Box>
                ))}
              </Stack>
            </Box>
          ) : null}

          {/* Top-Right: Unified Landscape (Kills+Shop top row + vertical rail) | Portrait (Settings+FS row 1, Shop row 2, Aim/Combo below) */}
          <Stack
            spacing={isPortrait ? 0.45 : 0.55}
            sx={{
              position: 'absolute',
              top: 10,
              right: isPortrait ? 10 : 16,
              zIndex: 12,
              alignItems: 'flex-end',
              pointerEvents: 'none',
            }}
          >
            {isPortrait ? (
              <>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', pointerEvents: 'auto' }}>
                  <Tooltip title={isEn ? 'Menu / Pause / Audio' : '菜单 · 暂停 · 音效设置'} placement="left">
                    <IconButton
                      size="small"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={openSettings}
                      aria-label={isEn ? 'Menu & Settings' : '菜单与设置'}
                      sx={{ ...iconBtnSx, width: 32, height: 32 }}
                    >
                      <SettingsRoundedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={isFullscreen ? t.arcadeExitFullscreen : t.arcadeFullscreen} placement="left">
                    <IconButton
                      size="small"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => void toggleFullscreen()}
                      aria-label={isFullscreen ? t.arcadeExitFullscreen : t.arcadeFullscreen}
                      sx={{ ...iconBtnSx, width: 32, height: 32 }}
                    >
                      {isFullscreen ? <FullscreenExitRoundedIcon fontSize="small" /> : <FullscreenRoundedIcon fontSize="small" />}
                    </IconButton>
                  </Tooltip>
                </Stack>
                {!hud.downed && phase === 'playing' ? (
                  <Box
                    role="button"
                    tabIndex={0}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setBlackMarketOpen((v) => !v);
                      playBrawlUiPop(1.1);
                    }}
                    sx={{
                      ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK),
                      pointerEvents: 'auto',
                      height: 28,
                      px: 0.85,
                      cursor: 'pointer',
                      userSelect: 'none',
                      touchAction: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.35,
                      fontSize: '0.64rem',
                    }}
                  >
                    <span>{isEn ? 'SHOP' : '黑市'}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.56rem', color: '#78350F' }}>
                      {formatCompactGold(progress.gold)}G
                    </span>
                  </Box>
                ) : null}
                <Box
                  role="button"
                  tabIndex={0}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    cycleAimPriority();
                  }}
                  sx={{
                    pointerEvents: 'auto',
                    px: 0.65,
                    py: 0.25,
                    borderRadius: 1.1,
                    cursor: 'pointer',
                    userSelect: 'none',
                    touchAction: 'none',
                    background:
                      settings.aimPriority === 'boss'
                        ? 'linear-gradient(180deg, #EF4444 0%, #B91C1C 100%)'
                        : settings.aimPriority === 'manual'
                          ? 'linear-gradient(180deg, #A855F7 0%, #7C3AED 100%)'
                          : 'linear-gradient(180deg, #334155 0%, #1E293B 100%)',
                    border: `2px solid ${BRAWL_INK}`,
                    boxShadow: `0 2px 0 ${BRAWL_INK}`,
                    fontSize: '0.56rem',
                    fontWeight: 900,
                    color: '#FFFFFF',
                    textShadow: BRAWL_TEXT_OUTLINE_SM,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {settings.aimPriority === 'boss' ? (isEn ? 'BOSS' : '锁首领') : settings.aimPriority === 'manual' ? (isEn ? 'AIM' : '手动') : isEn ? 'AUTO' : '最近'}
                </Box>
                {canAutoBattle && phase === 'playing' ? (
                  <Box
                    role="button"
                    tabIndex={0}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      requestToggleAutoBattle();
                    }}
                    sx={{
                      pointerEvents: 'auto',
                      px: 0.65,
                      py: 0.25,
                      borderRadius: 1.1,
                      cursor: 'pointer',
                      userSelect: 'none',
                      touchAction: 'none',
                      background: autoBattleEnabled
                        ? 'linear-gradient(180deg, #06B6D4 0%, #059669 100%)'
                        : 'linear-gradient(180deg, #334155 0%, #1E293B 100%)',
                      border: `2px solid ${autoBattleEnabled ? BRAWL_YELLOW : BRAWL_INK}`,
                      boxShadow: autoBattleEnabled
                        ? `0 2px 0 ${BRAWL_INK}, 0 0 10px rgba(34, 211, 238, 0.6)`
                        : `0 2px 0 ${BRAWL_INK}`,
                      fontSize: '0.56rem',
                      fontWeight: 900,
                      color: '#FFFFFF',
                      textShadow: BRAWL_TEXT_OUTLINE_SM,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    🤖{autoBattleEnabled ? (isEn ? 'ON' : '托管') : isEn ? 'AI' : '挂机'}
                  </Box>
                ) : null}
              </>
            ) : (
              <>
                {/* Top Row: Kills/Gold Pill + Black Market Button */}
                <Stack direction="row" spacing={0.55} sx={{ alignItems: 'center', pointerEvents: 'auto' }}>
                  <Stack
                    direction="row"
                    spacing={0.8}
                    sx={{
                      height: 36,
                      px: 1.15,
                      borderRadius: 1.5,
                      background: 'linear-gradient(180deg, #1E3A8A 0%, #0F172A 100%)',
                      border: `2.5px solid ${BRAWL_INK}`,
                      boxShadow: `inset 0 2px 0 rgba(255,255,255,0.2), 0 3px 0 ${BRAWL_INK}`,
                      alignItems: 'center',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.76rem',
                      fontWeight: 900,
                      textShadow: BRAWL_TEXT_OUTLINE_SM,
                    }}
                  >
                    <span style={{ color: '#FFFFFF' }}>{hud.kills}杀</span>
                    <span style={{ color: '#64748B' }}>|</span>
                    <span style={{ color: BRAWL_YELLOW }}>+{formatCompactGold(hud.goldEarned)}G</span>
                  </Stack>

                  {/* In-Run Brawl Field Black Market Sticker Button */}
                  {!hud.downed && phase === 'playing' ? (
                    <Box
                      role="button"
                      tabIndex={0}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setBlackMarketOpen((v) => !v);
                        playBrawlUiPop(1.1);
                      }}
                      sx={{
                        ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK),
                        height: 36,
                        px: 1.15,
                        cursor: 'pointer',
                        userSelect: 'none',
                        touchAction: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.45,
                        fontSize: '0.76rem',
                      }}
                    >
                      <span>{isEn ? 'SHOP' : '黑市'}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: '#78350F' }}>
                        {formatCompactGold(progress.gold)}G
                      </span>
                    </Box>
                  ) : null}
                </Stack>

                {/* Right-Aligned Minimal 2-Button Vertical Rail + Aim Priority */}
                <Stack spacing={0.6} sx={{ alignItems: 'center', pointerEvents: 'auto' }}>
                  <Tooltip title={isEn ? 'Menu / Pause / Audio' : '菜单 · 暂停 · 音效设置'} placement="left">
                    <IconButton
                      size="small"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={openSettings}
                      aria-label={isEn ? 'Menu & Settings' : '菜单与设置'}
                      sx={iconBtnSx}
                    >
                      <SettingsRoundedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>

                  <Tooltip title={isFullscreen ? t.arcadeExitFullscreen : t.arcadeFullscreen} placement="left">
                    <IconButton
                      size="small"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => void toggleFullscreen()}
                      aria-label={isFullscreen ? t.arcadeExitFullscreen : t.arcadeFullscreen}
                      sx={iconBtnSx}
                    >
                      {isFullscreen ? <FullscreenExitRoundedIcon fontSize="small" /> : <FullscreenRoundedIcon fontSize="small" />}
                    </IconButton>
                  </Tooltip>

                  <Tooltip
                    title={
                      isEn
                        ? 'Aim Priority: Nearest / Boss & Elites / Manual Mouse'
                        : '切换瞄准模式：自动最近 / 优先Boss精英 / 鼠标手动'
                    }
                    placement="left"
                  >
                    <Box
                      role="button"
                      tabIndex={0}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        cycleAimPriority();
                      }}
                      sx={{
                        px: 0.65,
                        py: 0.3,
                        borderRadius: 1.2,
                        cursor: 'pointer',
                        userSelect: 'none',
                        touchAction: 'none',
                        background:
                          settings.aimPriority === 'boss'
                            ? 'linear-gradient(180deg, #EF4444 0%, #B91C1C 100%)'
                            : settings.aimPriority === 'manual'
                              ? 'linear-gradient(180deg, #A855F7 0%, #7C3AED 100%)'
                              : 'linear-gradient(180deg, #334155 0%, #1E293B 100%)',
                        border: `2px solid ${BRAWL_INK}`,
                        boxShadow: `0 2px 0 ${BRAWL_INK}`,
                        fontSize: '0.58rem',
                        fontWeight: 900,
                        color: '#FFFFFF',
                        textShadow: BRAWL_TEXT_OUTLINE_SM,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {settings.aimPriority === 'boss'
                        ? isEn ? 'BOSS' : '锁首领'
                        : settings.aimPriority === 'manual'
                          ? isEn ? 'AIM' : '手动'
                          : isEn ? 'AUTO' : '最近'}
                    </Box>
                  </Tooltip>

                  {canAutoBattle && phase === 'playing' ? (
                    <Tooltip
                      title={
                        isEn
                          ? 'Admin-Granted AI Autopilot: auto fight, farm XP, draft skills, cast ult & dodge'
                          : '切换全自动托管辅助：自动打怪、刷经验、自动选技能、释放超技与极限闪避'
                      }
                      placement="left"
                    >
                      <Box
                        role="button"
                        tabIndex={0}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          requestToggleAutoBattle();
                        }}
                        sx={{
                          px: 0.65,
                          py: 0.3,
                          borderRadius: 1.2,
                          cursor: 'pointer',
                          userSelect: 'none',
                          touchAction: 'none',
                          background: autoBattleEnabled
                            ? 'linear-gradient(180deg, #06B6D4 0%, #059669 100%)'
                            : 'linear-gradient(180deg, #334155 0%, #1E293B 100%)',
                          border: `2px solid ${autoBattleEnabled ? BRAWL_YELLOW : BRAWL_INK}`,
                          boxShadow: autoBattleEnabled
                            ? `0 2px 0 ${BRAWL_INK}, 0 0 12px rgba(34, 211, 238, 0.65)`
                            : `0 2px 0 ${BRAWL_INK}`,
                          fontSize: '0.58rem',
                          fontWeight: 900,
                          color: '#FFFFFF',
                          textShadow: BRAWL_TEXT_OUTLINE_SM,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        🤖 {autoBattleEnabled ? (isEn ? 'AI:ON' : '托管开') : isEn ? 'AI:OFF' : '托管关'}
                      </Box>
                    </Tooltip>
                  ) : null}
                </Stack>
              </>
            )}

            {/* Dynamic Kill-Streak Combo Meter + Perfect Dodge Flash Pill */}
            {hud.comboCount >= 5 || hud.perfectDodgeActive ? (
              <Stack spacing={0.45} sx={{ alignItems: 'flex-end', mt: 0.3, pointerEvents: 'none' }}>
                {hud.perfectDodgeActive ? (
                  <Box
                    sx={{
                      px: isPortrait ? 1.15 : 1.65,
                      py: isPortrait ? 0.35 : 0.55,
                      borderRadius: 1.35,
                      transform: 'skewX(-10deg)',
                      background: 'linear-gradient(180deg, #FFE14D 0%, #F59E0B 100%)',
                      border: `2.5px solid ${BRAWL_INK}`,
                      boxShadow: `0 4px 0 ${BRAWL_INK}, 0 0 20px rgba(250, 204, 21, 0.78)`,
                    }}
                  >
                    <Typography
                      sx={{
                        transform: 'skewX(10deg)',
                        fontSize: isPortrait ? '0.78rem' : '0.96rem',
                        fontWeight: 900,
                        color: BRAWL_INK,
                        lineHeight: 1.15,
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: 0.4,
                      }}
                    >
                      <Box
                        component="span"
                        sx={{
                          fontSize: isPortrait ? '1.04rem' : '1.38rem',
                          fontWeight: 900,
                          letterSpacing: '0.04em',
                          color: '#FFFFFF',
                          textShadow: BRAWL_TEXT_OUTLINE,
                        }}
                      >
                        ⚡ 极限闪避
                      </Box>
                      <span>· 必暴！</span>
                    </Typography>
                  </Box>
                ) : null}
                {hud.comboCount >= 5 ? (
                  <Box
                    sx={{
                      px: 1.05,
                      py: 0.35,
                      borderRadius: 1.25,
                      background:
                        hud.comboCount >= 100
                          ? 'linear-gradient(180deg, #F43F5E 0%, #9F1239 100%)'
                          : hud.comboCount >= 50
                            ? 'linear-gradient(180deg, #F97316 0%, #C2410C 100%)'
                            : 'linear-gradient(180deg, #1E3A8A 0%, #0F172A 100%)',
                      border: `2px solid ${BRAWL_INK}`,
                      boxShadow: `0 3px 0 ${BRAWL_INK}`,
                      minWidth: 88,
                      textAlign: 'right',
                    }}
                  >
                    <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.84rem', fontWeight: 900, color: BRAWL_YELLOW, textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.05 }}>
                      🔥 {hud.comboCount} 连杀
                    </Typography>
                    {hud.comboCount >= 20 ? (
                      <Typography sx={{ fontSize: '0.54rem', fontWeight: 800, color: '#FEF08A', lineHeight: 1.2 }}>
                        暴击/金币 +{hud.comboCount >= 200 ? 20 : hud.comboCount >= 100 ? 15 : hud.comboCount >= 50 ? 10 : 5}%
                      </Typography>
                    ) : null}
                    <Box sx={{ mt: 0.25, height: 3.5, borderRadius: 99, bgcolor: 'rgba(0,0,0,0.45)', overflow: 'hidden' }}>
                      <Box
                        sx={{
                          height: '100%',
                          width: `${Math.min(100, (hud.comboTimer / Math.max(0.1, hud.comboMaxTimer)) * 100)}%`,
                          bgcolor: BRAWL_YELLOW,
                        }}
                      />
                    </Box>
                  </Box>
                ) : null}
              </Stack>
            ) : null}
          </Stack>

          {/* Non-Blocking Floating Brawl Field Black Market Drawer WITH Click-Outside Backdrop & Per-Run Caps */}
          {blackMarketOpen && phase === 'playing' && !hud.downed ? (
            <>
              <Box
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setBlackMarketOpen(false);
                }}
                sx={{ position: 'absolute', inset: 0, zIndex: 20, pointerEvents: 'auto' }}
              />
              <Box
                onPointerDown={(e) => e.stopPropagation()}
                sx={{
                  position: 'absolute',
                  top: isPortrait ? 84 : 56,
                  right: isPortrait ? 10 : 62,
                  width: isPortrait ? 276 : 300,
                  zIndex: 21,
                  pointerEvents: 'auto',
                  p: 1.25,
                  borderRadius: 2,
                  background: BRAWL_PANEL_BG,
                  border: `3px solid ${BRAWL_INK}`,
                  boxShadow: `inset 0 3px 0 rgba(255,255,255,0.22), 0 6px 0 ${BRAWL_INK}, 0 12px 28px rgba(0,0,0,0.62)`,
                  animation: 'brawlShopPop 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
                  '@keyframes brawlShopPop': {
                    '0%': { opacity: 0, transform: 'scale(0.88) translateY(-10px)' },
                    '100%': { opacity: 1, transform: 'scale(1) translateY(0)' },
                  },
                }}
              >
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.75 }}>
                  <Typography sx={{ fontSize: '0.78rem', fontWeight: 900, color: ACCENT, textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                    {isEn ? `FIELD SHOP (${progress.gold}G)` : `战地黑市补给 (${progress.gold}G)`}
                  </Typography>
                  <IconButton size="small" onClick={() => setBlackMarketOpen(false)} sx={{ color: '#9CA3AF', p: 0.2 }}>
                    <CloseRoundedIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Stack>
                <Stack spacing={0.55}>
                  {BLACK_MARKET_ITEMS.map((item) => {
                    const bought = hud.blackMarketCounts[item.id] ?? 0;
                    const cd = hud.blackMarketCds[item.id] ?? 0;
                    const soldOut = bought >= item.maxPerRun;
                    const liveCost = getBlackMarketItemCost(item, bought);
                    const canBuy = !soldOut && cd <= 0 && progress.gold >= liveCost;
                    return (
                      <Stack
                        key={item.id}
                        direction="row"
                        onClick={() => {
                          if (canBuy) handleBuyBlackMarket(item.id);
                        }}
                        sx={{
                          p: 0.75,
                          borderRadius: 1,
                          bgcolor: SURFACE_BG,
                          border: BORDER_SUBTLE,
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 0.75,
                          cursor: canBuy ? 'pointer' : 'not-allowed',
                          opacity: canBuy ? 1 : 0.48,
                          '&:hover': canBuy ? { borderColor: item.color } : undefined,
                        }}
                      >
                        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0, flex: 1 }}>
                          <BlackMarketSvgIcon id={item.id} size={22} color={item.color} />
                          <Box sx={{ minWidth: 0 }}>
                            <Stack direction="row" spacing={0.55} sx={{ alignItems: 'center' }}>
                              <Typography sx={{ fontSize: '0.72rem', fontWeight: 900, color: item.color }} noWrap>
                                {isEn ? item.nameEn : item.nameZh}
                              </Typography>
                              <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: '#94A3B8', fontWeight: 800 }}>
                                {soldOut ? '已售罄' : `余${item.maxPerRun - bought}/${item.maxPerRun}`}
                              </Typography>
                            </Stack>
                            <Typography sx={{ fontSize: '0.6rem', color: '#CBD5E1', lineHeight: 1.25 }}>
                              {isEn ? item.descEn : item.descZh}
                            </Typography>
                          </Box>
                        </Stack>
                        <Typography
                          sx={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.7rem',
                            fontWeight: 900,
                            color: soldOut ? '#64748B' : cd > 0 ? '#38BDF8' : ACCENT,
                            flexShrink: 0,
                          }}
                        >
                          {soldOut ? 'MAX' : cd > 0 ? `${cd}s` : `${liveCost}G`}
                        </Typography>
                      </Stack>
                    );
                  })}
                </Stack>
              </Box>
            </>
          ) : null}

          {/* Co-op Brawl Tactical Quick Pins Sticker Strip (Overhead 3D Speech Bubbles!) */}
          {hud.isCoop && phase === 'playing' ? (
            <Stack
              direction="row"
              spacing={0.45}
              sx={{
                position: 'absolute',
                left: isPortrait ? 10 : 16,
                bottom: isPortrait ? 80 : 88,
                zIndex: 13,
                pointerEvents: 'auto',
              }}
            >
              {COOP_PINS.map((pin) => (
                <Tooltip key={pin.id} title={isEn ? pin.bubbleEn : pin.bubbleZh}>
                  <Box
                    role="button"
                    tabIndex={0}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      engineRef.current?.sendCoopPin(pin.id);
                    }}
                    sx={{
                      px: 0.7,
                      py: 0.35,
                      borderRadius: 1.25,
                      cursor: 'pointer',
                      userSelect: 'none',
                      touchAction: 'none',
                      bgcolor: 'rgba(13, 24, 52, 0.9)',
                      border: `2px solid ${pin.color}`,
                      boxShadow: `0 3px 0 ${BRAWL_INK}`,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.35,
                      '&:active': { transform: 'translateY(2px) scale(0.94)' },
                    }}
                  >
                    <CoopPinSvgIcon id={pin.id} size={15} />
                    <Typography sx={{ fontSize: '0.6rem', fontWeight: 900, color: '#FFFFFF' }}>
                      {isEn ? pin.labelEn : pin.labelZh}
                    </Typography>
                  </Box>
                </Tooltip>
              ))}
              {!hud.downed ? (
                <>
                  <Tooltip title={isEn ? 'Throw Medkit to Nearest Ally (Heal +35%)' : '向最近队友投掷医疗包（回复35%生命）'}>
                    <Box
                      role="button"
                      tabIndex={0}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        engineRef.current?.shareCoopAid('medkit');
                      }}
                      sx={{
                        px: 0.7,
                        py: 0.35,
                        borderRadius: 1.25,
                        cursor: 'pointer',
                        userSelect: 'none',
                        touchAction: 'none',
                        bgcolor: 'rgba(20, 83, 45, 0.92)',
                        border: `2px solid #4ADE80`,
                        boxShadow: `0 3px 0 ${BRAWL_INK}`,
                        fontSize: '0.6rem',
                        fontWeight: 900,
                        color: '#DCFCE7',
                      }}
                    >
                      🩹{isEn ? 'Heal' : '赠血'}
                    </Box>
                  </Tooltip>
                  <Tooltip title={isEn ? 'Share 100G with Teammate' : '向最近队友转账 100G 支援发育'}>
                    <Box
                      role="button"
                      tabIndex={0}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        engineRef.current?.shareCoopAid('gold');
                      }}
                      sx={{
                        px: 0.7,
                        py: 0.35,
                        borderRadius: 1.25,
                        cursor: 'pointer',
                        userSelect: 'none',
                        touchAction: 'none',
                        bgcolor: 'rgba(113, 63, 18, 0.92)',
                        border: `2px solid ${BRAWL_YELLOW}`,
                        boxShadow: `0 3px 0 ${BRAWL_INK}`,
                        fontSize: '0.6rem',
                        fontWeight: 900,
                        color: '#FEF08A',
                      }}
                    >
                      💰100G
                    </Box>
                  </Tooltip>
                </>
              ) : null}
            </Stack>
          ) : null}

          {/* Bottom-Left: Brawl Stars Chunky HP Bar Card */}
          <Box
            sx={{
              position: 'absolute',
              left: isPortrait ? 10 : 14,
              bottom: 12,
              zIndex: 11,
              pointerEvents: 'none',
              width: isPortrait ? 174 : 238,
              px: isPortrait ? 0.95 : 1.25,
              py: isPortrait ? 0.6 : 0.78,
              borderRadius: 1.75,
              background: 'linear-gradient(180deg, #1E3A8A 0%, #0F172A 100%)',
              border: `2.5px solid ${BRAWL_INK}`,
              boxShadow: `inset 0 2px 0 rgba(255,255,255,0.22), 0 4px 0 ${BRAWL_INK}`,
            }}
          >
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', fontWeight: 900, color: hud.downed ? BRAWL_YELLOW : '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                  {hud.downed ? (isEn ? 'DOWNED' : '倒地待救') : `HP ${hud.hp}/${hud.maxHp}`}
                </Typography>
                {hud.shieldActive ? (
                  <Box
                    sx={{
                      px: 0.55,
                      py: 0.1,
                      borderRadius: 0.75,
                      bgcolor: '#22D3EE',
                      border: `1.5px solid ${BRAWL_INK}`,
                      fontSize: '0.56rem',
                      fontWeight: 900,
                      color: BRAWL_INK,
                      lineHeight: 1.15,
                    }}
                  >
                    {isEn ? 'SHIELD' : '护盾'}
                  </Box>
                ) : null}
                {hud.revivesLeft > 0 ? (
                  <Box
                    sx={{
                      px: 0.55,
                      py: 0.1,
                      borderRadius: 0.75,
                      bgcolor: '#F43F5E',
                      border: `1.5px solid ${BRAWL_INK}`,
                      fontSize: '0.56rem',
                      fontWeight: 900,
                      color: '#FFFFFF',
                      lineHeight: 1.15,
                    }}
                  >
                    复活×{hud.revivesLeft}
                  </Box>
                ) : null}
              </Stack>
              <Typography sx={{ fontSize: '0.68rem', color: '#BAE6FD', fontWeight: 800 }}>
                {isEn ? (WEAPON_MAP[hud.activeWeapon]?.nameEn ?? activeWeapon.nameEn) : (WEAPON_MAP[hud.activeWeapon]?.nameZh ?? activeWeapon.nameZh)}
                {hud.swapBuffTimer > 0 ? ' ⚡' : ''}
              </Typography>
            </Stack>
            <Box sx={{ height: 9, borderRadius: 99, bgcolor: BRAWL_INK, p: '1.5px', overflow: 'hidden' }}>
              <Box
                sx={{
                  height: '100%',
                  borderRadius: 99,
                  width: `${hpPct}%`,
                  background: hud.downed
                    ? 'linear-gradient(90deg, #F59E0B 0%, #FFD028 100%)'
                    : hpPct > 35
                      ? 'linear-gradient(90deg, #16A34A 0%, #4ADE80 100%)'
                      : 'linear-gradient(90deg, #B91C1C 0%, #FB7185 100%)',
                  transition: 'width 0.12s ease',
                }}
              />
            </Box>
          </Box>

          {/* Dual-Weapon Hot-Swap Button (Q / Mouse Wheel / Tap) */}
          {!hud.downed && phase === 'playing' && hud.secondaryWeapon ? (
            <Box
              role="button"
              tabIndex={0}
              aria-label={isEn ? 'Swap Weapon' : '热切副武器'}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                engineRef.current?.swapWeapon();
              }}
              sx={{
                position: 'absolute',
                right: isPortrait ? 80 : 196,
                bottom: 14,
                zIndex: 14,
                pointerEvents: 'auto',
                minWidth: isPortrait ? 64 : 78,
                height: isPortrait ? 46 : 56,
                px: 0.7,
                borderRadius: 1.6,
                background:
                  hud.swapBuffTimer > 0
                    ? 'linear-gradient(180deg, #FFE14D 0%, #EA580C 100%)'
                    : 'linear-gradient(180deg, #7E22CE 0%, #4C1D95 100%)',
                border: `2.5px solid ${hud.swapBuffTimer > 0 ? '#FFFFFF' : BRAWL_INK}`,
                boxShadow: `0 4px 0 ${BRAWL_INK}`,
                cursor: 'pointer',
                userSelect: 'none',
                touchAction: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: settings.mobileBtnOpacity,
                transform: `scale(${settings.mobileBtnScale})`,
                transformOrigin: 'bottom right',
              }}
            >
              <Typography sx={{ fontSize: '0.66rem', fontWeight: 900, color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE_SM, lineHeight: 1.1 }}>
                {hud.swapBuffTimer > 0 ? '⚡奇袭' : isEn ? 'SWAP' : '切枪'}
              </Typography>
              <Typography noWrap sx={{ maxWidth: 66, fontFamily: 'var(--font-mono)', fontSize: '0.52rem', fontWeight: 800, color: '#FEF08A', lineHeight: 1.15 }}>
                [{formatKeybindLabel(settings.keybinds.swap)}] {isEn ? WEAPON_MAP[hud.secondaryWeapon]?.nameEn.slice(0, 6) : WEAPON_MAP[hud.secondaryWeapon]?.nameZh.slice(0, 4)}
              </Typography>
            </Box>
          ) : null}

          {/* Bottom-Right Arc: Multi-Touch Circular Ultimate Skill Button (Time 40% + XP Pickups 60%) */}
          {!hud.downed && phase === 'playing'
            ? (() => {
                const ultOutfit = OUTFIT_MAP[hud.outfit] ?? activeOutfit;
                const ultReady = hud.ultCharge >= 100 && hud.ultActiveTimer <= 0;
                const ultActive = hud.ultActiveTimer > 0;
                const ringR = 28;
                const ringCirc = 2 * Math.PI * ringR;
                const pct = ultActive ? 100 : Math.max(0, Math.min(100, hud.ultCharge));
                const dashOff = ringCirc * (1 - pct / 100);
                return (
                  <Box
                    role="button"
                    tabIndex={0}
                    aria-label={isEn ? ultOutfit.ultNameEn : ultOutfit.ultNameZh}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      engineRef.current?.triggerUltimate();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') engineRef.current?.triggerUltimate();
                    }}
                    sx={{
                      position: 'absolute',
                      right: isPortrait ? 12 : 114,
                      bottom: isPortrait ? 82 : 12,
                      zIndex: 14,
                      pointerEvents: 'auto',
                      width: isPortrait ? 60 : 72,
                      height: isPortrait ? 60 : 72,
                      opacity: settings.mobileBtnOpacity,
                      transform: `scale(${settings.mobileBtnScale})`,
                      transformOrigin: 'bottom right',
                      borderRadius: '50%',
                      bgcolor: ultReady
                        ? 'rgba(30, 24, 14, 0.92)'
                        : ultActive
                          ? 'rgba(20, 32, 48, 0.92)'
                          : HUD_BG,
                      cursor: ultReady ? 'pointer' : 'default',
                      userSelect: 'none',
                      touchAction: 'none',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: ultReady
                        ? `0 0 22px ${ultOutfit.ultColor}99, inset 0 0 12px ${ultOutfit.ultColor}44`
                        : ultActive
                          ? `0 0 18px ${ultOutfit.ultColor}88`
                          : '0 4px 12px rgba(0,0,0,0.45)',
                      animation: ultReady ? 'zombieUltPulse 1.3s ease-in-out infinite' : 'none',
                      '@keyframes zombieUltPulse': {
                        '0%, 100%': { transform: 'scale(1)' },
                        '50%': { transform: 'scale(1.06)' },
                      },
                      '&:active': ultReady ? { transform: 'scale(0.92)' } : undefined,
                    }}
                  >
                    <svg
                      viewBox="0 0 64 64"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        transform: 'rotate(-90deg)',
                        pointerEvents: 'none',
                      }}
                    >
                      <circle cx="32" cy="32" r={ringR} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="4" />
                      <circle
                        cx="32"
                        cy="32"
                        r={ringR}
                        fill="none"
                        stroke={ultReady ? ACCENT : ultOutfit.ultColor}
                        strokeWidth="4.2"
                        strokeLinecap="round"
                        strokeDasharray={ringCirc}
                        strokeDashoffset={dashOff}
                        style={{ transition: 'stroke-dashoffset 0.14s linear' }}
                      />
                    </svg>

                    <Typography
                      sx={{
                        position: 'relative',
                        zIndex: 1,
                        fontWeight: 900,
                        fontSize: ultReady ? { xs: '0.72rem', sm: '0.72rem' } : { xs: '0.76rem', sm: '0.76rem' },
                        color: ultReady ? '#FDE68A' : ultActive ? ultOutfit.ultColor : '#CBD5E1',
                        lineHeight: 1.1,
                        textAlign: 'center',
                        px: 0.5,
                      }}
                    >
                      {ultActive
                        ? `${hud.ultActiveTimer.toFixed(1)}s`
                        : ultReady
                          ? isEn
                            ? 'ULT'
                            : '超技'
                          : `${hud.ultCharge}%`}
                    </Typography>
                    <Typography
                      noWrap
                      sx={{
                        position: 'relative',
                        zIndex: 1,
                        maxWidth: 52,
                        fontFamily: ultReady ? 'inherit' : 'var(--font-mono)',
                        fontSize: '0.52rem',
                        fontWeight: 700,
                        color: ultReady ? ultOutfit.ultColor : '#9CA3AF',
                        lineHeight: 1.15,
                      }}
                    >
                      {ultReady
                        ? isEn
                          ? '[F] CAST'
                          : (ultOutfit.ultNameZh.slice(0, 4))
                        : isEn
                          ? 'F · ULT'
                          : 'F · 蓄能'}
                    </Typography>
                  </Box>
                );
              })()
            : null}

          {/* Bottom-Right: Multi-Touch Ergonomic Tactical Dash Button (Independent Right-Thumb Tap while Left-Thumb Steers!) */}
          {!hud.downed && phase === 'playing' ? (
            <Box
              role="button"
              tabIndex={0}
              aria-label={isEn ? 'Tactical Dash' : '战术冲刺'}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                engineRef.current?.triggerDash();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') engineRef.current?.triggerDash();
              }}
              sx={{
                position: 'absolute',
                right: isPortrait ? 10 : 14,
                bottom: 12,
                zIndex: 14,
                pointerEvents: 'auto',
                width: isPortrait ? 62 : 90,
                height: isPortrait ? 62 : 64,
                opacity: settings.mobileBtnOpacity,
                transform: `scale(${settings.mobileBtnScale})`,
                transformOrigin: 'bottom right',
                borderRadius: isPortrait ? '50%' : 1.75,
                overflow: 'hidden',
                background:
                  hud.dashCd <= 0
                    ? `linear-gradient(180deg, ${BRAWL_CYAN} 0%, #0284C7 100%)`
                    : 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
                border: `3px solid ${BRAWL_INK}`,
                boxShadow:
                  hud.dashCd <= 0
                    ? `inset 0 3px 0 rgba(255,255,255,0.45), 0 4px 0 ${BRAWL_CYAN_LIP}, 0 6px 14px rgba(34,211,238,0.4)`
                    : `0 3px 0 ${BRAWL_INK}`,
                cursor: hud.dashCd <= 0 ? 'pointer' : 'default',
                userSelect: 'none',
                touchAction: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'transform 0.08s ease',
                '&:active': hud.dashCd <= 0 ? { transform: 'translateY(3px) scale(0.94)' } : undefined,
              }}
            >
              {hud.dashCd > 0 ? (
                <Box
                  sx={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: `${Math.min(100, (hud.dashCd / Math.max(0.1, hud.dashMaxCd)) * 100)}%`,
                    bgcolor: 'rgba(15, 23, 42, 0.76)',
                    pointerEvents: 'none',
                  }}
                />
              ) : null}
              <Typography
                sx={{
                  position: 'relative',
                  zIndex: 1,
                  fontWeight: 900,
                  fontSize: { xs: '0.84rem', sm: '0.84rem' },
                  color: hud.dashCd <= 0 ? '#FFFFFF' : '#94A3B8',
                  textShadow: hud.dashCd <= 0 ? BRAWL_TEXT_OUTLINE_SM : 'none',
                  lineHeight: 1.15,
                }}
              >
                {hud.dashCd <= 0 ? (isEn ? 'DASH' : '冲刺') : `${hud.dashCd.toFixed(1)}s`}
              </Typography>
              <Typography
                sx={{
                  position: 'relative',
                  zIndex: 1,
                  display: isPortrait ? 'none' : 'block',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.6rem',
                  fontWeight: 800,
                  color: hud.dashCd <= 0 ? '#E0F2FE' : '#64748B',
                }}
              >
                SPACE
              </Typography>
            </Box>
          ) : null}

          {/* Bottom-Center Co-op Spectator Bar (appears automatically when downed while teammates are alive) */}
          {hud.isCoop && hud.downed && phase !== 'gameover' ? (
            <Stack
              direction="row"
              spacing={1.1}
              sx={{
                position: 'absolute',
                left: '50%',
                bottom: isPortrait ? 84 : 16,
                transform: 'translateX(-50%)',
                zIndex: 13,
                pointerEvents: 'auto',
                px: 1.4,
                py: 0.7,
                maxWidth: isPortrait ? 398 : 540,
                borderRadius: 1,
                bgcolor: PANEL_BG,
                border: BORDER_ACTIVE,
                alignItems: 'center',
                whiteSpace: 'nowrap',
              }}
            >
              <IconButton
                size="small"
                onClick={() => {
                  engineRef.current?.cycleSpectateTarget(-1);
                  playArcadeSound('click');
                }}
                aria-label={isEn ? 'Previous Teammate' : '上一位队友'}
                sx={{ width: 28, height: 28, borderRadius: 0.75, bgcolor: SURFACE_BG, color: '#E5E7EB' }}
              >
                <ChevronLeftRoundedIcon fontSize="small" />
              </IconButton>

              <Box sx={{ textAlign: 'center', minWidth: 165 }}>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', justifyContent: 'center' }}>
                  <Typography sx={{ fontSize: '0.68rem', fontWeight: 800, color: ACCENT }}>
                    {hud.spectatingId ? (isEn ? 'SPECTATING' : '观战中') : isEn ? 'DOWNED' : '倒地视角'}
                  </Typography>
                  <Typography sx={{ fontSize: '0.82rem', fontWeight: 800, color: '#F3F4F6' }}>
                    {hud.spectatingId ? hud.spectatingName : effectiveName}
                  </Typography>
                </Stack>
                <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: '#9CA3AF' }}>
                  {hud.spectatingId
                    ? `LV.${hud.spectatingLevel} · HP ${hud.spectatingHp}/${hud.spectatingMaxHp} · ${hud.spectatingKills}${isEn ? 'K' : '杀'}${
                        hud.spectatingWeapon
                          ? ` · ${isEn ? WEAPON_MAP[hud.spectatingWeapon].nameEn : WEAPON_MAP[hud.spectatingWeapon].nameZh}`
                          : ''
                      }`
                    : isEn
                      ? 'Waiting for teammate rescue · Q/E switch view'
                      : '等待队友靠近救援 · Q / E 切观战'}
                </Typography>
              </Box>

              <IconButton
                size="small"
                onClick={() => {
                  engineRef.current?.cycleSpectateTarget(1);
                  playArcadeSound('click');
                }}
                aria-label={isEn ? 'Next Teammate' : '下一位队友'}
                sx={{ width: 28, height: 28, borderRadius: 0.75, bgcolor: SURFACE_BG, color: '#E5E7EB' }}
              >
                <ChevronRightRoundedIcon fontSize="small" />
              </IconButton>

              <Button
                size="small"
                onClick={() => {
                  if (hud.spectatingId) {
                    engineRef.current?.setSpectateTarget(null);
                  } else {
                    engineRef.current?.cycleSpectateTarget(1);
                  }
                  playArcadeSound('click');
                }}
                sx={{
                  height: 28,
                  px: 1.1,
                  borderRadius: 0.75,
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: '#E5E7EB',
                  bgcolor: SURFACE_BG,
                  border: BORDER_SUBTLE,
                  '&:hover': { borderColor: ACCENT },
                }}
              >
                {hud.spectatingId ? (isEn ? 'Self' : '看自己') : isEn ? 'Watch Ally' : '观战队友'}
              </Button>
            </Stack>
          ) : null}
        </>
      )}

      {/* Unified Bottom Level-Up Skill Strip (PC + Mobile Landscape: Bottom-Center corridor | Portrait: Full-width above Thumb Controls!) */}
      {phase === 'playing' && levelChoices.length > 0 && !hud.downed ? (
        <Box
          sx={{
            position: 'absolute',
            bottom: isPortrait ? 152 : 12,
            left: isPortrait ? 10 : 262,
            right: isPortrait ? 10 : 284,
            zIndex: 20,
            pointerEvents: 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 0.32,
          }}
        >
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', pointerEvents: 'none' }}>
            <Stack
              direction="row"
              spacing={0.45}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                setSkillBarCollapsed((v) => !v);
              }}
              sx={{
                pointerEvents: 'auto',
                touchAction: 'none',
                cursor: 'pointer',
                px: 0.9,
                py: 0.16,
                borderRadius: 99,
                bgcolor: 'rgba(13, 24, 52, 0.9)',
                border: `2px solid ${BRAWL_YELLOW}`,
                alignItems: 'center',
                boxShadow: `0 2px 0 ${BRAWL_INK}`,
              }}
            >
              <Typography sx={{ fontSize: '0.64rem', fontWeight: 900, color: ACCENT }}>LV.{hud.level}</Typography>
              <Typography sx={{ fontSize: '0.58rem', fontWeight: 900, color: '#BAE6FD' }}>
                {skillBarCollapsed ? (isEn ? 'PICK ▲' : '选技能 ▲') : '▼'}
              </Typography>
            </Stack>
            {!skillBarCollapsed ? (
              <>
                <Box
                  role="button"
                  tabIndex={0}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setSkillDetailOpen((v) => !v);
                    playBrawlUiPop(1.05);
                  }}
                  sx={{
                    pointerEvents: 'auto',
                    touchAction: 'none',
                    cursor: 'pointer',
                    px: 0.8,
                    py: 0.16,
                    borderRadius: 99,
                    bgcolor: skillDetailOpen ? 'rgba(56, 189, 248, 0.3)' : 'rgba(13, 24, 52, 0.88)',
                    border: `2px solid ${skillDetailOpen ? '#38BDF8' : 'rgba(148,163,184,0.65)'}`,
                    boxShadow: `0 2px 0 ${BRAWL_INK}`,
                    fontSize: '0.58rem',
                    fontWeight: 900,
                    color: '#E0F2FE',
                  }}
                >
                  {skillDetailOpen ? (isEn ? 'Slim' : '精简') : isEn ? 'ⓘ Info' : 'ⓘ 详情'}
                </Box>
                <Box
                  role="button"
                  tabIndex={0}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    handleRerollSkills();
                  }}
                  sx={{
                    pointerEvents: 'auto',
                    touchAction: 'none',
                    cursor: progress.gold >= hud.rerollCost ? 'pointer' : 'not-allowed',
                    opacity: progress.gold >= hud.rerollCost ? 1 : 0.45,
                    px: 0.8,
                    py: 0.16,
                    borderRadius: 99,
                    bgcolor: 'rgba(13, 24, 52, 0.88)',
                    border: `2px solid ${BRAWL_YELLOW}`,
                    boxShadow: `0 2px 0 ${BRAWL_INK}`,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.58rem',
                    fontWeight: 900,
                    color: '#FDE68A',
                  }}
                >
                  {isEn ? `↻ ${hud.rerollCost}G` : `重随 ${hud.rerollCost}G`}
                </Box>
              </>
            ) : null}
          </Stack>

          {!skillBarCollapsed ? (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: isPortrait ? 0.45 : 0.6,
                width: '100%',
                maxWidth: isPortrait ? 400 : 540,
                pointerEvents: 'none',
              }}
            >
              {levelChoices.map((sk, idx) => {
                const cur = hud.skills[sk.id] ?? 0;
                const nextLv = cur + 1;
                const isEvo = Boolean(sk.isEvolution);
                const evoHint = !isEvo ? getSkillEvolutionHint(sk.id, hud.skills) : null;
                const fullTip = `${isEn ? sk.nameEn : sk.nameZh} · ${isEn ? sk.descEn(nextLv) : sk.descZh(nextLv)}${
                  evoHint
                    ? ` (${isEn ? `Evo w/ ${evoHint.partner.nameEn}` : `进化搭配：+${evoHint.partner.nameZh} → ${evoHint.evo.nameZh}`})`
                    : ''
                }`;
                return (
                  <Tooltip key={sk.id} title={fullTip} placement="top" enterDelay={260}>
                    <Box
                      role="button"
                      tabIndex={0}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        chooseSkill(sk.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') chooseSkill(sk.id);
                      }}
                      sx={{
                        pointerEvents: 'auto',
                        touchAction: 'none',
                        p: isPortrait ? 0.55 : 0.72,
                        borderRadius: 1.35,
                        background: isEvo
                          ? 'linear-gradient(180deg, rgba(146, 64, 14, 0.94) 0%, rgba(69, 26, 3, 0.96) 100%)'
                          : evoHint?.hasPartner
                            ? 'linear-gradient(180deg, rgba(30, 58, 138, 0.92) 0%, rgba(23, 37, 84, 0.95) 100%)'
                            : 'rgba(13, 24, 52, 0.92)',
                        border: `2px solid ${isEvo || evoHint?.hasPartner ? BRAWL_YELLOW : sk.color}`,
                        boxShadow: `0 3px 0 ${BRAWL_INK}`,
                        cursor: 'pointer',
                        transition: 'transform 0.08s ease, filter 0.1s ease',
                        '&:hover': { filter: 'brightness(1.12)' },
                        '&:active': { transform: 'translateY(2px) scale(0.97)' },
                      }}
                    >
                      <Stack direction="row" spacing={0.35} sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.2 }}>
                        <Stack direction="row" spacing={0.35} sx={{ alignItems: 'center', minWidth: 0 }}>
                          <SkillSvgIcon id={sk.id} size={isPortrait ? 14 : 16} color={isEvo ? BRAWL_YELLOW : sk.color} />
                          <Typography noWrap sx={{ fontWeight: 900, fontSize: isPortrait ? '0.62rem' : '0.72rem', color: isEvo ? '#FEF08A' : '#FFFFFF', lineHeight: 1.15 }}>
                            {isEn ? sk.nameEn : sk.nameZh}
                          </Typography>
                        </Stack>
                        <Stack direction="row" spacing={0.28} sx={{ alignItems: 'center', flexShrink: 0 }}>
                          <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: isPortrait ? '0.52rem' : '0.56rem', fontWeight: 900, color: isEvo ? BRAWL_YELLOW : '#FDE68A' }}>
                            {isEvo ? '★EVO' : cur === 0 ? 'NEW' : `L${nextLv}`}
                          </Typography>
                          {!isEvo && hud.banishesLeft > 0 ? (
                            <Box
                              component="span"
                              role="button"
                              tabIndex={0}
                              title={isEn ? `Banish (${hud.banishesLeft} left)` : `本局禁用此技能（余 ${hud.banishesLeft} 次）`}
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                handleBanishSkill(sk.id);
                              }}
                              sx={{
                                width: 15,
                                height: 15,
                                borderRadius: '50%',
                                bgcolor: 'rgba(239, 68, 68, 0.28)',
                                border: '1px solid rgba(248, 113, 113, 0.75)',
                                color: '#FCA5A5',
                                fontSize: '0.56rem',
                                fontWeight: 900,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                lineHeight: 1,
                              }}
                            >
                              ×
                            </Box>
                          ) : null}
                        </Stack>
                      </Stack>
                      {skillDetailOpen ? (
                        <Stack spacing={0.22} sx={{ mt: 0.1 }}>
                          <Typography sx={{ fontSize: isPortrait ? '0.55rem' : '0.6rem', color: '#E2E8F0', lineHeight: 1.26 }}>
                            {isEn ? sk.descEn(nextLv) : sk.descZh(nextLv)}
                          </Typography>
                          {evoHint ? (
                            <Typography sx={{ fontSize: '0.54rem', fontWeight: 900, color: evoHint.hasPartner ? '#FEF08A' : '#94A3B8', lineHeight: 1.2 }}>
                              {evoHint.hasPartner
                                ? isEn
                                  ? `★ EVO: +${evoHint.partner.nameEn} → ${evoHint.evo.nameEn}`
                                  : `★ 超武：+${evoHint.partner.nameZh} → ${evoHint.evo.nameZh}`
                                : isEn
                                  ? `Pairs: +${evoHint.partner.nameEn}`
                                  : `搭配：+${evoHint.partner.nameZh}`}
                            </Typography>
                          ) : null}
                        </Stack>
                      ) : (
                        <Stack direction="row" spacing={0.3} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                          <Typography noWrap sx={{ fontSize: isPortrait ? '0.56rem' : '0.62rem', color: evoHint?.hasPartner ? '#FEF08A' : '#CBD5E1', fontWeight: evoHint?.hasPartner ? 800 : 600, flex: 1, minWidth: 0 }}>
                            {evoHint?.hasPartner
                              ? isEn ? `★ ${getSkillShortSummary(sk.id, nextLv, isEn)}` : `★进化·${getSkillShortSummary(sk.id, nextLv, isEn)}`
                              : getSkillShortSummary(sk.id, nextLv, isEn)}
                          </Typography>
                          {!isPortrait ? (
                            <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.54rem', color: '#94A3B8', flexShrink: 0 }}>
                              [{idx + 1}]
                            </Typography>
                          ) : null}
                        </Stack>
                      )}
                    </Box>
                  </Tooltip>
                );
              })}
            </Box>
          ) : null}
        </Box>
      ) : null}

      {/* =====================================================================
          PAUSE MODAL
      ===================================================================== */}
      {phase === 'paused' && !settingsOpen ? (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 24,
            pointerEvents: 'auto',
            bgcolor: 'rgba(10, 12, 16, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2,
          }}
        >
          <Box
            sx={{
              width: '100%',
              maxWidth: 336,
              p: 2.6,
              borderRadius: 2.25,
              background: BRAWL_PANEL_BG,
              border: `3px solid ${BRAWL_INK}`,
              boxShadow: `inset 0 3px 0 rgba(255,255,255,0.24), 0 8px 0 ${BRAWL_INK}, 0 14px 36px rgba(0,0,0,0.7)`,
              textAlign: 'center',
            }}
          >
            <Typography sx={{ fontWeight: 900, fontSize: '1.25rem', color: BRAWL_YELLOW, textShadow: BRAWL_TEXT_OUTLINE, mb: 0.4 }}>
              {isEn ? 'PAUSED' : '游戏暂停'}
            </Typography>
            <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', fontWeight: 800, color: '#BAE6FD', mb: 2 }}>
              {formatTimer(hud.elapsedSec)} · {hud.gameMode === 'stage' ? `第 ${hud.stageCode} 关` : isEn ? `W${hud.wave}` : `第 ${hud.wave} 波`} · {hud.kills} {isEn ? 'Kills' : '杀'}
            </Typography>

            <Stack spacing={1}>
              <Button
                onClick={() => {
                  engineRef.current?.setPaused(false);
                  setPhase('playing');
                  playBrawlUiPop(1.1);
                }}
                sx={{ ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK), height: 42, fontSize: '0.88rem' }}
              >
                {isEn ? 'Resume' : '继续战斗'}
              </Button>
              <Button
                onClick={openSettings}
                sx={{ ...brawlBtnSx('#38BDF8', '#0284C7', '#075985', '#FFFFFF'), height: 38, fontSize: '0.82rem' }}
              >
                {isEn ? 'Settings' : '画面与音效'}
              </Button>
              {!hud.isCoop ? (
                <Button
                  onClick={() => launchCombat({ difficulty, gameMode, contracts: selectedContracts })}
                  sx={{ ...brawlBtnSx('#A855F7', '#7C3AED', '#4C1D95', '#FFFFFF'), height: 38, fontSize: '0.82rem' }}
                >
                  {isEn ? 'Restart' : '重新开始'}
                </Button>
              ) : null}
              <Button
                onClick={() => {
                  setSettingsOpen(false);
                  engineRef.current?.selfDestruct();
                }}
                sx={{ ...brawlBtnSx('#F97316', '#C2410C', '#7C2D12', '#FFFFFF'), height: 38, fontSize: '0.82rem' }}
              >
                ☠ {isEn ? 'Suicide & Settle' : '自杀并立即结算'}
              </Button>
              <Button
                onClick={() => returnToBase(true)}
                sx={{ ...brawlBtnSx('#FB7185', '#E11D48', BRAWL_MAGENTA_LIP, '#FFFFFF'), height: 38, fontSize: '0.82rem' }}
              >
                {hud.isCoop ? (isEn ? 'Leave Match' : '退出联机对局') : isEn ? 'Save & Exit' : '保存并返回'}
              </Button>
            </Stack>
          </Box>
        </Box>
      ) : null}

      {/* =====================================================================
          GAME OVER DEBRIEF MODAL (WITH CO-OP SQUAD SCOREBOARD)
      ===================================================================== */}
      {phase === 'gameover' && runSummary ? (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 25,
            pointerEvents: 'auto',
            bgcolor: 'rgba(10, 12, 16, 0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2,
          }}
        >
          <Box
            sx={{
              position: 'relative',
              width: '100%',
              maxWidth: 420,
              maxHeight: '90%',
              overflowY: 'auto',
              p: 2.5,
              borderRadius: 2.5,
              background: BRAWL_PANEL_BG,
              border: `3px solid ${runSummary.victory ? BRAWL_YELLOW : BRAWL_INK}`,
              boxShadow: runSummary.victory
                ? `inset 0 3px 0 rgba(255,255,255,0.3), 0 8px 0 ${BRAWL_INK}, 0 0 42px rgba(255, 208, 40, 0.55)`
                : `inset 0 3px 0 rgba(255,255,255,0.22), 0 8px 0 ${BRAWL_INK}, 0 14px 36px rgba(0,0,0,0.72)`,
              textAlign: 'center',
              animation: 'brawlSummaryPop 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
              '@keyframes brawlSummaryPop': {
                '0%': { opacity: 0, transform: 'scale(0.8) translateY(20px)' },
                '100%': { opacity: 1, transform: 'scale(1) translateY(0)' },
              },
            }}
          >
            <Box
              sx={{
                display: 'inline-block',
                px: 2.4,
                py: 0.5,
                mb: 0.75,
                borderRadius: 1.5,
                transform: 'skewX(-10deg)',
                background: runSummary.victory
                  ? 'linear-gradient(180deg, #FFE14D 0%, #F59E0B 100%)'
                  : 'linear-gradient(180deg, #FB7185 0%, #DC2626 100%)',
                border: `2.5px solid ${BRAWL_INK}`,
                boxShadow: `0 4px 0 ${BRAWL_INK}`,
              }}
            >
              <Typography
                sx={{
                  transform: 'skewX(10deg)',
                  fontWeight: 900,
                  fontSize: '1.28rem',
                  color: '#FFFFFF',
                  textShadow: BRAWL_TEXT_OUTLINE,
                }}
              >
                {runSummary.victory
                  ? isEn
                    ? '★ VICTORY! ★'
                    : runSummary.gameMode === 'boss_rush'
                      ? '⚡ Boss 车轮战 · 通关！'
                      : runSummary.gameMode === 'daily'
                        ? '📅 每日挑战 · 通关！'
                        : runSummary.gameMode === 'defense'
                          ? '🛡 据点守卫 · 撤离成功！'
                          : '★ 闯关制霸 · 胜利！★'
                  : isEn
                    ? 'DEFEAT'
                    : runSummary.gameMode === 'training'
                      ? '靶场试炼结束'
                      : '战斗结束'}
              </Typography>
            </Box>
            <Typography sx={{ fontSize: '0.74rem', color: '#9CA3AF', mb: 1.75 }}>
              {isEn ? DIFFICULTY_MAP[runSummary.difficulty].nameEn : DIFFICULTY_MAP[runSummary.difficulty].nameZh}
              {runSummary.gameMode === 'stage'
                ? ` · ${runSummary.victory ? '3-3 通关' : `推进至第 ${runSummary.stageCleared}/${TOTAL_STAGE_FLOORS} 关`}`
                : runSummary.gameMode === 'boss_rush'
                  ? ` · ${runSummary.victory ? `4 轮速通 ${formatTimer(runSummary.bossRushClearSec ?? runSummary.elapsedSec)}` : 'Boss 车轮战'}`
                  : runSummary.gameMode === 'daily'
                    ? ` · ${todayDailySpec.titleZh}${runSummary.dailyChallenge ? ` (${runSummary.dailyChallenge.score}分)` : ''}`
                    : runSummary.gameMode === 'training'
                      ? ' · 自由靶场 (不计入战绩)'
                      : ''}
              {runSummary.isCoop ? (isEn ? ' · Co-op' : ' · 联机') : ''}
              {runSummary.contracts.length > 0 ? ` · ${runSummary.contracts.length}契约` : ''}
              {runSummary.isNewBest ? (isEn ? ' · NEW BEST' : ' · 新纪录') : ''}
            </Typography>

            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 0.85, mb: 1.5 }}>
              {[
                { label: isEn ? 'Time' : '存活', val: formatTimer(runSummary.elapsedSec), col: '#F3F4F6' },
                { label: isEn ? 'Kills' : '击杀', val: `${Math.round(runSummary.kills * summaryAnimPct)}`, col: '#F3F4F6' },
                {
                  label: runSummary.gameMode === 'stage' ? (isEn ? 'Stage' : '关卡') : isEn ? 'Wave' : '波次',
                  val:
                    runSummary.gameMode === 'stage'
                      ? runSummary.victory
                        ? '3-3 ★'
                        : `${formatStageCode(stageIndexToCoord(Math.max(1, runSummary.stageCleared)).chapter, stageIndexToCoord(Math.max(1, runSummary.stageCleared)).floor)}`
                      : `W${runSummary.wave}`,
                  col: runSummary.victory ? '#FACC15' : '#D1D5DB',
                },
                {
                  label: isEn ? 'Gold' : '金币',
                  val: `+${Math.round((runSummary.goldEarned + runSummary.bonusGold) * summaryAnimPct)}G`,
                  col: ACCENT,
                },
              ].map((s) => (
                <Box key={s.label} sx={{ p: 1, borderRadius: 1, bgcolor: SURFACE_BG, border: BORDER_SUBTLE }}>
                  <Typography sx={{ fontSize: '0.68rem', color: '#9CA3AF' }}>{s.label}</Typography>
                  <Typography sx={{ fontFamily: 'var(--font-mono)', fontWeight: 900, fontSize: '1rem', color: s.col }}>
                    {s.val}
                  </Typography>
                </Box>
              ))}
            </Box>

            {/* Post-Run DPS Damage Breakdown, Stage Stars, Combo & Perfect Dodge Telemetry! */}
            <DebriefDpsPanel
              isEn={isEn}
              breakdown={runSummary.damageBreakdown}
              perfectDodges={runSummary.perfectDodges}
              bestCombo={runSummary.bestCombo}
              stageStarsEarned={runSummary.stageStarsEarned}
            />

            {runSummary.isCoop && runSummary.squad.length > 1 ? (
              <Stack spacing={0.5} sx={{ mb: 1.5, textAlign: 'left' }}>
                {[...runSummary.squad]
                  .sort((a, b) => b.kills - a.kills)
                  .map((m, idx) => (
                    <Stack
                      key={m.id}
                      direction="row"
                      sx={{
                        px: 1.1,
                        py: 0.6,
                        borderRadius: 0.75,
                        bgcolor: SURFACE_BG,
                        border: idx === 0 ? `1.5px solid ${BRAWL_YELLOW}` : BORDER_SUBTLE,
                        justifyContent: 'space-between',
                        fontSize: '0.74rem',
                      }}
                    >
                      <span>
                        #{idx + 1} {m.name}{' '}
                        {idx === 0 ? (
                          <span style={{ color: '#FACC15', fontWeight: 900, fontSize: '0.66rem' }}>👑 击杀王</span>
                        ) : !m.downed ? (
                          <span style={{ color: '#4ADE80', fontWeight: 800, fontSize: '0.64rem' }}>🛡 铁血老兵</span>
                        ) : null}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', color: ACCENT }}>
                        Lv.{m.level} · {m.kills} 杀
                      </span>
                    </Stack>
                  ))}
              </Stack>
            ) : null}

            <Stack spacing={0.85}>
              {runSummary.gameMode !== 'training' ? (
                <Button
                  fullWidth
                  onClick={() => {
                    const srcLabels: Record<DamageSourceId, { zh: string; en: string; color: string }> = {
                      primary: { zh: '主武器', en: 'Primary', color: '#FACC15' },
                      ultimate: { zh: '超级技能', en: 'Ultimate', color: '#38BDF8' },
                      sawblade: { zh: '旋转锯刃', en: 'Sawblade', color: '#EC4899' },
                      drone: { zh: '攻击无人机', en: 'Drone', color: '#06B6D4' },
                      molotov: { zh: '燃烧瓶', en: 'Molotov', color: '#FB923C' },
                      tesla: { zh: '连锁闪电', en: 'Tesla Arc', color: '#A855F7' },
                      turret: { zh: '哨戒炮台', en: 'Turret', color: '#22D3EE' },
                      cryo: { zh: '液氮冰雷', en: 'Cryo', color: '#60A5FA' },
                      orbital: { zh: '轨道光束', en: 'Orbital', color: '#38BDF8' },
                      starpower: { zh: '星徽之力', en: 'Star Power', color: '#F472B6' },
                      barrel: { zh: '油桶/自爆连锁', en: 'Chain Blast', color: '#EF4444' },
                    };
                    const bd = (Object.entries(runSummary.damageBreakdown) as [DamageSourceId, number][])
                      .filter(([, v]) => v > 0)
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 5)
                      .map(([k, v]) => ({
                        label: isEn ? srcLabels[k].en : srcLabels[k].zh,
                        damage: v,
                        color: srcLabels[k].color,
                      }));
                    const modeLbl =
                      runSummary.gameMode === 'stage'
                        ? isEn ? 'Stage' : '闯关模式'
                        : runSummary.gameMode === 'boss_rush'
                          ? isEn ? 'Boss Rush' : 'Boss 车轮战'
                          : runSummary.gameMode === 'daily'
                            ? isEn ? 'Daily Challenge' : '每日挑战'
                            : isEn ? 'Endless' : '无尽生存';
                    const stageCoord = stageIndexToCoord(Math.max(1, runSummary.stageCleared));
                    downloadBattlePoster({
                      isEn,
                      victory: runSummary.victory,
                      playerName: effectiveName,
                      modeLabel: modeLbl,
                      difficultyLabel: isEn
                        ? DIFFICULTY_MAP[runSummary.difficulty].nameEn
                        : DIFFICULTY_MAP[runSummary.difficulty].nameZh,
                      weaponName: isEn
                        ? WEAPON_MAP[progress.selectedWeapon].nameEn
                        : WEAPON_MAP[progress.selectedWeapon].nameZh,
                      outfitName: isEn
                        ? OUTFIT_MAP[progress.selectedOutfit].nameEn
                        : OUTFIT_MAP[progress.selectedOutfit].nameZh,
                      timeSec: runSummary.elapsedSec,
                      kills: runSummary.kills,
                      wave: runSummary.wave,
                      goldEarned: runSummary.goldEarned + runSummary.bonusGold,
                      bestCombo: runSummary.bestCombo,
                      perfectDodges: runSummary.perfectDodges,
                      damageBreakdown: bd,
                      stageCode:
                        runSummary.gameMode === 'stage'
                          ? runSummary.victory
                            ? '3-3 ★'
                            : formatStageCode(stageCoord.chapter, stageCoord.floor)
                          : undefined,
                      dailyTitle: runSummary.gameMode === 'daily' ? (isEn ? todayDailySpec.titleEn : todayDailySpec.titleZh) : undefined,
                    });
                    playBrawlUiPop(1.2);
                  }}
                  sx={{ ...brawlBtnSx('#C084FC', '#7C3AED', '#4C1D95', '#FFFFFF'), height: 36, fontSize: '0.78rem' }}
                >
                  📸 {isEn ? 'Save Battle Poster (PNG)' : '保存战绩海报 (PNG)'}
                </Button>
              ) : null}
              <Stack direction="row" spacing={1.1}>
                {!runSummary.isCoop ? (
                  <Button
                    fullWidth
                    startIcon={<ReplayRoundedIcon fontSize="small" />}
                    onClick={() => launchCombat({ difficulty: runSummary.difficulty, gameMode: runSummary.gameMode, contracts: runSummary.contracts })}
                    sx={{ ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK), height: 42, fontSize: '0.86rem' }}
                  >
                    {isEn ? 'PLAY AGAIN' : '再来一局'}
                  </Button>
                ) : null}
                <Button
                  fullWidth
                  onClick={() => returnToBase(false)}
                  sx={{ ...brawlBtnSx('#38BDF8', '#0284C7', '#075985', '#FFFFFF'), height: 42, fontSize: '0.86rem' }}
                >
                  {isEn ? 'LOBBY' : '返回大厅'}
                </Button>
              </Stack>
            </Stack>
          </Box>
        </Box>
      ) : null}

      {/* =====================================================================
          BRAWL STARS CELEBRATION BURST & STARR-DROP GACHA REVEAL OVERLAYS
      ===================================================================== */}
      <BrawlCelebrationOverlay event={celebration} />
      <BrawlGachaRevealModal
        state={gachaReveal}
        isEn={isEn}
        gold={progress.gold}
        onClose={() => setGachaReveal(null)}
        onRedraw={(count) => handleDrawChips(count)}
      />

      {/* =====================================================================
          AI AUTOPILOT BLACK MARKET CONSENT DIALOG (ASK BEFORE ENABLING!)
      ===================================================================== */}
      {autoBattleConfirmOpen && canAutoBattle ? (
        <Box
          onPointerDown={(e) => e.stopPropagation()}
          onClick={cancelAutoBattleConfirm}
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 34,
            pointerEvents: 'auto',
            bgcolor: 'rgba(6, 10, 22, 0.72)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2,
          }}
        >
          <Box
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            sx={{
              width: '100%',
              maxWidth: 380,
              p: 2.35,
              borderRadius: 2.25,
              background: BRAWL_PANEL_BG,
              border: `3px solid ${BRAWL_YELLOW}`,
              boxShadow: `inset 0 3px 0 rgba(255,255,255,0.24), 0 8px 0 ${BRAWL_INK}, 0 16px 38px rgba(0,0,0,0.75)`,
              textAlign: 'center',
            }}
          >
            <Typography sx={{ fontWeight: 900, fontSize: '1.12rem', color: '#38BDF8', textShadow: BRAWL_TEXT_OUTLINE, mb: 0.75 }}>
              🤖 {isEn ? 'ENABLE AI AUTOPILOT' : '开启 AI 全自动打怪托管'}
            </Typography>
            <Typography sx={{ fontSize: '0.76rem', color: '#E2E8F0', lineHeight: 1.55, mb: 1.15 }}>
              {isEn
                ? 'AI will automatically kite enemies, dodge attacks, farm XP, draft upgrades & cast ultimates until defeat.'
                : '开启后 AI 将全程自动走位、刷经验、智能选技能、释放超技与极限闪避，直到阵亡。'}
            </Typography>
            <Box
              sx={{
                p: 1.1,
                mb: 1.65,
                borderRadius: 1.4,
                bgcolor: 'rgba(15, 23, 42, 0.72)',
                border: `1.5px solid rgba(250, 204, 21, 0.55)`,
                textAlign: 'left',
              }}
            >
              <Typography sx={{ fontSize: '0.74rem', fontWeight: 900, color: BRAWL_YELLOW, mb: 0.35 }}>
                💰 {isEn ? `Allow Auto Field Black Market? (${progress.gold}G)` : `是否授权 AI 自动购买战地黑市？（当前 ${progress.gold}G）`}
              </Typography>
              <Typography sx={{ fontSize: '0.68rem', color: '#CBD5E1', lineHeight: 1.45 }}>
                {isEn
                  ? 'If allowed, AI will spend your Gold on Combat Medkits, Aegis Shields, Revive Kits, Turret Drops & Ult Cells when needed.'
                  : '同意后，AI 会在残血、Boss 战或高压波次时自动消耗账号金币购买【急救包 / 神盾脉冲 / 复活针 / 空降炮阵 / 核能电池】；不同意则绝不消耗任何黑市金币。'}
              </Typography>
            </Box>

            <Stack spacing={0.9}>
              <Button
                fullWidth
                onClick={() => confirmEnableAutoBattle(true)}
                sx={{ ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK), height: 40, fontSize: '0.82rem' }}
              >
                ✅ {isEn ? 'Allow Auto-Shop & Start AI' : '同意买黑市并开启托管'}
              </Button>
              <Button
                fullWidth
                onClick={() => confirmEnableAutoBattle(false)}
                sx={{ ...brawlBtnSx('#38BDF8', '#0284C7', '#075985', '#FFFFFF'), height: 38, fontSize: '0.8rem' }}
              >
                🛡 {isEn ? 'No Black Market · Start AI Only' : '不同意买黑市 · 仅开启托管'}
              </Button>
              <Button
                fullWidth
                onClick={cancelAutoBattleConfirm}
                sx={{ ...brawlBtnSx('#475569', '#334155', '#0F172A', '#E2E8F0'), height: 34, fontSize: '0.76rem' }}
              >
                {isEn ? 'Cancel' : '取消'}
              </Button>
            </Stack>
          </Box>
        </Box>
      ) : null}

      {/* =====================================================================
          UNIFIED BRAWL MENU, PAUSE, AUDIO & GRAPHICS SETTINGS MODAL (LOBBY & COMBAT)
      ===================================================================== */}
      {settingsOpen ? (
        <Box
          onClick={closeSettings}
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 30,
            pointerEvents: 'auto',
            bgcolor: 'rgba(6, 10, 22, 0.64)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2,
          }}
        >
          <Box
            onClick={(e) => e.stopPropagation()}
            sx={{
              width: '100%',
              maxWidth: 460,
              maxHeight: '88%',
              overflowY: 'auto',
              p: 2.25,
              borderRadius: 2.25,
              background: BRAWL_PANEL_BG,
              border: `3px solid ${BRAWL_INK}`,
              boxShadow: `inset 0 3px 0 rgba(255,255,255,0.22), 0 8px 0 ${BRAWL_INK}, 0 16px 38px rgba(0,0,0,0.7)`,
            }}
          >
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
              <Typography sx={{ fontWeight: 900, fontSize: '1rem', color: BRAWL_YELLOW, textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                {phase === 'playing' || phase === 'paused'
                  ? isEn ? 'GAME MENU & SETTINGS' : '暂停菜单与设置'
                  : isEn ? 'AUDIO & GRAPHICS SETTINGS' : '音效与画面设置'}
              </Typography>
              <IconButton size="small" onClick={closeSettings} sx={{ color: '#CBD5E1' }}>
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </Stack>

            <Stack spacing={1.4}>
              {/* Combat Pause / Resume / Restart / Exit Quick Controls */}
              {phase === 'playing' || phase === 'paused' ? (
                <Box
                  sx={{
                    p: 1.15,
                    borderRadius: 1.5,
                    bgcolor: 'rgba(11, 18, 33, 0.55)',
                    border: `2px solid ${BRAWL_INK}`,
                  }}
                >
                  <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 800, color: '#BAE6FD', mb: 0.85, textAlign: 'center' }}>
                    {formatTimer(hud.elapsedSec)} · {hud.gameMode === 'stage' ? `第 ${hud.stageCode} 关` : `第 ${hud.wave} 波`} · {hud.kills} 杀
                    {hud.isCoop ? ' · 联机中不暂停战局' : ' · 已暂停'}
                  </Typography>
                  <Stack spacing={0.75}>
                    <Button
                      fullWidth
                      onClick={() => {
                        closeSettings();
                        if (phase === 'paused') {
                          engineRef.current?.setPaused(false);
                          setPhase('playing');
                        }
                      }}
                      sx={{ ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK), height: 38, fontSize: '0.84rem' }}
                    >
                      {isEn ? 'Resume Battle' : '继续战斗'}
                    </Button>
                    <Stack direction="row" spacing={0.75}>
                      {!hud.isCoop ? (
                        <Button
                          fullWidth
                          onClick={() => launchCombat({ difficulty, gameMode, contracts: selectedContracts })}
                          sx={{ ...brawlBtnSx('#A855F7', '#7C3AED', '#4C1D95', '#FFFFFF'), height: 34, fontSize: '0.76rem' }}
                        >
                          {isEn ? 'Restart' : '重新开始'}
                        </Button>
                      ) : null}
                      <Button
                        fullWidth
                        onClick={() => {
                          setSettingsOpen(false);
                          engineRef.current?.selfDestruct();
                        }}
                        sx={{ ...brawlBtnSx('#F97316', '#C2410C', '#7C2D12', '#FFFFFF'), height: 34, fontSize: '0.74rem' }}
                      >
                        ☠ {isEn ? 'Suicide' : '自杀结算'}
                      </Button>
                      <Button
                        fullWidth
                        onClick={() => returnToBase(true)}
                        sx={{ ...brawlBtnSx('#FB7185', '#E11D48', BRAWL_MAGENTA_LIP, '#FFFFFF'), height: 34, fontSize: '0.74rem' }}
                      >
                        {hud.isCoop ? (isEn ? 'Leave Co-op' : '退出联机') : isEn ? 'Save & Lobby' : '保存并返回大厅'}
                      </Button>
                    </Stack>
                  </Stack>
                </Box>
              ) : null}

              {/* Unified Quick Audio Toggles (BGM + SFX) */}
              <Stack direction="row" spacing={0.8}>
                <Button
                  fullWidth
                  startIcon={settings.bgmEnabled ? <MusicNoteRoundedIcon fontSize="small" /> : <MusicOffRoundedIcon fontSize="small" />}
                  onClick={() => updateSettings({ ...settings, bgmEnabled: !settings.bgmEnabled })}
                  sx={{
                    ...(settings.bgmEnabled
                      ? brawlBtnSx('#38BDF8', '#0284C7', '#075985', '#FFFFFF')
                      : brawlBtnSx('#475569', '#334155', '#0F172A', '#CBD5E1')),
                    height: 36,
                    fontSize: '0.74rem',
                  }}
                >
                  {isEn ? (settings.bgmEnabled ? 'BGM ON' : 'BGM OFF') : settings.bgmEnabled ? '音乐：开' : '音乐：关'}
                </Button>
                <Button
                  fullWidth
                  startIcon={soundEnabled ? <VolumeUpRoundedIcon fontSize="small" /> : <VolumeOffRoundedIcon fontSize="small" />}
                  onClick={() => {
                    setSoundEnabled(!soundEnabled);
                    playBrawlUiPop(1.05);
                  }}
                  sx={{
                    ...(soundEnabled
                      ? brawlBtnSx('#4ADE80', '#16A34A', BRAWL_GREEN_LIP, '#FFFFFF')
                      : brawlBtnSx('#475569', '#334155', '#0F172A', '#CBD5E1')),
                    height: 36,
                    fontSize: '0.74rem',
                  }}
                >
                  {isEn ? (soundEnabled ? 'SFX ON' : 'SFX OFF') : soundEnabled ? '音效：开' : '音效：关'}
                </Button>
              </Stack>
              {/* Quality Preset */}
              <Box>
                <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF', mb: 0.6 }}>
                  {isEn ? 'Quality' : '画质预设'}
                </Typography>
                <Stack direction="row" spacing={0.6}>
                  {(
                    [
                      { id: 'low' as QualityPreset, zh: '流畅', en: 'Low' },
                      { id: 'medium' as QualityPreset, zh: '均衡', en: 'Med' },
                      { id: 'high' as QualityPreset, zh: '高画质', en: 'High' },
                      { id: 'ultra' as QualityPreset, zh: '极致', en: 'Ultra' },
                    ] as const
                  ).map((opt) => {
                    const active = settings.preset === opt.id;
                    return (
                      <Button
                        key={opt.id}
                        size="small"
                        onClick={() => updateSettings(presetToSettings(opt.id, settings))}
                        sx={{
                          flex: 1,
                          height: 32,
                          borderRadius: 0.75,
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          color: active ? ACCENT_DARK : '#D1D5DB',
                          bgcolor: active ? ACCENT : SURFACE_BG,
                        }}
                      >
                        {isEn ? opt.en : opt.zh}
                      </Button>
                    );
                  })}
                </Stack>
              </Box>

              {/* Lighting Mood */}
              <Box>
                <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF', mb: 0.6 }}>
                  {isEn ? 'Lighting' : '场景光影'}
                </Typography>
                <Stack direction="row" spacing={0.6}>
                  {(
                    [
                      { id: 'night' as LightingMood, zh: '暗夜', en: 'Night' },
                      { id: 'dusk' as LightingMood, zh: '黄昏', en: 'Dusk' },
                      { id: 'day' as LightingMood, zh: '白昼', en: 'Day' },
                    ] as const
                  ).map((opt) => {
                    const active = settings.lightingMood === opt.id;
                    return (
                      <Button
                        key={opt.id}
                        size="small"
                        onClick={() => updateSettings({ ...settings, lightingMood: opt.id })}
                        sx={{
                          flex: 1,
                          height: 32,
                          borderRadius: 0.75,
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          color: active ? ACCENT_DARK : '#D1D5DB',
                          bgcolor: active ? ACCENT : SURFACE_BG,
                        }}
                      >
                        {isEn ? opt.en : opt.zh}
                      </Button>
                    );
                  })}
                </Stack>
              </Box>

              {/* Shadows & Render Scale */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                <Box>
                  <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF', mb: 0.6 }}>
                    {isEn ? 'Shadows' : '阴影'}
                  </Typography>
                  <Stack direction="row" spacing={0.5}>
                    {(
                      [
                        { id: 'off' as ShadowQuality, zh: '关', en: 'Off' },
                        { id: 'medium' as ShadowQuality, zh: '1K', en: '1K' },
                        { id: 'high' as ShadowQuality, zh: '2K', en: '2K' },
                      ] as const
                    ).map((opt) => {
                      const active = settings.shadows === opt.id;
                      return (
                        <Button
                          key={opt.id}
                          size="small"
                          onClick={() => updateSettings({ ...settings, shadows: opt.id })}
                          sx={{
                            flex: 1,
                            minWidth: 0,
                            height: 30,
                            borderRadius: 0.75,
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            color: active ? ACCENT_DARK : '#D1D5DB',
                            bgcolor: active ? ACCENT : SURFACE_BG,
                          }}
                        >
                          {isEn ? opt.en : opt.zh}
                        </Button>
                      );
                    })}
                  </Stack>
                </Box>

                <Box>
                  <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF', mb: 0.6 }}>
                    {isEn ? 'Scale' : '渲染倍率'}
                  </Typography>
                  <Stack direction="row" spacing={0.5}>
                    {[0.85, 1, 1.5, 2].map((sc) => {
                      const active = Math.abs(settings.renderScale - sc) < 0.05;
                      return (
                        <Button
                          key={sc}
                          size="small"
                          onClick={() => updateSettings({ ...settings, renderScale: sc })}
                          sx={{
                            flex: 1,
                            minWidth: 0,
                            height: 30,
                            borderRadius: 0.75,
                            fontSize: '0.68rem',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 700,
                            color: active ? ACCENT_DARK : '#D1D5DB',
                            bgcolor: active ? ACCENT : SURFACE_BG,
                          }}
                        >
                          {sc}x
                        </Button>
                      );
                    })}
                  </Stack>
                </Box>
              </Box>

              {/* VFX Density */}
              <Box>
                <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF', mb: 0.6 }}>
                  {isEn ? 'VFX Density' : '特效密度'}
                </Typography>
                <Stack direction="row" spacing={0.6}>
                  {(
                    [
                      { id: 'low' as VfxDensity, zh: '低', en: 'Low' },
                      { id: 'medium' as VfxDensity, zh: '中', en: 'Med' },
                      { id: 'high' as VfxDensity, zh: '高', en: 'High' },
                    ] as const
                  ).map((opt) => {
                    const active = settings.vfxDensity === opt.id;
                    return (
                      <Button
                        key={opt.id}
                        size="small"
                        onClick={() => updateSettings({ ...settings, vfxDensity: opt.id })}
                        sx={{
                          flex: 1,
                          height: 30,
                          borderRadius: 0.75,
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          color: active ? ACCENT_DARK : '#D1D5DB',
                          bgcolor: active ? ACCENT : SURFACE_BG,
                        }}
                      >
                        {isEn ? opt.en : opt.zh}
                      </Button>
                    );
                  })}
                </Stack>
              </Box>

              {/* Compact Toggles */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: 1,
                  p: 1.1,
                  borderRadius: 1,
                  bgcolor: SURFACE_BG,
                }}
              >
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#E5E7EB' }}>{isEn ? 'BGM' : '背景音乐'}</Typography>
                  <Switch
                    size="small"
                    checked={settings.bgmEnabled}
                    onChange={(_e, c) => updateSettings({ ...settings, bgmEnabled: c })}
                  />
                </Stack>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#E5E7EB' }}>{isEn ? 'SFX' : '战斗音效'}</Typography>
                  <Switch size="small" checked={soundEnabled} onChange={(_e, c) => setSoundEnabled(c)} />
                </Stack>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#E5E7EB' }}>{isEn ? 'Explosion Shake' : '爆炸震动'}</Typography>
                  <Switch
                    size="small"
                    checked={settings.screenShake}
                    onChange={(_e, c) => updateSettings({ ...settings, screenShake: c })}
                  />
                </Stack>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#E5E7EB' }}>{isEn ? 'DMG Numbers' : '伤害飘字'}</Typography>
                  <Switch
                    size="small"
                    checked={settings.damageNumbers}
                    onChange={(_e, c) => updateSettings({ ...settings, damageNumbers: c })}
                  />
                </Stack>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#E5E7EB' }}>{isEn ? 'Hit Indicator' : '受击提示'}</Typography>
                  <Switch
                    size="small"
                    checked={settings.hitIndicator}
                    onChange={(_e, c) => updateSettings({ ...settings, hitIndicator: c })}
                  />
                </Stack>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#E5E7EB' }}>{isEn ? 'Auto-Evade' : '自动避怪'}</Typography>
                  <Switch
                    size="small"
                    checked={settings.autoAvoid}
                    onChange={(_e, c) => updateSettings({ ...settings, autoAvoid: c })}
                  />
                </Stack>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#E5E7EB' }}>{isEn ? 'Status Vignette' : '状态暗角'}</Typography>
                  <Switch
                    size="small"
                    checked={settings.statusVignette}
                    onChange={(_e, c) => updateSettings({ ...settings, statusVignette: c })}
                  />
                </Stack>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#E5E7EB' }}>{isEn ? 'Auto Ultimate' : '自动大招'}</Typography>
                  <Switch
                    size="small"
                    checked={settings.autoUlt}
                    onChange={(_e, c) => updateSettings({ ...settings, autoUlt: c })}
                  />
                </Stack>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#E5E7EB' }}>{isEn ? 'Radar Minimap' : '战术地图'}</Typography>
                  <Switch
                    size="small"
                    checked={settings.showMinimap}
                    onChange={(_e, c) => updateSettings({ ...settings, showMinimap: c })}
                  />
                </Stack>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#E5E7EB' }}>{isEn ? 'Haptics' : '触觉震动'}</Typography>
                  <Switch
                    size="small"
                    checked={settings.hapticsEnabled}
                    onChange={(_e, c) => updateSettings({ ...settings, hapticsEnabled: c })}
                  />
                </Stack>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#E5E7EB' }}>{isEn ? 'Aim Mode' : '瞄准策略'}</Typography>
                  <Button
                    size="small"
                    onClick={cycleAimPriority}
                    sx={{
                      minWidth: 62,
                      height: 24,
                      px: 0.8,
                      fontSize: '0.66rem',
                      fontWeight: 900,
                      color: ACCENT_DARK,
                      bgcolor: ACCENT,
                    }}
                  >
                    {settings.aimPriority === 'boss'
                      ? isEn ? 'Boss' : '锁首领'
                      : settings.aimPriority === 'manual'
                        ? isEn ? 'Manual' : '鼠标手动'
                        : isEn ? 'Nearest' : '自动最近'}
                  </Button>
                </Stack>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#E5E7EB' }}>{isEn ? 'Joystick' : '摇杆模式'}</Typography>
                  <Button
                    size="small"
                    onClick={() =>
                      updateSettings({
                        ...settings,
                        joystickMode: settings.joystickMode === 'fixed' ? 'dynamic' : 'fixed',
                      })
                    }
                    sx={{
                      minWidth: 62,
                      height: 24,
                      px: 0.8,
                      fontSize: '0.66rem',
                      fontWeight: 900,
                      color: '#FFFFFF',
                      bgcolor: settings.joystickMode === 'fixed' ? '#0284C7' : '#334155',
                    }}
                  >
                    {settings.joystickMode === 'fixed'
                      ? isEn ? 'Fixed' : '固定左下'
                      : isEn ? 'Dynamic' : '动态跟随'}
                  </Button>
                </Stack>
              </Box>

              {/* PC Custom Keybinds & Mobile Button Scale/Opacity */}
              <Box
                sx={{
                  p: 1.1,
                  borderRadius: 1,
                  bgcolor: SURFACE_BG,
                }}
              >
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.7 }}>
                  <Typography sx={{ fontSize: '0.72rem', fontWeight: 900, color: '#BAE6FD' }}>
                    {isEn ? 'PC Keybinds (Click to Rebind)' : 'PC 快捷键自定义（点击后按键绑定）'}
                  </Typography>
                  <Button
                    size="small"
                    onClick={() => updateSettings({ ...settings, keybinds: { ...DEFAULT_KEYBINDS } })}
                    sx={{ minWidth: 0, px: 0.7, height: 22, fontSize: '0.6rem', color: '#94A3B8' }}
                  >
                    {isEn ? 'Reset' : '恢复默认'}
                  </Button>
                </Stack>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 0.65, mb: 1.0 }}>
                  {(
                    [
                      { k: 'dash' as const, zh: '冲刺闪避', en: 'Dash' },
                      { k: 'ult' as const, zh: '释放大招', en: 'Ultimate' },
                      { k: 'swap' as const, zh: '双枪热切', en: 'Swap Gun' },
                      { k: 'shop' as const, zh: '战地黑市', en: 'Field Shop' },
                    ] as const
                  ).map((item) => {
                    const listening = rebindingKey === item.k;
                    return (
                      <Stack key={item.k} direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography sx={{ fontSize: '0.68rem', color: '#E5E7EB' }}>{isEn ? item.en : item.zh}</Typography>
                        <Button
                          size="small"
                          onClick={() => setRebindingKey(listening ? null : item.k)}
                          sx={{
                            minWidth: 58,
                            height: 24,
                            px: 0.65,
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.64rem',
                            fontWeight: 900,
                            color: listening ? BRAWL_INK : '#FFFFFF',
                            bgcolor: listening ? BRAWL_YELLOW : '#1E293B',
                            border: `1.5px solid ${listening ? '#FFFFFF' : BRAWL_INK}`,
                          }}
                        >
                          {listening ? '...' : formatKeybindLabel(settings.keybinds[item.k])}
                        </Button>
                      </Stack>
                    );
                  })}
                </Box>

                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                  <Box>
                    <Typography sx={{ fontSize: '0.66rem', color: '#9CA3AF', mb: 0.4 }}>
                      {isEn ? 'HUD Btn Scale' : '触控按钮缩放'}
                    </Typography>
                    <Stack direction="row" spacing={0.4}>
                      {[0.85, 1, 1.15, 1.3].map((sc) => (
                        <Button
                          key={sc}
                          size="small"
                          onClick={() => updateSettings({ ...settings, mobileBtnScale: sc })}
                          sx={{
                            flex: 1,
                            minWidth: 0,
                            height: 24,
                            fontSize: '0.62rem',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 800,
                            color: Math.abs(settings.mobileBtnScale - sc) < 0.04 ? ACCENT_DARK : '#CBD5E1',
                            bgcolor: Math.abs(settings.mobileBtnScale - sc) < 0.04 ? ACCENT : '#1E293B',
                          }}
                        >
                          {Math.round(sc * 100)}%
                        </Button>
                      ))}
                    </Stack>
                  </Box>
                  <Box>
                    <Typography sx={{ fontSize: '0.66rem', color: '#9CA3AF', mb: 0.4 }}>
                      {isEn ? 'HUD Btn Opacity' : '触控按钮透明度'}
                    </Typography>
                    <Stack direction="row" spacing={0.4}>
                      {[0.55, 0.75, 0.95, 1].map((op) => (
                        <Button
                          key={op}
                          size="small"
                          onClick={() => updateSettings({ ...settings, mobileBtnOpacity: op })}
                          sx={{
                            flex: 1,
                            minWidth: 0,
                            height: 24,
                            fontSize: '0.62rem',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 800,
                            color: Math.abs(settings.mobileBtnOpacity - op) < 0.04 ? ACCENT_DARK : '#CBD5E1',
                            bgcolor: Math.abs(settings.mobileBtnOpacity - op) < 0.04 ? ACCENT : '#1E293B',
                          }}
                        >
                          {Math.round(op * 100)}%
                        </Button>
                      ))}
                    </Stack>
                  </Box>
                </Box>
              </Box>

              <Stack direction="row" spacing={0.8}>
                <Button
                  fullWidth
                  onClick={() => {
                    closeSettings();
                    openChangelog();
                  }}
                  sx={{ ...brawlBtnSx('#F59E0B', '#D97706', '#78350F', '#FFFFFF'), height: 38, fontSize: '0.78rem' }}
                >
                  {isEn ? `📢 Patch ${latestAnnouncementVer}` : `📢 更新日志 ${latestAnnouncementVer}`}
                </Button>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={closeSettings}
                  sx={{ ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK), height: 38, fontSize: '0.82rem' }}
                >
                  {isEn ? 'Done' : '确定'}
                </Button>
              </Stack>
            </Stack>
          </Box>
        </Box>
      ) : null}
        </Box>
      </Box>

      {/* Unscaled Portal / 3D WebGL Modals (Changelog, Bestiary, Armory, Career & Heroes/Auras) */}
      <ChangelogModal
        open={changelogOpen}
        isEn={isEn}
        notes={announcements}
        loading={announcementsLoading}
        canManage={sessionUser?.roleCode === 'admin'}
        onClose={() => setChangelogOpen(false)}
        onRefresh={fetchAnnouncements}
      />
      <BestiaryModal
        open={bestiaryOpen}
        isEn={isEn}
        bestiaryKills={progress.bestiaryKills}
        bestiaryClaimedTier={progress.bestiaryClaimedTier}
        onClaimMastery={(kind, tier, rewardGold) => {
          const latest = useArcadeStore.getState().zombieProgress;
          const prevTier = latest.bestiaryClaimedTier?.[kind] ?? 0;
          if (tier <= prevTier) return;
          saveZombieProgress({
            ...latest,
            gold: latest.gold + rewardGold,
            bestiaryClaimedTier: {
              ...(latest.bestiaryClaimedTier ?? {}),
              [kind]: tier,
            },
          });
          flashGoldDelta(rewardGold);
          playUpgradeFanfare(true);
          triggerCelebration(
            isEn ? `MASTERY T${tier} UNLOCKED!` : `猎手熟练度 T${tier} 达成！`,
            isEn ? `+${rewardGold}G & Permanent Hunter DMG` : `+${rewardGold}G & 激活永久克制增伤`,
            '#FACC15',
            true,
          );
        }}
        onClose={() => setBestiaryOpen(false)}
      />
      <ArmoryModal
        open={activePanel === 'weapons'}
        isEn={isEn}
        progress={progress}
        onClose={() => setActivePanel(null)}
        onWeaponAction={handleWeaponAction}
        onWeaponUpgrade={handleWeaponUpgrade}
        onSetSecondaryWeapon={handleSetSecondaryWeapon}
        onSelectWeaponSkin={handleSelectWeaponSkin}
        onSavePreset={handleSaveLoadoutPreset}
        onApplyPreset={handleApplyLoadoutPreset}
      />
      <CareerModal
        open={careerOpen}
        isEn={isEn}
        progress={progress}
        onClaimPassLevel={handleClaimPassLevel}
        onEquipTitle={handleEquipTitle}
        onClose={() => setCareerOpen(false)}
      />
      <HeroesModal
        open={activePanel === 'outfits'}
        isEn={isEn}
        progress={progress}
        onClose={() => setActivePanel(null)}
        onOutfitAction={handleOutfitAction}
        onAuraAction={handleAuraAction}
        onStarPowerAction={handleStarPowerAction}
      />
    </Box>
  );
}
