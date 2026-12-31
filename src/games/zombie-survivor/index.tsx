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
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import MusicNoteRoundedIcon from '@mui/icons-material/MusicNoteRounded';
import MusicOffRoundedIcon from '@mui/icons-material/MusicOffRounded';
import PauseRoundedIcon from '@mui/icons-material/PauseRounded';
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

import { api } from '../../api/client';
import { useSession } from '../../hooks/usePermission';
import { useI18n } from '../../i18n';
import { useArcadeStore } from '../../store/arcade';
import { playArcadeSound } from '../../utils/arcadeAudio';
import {
  ArcadeRoomClient,
  type ArcadeServerMessage,
  type RoomPlayer,
  type RoomState,
} from '../../utils/arcadeRoom';
import { saveGuestMatch, shouldSubmitCloudMatch } from '../../utils/guestMatches';
import {
  DIFFICULTIES,
  DIFFICULTY_MAP,
  META_UPGRADES,
  OUTFITS,
  OUTFIT_MAP,
  RUN_SKILL_MAP,
  WEAPONS,
  WEAPON_MAP,
  loadZombieCheckpoint,
  loadZombieDifficulty,
  loadZombieSettings,
  presetToSettings,
  saveZombieCheckpoint,
  saveZombieDifficulty,
  saveZombieSettings,
  type DifficultyId,
  type LightingMood,
  type MetaUpgradeId,
  type OutfitId,
  type QualityPreset,
  type RunSkillId,
  type RunSkillSpec,
  type ShadowQuality,
  type VfxDensity,
  type WeaponId,
  type ZombieGraphicsSettings,
  type ZombieRunCheckpoint,
} from './data/config';
import { stopZombieBgm, syncZombieBgm, unlockZombieBgm } from './engine/AudioSynth';
import {
  ZombieGameEngine3D,
  type CoopConfig,
  type CoopLobbyPeer,
  type CoopNetPacket,
  type CoopSquadMemberHud,
  type HudSnapshot,
} from './engine/GameEngine';

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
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

type Phase = 'hangar' | 'playing' | 'paused' | 'gameover';
type LobbyPanel = null | 'weapons' | 'outfits' | 'upgrades' | 'coop';

