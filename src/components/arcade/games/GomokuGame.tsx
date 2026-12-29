import { useCallback, useEffect, useRef, useState } from 'react';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import PeopleOutlineRoundedIcon from '@mui/icons-material/PeopleOutlineRounded';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import UndoRoundedIcon from '@mui/icons-material/UndoRounded';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { useSearchParams } from 'react-router';

import { api } from '../../../api/client';
import { useSession } from '../../../hooks/usePermission';
import { useI18n } from '../../../i18n';
import { useArcadeStore, type GomokuDifficulty } from '../../../store/arcade';
import { getToken } from '../../../store/auth';
import { playArcadeSound } from '../../../utils/arcadeAudio';
import {
  ArcadeRoomClient,
  type ArcadeServerMessage,
  type RoomState,
} from '../../../utils/arcadeRoom';
import { fireCelebration } from '../../../utils/confetti';
import { saveGuestMatch, shouldSubmitCloudMatch } from '../../../utils/guestMatches';
import { GameStage } from '../GameStage';

type PlayMode = 'ai' | 'online';
type Stone = 0 | 1 | 2; // 1 = Black, 2 = White
type Move = { r: number; c: number; stone: 1 | 2 };

const N = 15;
const DIRS: readonly [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];
const STAR_POINTS: readonly [number, number][] = [
  [3, 3],
  [3, 11],
  [7, 7],
  [11, 3],
  [11, 11],
];

function emptyBoard(): Stone[][] {
  return Array.from({ length: N }, () => Array.from({ length: N }, () => 0));
}

function inBounds(r: number, c: number) {
  return r >= 0 && r < N && c >= 0 && c < N;
}

function findWinLine(board: Stone[][], r: number, c: number, stone: 1 | 2): [number, number][] | null {
  for (const [dr, dc] of DIRS) {
    const line: [number, number][] = [[r, c]];
    for (let step = 1; step < 5; step += 1) {
      const nr = r + dr * step;
      const nc = c + dc * step;
      if (inBounds(nr, nc) && board[nr][nc] === stone) line.push([nr, nc]);
      else break;
    }
    for (let step = 1; step < 5; step += 1) {
      const nr = r - dr * step;
      const nc = c - dc * step;
      if (inBounds(nr, nc) && board[nr][nc] === stone) line.unshift([nr, nc]);
      else break;
    }
    if (line.length >= 5) return line;
  }
  return null;
}

function scoreLine(count: number, openEnds: number): number {
  if (count >= 5) return 120_000;
  if (count === 4) {
    if (openEnds === 2) return 15_000;
    if (openEnds === 1) return 2_600;
  }
  if (count === 3) {
    if (openEnds === 2) return 2_400;
    if (openEnds === 1) return 420;
  }
  if (count === 2) {
    if (openEnds === 2) return 320;
    if (openEnds === 1) return 60;
  }
  if (count === 1 && openEnds === 2) return 16;
  return 0;
}

function evaluatePoint(board: Stone[][], r: number, c: number, stone: 1 | 2): number {
  let total = 0;
  let liveThrees = 0;
  let rushFours = 0;

  for (const [dr, dc] of DIRS) {
    let count = 1;
    let openEnds = 0;

    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc) && board[nr][nc] === stone) {
      count += 1;
      nr += dr;
      nc += dc;
    }
    if (inBounds(nr, nc) && board[nr][nc] === 0) openEnds += 1;

    nr = r - dr;
    nc = c - dc;
    while (inBounds(nr, nc) && board[nr][nc] === stone) {
      count += 1;
      nr -= dr;
      nc -= dc;
    }
    if (inBounds(nr, nc) && board[nr][nc] === 0) openEnds += 1;

    if (count === 3 && openEnds === 2) liveThrees += 1;
    if (count === 4 && openEnds >= 1) rushFours += 1;
    total += scoreLine(count, openEnds);
  }

  // Reward double-three and four-three forks
  if (rushFours >= 2) total += 16_000;
  else if (rushFours >= 1 && liveThrees >= 1) total += 12_000;
  else if (liveThrees >= 2) total += 6_500;

  const centerDist = Math.abs(r - 7) + Math.abs(c - 7);
  return total + (14 - centerDist) * 2;
}

function candidateCells(board: Stone[][]): [number, number][] {
  const candidates: [number, number][] = [];
  let anyStone = false;

  for (let r = 0; r < N; r += 1) {
    for (let c = 0; c < N; c += 1) {
      if (board[r][c] !== 0) {
        anyStone = true;
        continue;
      }
      let near = false;
      for (let dr = -2; dr <= 2 && !near; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && board[nr][nc] !== 0) {
            near = true;
            break;
          }
        }
      }
      if (near) candidates.push([r, c]);
    }
  }

  if (!anyStone) return [[7, 7]];
  return candidates;
}

