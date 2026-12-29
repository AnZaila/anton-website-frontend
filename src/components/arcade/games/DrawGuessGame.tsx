import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AutoFixHighOutlinedIcon from '@mui/icons-material/AutoFixHighOutlined';
import BrushOutlinedIcon from '@mui/icons-material/BrushOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import DeleteSweepOutlinedIcon from '@mui/icons-material/DeleteSweepOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import PeopleOutlineRoundedIcon from '@mui/icons-material/PeopleOutlineRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import UndoRoundedIcon from '@mui/icons-material/UndoRounded';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { Link, useSearchParams } from 'react-router';

import { api } from '../../../api/client';
import { useSession } from '../../../hooks/usePermission';
import { useI18n } from '../../../i18n';
import { useArcadeStore } from '../../../store/arcade';
import { getToken } from '../../../store/auth';
import { playArcadeSound } from '../../../utils/arcadeAudio';
import {
  ArcadeRoomClient,
  type ArcadeServerMessage,
  type RoomPlayer,
  type RoomState,
} from '../../../utils/arcadeRoom';
import { fireCelebration } from '../../../utils/confetti';
import { saveGuestMatch, shouldSubmitCloudMatch } from '../../../utils/guestMatches';
import { UserGeneratedAvatar } from '../../ColorAvatar';
import { GameStage } from '../GameStage';
import {
  isGuessMatch,
  pickWordChoices,
  type DrawGuessWord,
} from './drawGuessWords';

type PlayMode = 'online' | 'solo';
type GamePhase = 'lobby' | 'choosing' | 'playing' | 'round_end' | 'game_over';

type Stroke = {
  id: string;
  color: string;
  size: number;
  points: [number, number][];
};

type ChatEntry = {
  id: string;
  kind: 'chat' | 'system' | 'correct' | 'hint';
  author?: string;
  text: string;
  at?: string;
};

type SavedRoundSummary = {
  turnIndex: number;
  drawerName: string;
  word: string;
  solvedNames: string[];
};

type RoundInfo = {
  turnIndex: number;
  totalTurns: number;
  drawerId: string;
  wordLen: number;
  categoryZh: string;
  categoryEn: string;
  hintZh: string;
  hintEn: string;
  hintRevealed: boolean;
  durationSec: number;
  endsAt: number;
  solvedIds: string[];
};

const PALETTE = [
  '#18181B',
  '#EF4444',
  '#F97316',
  '#EAB308',
  '#22C55E',
  '#06B6D4',
  '#2563EB',
  '#6366F1',
  '#EC4899',
  '#A16207',
  '#94A3B8',
  '#FFFFFF',
];

const BRUSH_SIZES = [
  { id: 's', size: 0.0045, dot: 6 },
  { id: 'm', size: 0.009, dot: 10 },
  { id: 'l', size: 0.017, dot: 15 },
  { id: 'xl', size: 0.03, dot: 21 },
];

const CANVAS_W = 800;
const CANVAS_H = 560;