// Authentic flat gunmetal game surfaces (zero neon blur or SaaS gradients)
const PANEL_BG = 'rgba(18, 21, 27, 0.94)';
const SURFACE_BG = 'rgba(26, 30, 38, 0.92)';
const HUD_BG = 'rgba(16, 19, 24, 0.82)';
const BORDER_SUBTLE = '1px solid rgba(255, 255, 255, 0.12)';
const BORDER_ACTIVE = '1px solid #E5A93C';
const ACCENT = '#E5A93C';
const ACCENT_DARK = '#111318';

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
  bossName: '',
  bossEnraged: false,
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
  const [checkpoint, setCheckpoint] = useState<ZombieRunCheckpoint | null>(() => loadZombieCheckpoint());
  const [settings, setSettings] = useState<ZombieGraphicsSettings>(() => loadZombieSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [pseudoFullscreen, setPseudoFullscreen] = useState(false);
  const isFullscreen = nativeFullscreen || pseudoFullscreen;
  const [freeView, setFreeView] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [levelChoices, setLevelChoices] = useState<RunSkillSpec[]>([]);
  const [skillBarCollapsed, setSkillBarCollapsed] = useState(false);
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
  } | null>(null);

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
  const effectiveNameRef = useRef(effectiveName);
  const recordZombieRunRef = useRef(recordZombieRun);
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

  roomRef.current = room;
  phaseRef.current = phase;
  hudRef.current = hud;
  settingsRef.current = settings;
  difficultyRef.current = difficulty;
  effectiveNameRef.current = effectiveName;
  recordZombieRunRef.current = recordZombieRun;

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
          const totalGold = payload.goldEarned + payload.bonusGold;
          const diffSpec = DIFFICULTY_MAP[payload.difficulty];
          const tag = `${diffSpec.nameZh}${payload.isCoop ? '联机' : ''}`;
          const isNewBest = !runLoggedRef.current
            ? recordZombieRunRef.current(payload.elapsedSec, payload.kills, payload.wave, totalGold, tag)
            : false;
          if (!runLoggedRef.current && payload.isCoop) {
            archiveCoopMatchRef.current(payload);
          }
          runLoggedRef.current = true;
          if (!payload.isCoop) {
            saveZombieCheckpoint(null);
            setCheckpoint(null);
          }
          setLevelChoices([]);
          setSkillBarCollapsed(false);
          setRunSummary({ ...payload, isNewBest });
          setPhase('gameover');
        },
        onCoopSend: (packet: CoopNetPacket, mode) => {
          roomClientRef.current?.sendFast({ type: mode, payload: packet });
        },
      },
    );
    engineRef.current = engine;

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

  // Launch run (Solo or Co-op!)
  const launchCombat = useCallback(
    (opts: { checkpoint?: ZombieRunCheckpoint | null; difficulty: DifficultyId; coop?: CoopConfig | null }) => {
      const engine = engineRef.current;
      if (!engine) return;
      runLoggedRef.current = false;
      runStartedAtRef.current = new Date().toISOString();
      setRunSummary(null);
      setLevelChoices([]);
      setSkillBarCollapsed(false);
      setSettingsOpen(false);
      setActivePanel(null);
      engine.setMeta(useArcadeStore.getState().zombieProgress);
      engine.startRun(opts.checkpoint ?? null, opts.difficulty, opts.coop ?? null);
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
          const p = msg.payload as { t?: string; difficulty?: DifficultyId } | null;
          if (p && p.t === 'coop_start') {
            const cur = roomRef.current;
            if (!cur) return;
            const runDiff = readDiff(p.difficulty ?? cur.meta.difficulty);
            setDifficulty(runDiff);
            const coopPeers: CoopLobbyPeer[] = cur.players.map((pl) => ({
              id: pl.id,
              slot: pl.slot,
              name: pl.name,
              outfit: readOutfit(pl.meta.outfit),
              weapon: readWeapon(pl.meta.weapon),
              ready: pl.ready,
            }));
            launchCombat({
              difficulty: runDiff,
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
        meta: { difficulty },
        playerMeta: {
          outfit: progress.selectedOutfit,
          weapon: progress.selectedWeapon,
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
      payload: { t: 'coop_start', difficulty },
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
      roomClientRef.current?.sendFast({ type: 'update_room', meta: { difficulty: next } });
    }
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

  const chooseSkill = useCallback((skillId: RunSkillId) => {
    setLevelChoices([]);
    setSkillBarCollapsed(false);
    engineRef.current?.applySkillChoice(skillId);
  }, []);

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

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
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
        if (k === ' ' || k === 'shift') {
          e.preventDefault();
          engineRef.current?.triggerDash();
          return;
        }
        if (k === 'f' || k === 'r') {
          e.preventDefault();
          engineRef.current?.triggerUltimate();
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
  }, [activePanel, chooseSkill, closeSettings, levelChoices, pseudoFullscreen, saveAndPause, settingsOpen]);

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
      return;
    }
    if (phaseRef.current === 'playing') {
      // Multi-touch safety: never let a 2nd finger hijack or reset an active movement thumb!
      if (joystickPtrIdRef.current !== -1) return;
      const { x, y } = toCanvasXY(e);
      e.currentTarget.setPointerCapture(e.pointerId);
      joystickPtrIdRef.current = e.pointerId;
      engine.joystick = { active: true, ox: x, oy: y, cx: x, cy: y, dx: 0, dy: 0 };
    }
  };

  const onCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (lobbyDragPtrIdRef.current === e.pointerId) {
      const dx = e.clientX - lobbyLastXRef.current;
      lobbyLastXRef.current = e.clientX;
      engine.dragLobbyRotate(dx);
      return;
    }
    if (joystickPtrIdRef.current === e.pointerId && engine.joystick.active) {
      const { x, y } = toCanvasXY(e);
      const j = engine.joystick;
      const vx = x - j.ox;
      const vy = y - j.oy;
      const dist = Math.hypot(vx, vy);
      if (dist > 4) {
        const clamped = Math.min(dist, 44);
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
      playArcadeSound('click');
      return;
    }
    if (progress.gold < spec.cost) return;
    saveZombieProgress({
      ...progress,
      gold: progress.gold - spec.cost,
      unlockedWeapons: [...progress.unlockedWeapons, id],
      selectedWeapon: id,
    });
    playArcadeSound('merge', 4);
  };

  const handleOutfitAction = (id: OutfitId) => {
    const spec = OUTFIT_MAP[id];
    if (progress.unlockedOutfits.includes(id)) {
      saveZombieProgress({ ...progress, selectedOutfit: id });
      playArcadeSound('click');
      return;
    }
    if (progress.gold < spec.cost) return;
    saveZombieProgress({
      ...progress,
      gold: progress.gold - spec.cost,
      unlockedOutfits: [...progress.unlockedOutfits, id],
      selectedOutfit: id,
    });
    playArcadeSound('merge', 4);
  };

  const handleMetaUpgrade = (id: MetaUpgradeId) => {
    const spec = META_UPGRADES.find((u) => u.id === id);
    if (!spec) return;
    const cur = progress.metaLevels[id] ?? 0;
    if (cur >= spec.maxLevel) return;
    const cost = spec.baseCost + cur * spec.costStep;
    if (progress.gold < cost) return;
    saveZombieProgress({
      ...progress,
      gold: progress.gold - cost,
      metaLevels: { ...progress.metaLevels, [id]: cur + 1 },
    });
    playArcadeSound('merge', 3);
  };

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
    width: { xs: 30, sm: 34 },
    height: { xs: 30, sm: 34 },
    borderRadius: '50%',
    bgcolor: 'rgba(14, 18, 26, 0.72)',
    backdropFilter: 'blur(6px)',
    border: '1px solid rgba(255,255,255,0.16)',
    color: '#F3F4F6',
    '&:hover': { bgcolor: 'rgba(32, 38, 50, 0.92)', borderColor: 'rgba(255,255,255,0.34)' },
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

      {/* =====================================================================
          AAA LIVE-3D GAME LOBBY (INSPIRED BY RACING MASTER SHOWCASE LAYOUT)
      ===================================================================== */}
      {phase === 'hangar' ? (
        <>
          {/* TOP BAR: Left Profile Badge + Mode Chip | Right Resource Pills + Utility Strip */}
          <Stack
            direction="row"
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              px: { xs: 1, sm: 2 },
              py: { xs: 1, sm: 1.35 },
              zIndex: 10,
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 0.75,
              pointerEvents: 'none',
            }}
          >
            {/* Top-Left: Back + Avatar Profile Card + Mode Toggle Chip */}
            <Stack direction="row" spacing={{ xs: 0.65, sm: 1 }} sx={{ alignItems: 'center', pointerEvents: 'auto', minWidth: 0 }}>
              <Tooltip title={isEn ? 'Back to Arcade' : '返回游乐场'}>
                <IconButton component={Link} to={path('/arcade')} size="small" aria-label={isEn ? 'Back' : '返回'} sx={iconBtnSx}>
                  <ArrowBackRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>

              {/* Profile Pill (Square Avatar + Rank Title + Progress Bar) */}
              <Stack
                direction="row"
                spacing={{ xs: 0.75, sm: 1 }}
                sx={{
                  alignItems: 'center',
                  pr: { xs: 1, sm: 1.6 },
                  pl: 0.4,
                  py: 0.35,
                  borderRadius: 1.5,
                  bgcolor: 'rgba(14, 18, 26, 0.72)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid rgba(255,255,255,0.14)',
                  minWidth: 0,
                }}
              >
                <Box
                  sx={{
                    position: 'relative',
                    width: { xs: 34, sm: 40 },
                    height: { xs: 34, sm: 40 },
                    borderRadius: 1,
                    overflow: 'hidden',
                    bgcolor: activeOutfit.primary,
                    border: `1.5px solid ${activeOutfit.accent}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Typography sx={{ fontWeight: 900, fontSize: { xs: '0.82rem', sm: '0.92rem' }, color: '#FFFFFF', textShadow: '0 1px 4px rgba(0,0,0,0.7)', mb: 0.65 }}>
                    {effectiveName.slice(0, 1).toUpperCase()}
                  </Typography>
                  <Box
                    sx={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      bgcolor: 'rgba(10, 14, 22, 0.85)',
                      textAlign: 'center',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.52rem',
                      fontWeight: 800,
                      color: '#F3F4F6',
                      lineHeight: 1.3,
                    }}
                  >
                    {survivorRankLv}级
                  </Box>
                </Box>

                <Box sx={{ minWidth: { xs: 68, sm: 132 }, maxWidth: { xs: 108, sm: 180 } }}>
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                    <Typography sx={{ fontSize: { xs: '0.72rem', sm: '0.78rem' }, fontWeight: 800, color: '#F8FAFC', lineHeight: 1.15 }} noWrap>
                      {effectiveName}
                    </Typography>
                    <Typography sx={{ display: { xs: 'none', sm: 'block' }, fontSize: '0.62rem', fontWeight: 800, color: ACCENT }} noWrap>
                      {survivorTitle}
                    </Typography>
                  </Stack>
                  <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: { xs: '0.56rem', sm: '0.62rem' }, color: '#CBD5E1', mt: 0.15 }} noWrap>
                    {progress.bestTimeSec > 0
                      ? isEn
                        ? `${formatTimer(progress.bestTimeSec)} · ${progress.bestKills}K`
                        : `${formatTimer(progress.bestTimeSec)} · ${progress.bestKills}杀`
                      : isEn
                        ? 'SURVIVOR 3D'
                        : '丧尸围城 3D'}
                  </Typography>
                  <Box sx={{ mt: 0.25, height: 3, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.14)', overflow: 'hidden' }}>
                    <Box
                      sx={{
                        height: '100%',
                        width: `${rankProgressPct}%`,
                        background: 'linear-gradient(90deg, #A855F7 0%, #E5A93C 100%)',
                      }}
                    />
                  </Box>
                </Box>
              </Stack>

              {/* Quick Co-op Mode Toggle Chip */}
              <Box
                role="button"
                tabIndex={0}
                onClick={() => {
                  setActivePanel(activePanel === 'coop' ? null : 'coop');
                  playArcadeSound('click');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setActivePanel(activePanel === 'coop' ? null : 'coop');
                }}
                sx={{
                  display: { xs: 'none', md: 'flex' },
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  px: 1.15,
                  py: 0.5,
                  borderRadius: 1.5,
                  cursor: 'pointer',
                  bgcolor: room ? 'rgba(22, 101, 52, 0.72)' : 'rgba(14, 18, 26, 0.64)',
                  backdropFilter: 'blur(6px)',
                  border: room ? '1px solid rgba(74, 222, 128, 0.55)' : '1px solid rgba(255,255,255,0.14)',
                  '&:hover': { borderColor: ACCENT },
                }}
              >
                <GroupsRoundedIcon sx={{ fontSize: 18, color: room ? '#4ADE80' : '#38BDF8' }} />
                <Typography sx={{ fontSize: '0.6rem', fontWeight: 800, color: '#E2E8F0', lineHeight: 1.1, mt: 0.15 }}>
                  {room ? `${room.players.length}/4人联机` : isEn ? 'Co-op' : '多人联机'}
                </Typography>
              </Box>
            </Stack>

            {/* Top-Right: Translucent Resource Pills + Minimal Utility Strip */}
            <Stack direction="row" spacing={{ xs: 0.45, sm: 0.7 }} sx={{ alignItems: 'center', pointerEvents: 'auto', flexShrink: 0 }}>
              {/* Gold Resource Pill */}
              <Box
                sx={{
                  height: { xs: 28, sm: 30 },
                  px: { xs: 0.9, sm: 1.35 },
                  borderRadius: 999,
                  bgcolor: 'rgba(14, 18, 26, 0.72)',
                  backdropFilter: 'blur(6px)',
                  border: '1px solid rgba(255,255,255,0.14)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                  fontFamily: 'var(--font-mono)',
                  fontSize: { xs: '0.72rem', sm: '0.78rem' },
                  fontWeight: 800,
                  color: '#F8FAFC',
                }}
              >
                <Box
                  sx={{
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    bgcolor: ACCENT,
                    color: ACCENT_DARK,
                    fontSize: '0.62rem',
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  G
                </Box>
                <span>{progress.gold}</span>
              </Box>

              {/* Armory Unlocked Pill */}
              <Box
                onClick={() => {
                  setActivePanel(activePanel === 'weapons' ? null : 'weapons');
                  playArcadeSound('click');
                }}
                sx={{
                  display: { xs: 'none', sm: 'flex' },
                  height: 30,
                  px: 1.25,
                  borderRadius: 999,
                  bgcolor: 'rgba(14, 18, 26, 0.72)',
                  backdropFilter: 'blur(6px)',
                  border: '1px solid rgba(255,255,255,0.14)',
                  alignItems: 'center',
                  gap: 0.6,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  color: '#E2E8F0',
                  '&:hover': { borderColor: '#38BDF8' },
                }}
              >
                <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: '#38BDF8', transform: 'rotate(45deg)' }} />
                <span>
                  {progress.unlockedWeapons.length}/{WEAPONS.length}
                </span>
              </Box>

              <Tooltip title={isEn ? 'BGM' : '背景音乐'}>
                <IconButton
                  size="small"
                  onClick={() => updateSettings({ ...settings, bgmEnabled: !settings.bgmEnabled })}
                  aria-label={isEn ? 'BGM' : '背景音乐'}
                  sx={{ ...iconBtnSx, color: settings.bgmEnabled ? ACCENT : '#6B7280' }}
                >
                  {settings.bgmEnabled ? <MusicNoteRoundedIcon fontSize="small" /> : <MusicOffRoundedIcon fontSize="small" />}
                </IconButton>
              </Tooltip>

              <Tooltip title={isEn ? 'SFX' : '音效'}>
                <IconButton
                  size="small"
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  aria-label={isEn ? 'SFX' : '音效'}
                  sx={{ ...iconBtnSx, display: { xs: 'none', sm: 'inline-flex' }, color: soundEnabled ? '#E5E7EB' : '#6B7280' }}
                >
                  {soundEnabled ? <VolumeUpRoundedIcon fontSize="small" /> : <VolumeOffRoundedIcon fontSize="small" />}
                </IconButton>
              </Tooltip>

              <Tooltip title={isEn ? 'Settings' : '设置'}>
                <IconButton size="small" onClick={openSettings} aria-label={isEn ? 'Settings' : '画面设置'} sx={iconBtnSx}>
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
          </Stack>

          {/* LEFT FLOATING SHOWCASE COLUMN (Matches reference's compact left featured tiles, hides when drawer open) */}
          {!activePanel ? (
            <Stack
              spacing={0.85}
              sx={{
                display: { xs: 'none', sm: 'flex' },
                position: 'absolute',
                top: 78,
                left: 18,
                width: 176,
                zIndex: 9,
              }}
            >
              {/* Top Mini-Tile Row: Outfits & Armory */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.75 }}>
                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActivePanel('outfits');
                    playArcadeSound('click');
                  }}
                  sx={{
                    position: 'relative',
                    p: 0.9,
                    height: 58,
                    borderRadius: 1.25,
                    cursor: 'pointer',
                    overflow: 'hidden',
                    background: `linear-gradient(135deg, ${activeOutfit.primary}cc 0%, rgba(15,20,30,0.88) 100%)`,
                    border: '1px solid rgba(255,255,255,0.18)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    '&:hover': { borderColor: ACCENT },
                  }}
                >
                  <CheckroomRoundedIcon sx={{ fontSize: 18, color: '#FDE68A' }} />
                  <Typography sx={{ fontWeight: 800, fontSize: '0.72rem', color: '#FFFFFF', textShadow: '0 1px 4px #000' }}>
                    {isEn ? 'Outfits' : '外观服饰'}
                  </Typography>
                </Box>

                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActivePanel('weapons');
                    playArcadeSound('click');
                  }}
                  sx={{
                    position: 'relative',
                    p: 0.9,
                    height: 58,
                    borderRadius: 1.25,
                    cursor: 'pointer',
                    overflow: 'hidden',
                    background: 'linear-gradient(135deg, rgba(185,28,28,0.72) 0%, rgba(15,20,30,0.9) 100%)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    '&:hover': { borderColor: ACCENT },
                  }}
                >
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 0,
                      right: 0,
                      px: 0.55,
                      py: 0.1,
                      bgcolor: '#E11D48',
                      fontSize: '0.54rem',
                      fontWeight: 900,
                      color: '#FFF',
                      borderBottomLeftRadius: 4,
                    }}
                  >
                    {WEAPONS.length}枪
                  </Box>
                  <GpsFixedRoundedIcon sx={{ fontSize: 18, color: '#FCA5A5' }} />
                  <Typography sx={{ fontWeight: 800, fontSize: '0.72rem', color: '#FFFFFF', textShadow: '0 1px 4px #000' }}>
                    {isEn ? 'Armory' : '枪械展库'}
                  </Typography>
                </Box>
              </Box>

              {/* Featured Banner Card: Saved Checkpoint Resume OR Active Loadout Showcase */}
              {!room && checkpoint ? (
                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => launchCombat({ checkpoint, difficulty: checkpoint.difficulty ?? difficulty })}
                  sx={{
                    position: 'relative',
                    p: 1.15,
                    borderRadius: 1.25,
                    cursor: 'pointer',
                    overflow: 'hidden',
                    background: 'linear-gradient(135deg, rgba(22, 101, 52, 0.82) 0%, rgba(15, 23, 34, 0.92) 100%)',
                    border: '1px solid rgba(74, 222, 128, 0.55)',
                    '&:hover': { borderColor: '#4ADE80' },
                  }}
                >
                  <Box
                    sx={{
                      display: 'inline-block',
                      px: 0.65,
                      py: 0.1,
                      mb: 0.5,
                      borderRadius: 0.5,
                      bgcolor: '#16A34A',
                      fontSize: '0.58rem',
                      fontWeight: 900,
                      color: '#FFF',
                    }}
                  >
                    {isEn ? 'RESUME SAVED' : '存档可继续'}
                  </Box>
                  <Typography sx={{ fontWeight: 900, fontSize: '0.84rem', color: '#FFFFFF' }}>
                    {isEn ? `Wave ${checkpoint.wave} · ${formatTimer(checkpoint.elapsedSec)}` : `第 ${checkpoint.wave} 波 · ${formatTimer(checkpoint.elapsedSec)}`}
                  </Typography>
                  <Typography sx={{ fontSize: '0.66rem', color: '#BBF7D0', mt: 0.2 }}>
                    {isEn ? 'Click to resume immediately →' : '点击立即续战 →'}
                  </Typography>
                </Box>
              ) : (
                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActivePanel('weapons');
                    playArcadeSound('click');
                  }}
                  sx={{
                    position: 'relative',
                    p: 1.15,
                    borderRadius: 1.25,
                    cursor: 'pointer',
                    overflow: 'hidden',
                    background: 'linear-gradient(135deg, rgba(88, 28, 135, 0.68) 0%, rgba(15, 20, 30, 0.88) 100%)',
                    border: '1px solid rgba(192, 132, 252, 0.35)',
                    '&:hover': { borderColor: ACCENT },
                  }}
                >
                  <Box
                    sx={{
                      display: 'inline-block',
                      px: 0.65,
                      py: 0.1,
                      mb: 0.45,
                      borderRadius: 0.5,
                      bgcolor: '#7C3AED',
                      fontSize: '0.58rem',
                      fontWeight: 900,
                      color: '#FFF',
                    }}
                  >
                    {isEn ? 'ACTIVE LOADOUT' : '当前出战'}
                  </Box>
                  <Typography sx={{ fontWeight: 900, fontSize: '0.84rem', color: '#FFFFFF' }} noWrap>
                    {isEn ? activeWeapon.nameEn : activeWeapon.nameZh}
                  </Typography>
                  <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: '#CBD5E1', mt: 0.2 }} noWrap>
                    {isEn ? activeOutfit.nameEn : activeOutfit.nameZh} · DMG {activeWeapon.damage}
                  </Typography>
                </Box>
              )}

              {/* Compact Frosted Shortcut Bars (Permanent Upgrades & Co-op Room) */}
              <Box
                role="button"
                tabIndex={0}
                onClick={() => {
                  setActivePanel('upgrades');
                  playArcadeSound('click');
                }}
                sx={{
                  px: 1.15,
                  py: 0.75,
                  borderRadius: 1.25,
                  cursor: 'pointer',
                  bgcolor: 'rgba(14, 18, 26, 0.68)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid rgba(255,255,255,0.14)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.9,
                  '&:hover': { borderColor: ACCENT },
                }}
              >
                <ShieldRoundedIcon sx={{ fontSize: 18, color: ACCENT }} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 800, fontSize: '0.76rem', color: '#F8FAFC', lineHeight: 1.15 }}>
                    {isEn ? 'Upgrades' : '永久强化'}
                  </Typography>
                  <Typography sx={{ fontSize: '0.6rem', color: '#94A3B8' }}>
                    {isEn ? `Level ${totalMetaLv} Rig` : `已强化 ${totalMetaLv} 级属性`}
                  </Typography>
                </Box>
              </Box>

              <Box
                role="button"
                tabIndex={0}
                onClick={() => {
                  setActivePanel('coop');
                  playArcadeSound('click');
                }}
                sx={{
                  position: 'relative',
                  px: 1.15,
                  py: 0.75,
                  borderRadius: 1.25,
                  cursor: 'pointer',
                  bgcolor: 'rgba(14, 18, 26, 0.68)',
                  backdropFilter: 'blur(8px)',
                  border: room ? '1px solid rgba(74, 222, 128, 0.5)' : '1px solid rgba(255,255,255,0.14)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.9,
                  '&:hover': { borderColor: ACCENT },
                }}
              >
                <GroupsRoundedIcon sx={{ fontSize: 18, color: room ? '#4ADE80' : '#38BDF8' }} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 800, fontSize: '0.76rem', color: '#F8FAFC', lineHeight: 1.15 }}>
                    {room ? `${room.code} (${room.players.length}/4)` : isEn ? 'Squad Co-op' : '联机大厅'}
                  </Typography>
                  <Typography sx={{ fontSize: '0.6rem', color: room ? '#86EFAC' : ACCENT }}>
                    {room ? (isEn ? 'Room Connected' : '房间已连接') : isEn ? '2–4P Online Co-op' : '支持 2–4 人实时开黑'}
                  </Typography>
                </Box>
              </Box>
            </Stack>
          ) : null}

          {/* RIGHT-SIDE FLOATING FREE-VIEW CAMERA TOGGLE PILL (Matches reference's "< 自由模式") */}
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
                display: { xs: 'none', sm: 'flex' },
                position: 'absolute',
                right: 0,
                top: '50%',
                transform: 'translateY(-50%)',
                zIndex: 9,
                pl: 1.25,
                pr: 1.5,
                py: 0.75,
                borderTopLeftRadius: 999,
                borderBottomLeftRadius: 999,
                bgcolor: 'rgba(14, 18, 26, 0.72)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.16)',
                borderRight: 'none',
                cursor: 'pointer',
                alignItems: 'center',
                gap: 0.75,
                '&:hover': { borderColor: ACCENT },
              }}
            >
              <ChevronLeftRoundedIcon sx={{ fontSize: 16, color: freeView ? ACCENT : '#CBD5E1' }} />
              <Box sx={{ textAlign: 'center' }}>
                <Typography sx={{ fontSize: '0.66rem', fontWeight: 800, color: freeView ? ACCENT : '#F1F5F9', lineHeight: 1.1 }}>
                  {freeView ? (isEn ? 'Free Cam' : '自由视角') : isEn ? 'Showcase' : '自动展示'}
                </Typography>
                <Typography sx={{ fontSize: '0.54rem', color: '#94A3B8', lineHeight: 1.1 }}>
                  {isEn ? 'Drag 3D' : '可拖拽旋转'}
                </Typography>
              </Box>
            </Box>
          ) : null}

          {/* MOBILE-ONLY COMPACT RESUME CHECKPOINT CHIP */}
          {!activePanel && !room && checkpoint ? (
            <Box
              role="button"
              tabIndex={0}
              onClick={() => launchCombat({ checkpoint, difficulty: checkpoint.difficulty ?? difficulty })}
              sx={{
                display: { xs: 'flex', sm: 'none' },
                position: 'absolute',
                left: 12,
                bottom: 132,
                zIndex: 11,
                px: 1.25,
                py: 0.55,
                borderRadius: 999,
                bgcolor: 'rgba(22, 101, 52, 0.88)',
                border: '1px solid rgba(74, 222, 128, 0.65)',
                alignItems: 'center',
                gap: 0.6,
                cursor: 'pointer',
              }}
            >
              <Typography sx={{ fontSize: '0.7rem', fontWeight: 800, color: '#ECFDF5' }}>
                {isEn ? `Resume W${checkpoint.wave}` : `继续第 ${checkpoint.wave} 波 →`}
              </Typography>
            </Box>
          ) : null}

          {/* BOTTOM SIGNATURE AAA ANGLED ACTION DOCK (Responsive Desktop & Mobile!) */}
          <Box
            sx={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              px: { xs: 1, sm: 2.25 },
              pb: { xs: 1, sm: 1.6 },
              pt: { xs: 1.5, sm: 2.5 },
              zIndex: 12,
              background: 'linear-gradient(0deg, rgba(10,13,20,0.92) 0%, rgba(10,13,20,0.58) 65%, rgba(10,13,20,0) 100%)',
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'stretch', sm: 'flex-end' },
              justifyContent: 'space-between',
              gap: { xs: 0.75, sm: 1.25 },
              pointerEvents: 'none',
            }}
          >
            {/* Bottom-Left: Sleek Typographic Navigation Tabs with Hairline Dividers */}
            <Stack
              direction="row"
              sx={{
                alignItems: 'center',
                justifyContent: { xs: 'space-around', sm: 'flex-start' },
                pointerEvents: 'auto',
                height: { xs: 34, sm: 40 },
                px: 0.5,
              }}
            >
              {(
                [
                  { id: 'weapons' as const, zh: '枪械', en: 'Guns' },
                  { id: 'outfits' as const, zh: '服饰', en: 'Suits' },
                  { id: 'upgrades' as const, zh: '强化', en: 'Rig' },
                  {
                    id: 'coop' as const,
                    zh: room ? `联机(${room.players.length})` : '联机',
                    en: room ? `Co-op(${room.players.length})` : 'Co-op',
                  },
                ] as const
              ).map((item, idx) => {
                const active = activePanel === item.id;
                const coopLive = item.id === 'coop' && Boolean(room);
                return (
                  <Box key={item.id} sx={{ display: 'flex', alignItems: 'center' }}>
                    {idx > 0 ? <Box sx={{ width: 1, height: 14, bgcolor: 'rgba(255,255,255,0.18)', mx: { xs: 0.5, sm: 0.9 } }} /> : null}
                    <Button
                      size="small"
                      onClick={() => {
                        setActivePanel(active ? null : item.id);
                        playArcadeSound('click');
                      }}
                      sx={{
                        minWidth: { xs: 54, sm: 68 },
                        height: 36,
                        px: { xs: 0.9, sm: 1.35 },
                        borderRadius: 0.75,
                        fontWeight: 800,
                        fontSize: { xs: '0.82rem', sm: '0.9rem' },
                        letterSpacing: '0.04em',
                        color: active ? ACCENT : coopLive ? '#4ADE80' : '#F1F5F9',
                        borderBottom: active ? `2.5px solid ${ACCENT}` : '2.5px solid transparent',
                        textShadow: '0 2px 6px rgba(0,0,0,0.85)',
                        '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
                      }}
                    >
                      {isEn ? item.en : item.zh}
                    </Button>
                  </Box>
                );
              })}
            </Stack>

            {/* Bottom-Right: Skewed Angled Difficulty Tabs + Iconic Crimson-Red Circular Start Button */}
            <Stack
              direction="row"
              spacing={{ xs: 0.85, sm: 1.1 }}
              sx={{
                alignItems: 'flex-end',
                justifyContent: { xs: 'space-between', sm: 'flex-end' },
                pointerEvents: 'auto',
                px: { xs: 0.5, sm: 0 },
              }}
            >
              {/* Skewed Parallelogram Mode / Difficulty Deck */}
              <Stack direction="row" spacing={{ xs: 0.5, sm: 0.65 }} sx={{ alignItems: 'flex-end', pb: 0.35 }}>
                {DIFFICULTIES.map((d) => {
                  const selected = difficulty === d.id;
                  const locked = Boolean(room) && !isHost;
                  const grad =
                    d.id === 'normal'
                      ? 'linear-gradient(135deg, #0284C7 0%, #0369A1 100%)'
                      : d.id === 'hard'
                        ? 'linear-gradient(135deg, #D97706 0%, #B45309 100%)'
                        : 'linear-gradient(135deg, #B91C1C 0%, #7F1D1D 100%)';
                  return (
                    <Tooltip key={d.id} title={isEn ? d.subEn : d.subZh}>
                      <Box
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (!locked) handleSelectDifficulty(d.id);
                        }}
                        onKeyDown={(e) => {
                          if (!locked && (e.key === 'Enter' || e.key === ' ')) handleSelectDifficulty(d.id);
                        }}
                        sx={{
                          position: 'relative',
                          minWidth: { xs: 56, sm: 76 },
                          height: selected ? 44 : 38,
                          px: { xs: 1, sm: 1.5 },
                          borderRadius: 0.75,
                          transform: 'skewX(-14deg)',
                          background: selected ? grad : 'rgba(20, 26, 36, 0.82)',
                          border: selected ? '1.5px solid rgba(255,255,255,0.72)' : '1px solid rgba(255,255,255,0.16)',
                          boxShadow: selected ? '0 4px 14px rgba(0,0,0,0.45)' : 'none',
                          cursor: locked ? 'not-allowed' : 'pointer',
                          opacity: locked && !selected ? 0.45 : 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.14s ease',
                          '&:hover': !locked ? { borderColor: '#FFFFFF' } : undefined,
                        }}
                      >
                        <Box sx={{ transform: 'skewX(14deg)', textAlign: 'center' }}>
                          <Typography sx={{ fontWeight: 900, fontSize: { xs: '0.74rem', sm: '0.84rem' }, color: '#FFFFFF', lineHeight: 1.1 }}>
                            {isEn ? d.nameEn : d.nameZh}
                          </Typography>
                          <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.56rem', color: selected ? '#FEF08A' : '#94A3B8', lineHeight: 1.15 }}>
                            {d.goldMult}×G
                          </Typography>
                        </Box>
                      </Box>
                    </Tooltip>
                  );
                })}
              </Stack>

              {/* Iconic Circular Crimson-Red Hero Start Button (Mirrors reference's bottom-right red "比赛" orb!) */}
              {(() => {
                const isDisabled = Boolean(room && isHost && !allGuestsReady);
                const mainLabel = room
                  ? isHost
                    ? allGuestsReady
                      ? isEn ? 'START' : '开始联机'
                      : isEn ? 'WAIT' : '待准备'
                    : selfRoomPlayer?.ready
                      ? isEn ? 'READY' : '已准备'
                      : isEn ? 'READY UP' : '准备'
                  : isEn
                    ? 'PLAY'
                    : '开始游戏';
                const subLabel = room
                  ? `${room.players.length}/4人 · ${activeDiff.nameZh}`
                  : isEn
                    ? activeDiff.nameEn
                    : `${activeDiff.nameZh}模式`;
                const onStartClick = room ? (isHost ? startCoopMatch : toggleCoopReady) : () => launchCombat({ difficulty });
                const isReadyGreen = Boolean(room && !isHost && selfRoomPlayer?.ready);
                return (
                  <Box
                    component="button"
                    type="button"
                    disabled={isDisabled}
                    onClick={onStartClick}
                    sx={{
                      position: 'relative',
                      width: { xs: 72, sm: 82 },
                      height: { xs: 72, sm: 82 },
                      borderRadius: '50%',
                      border: '2.5px solid rgba(255, 255, 255, 0.42)',
                      background: isDisabled
                        ? 'rgba(71, 85, 105, 0.8)'
                        : isReadyGreen
                          ? 'radial-gradient(circle at 32% 28%, #22C55E 0%, #15803D 100%)'
                          : 'radial-gradient(circle at 32% 28%, #FB7185 0%, #E11D48 52%, #9F1239 100%)',
                      boxShadow: isDisabled ? 'none' : '0 6px 22px rgba(225, 29, 72, 0.48)',
                      color: '#FFFFFF',
                      cursor: isDisabled ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      transition: 'transform 0.14s ease, filter 0.14s ease',
                      '&:hover': !isDisabled ? { transform: 'scale(1.04)', filter: 'brightness(1.08)' } : undefined,
                      '&:active': !isDisabled ? { transform: 'scale(0.97)' } : undefined,
                    }}
                  >
                    <Box
                      sx={{
                        position: 'absolute',
                        top: -3,
                        right: -2,
                        px: 0.65,
                        py: 0.1,
                        borderRadius: 0.6,
                        bgcolor: '#FACC15',
                        color: '#111827',
                        fontSize: '0.56rem',
                        fontWeight: 900,
                        lineHeight: 1.2,
                      }}
                    >
                      {isEn ? 'GO' : '出击'}
                    </Box>
                    <Typography sx={{ fontWeight: 900, fontSize: { xs: '0.86rem', sm: '0.98rem' }, lineHeight: 1.15, letterSpacing: '0.03em' }}>
                      {mainLabel}
                    </Typography>
                    <Typography sx={{ fontSize: '0.56rem', color: 'rgba(255,255,255,0.88)', fontWeight: 700, mt: 0.15 }}>
                      {subLabel}
                    </Typography>
                    <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.55rem', color: 'rgba(255,255,255,0.65)', lineHeight: 1, mt: 0.15 }}>
                      &gt;&gt;&gt;
                    </Typography>
                  </Box>
                );
              })()}
            </Stack>
          </Box>

          {/* Compact Bottom-Drawer Panel (Guns / Outfits / Upgrades / Co-op Room) */}
          {activePanel ? (
            <Box
              sx={{
                position: 'absolute',
                left: { xs: 10, sm: 20 },
                right: { xs: 10, sm: 'auto' },
                bottom: { xs: 132, sm: 86 },
                width: { xs: 'auto', sm: activePanel === 'coop' ? 430 : 540 },
                maxHeight: { xs: '52%', sm: '64%' },
                zIndex: 14,
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 1.5,
                bgcolor: PANEL_BG,
                border: BORDER_SUBTLE,
                overflow: 'hidden',
              }}
            >
              <Stack
                direction="row"
                sx={{
                  px: 1.75,
                  py: 1.1,
                  borderBottom: BORDER_SUBTLE,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Typography sx={{ fontWeight: 800, fontSize: '0.88rem', color: '#F3F4F6' }}>
                  {activePanel === 'weapons'
                    ? isEn ? `Armory (${progress.unlockedWeapons.length}/${WEAPONS.length})` : `枪械库 (${progress.unlockedWeapons.length}/${WEAPONS.length})`
                    : activePanel === 'outfits'
                      ? isEn ? `Outfits (${progress.unlockedOutfits.length}/${OUTFITS.length})` : `人物服饰 (${progress.unlockedOutfits.length}/${OUTFITS.length})`
                      : activePanel === 'upgrades'
                        ? isEn ? 'Permanent Upgrades' : '永久强化'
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
                  '&::-webkit-scrollbar': { width: 4 },
                  '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(255,255,255,0.2)', borderRadius: 2 },
                }}
              >
                {activePanel === 'weapons' ? (
                  <Stack spacing={0.85}>
                    {WEAPONS.map((w) => {
                      const unlocked = progress.unlockedWeapons.includes(w.id);
                      const equipped = progress.selectedWeapon === w.id;
                      const canAfford = progress.gold >= w.cost;
                      return (
                        <Stack
                          key={w.id}
                          direction="row"
                          onClick={() => {
                            if (unlocked || canAfford) handleWeaponAction(w.id);
                          }}
                          sx={{
                            p: 1.15,
                            borderRadius: 1,
                            bgcolor: equipped ? 'rgba(229, 169, 60, 0.14)' : SURFACE_BG,
                            border: equipped ? BORDER_ACTIVE : BORDER_SUBTLE,
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 1.25,
                            cursor: unlocked || canAfford ? 'pointer' : 'default',
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
                              <Typography sx={{ fontWeight: 800, fontSize: '0.84rem', color: '#F3F4F6' }}>
                                {isEn ? w.nameEn : w.nameZh}
                              </Typography>
                              <Typography sx={{ fontSize: '0.68rem', color: w.color, fontWeight: 700 }}>
                                {isEn ? w.tagEn : w.tagZh}
                              </Typography>
                            </Stack>
                            <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: '#9CA3AF', mt: 0.25 }}>
                              DMG {w.damage}{w.pellets > 1 ? `×${w.pellets}` : ''} · {w.fireRate}/s
                            </Typography>
                          </Box>

                          <Button
                            size="small"
                            disabled={!unlocked && !canAfford}
                            startIcon={!unlocked ? <LockOutlinedIcon sx={{ fontSize: 13 }} /> : undefined}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleWeaponAction(w.id);
                            }}
                            sx={{
                              minWidth: 74,
                              height: 30,
                              borderRadius: 0.75,
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              color: equipped ? ACCENT_DARK : '#F3F4F6',
                              bgcolor: equipped ? ACCENT : unlocked ? 'rgba(255,255,255,0.1)' : '#B45309',
                              '&.Mui-disabled': { bgcolor: 'rgba(255,255,255,0.05)', color: '#6B7280' },
                            }}
                          >
                            {equipped ? (isEn ? 'Equipped' : '已装备') : unlocked ? (isEn ? 'Equip' : '装备') : `${w.cost}G`}
                          </Button>
                        </Stack>
                      );
                    })}
                  </Stack>
                ) : null}

                {activePanel === 'outfits' ? (
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 0.85 }}>
                    {OUTFITS.map((o) => {
                      const unlocked = progress.unlockedOutfits.includes(o.id);
                      const equipped = progress.selectedOutfit === o.id;
                      const canAfford = progress.gold >= o.cost;
                      return (
                        <Box
                          key={o.id}
                          onClick={() => {
                            if (unlocked || canAfford) handleOutfitAction(o.id);
                          }}
                          sx={{
                            p: 1.15,
                            borderRadius: 1,
                            bgcolor: equipped ? 'rgba(229, 169, 60, 0.14)' : SURFACE_BG,
                            border: equipped ? BORDER_ACTIVE : BORDER_SUBTLE,
                            cursor: unlocked || canAfford ? 'pointer' : 'default',
                          }}
                        >
                          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.4 }}>
                            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                              <Box
                                sx={{
                                  width: 11,
                                  height: 11,
                                  borderRadius: '2px',
                                  bgcolor: o.primary,
                                  border: `1.5px solid ${o.accent}`,
                                }}
                              />
                              <Typography sx={{ fontWeight: 800, fontSize: '0.82rem' }}>
                                {isEn ? o.nameEn : o.nameZh}
                              </Typography>
                            </Stack>
                            <Typography sx={{ fontSize: '0.68rem', color: '#9CA3AF' }}>
                              {equipped ? (isEn ? 'On' : '已穿戴') : unlocked ? '' : `${o.cost}G`}
                            </Typography>
                          </Stack>
                          <Typography sx={{ fontSize: '0.7rem', color: '#D1D5DB', mb: 0.45 }}>
                            {isEn ? o.bonusTextEn : o.bonusTextZh}
                          </Typography>
                          <Box
                            sx={{
                              px: 0.7,
                              py: 0.4,
                              borderRadius: 0.75,
                              bgcolor: 'rgba(15, 23, 42, 0.7)',
                              borderLeft: `2.5px solid ${o.ultColor}`,
                            }}
                          >
                            <Typography sx={{ fontSize: '0.66rem', fontWeight: 800, color: o.ultColor, lineHeight: 1.25 }}>
                              ★ {isEn ? o.ultNameEn : o.ultNameZh}
                            </Typography>
                            <Typography sx={{ fontSize: '0.62rem', color: '#9CA3AF', lineHeight: 1.3 }}>
                              {isEn ? o.ultDescEn : o.ultDescZh}
                            </Typography>
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                ) : null}

                {activePanel === 'upgrades' ? (
                  <Stack spacing={0.9}>
                    {META_UPGRADES.map((u) => {
                      const lv = progress.metaLevels[u.id] ?? 0;
                      const maxed = lv >= u.maxLevel;
                      const cost = u.baseCost + lv * u.costStep;
                      const canAfford = progress.gold >= cost;
                      return (
                        <Stack
                          key={u.id}
                          direction="row"
                          sx={{
                            p: 1.15,
                            borderRadius: 1,
                            bgcolor: SURFACE_BG,
                            border: BORDER_SUBTLE,
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 1.25,
                          }}
                        >
                          <Box sx={{ flex: 1 }}>
                            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mb: 0.3 }}>
                              <Typography sx={{ fontWeight: 800, fontSize: '0.82rem' }}>
                                {isEn ? u.nameEn : u.nameZh}
                              </Typography>
                              <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: ACCENT }}>
                                {lv}/{u.maxLevel}
                              </Typography>
                            </Stack>
                            <Typography sx={{ fontSize: '0.7rem', color: '#9CA3AF', mb: 0.5 }}>
                              {isEn ? u.descEn : u.descZh}
                            </Typography>
                            <Stack direction="row" spacing={0.4} sx={{ maxWidth: 180 }}>
                              {Array.from({ length: u.maxLevel }).map((_, i) => (
                                <Box
                                  key={i}
                                  sx={{
                                    flex: 1,
                                    height: 4,
                                    bgcolor: i < lv ? ACCENT : 'rgba(255,255,255,0.12)',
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
                              minWidth: 74,
                              height: 30,
                              borderRadius: 0.75,
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              color: maxed ? '#9CA3AF' : ACCENT_DARK,
                              bgcolor: maxed ? 'rgba(255,255,255,0.06)' : ACCENT,
                              '&.Mui-disabled': { bgcolor: 'rgba(255,255,255,0.05)', color: '#6B7280' },
                            }}
                          >
                            {maxed ? 'MAX' : `${cost}G`}
                          </Button>
                        </Stack>
                      );
                    })}
                  </Stack>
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

          {/* Top-Left: Below Minimap on xs phones (zero overlap!), right of Minimap on sm+ desktop */}
          <Stack
            spacing={0.55}
            sx={{
              position: 'absolute',
              top: { xs: 88, sm: 14 },
              left: { xs: 10, sm: 132 },
              zIndex: 11,
              pointerEvents: 'none',
              maxWidth: { xs: 118, sm: 215 },
            }}
          >
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  px: 1,
                  py: 0.25,
                  borderRadius: 0.75,
                  bgcolor: HUD_BG,
                  border: BORDER_SUBTLE,
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 900,
                  fontSize: '0.78rem',
                  color: '#38BDF8',
                }}
              >
                LV.{hud.level}
              </Box>
              <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: '#D1D5DB', textShadow: '0 1px 4px #000' }}>
                {hud.xp}/{hud.xpNext}
              </Typography>
            </Stack>

            {acquiredSkills.length > 0 ? (
              <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {acquiredSkills.map(([sid, lv]) => {
                  const sk = RUN_SKILL_MAP[sid];
                  return (
                    <Box
                      key={sid}
                      sx={{
                        px: 0.75,
                        py: 0.25,
                        borderRadius: 0.75,
                        bgcolor: HUD_BG,
                        borderLeft: `2.5px solid ${sk.color}`,
                      }}
                    >
                      <Typography sx={{ fontSize: '0.62rem', fontWeight: 700, color: '#F3F4F6', lineHeight: 1.1 }}>
                        {isEn ? sk.badgeEn : sk.nameZh.slice(0, 4)}
                      </Typography>
                      <Stack direction="row" spacing={0.25} sx={{ mt: 0.25 }}>
                        {Array.from({ length: sk.maxLevel }).map((_, i) => (
                          <Box
                            key={i}
                            sx={{ width: 4, height: 3, bgcolor: i < lv ? ACCENT : 'rgba(255,255,255,0.2)' }}
                          />
                        ))}
                      </Stack>
                    </Box>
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
                          width: 134,
                          px: 0.75,
                          py: 0.35,
                          borderRadius: 0.75,
                          bgcolor: HUD_BG,
                          border: watching ? BORDER_ACTIVE : m.downed ? '1px solid rgba(239, 68, 68, 0.5)' : BORDER_SUBTLE,
                          cursor: hud.downed && !m.downed ? 'pointer' : 'default',
                          '&:hover': hud.downed && !m.downed ? { borderColor: ACCENT } : undefined,
                        }}
                      >
                        <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.2 }}>
                          <Typography sx={{ fontSize: '0.64rem', fontWeight: 700, color: watching ? ACCENT : m.downed ? '#F87171' : '#E5E7EB' }} noWrap>
                            {watching ? `▶ ${m.name}` : m.name}
                          </Typography>
                          <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: '#9CA3AF' }}>
                            {m.downed ? '倒地' : `${m.kills}杀`}
                          </Typography>
                        </Stack>
                        <Box sx={{ height: 3, bgcolor: 'rgba(255,255,255,0.14)' }}>
                          <Box
                            sx={{
                              height: '100%',
                              width: `${Math.min(100, (m.hp / Math.max(1, m.maxHp)) * 100)}%`,
                              bgcolor: m.downed ? '#EF4444' : '#38BDF8',
                            }}
                          />
                        </Box>
                      </Box>
                    );
                  })}
              </Stack>
            ) : null}
          </Stack>

          {/* Top-Center: Clean Clock + Wave/Difficulty + Boss HP Bar */}
          <Stack
            spacing={0.5}
            sx={{
              position: 'absolute',
              top: 10,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 11,
              alignItems: 'center',
              pointerEvents: 'none',
            }}
          >
            <Box
              sx={{
                px: 1.5,
                py: 0.4,
                borderRadius: 1,
                bgcolor: HUD_BG,
                border: BORDER_SUBTLE,
                textAlign: 'center',
              }}
            >
              <Typography
                sx={{
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 900,
                  fontSize: { xs: '0.96rem', sm: '1.12rem' },
                  lineHeight: 1.1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {formatTimer(hud.elapsedSec)}
              </Typography>
              <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: hudDiff.color, fontWeight: 700 }}>
                {isEn ? `W${hud.wave} · ${hudDiff.nameEn}` : `第 ${hud.wave} 波 · ${hudDiff.nameZh}`}
              </Typography>
              <Typography
                sx={{
                  display: { xs: 'block', sm: 'none' },
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.6rem',
                  color: ACCENT,
                  fontWeight: 800,
                  mt: 0.1,
                }}
              >
                {hud.kills}杀 · +{hud.goldEarned}G
              </Typography>
            </Box>

            {hud.bossMaxHp > 0 ? (
              <Box
                sx={{
                  width: { xs: 210, sm: 320 },
                  px: 1,
                  py: 0.5,
                  borderRadius: 0.75,
                  bgcolor: 'rgba(24, 12, 14, 0.9)',
                  border: '1px solid rgba(220, 38, 38, 0.65)',
                }}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.35 }}>
                  <Typography sx={{ fontSize: '0.68rem', fontWeight: 800, color: hud.bossEnraged ? '#FACC15' : '#FCA5A5' }}>
                    {hud.bossName || (isEn ? 'BOSS' : '尸潮领主')}
                    {hud.bossEnraged ? (isEn ? ' [ENRAGED]' : ' [狂暴]') : ''}
                  </Typography>
                  <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: '#F3F4F6' }}>
                    {hud.bossHp}/{hud.bossMaxHp}
                  </Typography>
                </Stack>
                <Box sx={{ height: 6, bgcolor: 'rgba(255,255,255,0.12)' }}>
                  <Box
                    sx={{
                      height: '100%',
                      width: `${Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%`,
                      bgcolor: '#DC2626',
                    }}
                  />
                </Box>
              </Box>
            ) : null}
          </Stack>

          {/* Top-Right: Kills + Gold + Compact Action Icons */}
          <Stack
            direction="row"
            spacing={0.65}
            sx={{
              position: 'absolute',
              top: 12,
              right: { xs: 10, sm: 16 },
              zIndex: 11,
              alignItems: 'center',
            }}
          >
            <Stack
              direction="row"
              spacing={1}
              sx={{
                display: { xs: 'none', sm: 'flex' },
                height: 34,
                px: 1.2,
                borderRadius: 1,
                bgcolor: HUD_BG,
                border: BORDER_SUBTLE,
                alignItems: 'center',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.76rem',
                fontWeight: 800,
              }}
            >
              <span style={{ color: '#F3F4F6' }}>{hud.kills} 杀</span>
              <span style={{ color: '#4B5563' }}>|</span>
              <span style={{ color: ACCENT }}>+{hud.goldEarned}G</span>
            </Stack>

            <Tooltip title={isEn ? 'BGM' : '背景音乐'}>
              <IconButton
                size="small"
                onClick={() => updateSettings({ ...settings, bgmEnabled: !settings.bgmEnabled })}
                aria-label={isEn ? 'BGM' : '背景音乐'}
                sx={{ ...iconBtnSx, display: { xs: 'none', sm: 'inline-flex' }, color: settings.bgmEnabled ? ACCENT : '#6B7280' }}
              >
                {settings.bgmEnabled ? <MusicNoteRoundedIcon fontSize="small" /> : <MusicOffRoundedIcon fontSize="small" />}
              </IconButton>
            </Tooltip>

            <Tooltip title={isEn ? 'Settings' : '设置'}>
              <IconButton size="small" onClick={openSettings} aria-label={isEn ? 'Settings' : '画面设置'} sx={iconBtnSx}>
                <SettingsRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Tooltip title={isEn ? 'Pause' : '暂停'}>
              <IconButton size="small" onClick={saveAndPause} aria-label={isEn ? 'Pause' : '暂停'} sx={iconBtnSx}>
                <PauseRoundedIcon fontSize="small" />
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

          {/* Bottom-Left: Minimal HP Bar + Active Weapon Only */}
          <Box
            sx={{
              position: 'absolute',
              left: { xs: 10, sm: 16 },
              bottom: { xs: 12, sm: 14 },
              zIndex: 11,
              pointerEvents: 'none',
              width: { xs: 164, sm: 224 },
              px: { xs: 1, sm: 1.15 },
              py: 0.7,
              borderRadius: 1,
              bgcolor: HUD_BG,
              border: BORDER_SUBTLE,
            }}
          >
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.45 }}>
              <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
                <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 800, color: hud.downed ? ACCENT : '#F3F4F6' }}>
                  {hud.downed ? (isEn ? 'DOWNED' : '倒地待救') : `HP ${hud.hp}/${hud.maxHp}`}
                </Typography>
                {hud.shieldActive ? (
                  <Box
                    sx={{
                      px: 0.55,
                      py: 0.1,
                      borderRadius: 0.5,
                      bgcolor: 'rgba(56, 189, 248, 0.22)',
                      border: '1px solid rgba(56, 189, 248, 0.65)',
                      fontSize: '0.58rem',
                      fontWeight: 800,
                      color: '#7DD3FC',
                      lineHeight: 1.2,
                    }}
                  >
                    {isEn ? 'SHIELD' : '护盾'}
                  </Box>
                ) : null}
              </Stack>
              <Typography sx={{ fontSize: '0.68rem', color: '#9CA3AF', fontWeight: 600 }}>
                {isEn ? activeWeapon.nameEn : activeWeapon.nameZh}
              </Typography>
            </Stack>
            <Box sx={{ height: 5, bgcolor: 'rgba(255,255,255,0.14)' }}>
              <Box
                sx={{
                  height: '100%',
                  width: `${hpPct}%`,
                  bgcolor: hud.downed ? ACCENT : hpPct > 35 ? '#22C55E' : '#DC2626',
                  transition: 'width 0.12s ease',
                }}
              />
            </Box>
          </Box>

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
                      right: { xs: 14, sm: 110 },
                      bottom: { xs: 88, sm: 12 },
                      zIndex: 14,
                      width: { xs: 66, sm: 68 },
                      height: { xs: 66, sm: 68 },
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
                right: { xs: 14, sm: 18 },
                bottom: { xs: 14, sm: 16 },
                zIndex: 14,
                width: { xs: 64, sm: 80 },
                height: { xs: 64, sm: 54 },
                borderRadius: { xs: '50%', sm: 1 },
                overflow: 'hidden',
                bgcolor: HUD_BG,
                border: hud.dashCd <= 0 ? `2px solid ${ACCENT}` : BORDER_SUBTLE,
                cursor: hud.dashCd <= 0 ? 'pointer' : 'default',
                userSelect: 'none',
                touchAction: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'border-color 0.12s ease, transform 0.08s ease',
                '&:active': hud.dashCd <= 0 ? { transform: 'scale(0.93)' } : undefined,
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
                  fontSize: { xs: '0.8rem', sm: '0.76rem' },
                  color: hud.dashCd <= 0 ? ACCENT : '#9CA3AF',
                  lineHeight: 1.15,
                }}
              >
                {hud.dashCd <= 0 ? (isEn ? 'DASH' : '冲刺') : `${hud.dashCd.toFixed(1)}s`}
              </Typography>
              <Typography
                sx={{
                  position: 'relative',
                  zIndex: 1,
                  display: { xs: 'none', sm: 'block' },
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.58rem',
                  color: '#9CA3AF',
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
              spacing={1.25}
              sx={{
                position: 'absolute',
                left: '50%',
                bottom: { xs: 56, sm: 14 },
                transform: 'translateX(-50%)',
                zIndex: 13,
                px: 1.5,
                py: 0.75,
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

      {/* =====================================================================
          UNIFIED NON-BLOCKING FLOATING SKILL DOCK (SOLO & CO-OP · MOBILE & PC)
      ===================================================================== */}
      {phase === 'playing' && levelChoices.length > 0 ? (
        <Box
          sx={{
            position: 'absolute',
            top: { xs: 54, sm: 58 },
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 20,
            width: { xs: 'calc(100% - 16px)', sm: 'auto' },
            maxWidth: 620,
            pointerEvents: 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 0.6,
          }}
        >
          {/* Compact header pill with 1-tap collapse/expand */}
          <Stack
            direction="row"
            spacing={0.8}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setSkillBarCollapsed((v) => !v);
            }}
            sx={{
              pointerEvents: 'auto',
              touchAction: 'none',
              cursor: 'pointer',
              px: 1.25,
              py: 0.4,
              borderRadius: 99,
              bgcolor: 'rgba(18, 22, 30, 0.9)',
              border: BORDER_ACTIVE,
              alignItems: 'center',
              boxShadow: '0 4px 16px rgba(0,0,0,0.45)',
            }}
          >
            <Typography sx={{ fontSize: { xs: '0.68rem', sm: '0.74rem' }, fontWeight: 900, color: ACCENT }}>
              {isEn ? `LV.${hud.level} UPGRADE` : `升级 LV.${hud.level}`}
            </Typography>
            <Typography sx={{ fontSize: { xs: '0.62rem', sm: '0.66rem' }, color: '#D1D5DB', fontWeight: 600 }}>
              {skillBarCollapsed
                ? isEn
                  ? 'Tap to pick'
                  : '点此展开选技能'
                : isEn
                  ? 'Move while picking · Auto-kite on idle'
                  : '边走边选 · 松手自动避怪'}
            </Typography>
            <Typography sx={{ fontSize: '0.64rem', fontWeight: 800, color: '#9CA3AF' }}>
              {skillBarCollapsed ? '▼' : '▲'}
            </Typography>
          </Stack>

          {!skillBarCollapsed ? (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: { xs: 0.6, sm: 0.85 },
                width: '100%',
                pointerEvents: 'none',
              }}
            >
              {levelChoices.map((sk, idx) => {
                const cur = hud.skills[sk.id] ?? 0;
                const nextLv = cur + 1;
                const isEvo = Boolean(sk.isEvolution);
                return (
                  <Box
                    key={sk.id}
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
                      userSelect: 'none',
                      p: { xs: 0.85, sm: 1.15 },
                      borderRadius: 1,
                      bgcolor: isEvo ? 'rgba(34, 28, 16, 0.92)' : 'rgba(15, 20, 28, 0.88)',
                      border: isEvo ? BORDER_ACTIVE : BORDER_SUBTLE,
                      borderTop: `3px solid ${isEvo ? ACCENT : sk.color}`,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.35,
                      boxShadow: '0 6px 18px rgba(0,0,0,0.42)',
                      transition: 'transform 0.08s ease, border-color 0.12s ease',
                      '&:hover': { borderColor: ACCENT },
                      '&:active': { transform: 'scale(0.95)' },
                    }}
                  >
                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 0.3 }}>
                      <Typography
                        noWrap
                        sx={{ fontSize: { xs: '0.58rem', sm: '0.64rem' }, fontWeight: 800, color: isEvo ? ACCENT : sk.color }}
                      >
                        {isEvo ? (isEn ? '★ EVO' : '★ 超武') : isEn ? sk.badgeEn : sk.badgeZh}
                      </Typography>
                      <Typography
                        sx={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.58rem',
                          fontWeight: 800,
                          color: ACCENT,
                          flexShrink: 0,
                        }}
                      >
                        {isEvo ? 'MAX' : cur === 0 ? 'NEW' : `L${nextLv}`}
                      </Typography>
                    </Stack>

                    <Typography
                      noWrap
                      sx={{ fontWeight: 900, fontSize: { xs: '0.76rem', sm: '0.84rem' }, color: isEvo ? '#FDE68A' : '#F3F4F6' }}
                    >
                      {isEn ? sk.nameEn : sk.nameZh}
                    </Typography>

                    <Typography
                      sx={{
                        fontSize: { xs: '0.62rem', sm: '0.68rem' },
                        color: '#CBD5E1',
                        lineHeight: 1.3,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {isEn ? sk.descEn(nextLv) : sk.descZh(nextLv)}
                    </Typography>

                    <Typography
                      sx={{
                        display: { xs: 'none', sm: 'block' },
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.6rem',
                        color: '#6B7280',
                        mt: 'auto',
                      }}
                    >
                      [{idx + 1}]
                    </Typography>
                  </Box>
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
              maxWidth: 320,
              p: 2.5,
              borderRadius: 1.5,
              bgcolor: PANEL_BG,
              border: BORDER_SUBTLE,
              textAlign: 'center',
            }}
          >
            <Typography sx={{ fontWeight: 900, fontSize: '1.1rem', mb: 0.4 }}>
              {isEn ? 'PAUSED' : '游戏暂停'}
            </Typography>
            <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: '#9CA3AF', mb: 2 }}>
              {formatTimer(hud.elapsedSec)} · {isEn ? `W${hud.wave}` : `第 ${hud.wave} 波`} · {hud.kills} {isEn ? 'Kills' : '杀'}
            </Typography>

            <Stack spacing={0.9}>
              <Button
                variant="contained"
                onClick={() => {
                  engineRef.current?.setPaused(false);
                  setPhase('playing');
                }}
                sx={{ fontWeight: 800, color: ACCENT_DARK, bgcolor: ACCENT, boxShadow: 'none', '&:hover': { bgcolor: '#F0B84D', boxShadow: 'none' } }}
              >
                {isEn ? 'Resume' : '继续游戏'}
              </Button>
              <Button variant="outlined" onClick={openSettings} sx={{ color: '#E5E7EB', borderColor: 'rgba(255,255,255,0.2)' }}>
                {isEn ? 'Settings' : '画面与音效'}
              </Button>
              {!hud.isCoop ? (
                <Button
                  variant="outlined"
                  onClick={() => launchCombat({ difficulty })}
                  sx={{ color: '#E5E7EB', borderColor: 'rgba(255,255,255,0.2)' }}
                >
                  {isEn ? 'Restart' : '重新开始'}
                </Button>
              ) : null}
              <Button variant="outlined" color="warning" onClick={() => returnToBase(true)}>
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
            bgcolor: 'rgba(10, 12, 16, 0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2,
          }}
        >
          <Box
            sx={{
              width: '100%',
              maxWidth: 400,
              p: 2.75,
              borderRadius: 1.5,
              bgcolor: PANEL_BG,
              border: BORDER_SUBTLE,
              textAlign: 'center',
            }}
          >
            <Typography sx={{ fontWeight: 900, fontSize: '1.25rem', color: '#F87171', mb: 0.35 }}>
              {isEn ? 'RUN OVER' : '战斗结束'}
            </Typography>
            <Typography sx={{ fontSize: '0.74rem', color: '#9CA3AF', mb: 1.75 }}>
              {isEn ? DIFFICULTY_MAP[runSummary.difficulty].nameEn : DIFFICULTY_MAP[runSummary.difficulty].nameZh}
              {runSummary.isCoop ? (isEn ? ' · Co-op' : ' · 联机') : ''}
              {runSummary.isNewBest ? (isEn ? ' · NEW BEST' : ' · 新纪录') : ''}
            </Typography>

            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 0.85, mb: 1.5 }}>
              {[
                { label: isEn ? 'Time' : '存活', val: formatTimer(runSummary.elapsedSec), col: '#F3F4F6' },
                { label: isEn ? 'Kills' : '击杀', val: `${runSummary.kills}`, col: '#F3F4F6' },
                { label: isEn ? 'Wave' : '波次', val: `W${runSummary.wave}`, col: '#D1D5DB' },
                { label: isEn ? 'Gold' : '金币', val: `+${runSummary.goldEarned + runSummary.bonusGold}G`, col: ACCENT },
              ].map((s) => (
                <Box key={s.label} sx={{ p: 1, borderRadius: 1, bgcolor: SURFACE_BG, border: BORDER_SUBTLE }}>
                  <Typography sx={{ fontSize: '0.68rem', color: '#9CA3AF' }}>{s.label}</Typography>
                  <Typography sx={{ fontFamily: 'var(--font-mono)', fontWeight: 900, fontSize: '1rem', color: s.col }}>
                    {s.val}
                  </Typography>
                </Box>
              ))}
            </Box>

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
                        justifyContent: 'space-between',
                        fontSize: '0.74rem',
                      }}
                    >
                      <span>
                        #{idx + 1} {m.name}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', color: ACCENT }}>
                        Lv.{m.level} · {m.kills} 杀
                      </span>
                    </Stack>
                  ))}
              </Stack>
            ) : null}

            <Stack direction="row" spacing={1}>
              {!runSummary.isCoop ? (
                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<ReplayRoundedIcon fontSize="small" />}
                  onClick={() => launchCombat({ difficulty })}
                  sx={{ fontWeight: 800, color: ACCENT_DARK, bgcolor: ACCENT, boxShadow: 'none', '&:hover': { bgcolor: '#F0B84D', boxShadow: 'none' } }}
                >
                  {isEn ? 'Retry' : '再来一局'}
                </Button>
              ) : null}
              <Button
                fullWidth
                variant="outlined"
                onClick={() => returnToBase(false)}
                sx={{ color: '#E5E7EB', borderColor: 'rgba(255,255,255,0.25)', fontWeight: 700 }}
              >
                {isEn ? 'Lobby' : '返回大厅'}
              </Button>
            </Stack>
          </Box>
        </Box>
      ) : null}

      {/* =====================================================================
          CLEAN GRAPHICS & AUDIO SETTINGS MODAL
      ===================================================================== */}
      {settingsOpen ? (
        <Box
          onClick={closeSettings}
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 30,
            bgcolor: 'rgba(8, 10, 14, 0.6)',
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
              maxWidth: 450,
              maxHeight: '90%',
              overflowY: 'auto',
              p: 2.25,
              borderRadius: 1.5,
              bgcolor: PANEL_BG,
              border: BORDER_SUBTLE,
            }}
          >
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.75 }}>
              <Typography sx={{ fontWeight: 800, fontSize: '0.96rem' }}>
                {isEn ? 'Settings' : '画面与音效设置'}
              </Typography>
              <IconButton size="small" onClick={closeSettings} sx={{ color: '#9CA3AF' }}>
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </Stack>

            <Stack spacing={1.4}>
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
              </Box>

              <Button
                fullWidth
                variant="contained"
                onClick={closeSettings}
                sx={{ fontWeight: 800, color: ACCENT_DARK, bgcolor: ACCENT, boxShadow: 'none', '&:hover': { bgcolor: '#F0B84D', boxShadow: 'none' } }}
              >
                {isEn ? 'Done' : '确定'}
              </Button>
            </Stack>
          </Box>
        </Box>
      ) : null}
    </Box>
  );
}