function evaluateBoardFor(board: Stone[][], aiStone: 1 | 2): number {
  const opp: 1 | 2 = aiStone === 2 ? 1 : 2;
  let score = 0;
  for (let r = 0; r < N; r += 1) {
    for (let c = 0; c < N; c += 1) {
      const cell = board[r][c];
      if (cell === 0) continue;
      for (const [dr, dc] of DIRS) {
        const pr = r - dr;
        const pc = c - dc;
        if (inBounds(pr, pc) && board[pr][pc] === cell) continue;
        let count = 0;
        let nr = r;
        let nc = c;
        while (inBounds(nr, nc) && board[nr][nc] === cell) {
          count += 1;
          nr += dr;
          nc += dc;
        }
        let openEnds = 0;
        if (inBounds(pr, pc) && board[pr][pc] === 0) openEnds += 1;
        if (inBounds(nr, nc) && board[nr][nc] === 0) openEnds += 1;
        const val = scoreLine(count, openEnds);
        score += cell === aiStone ? val : -val * 1.1;
      }
    }
  }
  return score + (opp === 1 ? 0 : 0);
}

function chooseAiMove(board: Stone[][], difficulty: GomokuDifficulty): [number, number] | null {
  const candidates = candidateCells(board);
  if (candidates.length === 0) return null;

  const scored = candidates.map(([r, c]) => {
    const atk = evaluatePoint(board, r, c, 2);
    const def = evaluatePoint(board, r, c, 1);
    return { r, c, atk, def, combined: atk * 1.08 + def };
  });
  scored.sort((a, b) => b.combined - a.combined);

  // Always take immediate 5-in-a-row win
  if (scored[0].atk >= 100_000) return [scored[0].r, scored[0].c];
  // Block opponent immediate 5-in-a-row win
  const urgentBlock = scored.find((s) => s.def >= 100_000);
  if (urgentBlock) return [urgentBlock.r, urgentBlock.c];

  if (difficulty === 'easy') {
    const pool = scored.slice(0, Math.min(6, scored.length));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    return [pick.r, pick.c];
  }

  if (difficulty === 'medium') {
    // Take immediate live-4 or block opponent live-4
    if (scored[0].atk >= 15_000) return [scored[0].r, scored[0].c];
    const top = scored.slice(0, Math.min(2, scored.length));
    const chosen = top.length > 1 && top[0].combined - top[1].combined < 120 && Math.random() < 0.3 ? top[1] : top[0];
    return [chosen.r, chosen.c];
  }

  // Master: 2-ply Minimax with alpha-beta pruning over top tactical candidates
  const topMoves = scored.slice(0, Math.min(10, scored.length));
  let bestVal = -Infinity;
  let bestMove: [number, number] = [topMoves[0].r, topMoves[0].c];

  for (const move of topMoves) {
    board[move.r][move.c] = 2;
    if (findWinLine(board, move.r, move.c, 2)) {
      board[move.r][move.c] = 0;
      return [move.r, move.c];
    }

    // Opponent best replies
    const replies = candidateCells(board)
      .map(([rr, rc]) => ({
        r: rr,
        c: rc,
        val: evaluatePoint(board, rr, rc, 1) * 1.08 + evaluatePoint(board, rr, rc, 2),
      }))
      .sort((a, b) => b.val - a.val)
      .slice(0, 7);

    let worstForAi = Infinity;
    for (const rep of replies) {
      board[rep.r][rep.c] = 1;
      const val = findWinLine(board, rep.r, rep.c, 1)
        ? -200_000
        : evaluateBoardFor(board, 2);
      board[rep.r][rep.c] = 0;
      if (val < worstForAi) worstForAi = val;
      if (worstForAi <= bestVal) break; // alpha-beta cutoff
    }
    board[move.r][move.c] = 0;

    if (worstForAi > bestVal) {
      bestVal = worstForAi;
      bestMove = [move.r, move.c];
    }
  }

  return bestMove;
}