function drawStrokeOnCtx(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  if (stroke.points.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineWidth = Math.max(2, stroke.size * CANVAS_W);

  if (stroke.points.length === 1) {
    const [x, y] = stroke.points[0];
    ctx.beginPath();
    ctx.arc(x * CANVAS_W, y * CANVAS_H, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(stroke.points[0][0] * CANVAS_W, stroke.points[0][1] * CANVAS_H);
    for (let i = 1; i < stroke.points.length; i += 1) {
      ctx.lineTo(stroke.points[i][0] * CANVAS_W, stroke.points[i][1] * CANVAS_H);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function redrawCanvas(canvas: HTMLCanvasElement | null, strokes: Stroke[]) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  for (const s of strokes) {
    drawStrokeOnCtx(ctx, s);
  }
}

function PlayerAvatar({ player, size = 26 }: { player: RoomPlayer; size?: number }) {
  const username = typeof player.meta?.username === 'string' ? player.meta.username : '';
  const avatarConfig = typeof player.meta?.avatarConfig === 'string' ? player.meta.avatarConfig : '';
  if (username) {
    return (
      <UserGeneratedAvatar
        username={username}
        avatarConfig={avatarConfig}
        size={size}
        circle
      />
    );
  }
  return (
    <Avatar sx={{ width: size, height: size, fontSize: '0.72rem', fontWeight: 700, flexShrink: 0 }}>
      {player.name.slice(0, 1).toUpperCase()}
    </Avatar>
  );
}

export default function DrawGuessGame() {
  const { locale, t, path } = useI18n();
  const isEn = locale === 'en';
  const session = useSession();
  const [searchParams, setSearchParams] = useSearchParams();
  const recordDrawGuessWin = useArcadeStore((s) => s.recordDrawGuessWin);
  const markPlayed = useArcadeStore((s) => s.markPlayed);

  const defaultName = useMemo(() => {
    const dn = session.data?.user?.displayName?.trim();
    if (dn) return dn.slice(0, 14);
    return `${isEn ? 'Player' : '画手'}${Math.floor(100 + Math.random() * 900)}`;
  }, [session.data?.user?.displayName, isEn]);

  const [playMode, setPlayMode] = useState<PlayMode>('online');
  const [nickname, setNickname] = useState(defaultName);
  const [joinCode, setJoinCode] = useState(() => (searchParams.get('room') || '').toUpperCase().slice(0, 6));
  const [connecting, setConnecting] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);

  // Game settings (host configurable in lobby)
  const [cycles, setCycles] = useState<1 | 2 | 3>(2);
  const [roundSec, setRoundSec] = useState<60 | 75 | 90>(75);

  // Game state
  const [phase, setPhase] = useState<GamePhase>('lobby');
  const [roundInfo, setRoundInfo] = useState<RoundInfo | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [wordChoices, setWordChoices] = useState<DrawGuessWord[]>([]);
  const [secretWord, setSecretWord] = useState<DrawGuessWord | null>(null);
  const [revealedAnswer, setRevealedAnswer] = useState<string>('');
  const [soloPrompt, setSoloPrompt] = useState<DrawGuessWord>(() => pickWordChoices(new Set(), 1)[0]);
  const [timeLeft, setTimeLeft] = useState(0);

  // Drawing tool state
  const [color, setColor] = useState('#18181B');
  const [eraser, setEraser] = useState(false);
  const [brushSize, setBrushSize] = useState(BRUSH_SIZES[1].size);

  // Chat state
  const [chats, setChats] = useState<ChatEntry[]>([]);
  const [guessText, setGuessText] = useState('');
  const [matchSaved, setMatchSaved] = useState(false);

  // Refs for smooth 60fps canvas & WS synchronization
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const pendingPointsRef = useRef<[number, number][]>([]);
  const flushTimerRef = useRef<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const chatsRef = useRef<ChatEntry[]>([]);
  const roundsHistoryRef = useRef<SavedRoundSummary[]>([]);
  const matchStartedAtRef = useRef<string>(new Date().toISOString());
  const matchSavedRef = useRef(false);
  const clientRef = useRef<ArcadeRoomClient | null>(null);
  const roomRef = useRef<RoomState | null>(null);
  const phaseRef = useRef<GamePhase>('lobby');
  const roundInfoRef = useRef<RoundInfo | null>(null);
  const secretWordRef = useRef<DrawGuessWord | null>(null);
  const scoresRef = useRef<Record<string, number>>({});
  const usedWordsRef = useRef<Set<string>>(new Set());
  const roundEndedRef = useRef(false);
  const autoJoinedRef = useRef(false);

  roomRef.current = room;
  phaseRef.current = phase;
  roundInfoRef.current = roundInfo;
  secretWordRef.current = secretWord;
  scoresRef.current = scores;
  chatsRef.current = chats;

  useEffect(() => {
    markPlayed('draw-guess');
  }, [markPlayed]);

  useEffect(() => {
    if (session.data?.user?.displayName) {
      setNickname(session.data.user.displayName.slice(0, 14));
    }
  }, [session.data?.user?.displayName]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [chats.length]);

  const appendChat = useCallback((entry: Omit<ChatEntry, 'id' | 'at'>) => {
    const nextEntry: ChatEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      at: new Date().toISOString(),
    };
    setChats((prev) => {
      const updated = [...prev.slice(-150), nextEntry];
      chatsRef.current = updated;
      return updated;
    });
  }, []);

  const clearLocalCanvas = useCallback(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    redrawCanvas(canvasRef.current, []);
  }, []);

  const isHost = Boolean(room && room.hostId === room.selfId);
  const isDrawer =
    playMode === 'solo' ||
    Boolean(room && roundInfo && roundInfo.drawerId === room.selfId && phase === 'playing');
  const isChoosingDrawer = Boolean(
    room && roundInfo && roundInfo.drawerId === room.selfId && phase === 'choosing',
  );
  const alreadySolved = Boolean(
    room && roundInfo && roundInfo.solvedIds.includes(room.selfId),
  );

  const broadcast = useCallback((payload: Record<string, unknown>) => {
    clientRef.current?.sendFast({ type: 'broadcast', payload });
  }, []);

  const relay = useCallback((payload: Record<string, unknown>) => {
    clientRef.current?.sendFast({ type: 'relay', payload });
  }, []);

  // Host triggers a specific turn
  const hostBeginTurn = useCallback(
    (turnIndex: number, currentRoom: RoomState, currentScores: Record<string, number>, totalTurns: number) => {
      const players = [...currentRoom.players].sort((a, b) => a.slot - b.slot);
      if (players.length < 2) {
        broadcast({ kind: 'back_to_lobby', scores: currentScores });
        return;
      }
      if (turnIndex >= totalTurns) {
        broadcast({ kind: 'game_over', scores: currentScores });
        return;
      }
      const drawer = players[turnIndex % players.length];
      broadcast({
        kind: 'turn_choose',
        turnIndex,
        totalTurns,
        drawerId: drawer.id,
        durationSec: roundSec,
        scores: currentScores,
      });
    },
    [broadcast, roundSec],
  );

  // Drawer finalizes word pick and starts active drawing round
  const drawerStartWithWord = useCallback(
    (word: DrawGuessWord) => {
      const info = roundInfoRef.current;
      const curRoom = roomRef.current;
      if (!info || !curRoom) return;
      usedWordsRef.current.add(word.word);
      setSecretWord(word);
      secretWordRef.current = word;
      roundEndedRef.current = false;
      clearLocalCanvas();
      broadcast({
        kind: 'round_start',
        turnIndex: info.turnIndex,
        totalTurns: info.totalTurns,
        drawerId: curRoom.selfId,
        wordLen: word.word.length,
        categoryZh: word.categoryZh,
        categoryEn: word.categoryEn,
        hintZh: word.hintZh,
        hintEn: word.hintEn,
        durationSec: info.durationSec,
      });
    },
    [broadcast, clearLocalCanvas],
  );

  const finishActiveRound = useCallback(() => {
    if (roundEndedRef.current) return;
    roundEndedRef.current = true;
    const answer = secretWordRef.current?.word || '???';
    broadcast({
      kind: 'round_end',
      answer,
      scores: scoresRef.current,
    });
  }, [broadcast]);

  // Handle incoming room & game events
  const handleWsMessage = useCallback(
    (msg: ArcadeServerMessage) => {
      if (msg.type === 'joined') {
        setConnecting(false);
        setRoomError(null);
        const nextRoom: RoomState = {
          code: msg.code,
          game: msg.game,
          selfId: msg.selfId,
          hostId: msg.hostId,
          players: msg.players,
          meta: msg.meta,
        };
        setRoom(nextRoom);
        setPhase('lobby');
        setRoundInfo(null);
        setSecretWord(null);
        clearLocalCanvas();
        const initScores: Record<string, number> = {};
        for (const p of msg.players) initScores[p.id] = 0;
        setScores(initScores);
        setChats([
          {
            id: 'welcome',
            kind: 'system',
            text: isEn
              ? `Joined room ${msg.code}. Share the invite link so friends can join!`
              : `已进入房间 ${msg.code}，复制邀请链接发给好友即可一起玩！`,
          },
        ]);
        setSearchParams((prev) => {
          const next = new URLSearchParams(prev);
          next.set('room', msg.code);
          return next;
        }, { replace: true });
        return;
      }

      if (msg.type === 'room_update') {
        setRoom((prev) => {
          if (!prev) return prev;
          return { ...prev, hostId: msg.hostId, players: msg.players, meta: msg.meta };
        });
        setScores((prev) => {
          const next = { ...prev };
          for (const p of msg.players) {
            if (next[p.id] == null) next[p.id] = 0;
          }
          return next;
        });
        // If someone joined mid-round, drawer relays existing strokes so late joiner sees the drawing!
        if (
          phaseRef.current === 'playing' &&
          roomRef.current &&
          roundInfoRef.current?.drawerId === roomRef.current.selfId &&
          strokesRef.current.length > 0
        ) {
          relay({ kind: 'canvas_sync', strokes: strokesRef.current });
        }
        return;
      }

      if (msg.type === 'player_left') {
        const leftPlayer = roomRef.current?.players.find((p) => p.id === msg.playerId);
        setRoom((prev) =>
          prev ? { ...prev, hostId: msg.hostId, players: msg.players, meta: msg.meta } : prev,
        );
        if (leftPlayer) {
          appendChat({
            kind: 'system',
            text: isEn ? `${leftPlayer.name} left the room.` : `${leftPlayer.name} 离开了房间。`,
          });
        }
        if (msg.players.length < 2 && phaseRef.current !== 'lobby') {
          setPhase('lobby');
          setRoundInfo(null);
          setSecretWord(null);
          appendChat({
            kind: 'system',
            text: isEn ? 'Waiting for at least 2 players to continue.' : '房间人数不足 2 人，已返回大厅等待好友加入。',
          });
        } else if (
          phaseRef.current !== 'lobby' &&
          roundInfoRef.current?.drawerId === msg.playerId &&
          msg.hostId === roomRef.current?.selfId
        ) {
          // Drawer disconnected -> host skips to next turn
          const nextRoom: RoomState = {
            ...(roomRef.current as RoomState),
            hostId: msg.hostId,
            players: msg.players,
          };
          hostBeginTurn(
            roundInfoRef.current.turnIndex + 1,
            nextRoom,
            scoresRef.current,
            roundInfoRef.current.totalTurns,
          );
        }
        return;
      }

      if (msg.type === 'error') {
        setConnecting(false);
        const errMap: Record<string, string> = {
          ROOM_NOT_FOUND: t.arcadeOnlineErrNotFound,
          ROOM_FULL: t.arcadeOnlineErrFull,
          INVALID_CODE: t.arcadeOnlineErrCode,
        };
        setRoomError(errMap[msg.code] || msg.message || t.arcadeOnlineErrConnect);
        return;
      }

      if (msg.type !== 'broadcast' && msg.type !== 'relay') return;
      const p = msg.payload as Record<string, unknown> | null;
      if (!p || typeof p.kind !== 'string') return;

      switch (p.kind) {
        case 'turn_choose': {
          const turnIndex = Number(p.turnIndex) || 0;
          const totalTurns = Number(p.totalTurns) || 1;
          const drawerId = String(p.drawerId || '');
          const durationSec = Number(p.durationSec) || 75;
          if (turnIndex === 0) {
            roundsHistoryRef.current = [];
            matchStartedAtRef.current = new Date().toISOString();
            matchSavedRef.current = false;
            setMatchSaved(false);
          }
          if (p.scores && typeof p.scores === 'object') {
            setScores(p.scores as Record<string, number>);
          }
          clearLocalCanvas();
          setSecretWord(null);
          secretWordRef.current = null;
          setRevealedAnswer('');
          roundEndedRef.current = false;
          setPhase('choosing');
          setTimeLeft(12);
          setRoundInfo({
            turnIndex,
            totalTurns,
            drawerId,
            wordLen: 0,
            categoryZh: '',
            categoryEn: '',
            hintZh: '',
            hintEn: '',
            hintRevealed: false,
            durationSec,
            endsAt: Date.now() + 12_000,
            solvedIds: [],
          });
          const drawerName = roomRef.current?.players.find((pl) => pl.id === drawerId)?.name ?? 'P1';
          appendChat({
            kind: 'system',
            text: isEn
              ? `Round ${turnIndex + 1}/${totalTurns}: ${drawerName} is picking a word...`
              : `第 ${turnIndex + 1}/${totalTurns} 轮：${drawerName} 正在选题...`,
          });
          if (roomRef.current?.selfId === drawerId) {
            setWordChoices(pickWordChoices(usedWordsRef.current, 3));
          } else {
            setWordChoices([]);
          }
          return;
        }

        case 'round_start': {
          const durationSec = Number(p.durationSec) || 75;
          clearLocalCanvas();
          roundEndedRef.current = false;
          setPhase('playing');
          setTimeLeft(durationSec);
          setRoundInfo({
            turnIndex: Number(p.turnIndex) || 0,
            totalTurns: Number(p.totalTurns) || 1,
            drawerId: String(p.drawerId || ''),
            wordLen: Number(p.wordLen) || 2,
            categoryZh: String(p.categoryZh || ''),
            categoryEn: String(p.categoryEn || ''),
            hintZh: String(p.hintZh || ''),
            hintEn: String(p.hintEn || ''),
            hintRevealed: false,
            durationSec,
            endsAt: Date.now() + durationSec * 1000,
            solvedIds: [],
          });
          playArcadeSound('click');
          return;
        }

        case 'stroke_seg': {
          if (msg.from === roomRef.current?.selfId) return;
          const id = String(p.id || '');
          const strokeColor = String(p.color || '#18181B');
          const size = Number(p.size) || 0.009;
          const pts = Array.isArray(p.points) ? (p.points as [number, number][]) : [];
          if (!id || pts.length === 0) return;
          const existing = strokesRef.current.find((s) => s.id === id);
          if (existing) {
            const last = existing.points[existing.points.length - 1];
            existing.points.push(...pts);
            const ctx = canvasRef.current?.getContext('2d');
            if (ctx) {
              drawStrokeOnCtx(ctx, {
                id,
                color: existing.color,
                size: existing.size,
                points: last ? [last, ...pts] : pts,
              });
            }
          } else {
            const fresh: Stroke = { id, color: strokeColor, size, points: [...pts] };
            strokesRef.current.push(fresh);
            const ctx = canvasRef.current?.getContext('2d');
            if (ctx) drawStrokeOnCtx(ctx, fresh);
          }
          return;
        }

        case 'canvas_undo': {
          if (msg.from === roomRef.current?.selfId) return;
          strokesRef.current.pop();
          redrawCanvas(canvasRef.current, strokesRef.current);
          return;
        }

        case 'canvas_clear': {
          if (msg.from === roomRef.current?.selfId) return;
          clearLocalCanvas();
          return;
        }

        case 'canvas_sync': {
          if (msg.from === roomRef.current?.selfId) return;
          if (Array.isArray(p.strokes)) {
            strokesRef.current = p.strokes as Stroke[];
            redrawCanvas(canvasRef.current, strokesRef.current);
          }
          return;
        }

        case 'reveal_hint': {
          setRoundInfo((prev) => (prev ? { ...prev, hintRevealed: true } : prev));
          const text = String(p.hint || '');
          if (text) {
            appendChat({
              kind: 'hint',
              text: isEn ? `Hint: ${text}` : `画手提示：${text}`,
            });
          }
          return;
        }

        case 'guess_submit': {
          const senderId = String(p.playerId || '');
          const senderName = String(p.playerName || '');
          const text = String(p.text || '').trim();
          const info = roundInfoRef.current;
          const curRoom = roomRef.current;
          if (!text || !info || !curRoom) return;

          // Drawer evaluates the guess authoritatively against secretWord!
          if (curRoom.selfId === info.drawerId && secretWordRef.current && phaseRef.current === 'playing') {
            if (info.solvedIds.includes(senderId)) return;
            if (isGuessMatch(text, secretWordRef.current)) {
              const remainRatio = Math.max(0.25, (info.endsAt - Date.now()) / (info.durationSec * 1000));
              const guesserPts = Math.round(60 + 80 * remainRatio);
              const drawerPts = 35;
              const nextSolved = [...info.solvedIds, senderId];
              const nextScores: Record<string, number> = {
                ...scoresRef.current,
                [senderId]: (scoresRef.current[senderId] ?? 0) + guesserPts,
                [info.drawerId]: (scoresRef.current[info.drawerId] ?? 0) + drawerPts,
              };
              broadcast({
                kind: 'guess_correct',
                playerId: senderId,
                playerName: senderName,
                guesserPts,
                drawerPts,
                solvedIds: nextSolved,
                scores: nextScores,
              });
              const nonDrawers = curRoom.players.filter((pl) => pl.id !== info.drawerId);
              if (nonDrawers.every((pl) => nextSolved.includes(pl.id))) {
                window.setTimeout(() => finishActiveRound(), 700);
              }
              return;
            }
            // Wrong guess -> broadcast openly to chat
            broadcast({ kind: 'chat_msg', playerName: senderName, text });
          }
          return;
        }

        case 'chat_msg': {
          appendChat({
            kind: 'chat',
            author: String(p.playerName || ''),
            text: String(p.text || ''),
          });
          return;
        }

        case 'guess_correct': {
          const playerName = String(p.playerName || '');
          const guesserPts = Number(p.guesserPts) || 80;
          const solvedIds = Array.isArray(p.solvedIds) ? (p.solvedIds as string[]) : [];
          if (p.scores && typeof p.scores === 'object') {
            setScores(p.scores as Record<string, number>);
          }
          setRoundInfo((prev) => (prev ? { ...prev, solvedIds } : prev));
          playArcadeSound('win');
          appendChat({
            kind: 'correct',
            text: isEn
              ? `${playerName} guessed it! (+${guesserPts} pts)`
              : `${playerName} 猜中答案！+${guesserPts} 分`,
          });
          if (p.playerId === roomRef.current?.selfId) {
            fireCelebration();
          }
          return;
        }

        case 'round_end': {
          const answer = String(p.answer || '');
          if (p.scores && typeof p.scores === 'object') {
            setScores(p.scores as Record<string, number>);
          }
          const info = roundInfoRef.current;
          const curRoom = roomRef.current;
          if (info && curRoom) {
            const drawerName =
              curRoom.players.find((pl) => pl.id === info.drawerId)?.name ?? 'P1';
            const solvedNames = info.solvedIds
              .map((sid) => curRoom.players.find((pl) => pl.id === sid)?.name)
              .filter((n): n is string => Boolean(n));
            roundsHistoryRef.current = [
              ...roundsHistoryRef.current.filter((r) => r.turnIndex !== info.turnIndex),
              { turnIndex: info.turnIndex, drawerName, word: answer, solvedNames },
            ];
          }
          setRevealedAnswer(answer);
          setPhase('round_end');
          setTimeLeft(4);
          appendChat({
            kind: 'system',
            text: isEn ? `Round over! The answer was "${answer}".` : `本轮结束！正确答案是「${answer}」。`,
          });
          return;
        }

        case 'game_over': {
          const finalScores =
            p.scores && typeof p.scores === 'object'
              ? (p.scores as Record<string, number>)
              : scoresRef.current;
          setScores(finalScores);
          const curRoom = roomRef.current;
          const selfId = curRoom?.selfId;
          if (selfId) {
            const topScore = Math.max(0, ...Object.values(finalScores));
            if (topScore > 0 && (finalScores[selfId] ?? 0) === topScore) {
              recordDrawGuessWin();
              fireCelebration();
            }
          }
          // Persist match record: logged-in rooms save once to cloud; guests save locally in browser only
          if (curRoom && !matchSavedRef.current) {
            matchSavedRef.current = true;
            const ranked = [...curRoom.players].sort(
              (a, b) => (finalScores[b.id] ?? 0) - (finalScores[a.id] ?? 0) || a.slot - b.slot,
            );
            const topScore = ranked.length > 0 ? (finalScores[ranked[0].id] ?? 0) : 0;
            const winner = ranked[0];
            const playersPayload = ranked.map((pl, idx) => ({
              id: pl.id,
              name: pl.name,
              username: typeof pl.meta?.username === 'string' ? pl.meta.username : undefined,
              avatarConfig: typeof pl.meta?.avatarConfig === 'string' ? pl.meta.avatarConfig : undefined,
              score: finalScores[pl.id] ?? 0,
              rank: idx + 1,
              slot: pl.slot,
              isWinner: idx === 0 && topScore > 0,
            }));
            const chatLogsPayload = chatsRef.current.slice(-160).map((c) => ({
              kind: c.kind,
              author: c.author,
              text: c.text,
              at: c.at,
            }));
            const summaryText = winner
              ? `${ranked.length} 人对局 · 共 ${roundsHistoryRef.current.length} 轮 · 冠军 ${winner.name} (${topScore} 分)`
              : `${ranked.length} 人对局`;
            const matchPayload = {
              game: 'draw-guess' as const,
              roomCode: curRoom.code,
              winnerName: winner?.name ?? '',
              summary: summaryText,
              players: playersPayload,
              chatLogs: chatLogsPayload,
              result: {
                rounds: roundsHistoryRef.current,
                totalRounds: roundsHistoryRef.current.length,
              },
              startedAt: matchStartedAtRef.current,
              endedAt: new Date().toISOString(),
            };
            const signedIn = Boolean(getToken());
            if (!signedIn) {
              saveGuestMatch(matchPayload);
              setMatchSaved(true);
            } else if (shouldSubmitCloudMatch(curRoom.players, curRoom.selfId, true)) {
              void api
                .post('/arcade/matches', matchPayload)
                .then(() => setMatchSaved(true))
                .catch(() => {
                  /* non-blocking */
                });
            } else {
              // Another logged-in player in this room submitted the shared cloud record
              setMatchSaved(true);
            }
          }
          setPhase('game_over');
          playArcadeSound('win');
          return;
        }

        case 'back_to_lobby': {
          setPhase('lobby');
          setRoundInfo(null);
          setSecretWord(null);
          clearLocalCanvas();
          return;
        }
      }
    },
    [appendChat, broadcast, clearLocalCanvas, finishActiveRound, hostBeginTurn, isEn, recordDrawGuessWin, relay, setSearchParams, t],
  );

  // Clean up WS on unmount
  useEffect(() => {
    return () => {
      if (flushTimerRef.current !== null) window.clearTimeout(flushTimerRef.current);
      clientRef.current?.close();
    };
  }, []);

  // Countdown tick for choosing / playing / round_end phases
  useEffect(() => {
    if (playMode !== 'online' || !room) return;
    if (phase !== 'choosing' && phase !== 'playing' && phase !== 'round_end') return;

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - 1);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [playMode, room, phase]);

  // Handle timer expiry transitions (authoritative drawer / host)
  useEffect(() => {
    if (playMode !== 'online' || !room || timeLeft > 0) return;

    if (phase === 'choosing' && isChoosingDrawer && wordChoices.length > 0) {
      drawerStartWithWord(wordChoices[0]);
    } else if (phase === 'playing' && isDrawer) {
      finishActiveRound();
    } else if (phase === 'round_end' && isHost && roundInfo) {
      hostBeginTurn(roundInfo.turnIndex + 1, room, scoresRef.current, roundInfo.totalTurns);
    }
  }, [
    playMode,
    room,
    timeLeft,
    phase,
    isChoosingDrawer,
    wordChoices,
    drawerStartWithWord,
    isDrawer,
    finishActiveRound,
    isHost,
    roundInfo,
    hostBeginTurn,
  ]);

  // Auto-reveal hint halfway through round
  useEffect(() => {
    if (
      playMode === 'online' &&
      phase === 'playing' &&
      isDrawer &&
      roundInfo &&
      !roundInfo.hintRevealed &&
      timeLeft > 0 &&
      timeLeft <= Math.floor(roundInfo.durationSec / 2)
    ) {
      broadcast({
        kind: 'reveal_hint',
        hint: isEn ? roundInfo.hintEn : roundInfo.hintZh,
      });
    }
  }, [playMode, phase, isDrawer, roundInfo, timeLeft, broadcast, isEn]);

  const ensureClient = useCallback(() => {
    if (!clientRef.current) {
      clientRef.current = new ArcadeRoomClient({
        onMessage: handleWsMessage,
        onClose: () => {
          setConnecting(false);
        },
        onError: () => {
          setConnecting(false);
          setRoomError(t.arcadeOnlineErrConnect);
        },
      });
    }
    return clientRef.current;
  }, [handleWsMessage, t.arcadeOnlineErrConnect]);

  const buildPlayerMeta = useCallback(() => {
    const user = session.data?.user;
    if (!user) return {};
    return {
      username: user.username,
      avatarConfig: user.avatarConfig ?? '',
    };
  }, [session.data?.user]);

  const handleCreateRoom = useCallback(async () => {
    setRoomError(null);
    setConnecting(true);
    try {
      const client = ensureClient();
      await client.send({
        type: 'create',
        game: 'draw-guess',
        name: nickname.trim() || defaultName,
        playerMeta: buildPlayerMeta(),
      });
    } catch {
      setConnecting(false);
      setRoomError(t.arcadeOnlineErrConnect);
    }
  }, [buildPlayerMeta, defaultName, ensureClient, nickname, t.arcadeOnlineErrConnect]);

  const handleJoinRoom = useCallback(
    async (explicitCode?: string) => {
      const code = (explicitCode ?? joinCode).trim().toUpperCase();
      if (code.length < 4) {
        setRoomError(t.arcadeOnlineErrCode);
        return;
      }
      setRoomError(null);
      setConnecting(true);
      try {
        const client = ensureClient();
        await client.send({
          type: 'join',
          game: 'draw-guess',
          code,
          name: nickname.trim() || defaultName,
          playerMeta: buildPlayerMeta(),
        });
      } catch {
        setConnecting(false);
        setRoomError(t.arcadeOnlineErrConnect);
      }
    },
    [buildPlayerMeta, defaultName, ensureClient, joinCode, nickname, t.arcadeOnlineErrCode, t.arcadeOnlineErrConnect],
  );

  // Sync logged-in user's avatar & username if session resolves after auto-joining a room
  useEffect(() => {
    const user = session.data?.user;
    if (!room || !user) return;
    clientRef.current?.sendFast({
      type: 'update_player',
      meta: {
        username: user.username,
        avatarConfig: user.avatarConfig ?? '',
      },
    });
  }, [room?.code, session.data?.user?.username, session.data?.user?.avatarConfig]);

  // Auto-join if ?room=XXXXXX present in URL
  useEffect(() => {
    const paramRoom = (searchParams.get('room') || '').trim().toUpperCase();
    if (paramRoom.length >= 4 && !autoJoinedRef.current && !room) {
      autoJoinedRef.current = true;
      setJoinCode(paramRoom);
      void handleJoinRoom(paramRoom);
    }
  }, [handleJoinRoom, room, searchParams]);

  const handleLeaveRoom = useCallback(() => {
    clientRef.current?.sendFast({ type: 'leave' });
    clientRef.current?.close();
    clientRef.current = null;
    setRoom(null);
    setPhase('lobby');
    setRoundInfo(null);
    setSecretWord(null);
    clearLocalCanvas();
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('room');
      return next;
    }, { replace: true });
  }, [clearLocalCanvas, setSearchParams]);

  const handleStartMatch = useCallback(() => {
    if (!room || !isHost || room.players.length < 2) return;
    usedWordsRef.current.clear();
    const freshScores: Record<string, number> = {};
    for (const p of room.players) freshScores[p.id] = 0;
    const totalTurns = room.players.length * cycles;
    hostBeginTurn(0, room, freshScores, totalTurns);
  }, [cycles, hostBeginTurn, isHost, room]);

  // Pointer drawing handlers
  const getNormalizedPoint = (event: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    return [Number(x.toFixed(4)), Number(y.toFixed(4))];
  };

  const flushPendingPoints = useCallback(() => {
    flushTimerRef.current = null;
    const stroke = activeStrokeRef.current;
    const pts = pendingPointsRef.current;
    if (!stroke || pts.length === 0) return;
    pendingPointsRef.current = [];
    if (playMode === 'online' && roomRef.current) {
      relay({
        kind: 'stroke_seg',
        id: stroke.id,
        color: stroke.color,
        size: stroke.size,
        points: pts,
      });
    }
  }, [playMode, relay]);

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawer) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const pt = getNormalizedPoint(event);
    const stroke: Stroke = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      color: eraser ? '#FFFFFF' : color,
      size: eraser ? Math.max(brushSize * 1.8, 0.02) : brushSize,
      points: [pt],
    };
    activeStrokeRef.current = stroke;
    strokesRef.current.push(stroke);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawStrokeOnCtx(ctx, stroke);

    pendingPointsRef.current = [pt];
    flushPendingPoints();
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const stroke = activeStrokeRef.current;
    if (!isDrawer || !stroke) return;
    const pt = getNormalizedPoint(event);
    const prev = stroke.points[stroke.points.length - 1];
    if (prev && Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) < 0.0025) return;

    stroke.points.push(pt);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      drawStrokeOnCtx(ctx, {
        id: stroke.id,
        color: stroke.color,
        size: stroke.size,
        points: prev ? [prev, pt] : [pt],
      });
    }

    pendingPointsRef.current.push(pt);
    if (flushTimerRef.current === null) {
      flushTimerRef.current = window.setTimeout(flushPendingPoints, 32);
    }
  };

  const onPointerUp = () => {
    if (!activeStrokeRef.current) return;
    if (flushTimerRef.current !== null) {
      window.clearTimeout(flushTimerRef.current);
      flushPendingPoints();
    }
    activeStrokeRef.current = null;
  };

  const handleUndo = () => {
    if (!isDrawer || strokesRef.current.length === 0) return;
    strokesRef.current.pop();
    redrawCanvas(canvasRef.current, strokesRef.current);
    if (playMode === 'online' && room) relay({ kind: 'canvas_undo' });
  };

  const handleClear = () => {
    if (!isDrawer) return;
    clearLocalCanvas();
    if (playMode === 'online' && room) relay({ kind: 'canvas_clear' });
  };

  const handleSendGuess = (event: React.FormEvent) => {
    event.preventDefault();
    const text = guessText.trim();
    if (!text || !room) return;
    setGuessText('');

    const selfName = room.players.find((p) => p.id === room.selfId)?.name ?? nickname;
    if (phase === 'playing' && !isDrawer && !alreadySolved) {
      broadcast({
        kind: 'guess_submit',
        playerId: room.selfId,
        playerName: selfName,
        text,
      });
    } else {
      broadcast({
        kind: 'chat_msg',
        playerName: selfName,
        text,
      });
    }
  };

  const copyRoom = (kind: 'code' | 'link') => {
    if (!room) return;
    const text =
      kind === 'code'
        ? room.code
        : `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    void navigator.clipboard?.writeText(text);
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1600);
  };

  // Initialize white canvas when mounted or mode switches
  useEffect(() => {
    redrawCanvas(canvasRef.current, strokesRef.current);
  }, [playMode, phase, room?.code]);

  const sortedPlayers = useMemo(() => {
    if (!room) return [];
    return [...room.players].sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0) || a.slot - b.slot);
  }, [room, scores]);

  const stageStats = useMemo(() => {
    if (playMode === 'solo') {
      return [
        { label: isEn ? 'Mode' : '模式', value: isEn ? 'Solo Sketch' : '自由涂鸦' },
        { label: isEn ? 'Prompt' : '练习词', value: soloPrompt.word, highlight: true },
      ];
    }
    return [
      { label: isEn ? 'Room' : '房间', value: room ? room.code : '--' },
      { label: isEn ? 'Players' : '人数', value: room ? `${room.players.length}/8` : '0/8' },
      {
        label: isEn ? 'Timer' : '倒计时',
        value: phase === 'playing' || phase === 'choosing' ? `${timeLeft}s` : '--',
        highlight: phase === 'playing' && timeLeft <= 15,
      },
    ];
  }, [isEn, phase, playMode, room, soloPrompt.word, timeLeft]);

  return (
    <GameStage
      title={t.arcadeDrawGuessTitle}
      tag={t.arcadeGenreParty}
      stats={stageStats}
      hint={t.arcadeDrawGuessHint}
      maxWidth={1120}
      onRestart={() => {
        if (playMode === 'solo') {
          clearLocalCanvas();
          setSoloPrompt(pickWordChoices(new Set([soloPrompt.word]), 1)[0]);
        } else if (room && isHost) {
          handleStartMatch();
        } else {
          clearLocalCanvas();
        }
      }}
      controls={
        <ToggleButtonGroup
          exclusive
          size="small"
          value={playMode}
          onChange={(_e, next: PlayMode | null) => {
            if (!next) return;
            setPlayMode(next);
            setRoomError(null);
          }}
        >
          <ToggleButton value="online">
            <PeopleOutlineRoundedIcon fontSize="small" sx={{ mr: 0.5 }} />
            {isEn ? 'Online (2–8P)' : '好友联机'}
          </ToggleButton>
          <ToggleButton value="solo">
            <PaletteOutlinedIcon fontSize="small" sx={{ mr: 0.5 }} />
            {isEn ? 'Solo Sketch' : '单人涂鸦'}
          </ToggleButton>
        </ToggleButtonGroup>
      }
    >
      {roomError ? (
        <Alert severity="error" onClose={() => setRoomError(null)}>
          {roomError}
        </Alert>
      ) : null}

      {/* Online room creation / join lobby */}
      {playMode === 'online' && !room ? (
        <Card variant="outlined" sx={{ bgcolor: 'action.hover' }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
            <Stack spacing={2.5} sx={{ maxWidth: 520, mx: 'auto' }}>
              <Stack spacing={0.5} sx={{ textAlign: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {isEn ? 'Create or Join a Draw & Guess Room' : '创建或加入联机房间（支持 2–8 人）'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {isEn
                    ? 'Start a room and send the 6-character code or link to friends to play in real time.'
                    : '输入昵称后创建房间，把 6 位房间码或邀请链接发给好友即可实时联机。'}
                </Typography>
              </Stack>

              <TextField
                size="small"
                fullWidth
                label={isEn ? 'Your Nickname' : '你的昵称'}
                value={nickname}
                onChange={(e) => setNickname(e.target.value.slice(0, 14))}
              />

              <Button
                variant="contained"
                size="large"
                disabled={connecting}
                onClick={() => void handleCreateRoom()}
              >
                {connecting ? t.arcadeOnlineConnecting : t.arcadeOnlineCreate}
              </Button>

              <Divider>{isEn ? 'OR' : '或者'}</Divider>

              <Stack direction="row" spacing={1}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder={t.arcadeOnlineCodePlaceholder}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                  slotProps={{
                    htmlInput: { style: { fontFamily: 'var(--font-mono)', fontWeight: 700, letterSpacing: '0.12em' } },
                  }}
                />
                <Button
                  variant="outlined"
                  disabled={connecting || joinCode.trim().length < 4}
                  onClick={() => void handleJoinRoom()}
                  sx={{ px: 3, whiteSpace: 'nowrap' }}
                >
                  {t.arcadeOnlineJoin}
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={2}>
          {/* Online room top bar */}
          {playMode === 'online' && room ? (
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.25}
              sx={{
                alignItems: { xs: 'flex-start', sm: 'center' },
                justifyContent: 'space-between',
                p: 1.5,
                borderRadius: 2,
                border: 1,
                borderColor: 'divider',
                bgcolor: 'action.hover',
              }}
            >
              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Chip
                  size="small"
                  color="primary"
                  label={`${t.arcadeOnlineRoomLabel}: ${room.code}`}
                  sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                />
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={copied === 'code' ? <CheckRoundedIcon fontSize="small" /> : <ContentCopyRoundedIcon fontSize="small" />}
                  onClick={() => copyRoom('code')}
                >
                  {copied === 'code' ? t.arcadeOnlineCopied : t.arcadeOnlineCopyCode}
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={copied === 'link' ? <CheckRoundedIcon fontSize="small" /> : <LinkRoundedIcon fontSize="small" />}
                  onClick={() => copyRoom('link')}
                >
                  {copied === 'link' ? t.arcadeOnlineCopied : t.arcadeOnlineCopyLink}
                </Button>
              </Stack>

              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Button
                  component={Link}
                  to={path('/arcade/history')}
                  size="small"
                  variant="text"
                  startIcon={<HistoryRoundedIcon fontSize="small" />}
                >
                  {isEn ? 'Match History' : '对局记录'}
                </Button>
                <Button
                  size="small"
                  color="error"
                  variant="text"
                  startIcon={<LogoutRoundedIcon fontSize="small" />}
                  onClick={handleLeaveRoom}
                >
                  {t.arcadeOnlineLeave}
                </Button>
              </Stack>
            </Stack>
          ) : null}

          {/* Main 2-column stage: Left = Prompt + Canvas + Toolbar, Right = Players + Live Chat */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns:
                playMode === 'solo'
                  ? 'minmax(0, 1fr)'
                  : { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.55fr) minmax(260px, 0.85fr)' },
              gap: 2,
              alignItems: 'start',
            }}
          >
            <Stack spacing={1.5}>
              {/* Prompt / Status Banner */}
              {playMode === 'solo' ? (
                <Stack
                  direction="row"
                  spacing={1.5}
                  sx={{
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 2,
                    py: 1.25,
                    borderRadius: 2,
                    border: 1,
                    borderColor: 'divider',
                    bgcolor: 'action.hover',
                    flexWrap: 'wrap',
                  }}
                >
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Typography variant="body2" color="text.secondary">
                      {isEn ? 'Draw prompt:' : '自由练习词：'}
                    </Typography>
                    <Typography variant="subtitle1" color="primary.main" sx={{ fontWeight: 800 }}>
                      {soloPrompt.word}
                    </Typography>
                    <Chip size="small" variant="outlined" label={isEn ? soloPrompt.categoryEn : soloPrompt.categoryZh} />
                  </Stack>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => {
                      clearLocalCanvas();
                      setSoloPrompt(pickWordChoices(new Set([soloPrompt.word]), 1)[0]);
                    }}
                  >
                    {isEn ? 'New Prompt' : '换一个词'}
                  </Button>
                </Stack>
              ) : phase === 'playing' && roundInfo ? (
                <Stack
                  direction="row"
                  spacing={1.5}
                  sx={{
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 2,
                    py: 1.25,
                    borderRadius: 2,
                    border: 1,
                    borderColor: 'divider',
                    bgcolor: 'action.hover',
                    flexWrap: 'wrap',
                  }}
                >
                  {isDrawer && secretWord ? (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <Chip size="small" color="primary" label={isEn ? 'Your word' : '本轮题目'} />
                      <Typography variant="h6" color="primary.main" sx={{ fontWeight: 800 }}>
                        {secretWord.word}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        ({isEn ? secretWord.categoryEn : secretWord.categoryZh} · {secretWord.word.length}
                        {isEn ? ' chars' : ' 个字'})
                      </Typography>
                    </Stack>
                  ) : (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <Chip
                        size="small"
                        variant="outlined"
                        label={`${isEn ? roundInfo.categoryEn : roundInfo.categoryZh} · ${roundInfo.wordLen}${isEn ? ' chars' : ' 个字'}`}
                      />
                      {roundInfo.hintRevealed ? (
                        <Typography variant="body2" color="warning.main" sx={{ fontWeight: 600 }}>
                          {isEn ? `Clue: ${roundInfo.hintEn}` : `线索：${roundInfo.hintZh}`}
                        </Typography>
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          {isEn ? 'Guess the drawing in chat!' : '看画并在右侧输入答案！'}
                        </Typography>
                      )}
                    </Stack>
                  )}

                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    {isDrawer && !roundInfo.hintRevealed ? (
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<LightbulbOutlinedIcon fontSize="small" />}
                        onClick={() =>
                          broadcast({
                            kind: 'reveal_hint',
                            hint: isEn ? roundInfo.hintEn : roundInfo.hintZh,
                          })
                        }
                      >
                        {isEn ? 'Give Hint' : '发提示'}
                      </Button>
                    ) : null}
                    <Chip
                      size="small"
                      color={timeLeft <= 15 ? 'error' : 'default'}
                      label={`${timeLeft}s`}
                      sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                    />
                  </Stack>
                </Stack>
              ) : null}

              {/* Canvas Stage */}
              <Box
                sx={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: `${CANVAS_W} / ${CANVAS_H}`,
                  borderRadius: 2.5,
                  overflow: 'hidden',
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: '#FFFFFF',
                }}
              >
                <Box
                  component="canvas"
                  ref={canvasRef}
                  width={CANVAS_W}
                  height={CANVAS_H}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                  sx={{
                    width: '100%',
                    height: '100%',
                    display: 'block',
                    touchAction: 'none',
                    cursor: isDrawer ? 'crosshair' : 'default',
                  }}
                />

                {/* Overlay for Online Lobby / Choosing / Round End / Game Over */}
                {playMode === 'online' && phase !== 'playing' ? (
                  <Box
                    sx={(theme) => ({
                      position: 'absolute',
                      inset: 0,
                      display: 'grid',
                      placeItems: 'center',
                      p: 2.5,
                      bgcolor: alpha(theme.palette.background.paper, 0.9),
                      backdropFilter: 'blur(6px)',
                    })}
                  >
                    {phase === 'lobby' && room ? (
                      <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', maxWidth: 420 }}>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          {isEn ? 'Waiting in Lobby' : '等待开局'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {room.players.length < 2
                            ? isEn
                              ? 'Share the room code or invite link—at least 2 players are needed to start.'
                              : '至少需要 2 位玩家才能开始，快把房间码或邀请链接发给好友吧！'
                            : isHost
                              ? isEn
                                ? `${room.players.length} players ready. Configure rounds and hit Start!`
                                : `已有 ${room.players.length} 位玩家就位，房主可以随时开始游戏！`
                              : isEn
                                ? 'Waiting for the room host to start the game...'
                                : '等待房主点击开始游戏...'}
                        </Typography>

                        {isHost ? (
                          <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
                            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', justifyContent: 'center' }}>
                              <ToggleButtonGroup
                                exclusive
                                size="small"
                                value={cycles}
                                onChange={(_e, v: 1 | 2 | 3 | null) => v && setCycles(v)}
                              >
                                <ToggleButton value={1}>{isEn ? '1 Cycle' : '每人 1 轮'}</ToggleButton>
                                <ToggleButton value={2}>{isEn ? '2 Cycles' : '每人 2 轮'}</ToggleButton>
                                <ToggleButton value={3}>{isEn ? '3 Cycles' : '每人 3 轮'}</ToggleButton>
                              </ToggleButtonGroup>
                              <ToggleButtonGroup
                                exclusive
                                size="small"
                                value={roundSec}
                                onChange={(_e, v: 60 | 75 | 90 | null) => v && setRoundSec(v)}
                              >
                                <ToggleButton value={60}>60s</ToggleButton>
                                <ToggleButton value={75}>75s</ToggleButton>
                                <ToggleButton value={90}>90s</ToggleButton>
                              </ToggleButtonGroup>
                            </Stack>

                            <Button
                              variant="contained"
                              size="large"
                              startIcon={<PlayArrowRoundedIcon />}
                              disabled={room.players.length < 2}
                              onClick={handleStartMatch}
                            >
                              {isEn ? 'Start Match' : '开始你画我猜'}
                            </Button>
                          </Stack>
                        ) : null}
                      </Stack>
                    ) : null}

                    {phase === 'choosing' ? (
                      isChoosingDrawer ? (
                        <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', width: '100%', maxWidth: 460 }}>
                          <Typography variant="h6" sx={{ fontWeight: 700 }}>
                            {isEn ? `Pick a word to draw (${timeLeft}s)` : `请选择你要画的题目（${timeLeft}s）`}
                          </Typography>
                          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ width: '100%' }}>
                            {wordChoices.map((w) => (
                              <Button
                                key={w.word}
                                fullWidth
                                variant="outlined"
                                onClick={() => drawerStartWithWord(w)}
                                sx={{ py: 1.75, flexDirection: 'column', gap: 0.5 }}
                              >
                                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                                  {w.word}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {isEn ? w.categoryEn : w.categoryZh} · {w.word.length}
                                  {isEn ? ' chars' : ' 字'}
                                </Typography>
                              </Button>
                            ))}
                          </Stack>
                        </Stack>
                      ) : (
                        <Stack spacing={1} sx={{ alignItems: 'center', textAlign: 'center' }}>
                          <Typography variant="h6" sx={{ fontWeight: 700 }}>
                            {isEn
                              ? `${room?.players.find((p) => p.id === roundInfo?.drawerId)?.name ?? ''} is choosing a word...`
                              : `${room?.players.find((p) => p.id === roundInfo?.drawerId)?.name ?? ''} 正在选题...`}
                          </Typography>
                          <Chip size="small" label={`${timeLeft}s`} sx={{ fontFamily: 'var(--font-mono)' }} />
                        </Stack>
                      )
                    ) : null}

                    {phase === 'round_end' ? (
                      <Stack spacing={1.5} sx={{ alignItems: 'center', textAlign: 'center' }}>
                        <Typography variant="body2" color="text.secondary">
                          {isEn ? 'The secret word was' : '本轮正确答案'}
                        </Typography>
                        <Typography variant="h4" color="primary.main" sx={{ fontWeight: 800 }}>
                          {revealedAnswer}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {isEn ? `Next round in ${timeLeft}s...` : `${timeLeft} 秒后进入下一轮...`}
                        </Typography>
                      </Stack>
                    ) : null}

                    {phase === 'game_over' ? (
                      <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', width: '100%', maxWidth: 380 }}>
                        <EmojiEventsOutlinedIcon sx={{ fontSize: 44, color: 'warning.main' }} />
                        <Typography variant="h5" sx={{ fontWeight: 800 }}>
                          {isEn ? 'Final Standings' : '本局排行榜'}
                        </Typography>
                        <Stack spacing={1} sx={{ width: '100%' }}>
                          {sortedPlayers.map((pl, idx) => (
                            <Stack
                              key={pl.id}
                              direction="row"
                              sx={{
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                px: 1.75,
                                py: 1,
                                borderRadius: 2,
                                border: 1,
                                borderColor: idx === 0 ? 'warning.main' : 'divider',
                                bgcolor: 'background.paper',
                              }}
                            >
                              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                                <Typography sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700, minWidth: 22 }}>
                                  #{idx + 1}
                                </Typography>
                                <PlayerAvatar player={pl} size={24} />
                                <Typography sx={{ fontWeight: 600 }}>{pl.name}</Typography>
                              </Stack>
                              <Typography color="primary.main" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                                {scores[pl.id] ?? 0} pts
                              </Typography>
                            </Stack>
                          ))}
                        </Stack>
                        {matchSaved ? (
                          <Chip
                            size="small"
                            color="success"
                            variant="outlined"
                            label={isEn ? 'Match & chat saved' : '本局战绩与聊天记录已保存'}
                          />
                        ) : null}
                        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
                          {isHost ? (
                            <Button variant="contained" startIcon={<PlayArrowRoundedIcon />} onClick={handleStartMatch}>
                              {isEn ? 'Play Again' : '再来一局'}
                            </Button>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              {isEn ? 'Waiting for host to restart...' : '等待房主开启下一局...'}
                            </Typography>
                          )}
                          <Button
                            component={Link}
                            to={path('/arcade/history')}
                            size="small"
                            variant="outlined"
                            startIcon={<HistoryRoundedIcon fontSize="small" />}
                          >
                            {isEn ? 'View History' : '查看历史记录'}
                          </Button>
                        </Stack>
                      </Stack>
                    ) : null}
                  </Box>
                ) : null}
              </Box>

              {/* Drawing Toolbar (active for drawer / solo mode) */}
              <Stack
                direction="row"
                spacing={1.25}
                useFlexGap
                sx={{
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  p: 1.25,
                  borderRadius: 2,
                  border: 1,
                  borderColor: 'divider',
                  bgcolor: 'background.paper',
                  opacity: isDrawer ? 1 : 0.45,
                  pointerEvents: isDrawer ? 'auto' : 'none',
                }}
              >
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.65, alignItems: 'center' }}>
                  {PALETTE.map((hex) => {
                    const active = !eraser && color === hex;
                    return (
                      <Box
                        key={hex}
                        component="button"
                        type="button"
                        aria-label={hex}
                        onClick={() => {
                          setEraser(false);
                          setColor(hex);
                        }}
                        sx={{
                          width: 24,
                          height: 24,
                          borderRadius: 999,
                          bgcolor: hex,
                          border: active ? '2.5px solid' : '1px solid',
                          borderColor: active ? 'primary.main' : 'divider',
                          transform: active ? 'scale(1.15)' : 'none',
                          cursor: 'pointer',
                        }}
                      />
                    );
                  })}
                </Box>

                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                  {BRUSH_SIZES.map((b) => {
                    const active = brushSize === b.size;
                    return (
                      <IconButton
                        key={b.id}
                        size="small"
                        onClick={() => setBrushSize(b.size)}
                        sx={{
                          border: 1,
                          borderColor: active ? 'primary.main' : 'divider',
                          width: 32,
                          height: 32,
                        }}
                      >
                        <Box
                          sx={{
                            width: b.dot,
                            height: b.dot,
                            borderRadius: 999,
                            bgcolor: active ? 'primary.main' : 'text.primary',
                          }}
                        />
                      </IconButton>
                    );
                  })}

                  <Tooltip title={isEn ? 'Brush' : '画笔'}>
                    <IconButton
                      size="small"
                      color={!eraser ? 'primary' : 'default'}
                      onClick={() => setEraser(false)}
                    >
                      <BrushOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={isEn ? 'Eraser' : '橡皮擦'}>
                    <IconButton
                      size="small"
                      color={eraser ? 'primary' : 'default'}
                      onClick={() => setEraser(true)}
                    >
                      <AutoFixHighOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={t.arcadeUndo}>
                    <IconButton size="small" onClick={handleUndo}>
                      <UndoRoundedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={isEn ? 'Clear canvas' : '清空画板'}>
                    <IconButton size="small" color="error" onClick={handleClear}>
                      <DeleteSweepOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Stack>
            </Stack>

            {/* Right Column: Players + Real-Time Chat / Guessing */}
            {playMode === 'online' && room ? (
              <Stack spacing={1.5}>
                <Card variant="outlined">
                  <CardContent sx={{ p: 1.75, '&:last-child': { pb: 1.75 } }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, display: 'block', mb: 1 }}>
                      {isEn ? `Players (${room.players.length}/8)` : `玩家列表 (${room.players.length}/8)`}
                    </Typography>
                    <Stack spacing={0.75}>
                      {sortedPlayers.map((pl) => {
                        const drawingNow = roundInfo?.drawerId === pl.id && (phase === 'playing' || phase === 'choosing');
                        const solvedNow = Boolean(roundInfo?.solvedIds.includes(pl.id));
                        return (
                          <Stack
                            key={pl.id}
                            direction="row"
                            sx={{
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              px: 1,
                              py: 0.65,
                              borderRadius: 1.5,
                              bgcolor: drawingNow ? 'action.selected' : 'transparent',
                            }}
                          >
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
                              <PlayerAvatar player={pl} size={26} />
                              <Typography variant="body2" noWrap sx={{ fontWeight: pl.id === room.selfId ? 700 : 500 }}>
                                {pl.name}
                                {pl.id === room.selfId ? (isEn ? ' (You)' : ' (我)') : ''}
                              </Typography>
                              {pl.id === room.hostId ? (
                                <Chip size="small" label={isEn ? 'Host' : '房主'} sx={{ height: 18, fontSize: '0.68rem' }} />
                              ) : null}
                              {drawingNow ? <BrushOutlinedIcon sx={{ fontSize: 15, color: 'primary.main' }} /> : null}
                              {solvedNow ? <CheckCircleOutlinedIcon sx={{ fontSize: 15, color: 'success.main' }} /> : null}
                            </Stack>
                            <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                              {scores[pl.id] ?? 0}
                            </Typography>
                          </Stack>
                        );
                      })}
                    </Stack>
                  </CardContent>
                </Card>

                <Card variant="outlined" sx={{ display: 'flex', flexDirection: 'column', height: { xs: 300, md: 390 } }}>
                  <Box sx={{ px: 1.75, py: 1.25, borderBottom: 1, borderColor: 'divider' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                      {isEn ? 'Guesses & Chat' : '抢答与聊天'}
                    </Typography>
                  </Box>
                  <Box sx={{ flex: 1, overflowY: 'auto', p: 1.5, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                    {chats.map((c) => (
                      <Typography
                        key={c.id}
                        variant="body2"
                        sx={{
                          fontSize: '0.84rem',
                          lineHeight: 1.5,
                          color:
                            c.kind === 'correct'
                              ? 'success.main'
                              : c.kind === 'hint'
                                ? 'warning.main'
                                : c.kind === 'system'
                                  ? 'text.secondary'
                                  : 'text.primary',
                          fontWeight: c.kind === 'correct' || c.kind === 'hint' ? 700 : 400,
                        }}
                      >
                        {c.author ? (
                          <Box component="span" sx={{ fontWeight: 700, mr: 0.75 }}>
                            {c.author}:
                          </Box>
                        ) : null}
                        {c.text}
                      </Typography>
                    ))}
                    <div ref={chatEndRef} />
                  </Box>
                  <Box
                    component="form"
                    onSubmit={handleSendGuess}
                    sx={{ p: 1.25, borderTop: 1, borderColor: 'divider', display: 'flex', gap: 0.75 }}
                  >
                    <TextField
                      size="small"
                      fullWidth
                      value={guessText}
                      onChange={(e) => setGuessText(e.target.value)}
                      disabled={phase === 'playing' && isDrawer}
                      placeholder={
                        phase === 'playing' && isDrawer
                          ? isEn
                            ? 'You are drawing...'
                            : '你是本轮画手，专注作画吧'
                          : phase === 'playing' && alreadySolved
                            ? isEn
                              ? 'Solved! Chat while waiting...'
                              : '已猜中！可继续聊天'
                            : isEn
                              ? 'Type your guess...'
                              : '输入答案或聊天...'
                      }
                    />
                    <IconButton
                      type="submit"
                      color="primary"
                      disabled={!guessText.trim() || (phase === 'playing' && isDrawer)}
                    >
                      <SendRoundedIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </Card>
              </Stack>
            ) : null}
          </Box>
        </Stack>
      )}
    </GameStage>
  );
}
