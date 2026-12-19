import { useCallback, useEffect, useRef, useState } from 'react';
import UndoRoundedIcon from '@mui/icons-material/UndoRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import { useI18n } from '../../../i18n';
import { useArcadeStore, type GomokuDifficulty } from '../../../store/arcade';
import { playArcadeSound } from '../../../utils/arcadeAudio';
import { fireCelebration } from '../../../utils/confetti';
import { GameStage } from '../GameStage';

type Stone = 0 | 1 | 2; // 1 = Player (Black), 2 = AI (White)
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
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const wins = useArcadeStore((state) => state.gomokuWins);
  const recordGomokuWin = useArcadeStore((state) => state.recordGomokuWin);
  const markPlayed = useArcadeStore((state) => state.markPlayed);

  const [difficulty, setDifficulty] = useState<GomokuDifficulty>('medium');
  const [board, setBoard] = useState<Stone[][]>(() => emptyBoard());
  const [history, setHistory] = useState<Move[]>([]);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [winner, setWinner] = useState<0 | 1 | 2 | 'draw'>(0);
  const [winLine, setWinLine] = useState<[number, number][]>([]);

  const aiTimerRef = useRef<number | null>(null);

  useEffect(() => {
    markPlayed('gomoku');
  }, [markPlayed]);

  useEffect(() => {
    return () => {
      if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
    };
  }, []);

  const clearAiTimer = useCallback(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
  }, []);

  const restart = useCallback(
    (nextDiff?: GomokuDifficulty) => {
      clearAiTimer();
      playArcadeSound('click');
      if (nextDiff) setDifficulty(nextDiff);
      setBoard(emptyBoard());
      setHistory([]);
      setAiThinking(false);
      setWinner(0);
      setWinLine([]);
    },
    [clearAiTimer],
  );

  const undo = useCallback(() => {
    if (history.length === 0) return;
    clearAiTimer();
    playArcadeSound('click');
    const popCount = aiThinking || winner === 1 ? 1 : Math.min(2, history.length);
    const nextHistory = history.slice(0, history.length - popCount);
    const rebuilt = emptyBoard();
    for (const m of nextHistory) rebuilt[m.r][m.c] = m.stone;
    setBoard(rebuilt);
    setHistory(nextHistory);
    setAiThinking(false);
    setWinner(0);
    setWinLine([]);
  }, [aiThinking, clearAiTimer, history, winner]);

  function placePlayerStone(r: number, c: number) {
    if (winner !== 0 || aiThinking || board[r][c] !== 0) return;

    const nextBoard = board.map((row) => [...row]);
    nextBoard[r][c] = 1;
    const nextHistory: Move[] = [...history, { r, c, stone: 1 }];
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

  const statusText =
    winner === 1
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
        { label: t.arcadeGomokuTurn, value: statusText, highlight: winner === 1 },
        { label: t.arcadeGomokuWins, value: wins },
      ]}
      hint={t.arcadeGomokuHint}
      onRestart={() => restart()}
      controls={
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}
        >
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
              const isHover = hover?.[0] === r && hover?.[1] === c && cell === 0 && winner === 0 && !aiThinking;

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
                    cursor: cell === 0 && winner === 0 && !aiThinking ? 'pointer' : 'default',
                  }}
                >
                  {isHover ? (
                    <Box
                      sx={{
                        width: '78%',
                        height: '78%',
                        borderRadius: '50%',
                        bgcolor: dark ? 'rgba(24, 24, 27, 0.5)' : 'rgba(24, 24, 27, 0.25)',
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
            <Button size="small" variant="contained" onClick={() => restart()}>
              {t.arcadeRestart}
            </Button>
          </Stack>
        ) : null}
      </Box>
    </GameStage>
  );
}