export default function GomokuGame() {
  const { t } = useI18n();
  const session = useSession();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRoomParam = (searchParams.get('room') ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);

  const wins = useArcadeStore((state) => state.gomokuWins);
  const recordGomokuWin = useArcadeStore((state) => state.recordGomokuWin);
  const markPlayed = useArcadeStore((state) => state.markPlayed);

  const [playMode, setPlayMode] = useState<PlayMode>(() => (initialRoomParam ? 'online' : 'ai'));
  const [difficulty, setDifficulty] = useState<GomokuDifficulty>('medium');
  const [board, setBoard] = useState<Stone[][]>(() => emptyBoard());
  const [history, setHistory] = useState<Move[]>([]);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [winner, setWinner] = useState<0 | 1 | 2 | 'draw'>(0);
  const [winLine, setWinLine] = useState<[number, number][]>([]);

  // Online room state
  const [room, setRoom] = useState<RoomState | null>(null);
  const [roomCodeInput, setRoomCodeInput] = useState(initialRoomParam);
  const [onlineBlackSlot, setOnlineBlackSlot] = useState(0);
  const [onlineBusy, setOnlineBusy] = useState(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineNotice, setOnlineNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);

  const aiTimerRef = useRef<number | null>(null);
  const clientRef = useRef<ArcadeRoomClient | null>(null);
  const boardRef = useRef<Stone[][]>(board);
  const historyRef = useRef<Move[]>(history);
  const roomRef = useRef<RoomState | null>(room);
  const blackSlotRef = useRef(onlineBlackSlot);
  const autoJoinedRef = useRef(false);
  const matchStartedAtRef = useRef<string>(new Date().toISOString());
  const matchSavedRef = useRef(false);

  useEffect(() => {
    markPlayed('gomoku');
  }, [markPlayed]);

  useEffect(() => {
    boardRef.current = board;
    historyRef.current = history;
    roomRef.current = room;
    blackSlotRef.current = onlineBlackSlot;
  }, [board, history, room, onlineBlackSlot]);

  useEffect(() => {
    return () => {
      if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
      clientRef.current?.close();
      clientRef.current = null;
    };
  }, []);

  const clearAiTimer = useCallback(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
  }, []);

  const resetBoardLocal = useCallback(() => {
    clearAiTimer();
    const fresh = emptyBoard();
    boardRef.current = fresh;
    historyRef.current = [];
    setBoard(fresh);
    setHistory([]);
    setAiThinking(false);
    setWinner(0);
    setWinLine([]);
  }, [clearAiTimer]);

  const mySlot = room?.players.find((p) => p.id === room.selfId)?.slot ?? 0;
  const myStone: 1 | 2 = playMode === 'online' ? (mySlot === onlineBlackSlot ? 1 : 2) : 1;
  const currentTurn: 1 | 2 = history.length % 2 === 0 ? 1 : 2;
  const opponentReady = Boolean(room && room.players.length >= 2);

  const handleServerMessage = useCallback(
    (msg: ArcadeServerMessage) => {
      if (msg.type === 'joined') {
        setOnlineBusy(false);
        setOnlineError(null);
        setOnlineNotice(null);
        const nextRoom: RoomState = {
          code: msg.code,
          game: msg.game,
          selfId: msg.selfId,
          hostId: msg.hostId,
          players: msg.players,
          meta: msg.meta,
        };
        roomRef.current = nextRoom;
        setRoom(nextRoom);
        const metaBlack = typeof msg.meta.blackSlot === 'number' ? msg.meta.blackSlot : 0;
        blackSlotRef.current = metaBlack;
        setOnlineBlackSlot(metaBlack);
        matchStartedAtRef.current = new Date().toISOString();
        matchSavedRef.current = false;
        resetBoardLocal();
        setSearchParams({ room: msg.code }, { replace: true });
        return;
      }

      if (msg.type === 'room_update') {
        setOnlineNotice(null);
        setRoom((prev) => {
          if (!prev) return prev;
          const updated: RoomState = {
            ...prev,
            hostId: msg.hostId,
            players: msg.players,
            meta: msg.meta,
          };
          roomRef.current = updated;
          return updated;
        });
        return;
      }

      if (msg.type === 'player_left') {
        setOnlineNotice(t.arcadeOnlineOpponentLeft);
        setRoom((prev) => {
          if (!prev) return prev;
          const updated: RoomState = {
            ...prev,
            hostId: msg.hostId,
            players: msg.players,
            meta: msg.meta,
          };
          roomRef.current = updated;
          return updated;
        });
        return;
      }

      if (msg.type === 'left') {
        roomRef.current = null;
        setRoom(null);
        setOnlineNotice(null);
        return;
      }

      if (msg.type === 'error') {
        setOnlineBusy(false);
        if (msg.code === 'ROOM_NOT_FOUND') setOnlineError(t.arcadeOnlineErrNotFound);
        else if (msg.code === 'ROOM_FULL') setOnlineError(t.arcadeOnlineErrFull);
        else if (msg.code === 'INVALID_CODE') setOnlineError(t.arcadeOnlineErrCode);
        else setOnlineError(msg.message);
        return;
      }

      if (msg.type === 'relay' || msg.type === 'broadcast') {
        const payload = msg.payload as Record<string, unknown> | null;
        if (!payload || typeof payload !== 'object') return;

        if (payload.kind === 'move') {
          const r = Number(payload.r);
          const c = Number(payload.c);
          const stone = payload.stone === 1 ? 1 : payload.stone === 2 ? 2 : null;
          if (!stone || !Number.isInteger(r) || !Number.isInteger(c) || !inBounds(r, c)) return;
          const curBoard = boardRef.current;
          if (curBoard[r][c] !== 0) return;

          const nextBoard = curBoard.map((row) => [...row]);
          nextBoard[r][c] = stone;
          const nextHistory: Move[] = [...historyRef.current, { r, c, stone }];
          boardRef.current = nextBoard;
          historyRef.current = nextHistory;
          setBoard(nextBoard);
          setHistory(nextHistory);
          playArcadeSound('click');

          const line = findWinLine(nextBoard, r, c, stone);
          const curRoom = roomRef.current;
          const saveOnlineGomoku = (resultWinner: 1 | 2 | 'draw') => {
            if (!curRoom || matchSavedRef.current) return;
            matchSavedRef.current = true;
            const blackSlot = blackSlotRef.current;
            const playersPayload = [...curRoom.players]
              .sort((a, b) => a.slot - b.slot)
              .map((pl) => {
                const st: 1 | 2 = pl.slot === blackSlot ? 1 : 2;
                return {
                  id: pl.id,
                  name: pl.name,
                  username: typeof pl.meta?.username === 'string' ? pl.meta.username : undefined,
                  avatarConfig: typeof pl.meta?.avatarConfig === 'string' ? pl.meta.avatarConfig : undefined,
                  slot: pl.slot,
                  stone: st,
                  isWinner: resultWinner !== 'draw' && st === resultWinner,
                };
              });
            const blackP = playersPayload.find((p) => p.stone === 1);
            const whiteP = playersPayload.find((p) => p.stone === 2);
            const winnerPlayer =
              resultWinner === 1 ? blackP : resultWinner === 2 ? whiteP : undefined;
            const summaryText =
              resultWinner === 'draw'
                ? `${blackP?.name ?? '黑棋'} vs ${whiteP?.name ?? '白棋'} · 和棋 (${nextHistory.length} 手)`
                : `${resultWinner === 1 ? '黑棋' : '白棋'} ${winnerPlayer?.name ?? ''} 获胜 · 共 ${nextHistory.length} 手`;
            const matchPayload = {
              game: 'gomoku' as const,
              roomCode: curRoom.code,
              winnerName: winnerPlayer?.name ?? (resultWinner === 'draw' ? '和棋' : ''),
              summary: summaryText,
              players: playersPayload,
              chatLogs: [],
              result: {
                winnerStone: resultWinner,
                movesCount: nextHistory.length,
                moves: nextHistory,
              },
              startedAt: matchStartedAtRef.current,
              endedAt: new Date().toISOString(),
            };
            const signedIn = Boolean(getToken());
            if (!signedIn) {
              saveGuestMatch(matchPayload);
            } else if (shouldSubmitCloudMatch(curRoom.players, curRoom.selfId, true)) {
              void api.post('/arcade/matches', matchPayload).catch(() => {
                /* non-blocking */
              });
            }
          };

          if (line) {
            setWinner(stone);
            setWinLine(line);
            const slot = curRoom?.players.find((p) => p.id === curRoom.selfId)?.slot ?? 0;
            const ownStone = slot === blackSlotRef.current ? 1 : 2;
            if (stone === ownStone) {
              recordGomokuWin();
              playArcadeSound('win');
              void fireCelebration();
            } else {
              playArcadeSound('lose');
            }
            saveOnlineGomoku(stone);
          } else if (nextHistory.length >= N * N) {
            setWinner('draw');
            saveOnlineGomoku('draw');
          }
          return;
        }

        if (payload.kind === 'rematch') {
          const nextBlack = payload.blackSlot === 1 ? 1 : 0;
          blackSlotRef.current = nextBlack;
          setOnlineBlackSlot(nextBlack);
          setOnlineNotice(null);
          matchStartedAtRef.current = new Date().toISOString();
          matchSavedRef.current = false;
          resetBoardLocal();
          playArcadeSound('click');
        }
      }
    },
    [
      recordGomokuWin,
      resetBoardLocal,
      setSearchParams,
      t.arcadeOnlineErrCode,
      t.arcadeOnlineErrFull,
      t.arcadeOnlineErrNotFound,
      t.arcadeOnlineOpponentLeft,
    ],
  );

  const ensureClient = useCallback(() => {
    if (!clientRef.current) {
      clientRef.current = new ArcadeRoomClient({
        onMessage: handleServerMessage,
        onClose: () => {
          setOnlineBusy(false);
        },
        onError: () => {
          setOnlineBusy(false);
          setOnlineError(t.arcadeOnlineErrConnect);
        },
      });
    }
    return clientRef.current;
  }, [handleServerMessage, t.arcadeOnlineErrConnect]);

  const buildGomokuIdentity = useCallback(() => {
    const user = session.data?.user;
    if (!user) return { name: undefined, playerMeta: {} };
    return {
      name: (user.displayName || user.username).slice(0, 16),
      playerMeta: {
        username: user.username,
        avatarConfig: user.avatarConfig ?? '',
      },
    };
  }, [session.data?.user]);

  const createOnlineRoom = useCallback(async () => {
    setOnlineBusy(true);
    setOnlineError(null);
    setOnlineNotice(null);
    try {
      const { name, playerMeta } = buildGomokuIdentity();
      await ensureClient().send({
        type: 'create',
        game: 'gomoku',
        ...(name ? { name } : {}),
        playerMeta,
        meta: { blackSlot: 0 },
      });
    } catch {
      setOnlineBusy(false);
      setOnlineError(t.arcadeOnlineErrConnect);
    }
  }, [buildGomokuIdentity, ensureClient, t.arcadeOnlineErrConnect]);

  const joinOnlineRoom = useCallback(
    async (rawCode?: string) => {
      const code = (rawCode ?? roomCodeInput).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length < 4) {
        setOnlineError(t.arcadeOnlineErrCode);
        return;
      }
      setOnlineBusy(true);
      setOnlineError(null);
      setOnlineNotice(null);
      try {
        const { name, playerMeta } = buildGomokuIdentity();
        await ensureClient().send({
          type: 'join',
          game: 'gomoku',
          code,
          ...(name ? { name } : {}),
          playerMeta,
        });
      } catch {
        setOnlineBusy(false);
        setOnlineError(t.arcadeOnlineErrConnect);
      }
    },
    [buildGomokuIdentity, ensureClient, roomCodeInput, t.arcadeOnlineErrCode, t.arcadeOnlineErrConnect],
  );

  const leaveOnlineRoom = useCallback(() => {
    clientRef.current?.sendFast({ type: 'leave' });
    clientRef.current?.close();
    clientRef.current = null;
    roomRef.current = null;
    setRoom(null);
    setOnlineBusy(false);
    setOnlineError(null);
    setOnlineNotice(null);
    resetBoardLocal();
    if (searchParams.has('room')) {
      setSearchParams({}, { replace: true });
    }
  }, [resetBoardLocal, searchParams, setSearchParams]);

  useEffect(() => {
    if (!initialRoomParam || autoJoinedRef.current) return;
    autoJoinedRef.current = true;
    const timer = window.setTimeout(() => {
      void joinOnlineRoom(initialRoomParam);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialRoomParam, joinOnlineRoom]);

  const switchMode = useCallback(
    (nextMode: PlayMode) => {
      if (nextMode === playMode) return;
      if (playMode === 'online') {
        leaveOnlineRoom();
      } else {
        resetBoardLocal();
      }
      setPlayMode(nextMode);
    },
    [leaveOnlineRoom, playMode, resetBoardLocal],
  );

  const restart = useCallback(
    (nextDiff?: GomokuDifficulty) => {
      if (playMode === 'online') {
        if (!room || !opponentReady) return;
        const nextBlack = onlineBlackSlot === 0 ? 1 : 0;
        clientRef.current?.sendFast({
          type: 'broadcast',
          payload: { kind: 'rematch', blackSlot: nextBlack },
        });
        return;
      }
      clearAiTimer();
      playArcadeSound('click');
      if (nextDiff) setDifficulty(nextDiff);
      resetBoardLocal();
    },
    [clearAiTimer, onlineBlackSlot, opponentReady, playMode, resetBoardLocal, room],
  );

  const undo = useCallback(() => {
    if (playMode === 'online' || history.length === 0) return;
    clearAiTimer();
    playArcadeSound('click');
    const popCount = aiThinking || winner === 1 ? 1 : Math.min(2, history.length);
    const nextHistory = history.slice(0, history.length - popCount);
    const rebuilt = emptyBoard();
    for (const m of nextHistory) rebuilt[m.r][m.c] = m.stone;
    boardRef.current = rebuilt;
    historyRef.current = nextHistory;
    setBoard(rebuilt);
    setHistory(nextHistory);
    setAiThinking(false);
    setWinner(0);
    setWinLine([]);
  }, [aiThinking, clearAiTimer, history, playMode, winner]);

  async function copyRoomValue(kind: 'code' | 'link') {
    if (!room) return;
    const text =
      kind === 'code'
        ? room.code
        : `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(room.code)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      window.setTimeout(() => setCopied((prev) => (prev === kind ? null : prev)), 1800);
    } catch {
      /* ignore clipboard denial */
    }
  }

  function placePlayerStone(r: number, c: number) {
    if (winner !== 0 || board[r][c] !== 0) return;

    if (playMode === 'online') {
      if (!room || !opponentReady || currentTurn !== myStone) return;
      const nextBoard = board.map((row) => [...row]);
      nextBoard[r][c] = myStone;
      const nextHistory: Move[] = [...history, { r, c, stone: myStone }];
      boardRef.current = nextBoard;
      historyRef.current = nextHistory;
      setBoard(nextBoard);
      setHistory(nextHistory);
      playArcadeSound('drop');

      clientRef.current?.sendFast({
        type: 'relay',
        payload: { kind: 'move', r, c, stone: myStone },
      });

      const line = findWinLine(nextBoard, r, c, myStone);
      if (line) {
        setWinner(myStone);
        setWinLine(line);
        recordGomokuWin();
        playArcadeSound('win');
        void fireCelebration();
      } else if (nextHistory.length >= N * N) {
        setWinner('draw');
      }
      return;
    }

    if (aiThinking) return;

    const nextBoard = board.map((row) => [...row]);
    nextBoard[r][c] = 1;
    const nextHistory: Move[] = [...history, { r, c, stone: 1 }];
    boardRef.current = nextBoard;
    historyRef.current = nextHistory;
    setBoard(nextBoard);
    setHistory(nextHistory);
    playArcadeSound('drop');

    const line = findWinLine(nextBoard, r, c, 1);
    if (line) {
      setWinner(1);
      setWinLine(line);
      recordGomokuWin();
      playArcadeSound('win');
      void fireCelebration();
      return;
    }
    if (nextHistory.length >= N * N) {
      setWinner('draw');
      return;
    }

    setAiThinking(true);
    const currentDiff = difficulty;
    aiTimerRef.current = window.setTimeout(() => {
      aiTimerRef.current = null;
      const aiBoard = nextBoard.map((row) => [...row]);
      const move = chooseAiMove(aiBoard, currentDiff);
      if (!move) {
        setAiThinking(false);
        setWinner('draw');
        return;
      }
      const [ar, ac] = move;
      aiBoard[ar][ac] = 2;
      const updatedHistory: Move[] = [...nextHistory, { r: ar, c: ac, stone: 2 }];
      boardRef.current = aiBoard;
      historyRef.current = updatedHistory;
      setBoard(aiBoard);
      setHistory(updatedHistory);
      setAiThinking(false);
      playArcadeSound('click');

      const aiLine = findWinLine(aiBoard, ar, ac, 2);
      if (aiLine) {
        setWinner(2);
        setWinLine(aiLine);
        playArcadeSound('lose');
      } else if (updatedHistory.length >= N * N) {
        setWinner('draw');
      }
    }, 180);
  }

  const lastMove = history[history.length - 1] ?? null;
  const winSet = new Set(winLine.map(([r, c]) => `${r},${c}`));
  const canInteract =
    winner === 0 && (playMode === 'ai' ? !aiThinking : Boolean(room && opponentReady && currentTurn === myStone));

  const statusText =
    playMode === 'online'
      ? !room
        ? t.arcadeGomokuModeOnline
        : !opponentReady
          ? t.arcadeOnlineWaiting
          : winner === 'draw'
            ? t.arcadeGomokuDraw
            : winner === myStone
              ? t.arcadeGomokuYouWin
              : winner !== 0
                ? t.arcadeOnlineOpponentWin
                : currentTurn === myStone
                  ? myStone === 1
                    ? t.arcadeOnlineYouBlack
                    : t.arcadeOnlineYouWhite
                  : t.arcadeOnlineOpponentTurn
      : winner === 1
        ? t.arcadeGomokuYouWin
        : winner === 2
          ? t.arcadeGomokuAiWin
          : winner === 'draw'
            ? t.arcadeGomokuDraw
            : aiThinking
              ? t.arcadeGomokuAiTurn
              : t.arcadeGomokuYourTurn;

  return (
    <GameStage
      title={t.arcadeGomokuTitle}
      tag={t.arcadeGenreBoard}
      stats={[
        {
          label: t.arcadeGomokuTurn,
          value: statusText,
          highlight: winner === myStone || (playMode === 'online' && opponentReady && currentTurn === myStone && winner === 0),
        },
        { label: t.arcadeGomokuWins, value: wins },
      ]}
      hint={t.arcadeGomokuHint}
      onRestart={() => restart()}
      controls={
        <Stack spacing={1.5}>
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}
          >
            <ToggleButtonGroup
              size="small"
              exclusive
              value={playMode}
              onChange={(_event, next: PlayMode | null) => {
                if (next) switchMode(next);
              }}
            >
              <ToggleButton value="ai" sx={{ gap: 0.75 }}>
                <SmartToyOutlinedIcon sx={{ fontSize: 16 }} />
                {t.arcadeGomokuModeAi}
              </ToggleButton>
              <ToggleButton value="online" sx={{ gap: 0.75 }}>
                <PeopleOutlineRoundedIcon sx={{ fontSize: 16 }} />
                {t.arcadeGomokuModeOnline}
              </ToggleButton>
            </ToggleButtonGroup>

            {playMode === 'ai' ? (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <ToggleButtonGroup
                  size="small"
                  exclusive
                  value={difficulty}
                  onChange={(_event, next: GomokuDifficulty | null) => {
                    if (next) restart(next);
                  }}
                >
                  <ToggleButton value="easy">{t.arcadeGomokuEasy}</ToggleButton>
                  <ToggleButton value="medium">{t.arcadeGomokuMedium}</ToggleButton>
                  <ToggleButton value="hard">{t.arcadeGomokuHard}</ToggleButton>
                </ToggleButtonGroup>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<UndoRoundedIcon fontSize="small" />}
                  disabled={history.length === 0}
                  onClick={undo}
                >
                  {t.arcadeUndo}
                </Button>
              </Stack>
            ) : null}
          </Stack>

          {playMode === 'online' ? (
            <Box
              sx={{
                p: 1.5,
                borderRadius: 2.5,
                border: 1,
                borderColor: 'divider',
                bgcolor: 'action.hover',
              }}
            >
              {!room ? (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ alignItems: { sm: 'center' } }}>
                  <Button
                    size="small"
                    variant="contained"
                    disabled={onlineBusy}
                    onClick={() => void createOnlineRoom()}
                    sx={{ flexShrink: 0 }}
                  >
                    {onlineBusy ? t.arcadeOnlineConnecting : t.arcadeOnlineCreate}
                  </Button>
                  <Stack direction="row" spacing={1} sx={{ flex: 1, minWidth: 0 }}>
                    <TextField
                      size="small"
                      value={roomCodeInput}
                      onChange={(event) =>
                        setRoomCodeInput(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                      }
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') void joinOnlineRoom();
                      }}
                      placeholder={t.arcadeOnlineCodePlaceholder}
                      slotProps={{
                        htmlInput: {
                          style: {
                            fontFamily: 'var(--font-mono)',
                            letterSpacing: '0.16em',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                          },
                        },
                      }}
                      sx={{ flex: 1, '& .MuiOutlinedInput-root': { bgcolor: 'background.paper' } }}
                    />
                    <Button
                      size="small"
                      variant="outlined"
                      disabled={onlineBusy || roomCodeInput.length < 4}
                      onClick={() => void joinOnlineRoom()}
                      sx={{ flexShrink: 0 }}
                    >
                      {t.arcadeOnlineJoin}
                    </Button>
                  </Stack>
                </Stack>
              ) : (
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1.25}
                  sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
                >
                  <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                      {t.arcadeOnlineRoomLabel}
                    </Typography>
                    <Chip
                      size="small"
                      label={room.code}
                      color="primary"
                      sx={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 800,
                        letterSpacing: '0.16em',
                        fontSize: '0.82rem',
                      }}
                    />
                    <Chip
                      size="small"
                      variant="outlined"
                      color={opponentReady ? 'success' : 'default'}
                      label={
                        opponentReady
                          ? `${t.arcadeOnlineConnected} · ${myStone === 1 ? t.arcadeOnlineYouBlack : t.arcadeOnlineYouWhite}`
                          : t.arcadeOnlineWaiting
                      }
                    />
                  </Stack>

                  <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={copied === 'code' ? <CheckRoundedIcon fontSize="small" /> : <ContentCopyRoundedIcon fontSize="small" />}
                      onClick={() => void copyRoomValue('code')}
                    >
                      {copied === 'code' ? t.arcadeOnlineCopied : t.arcadeOnlineCopyCode}
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={copied === 'link' ? <CheckRoundedIcon fontSize="small" /> : <LinkRoundedIcon fontSize="small" />}
                      onClick={() => void copyRoomValue('link')}
                    >
                      {copied === 'link' ? t.arcadeOnlineCopied : t.arcadeOnlineCopyLink}
                    </Button>
                    <Button
                      size="small"
                      color="inherit"
                      startIcon={<LogoutRoundedIcon fontSize="small" />}
                      onClick={leaveOnlineRoom}
                    >
                      {t.arcadeOnlineLeave}
                    </Button>
                  </Stack>
                </Stack>
              )}
              {onlineError ? (
                <Alert severity="error" variant="outlined" sx={{ mt: 1, py: 0.25 }}>
                  {onlineError}
                </Alert>
              ) : null}
              {onlineNotice ? (
                <Alert severity="info" variant="outlined" sx={{ mt: 1, py: 0.25 }}>
                  {onlineNotice}
                </Alert>
              ) : null}
            </Box>
          ) : null}
        </Stack>
      }
    >
      <Box
        onMouseLeave={() => setHover(null)}
        sx={{
          position: 'relative',
          width: 'min(480px, 100%)',
          aspectRatio: '1 / 1',
          p: { xs: 1.25, sm: 2 },
          borderRadius: 3,
          border: 1,
          borderColor: 'divider',
          bgcolor: dark ? '#161922' : '#EFE5D1',
          boxShadow: dark
            ? 'inset 0 1px 0 rgba(255,255,255,0.06)'
            : 'inset 0 1px 0 rgba(255,255,255,0.65)',
          userSelect: 'none',
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            height: '100%',
            display: 'grid',
            gridTemplateColumns: `repeat(${N}, 1fr)`,
            gridTemplateRows: `repeat(${N}, 1fr)`,
          }}
        >
          {/* Grid lines SVG */}
          <svg
            viewBox={`0 0 ${N * 10} ${N * 10}`}
            aria-hidden="true"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          >
            {Array.from({ length: N }, (_, i) => {
              const pos = i * 10 + 5;
              return (
                <g key={i} stroke={dark ? 'rgba(255,255,255,0.16)' : 'rgba(24,24,27,0.28)'} strokeWidth="0.6">
                  <line x1={5} y1={pos} x2={N * 10 - 5} y2={pos} />
                  <line x1={pos} y1={5} x2={pos} y2={N * 10 - 5} />
                </g>
              );
            })}
            {STAR_POINTS.map(([r, c]) => (
              <circle
                key={`${r}-${c}`}
                cx={c * 10 + 5}
                cy={r * 10 + 5}
                r={1.6}
                fill={dark ? 'rgba(255,255,255,0.34)' : 'rgba(24,24,27,0.45)'}
              />
            ))}
          </svg>

          {/* Interactive intersections */}
          {board.map((row, r) =>
            row.map((cell, c) => {
              const isLast = lastMove?.r === r && lastMove?.c === c;
              const isWin = winSet.has(`${r},${c}`);
              const isHover = hover?.[0] === r && hover?.[1] === c && cell === 0 && canInteract;

              return (
                <Box
                  key={`${r}-${c}`}
                  component="button"
                  type="button"
                  aria-label={`Row ${r + 1}, Col ${c + 1}`}
                  onMouseEnter={() => setHover([r, c])}
                  onClick={() => placePlayerStone(r, c)}
                  sx={{
                    position: 'relative',
                    p: 0,
                    border: 0,
                    bgcolor: 'transparent',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: cell === 0 && canInteract ? 'pointer' : 'default',
                  }}
                >
                  {isHover ? (
                    <Box
                      sx={{
                        width: '78%',
                        height: '78%',
                        borderRadius: '50%',
                        bgcolor:
                          myStone === 1
                            ? dark
                              ? 'rgba(24, 24, 27, 0.55)'
                              : 'rgba(24, 24, 27, 0.25)'
                            : 'rgba(255, 255, 255, 0.55)',
                        border: '1px dashed',
                        borderColor: 'primary.main',
                      }}
                    />
                  ) : null}
                  {cell !== 0 ? (
                    <Box
                      sx={{
                        width: '84%',
                        height: '84%',
                        borderRadius: '50%',
                        position: 'relative',
                        background:
                          cell === 1
                            ? 'radial-gradient(circle at 32% 30%, #52525B 0%, #18181B 58%, #09090B 100%)'
                            : 'radial-gradient(circle at 32% 30%, #FFFFFF 0%, #E4E4E7 68%, #A1A1AA 100%)',
                        boxShadow: isWin
                          ? '0 0 0 2.5px #2563EB, 0 0 12px rgba(37, 99, 235, 0.75)'
                          : cell === 1
                            ? '0 2px 4px rgba(0, 0, 0, 0.45)'
                            : '0 2px 5px rgba(0, 0, 0, 0.28)',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      {isLast ? (
                        <Box
                          sx={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            bgcolor: isWin ? '#60A5FA' : cell === 1 ? '#60A5FA' : '#2563EB',
                          }}
                        />
                      ) : null}
                    </Box>
                  ) : null}
                </Box>
              );
            }),
          )}
        </Box>

        {winner !== 0 ? (
          <Stack
            direction="row"
            spacing={1.5}
            sx={{
              position: 'absolute',
              left: '50%',
              bottom: 14,
              transform: 'translateX(-50%)',
              px: 2,
              py: 1,
              borderRadius: 999,
              bgcolor: dark ? 'rgba(15, 17, 21, 0.88)' : 'rgba(255, 255, 255, 0.92)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: 1,
              borderColor: 'divider',
              boxShadow: '0 10px 28px -8px rgba(0, 0, 0, 0.32)',
              alignItems: 'center',
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
              {statusText}
            </Typography>
            <Button
              size="small"
              variant="contained"
              disabled={playMode === 'online' && !opponentReady}
              onClick={() => restart()}
            >
              {playMode === 'online' ? t.arcadeOnlineRematch : t.arcadeRestart}
            </Button>
          </Stack>
        ) : null}
      </Box>
    </GameStage>
  );
}
