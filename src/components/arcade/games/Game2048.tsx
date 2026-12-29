import { useCallback, useEffect, useRef, useState } from 'react';
import UndoRoundedIcon from '@mui/icons-material/UndoRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import { useI18n } from '../../../i18n';
import { useArcadeStore } from '../../../store/arcade';
import { playArcadeSound } from '../../../utils/arcadeAudio';
import { fireCelebration } from '../../../utils/confetti';
import { GameStage } from '../GameStage';

type Cell = {
  id: number;
  value: number;
  merged?: boolean;
  fresh?: boolean;
};

type Grid = (Cell | null)[][];
type Direction = 'up' | 'down' | 'left' | 'right';

const SIZE = 4;
let nextTileId = 1;

function emptyGrid(): Grid {
  return Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => null));
}

function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.map((cell) => (cell ? { id: cell.id, value: cell.value } : null)));
}

function spawnTile(grid: Grid): Grid {
  const empty: [number, number][] = [];
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      if (!grid[r][c]) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return grid;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = cloneGrid(grid);
  next[r][c] = {
    id: nextTileId++,
    value: Math.random() < 0.9 ? 2 : 4,
    fresh: true,
  };
  return next;
}

function createInitialGrid(): Grid {
  return spawnTile(spawnTile(emptyGrid()));
}

function slideLine(line: (Cell | null)[]): {
  line: (Cell | null)[];
  gained: number;
  moved: boolean;
  maxMerged: number;
} {
  const compact = line.filter((cell): cell is Cell => cell !== null);
  const out: (Cell | null)[] = [];
  let gained = 0;
  let maxMerged = 0;

  for (let i = 0; i < compact.length; i += 1) {
    const cur = compact[i];
    const next = compact[i + 1];
    if (next && cur.value === next.value) {
      const value = cur.value * 2;
      gained += value;
      maxMerged = Math.max(maxMerged, value);
      out.push({ id: nextTileId++, value, merged: true });
      i += 1;
    } else {
      out.push({ id: cur.id, value: cur.value });
    }
  }
  while (out.length < SIZE) out.push(null);

  let moved = false;
  for (let i = 0; i < SIZE; i += 1) {
    if ((line[i]?.value ?? 0) !== (out[i]?.value ?? 0) || (line[i]?.id ?? 0) !== (out[i]?.id ?? 0)) {
      moved = true;
      break;
    }
  }
  return { line: out, gained, moved, maxMerged };
}

function moveGrid(grid: Grid, dir: Direction) {
  const next = emptyGrid();
  let totalGain = 0;
  let anyMoved = false;
  let maxMerged = 0;

  for (let i = 0; i < SIZE; i += 1) {
    const line: (Cell | null)[] = [];
    for (let j = 0; j < SIZE; j += 1) {
      if (dir === 'left') line.push(grid[i][j]);
      else if (dir === 'right') line.push(grid[i][SIZE - 1 - j]);
      else if (dir === 'up') line.push(grid[j][i]);
      else line.push(grid[SIZE - 1 - j][i]);
    }
    const { line: slid, gained, moved, maxMerged: merged } = slideLine(line);
    totalGain += gained;
    if (moved) anyMoved = true;
    maxMerged = Math.max(maxMerged, merged);

    for (let j = 0; j < SIZE; j += 1) {
      if (dir === 'left') next[i][j] = slid[j];
      else if (dir === 'right') next[i][SIZE - 1 - j] = slid[j];
      else if (dir === 'up') next[j][i] = slid[j];
      else next[SIZE - 1 - j][i] = slid[j];
    }
  }

  return { grid: next, gained: totalGain, moved: anyMoved, maxMerged };
}

function hasMoves(grid: Grid): boolean {
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      const cell = grid[r][c];
      if (!cell) return true;
      if (r + 1 < SIZE && grid[r + 1][c]?.value === cell.value) return true;
      if (c + 1 < SIZE && grid[r][c + 1]?.value === cell.value) return true;
    }
  }
  return false;
}

function tileStyle(value: number, dark: boolean): { bg: string; fg: string } {
  const map: Record<number, { bg: string; fg: string }> = dark
    ? {
        2: { bg: '#222631', fg: '#E4E4E7' },
        4: { bg: '#2B3142', fg: '#F4F4F5' },
        8: { bg: '#1E3A5F', fg: '#DBEAFE' },
        16: { bg: '#1D4ED8', fg: '#FFFFFF' },
        32: { bg: '#4338CA', fg: '#FFFFFF' },
        64: { bg: '#6D28D9', fg: '#FFFFFF' },
        128: { bg: '#0E7490', fg: '#FFFFFF' },
        256: { bg: '#047857', fg: '#FFFFFF' },
        512: { bg: '#B45309', fg: '#FFFFFF' },
        1024: { bg: '#C2410C', fg: '#FFFFFF' },
        2048: { bg: '#D97706', fg: '#FFFFFF' },
      }
    : {
        2: { bg: '#ECEAE4', fg: '#27272A' },
        4: { bg: '#E2DED3', fg: '#18181B' },
        8: { bg: '#BFDBFE', fg: '#1E3A8A' },
        16: { bg: '#60A5FA', fg: '#FFFFFF' },
        32: { bg: '#3B82F6', fg: '#FFFFFF' },
        64: { bg: '#4F46E5', fg: '#FFFFFF' },
        128: { bg: '#7C3AED', fg: '#FFFFFF' },
        256: { bg: '#0891B2', fg: '#FFFFFF' },
        512: { bg: '#059669', fg: '#FFFFFF' },
        1024: { bg: '#EA580C', fg: '#FFFFFF' },
        2048: { bg: '#D97706', fg: '#FFFFFF' },
      };
  return map[value] ?? { bg: '#E11D48', fg: '#FFFFFF' };
}

export default function Game2048() {
  const { t } = useI18n();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const best = useArcadeStore((state) => state.bestScores['2048']);
  const recordScore = useArcadeStore((state) => state.recordScore);
  const recordPlaySession = useArcadeStore((state) => state.recordPlaySession);
  const markPlayed = useArcadeStore((state) => state.markPlayed);

  const [grid, setGrid] = useState<Grid>(() => createInitialGrid());
  const [score, setScore] = useState(0);
  const [history, setHistory] = useState<{ grid: Grid; score: number } | null>(null);
  const [won, setWon] = useState(false);
  const [keepGoing, setKeepGoing] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);

  const swipeRef = useRef<{ x: number; y: number } | null>(null);
  const stateRef = useRef({ grid, score, won, keepGoing, gameOver });
  const runLoggedRef = useRef(false);

  useEffect(() => {
    stateRef.current = { grid, score, won, keepGoing, gameOver };
  }, [grid, score, won, keepGoing, gameOver]);

  useEffect(() => {
    markPlayed('2048');
  }, [markPlayed]);

  useEffect(() => {
    if (gameOver && !runLoggedRef.current) {
      runLoggedRef.current = true;
      recordPlaySession('2048', `${score} 分`, isNewBest ? '新纪录' : undefined);
    }
  }, [gameOver, isNewBest, recordPlaySession, score]);

  const restart = useCallback(() => {
    playArcadeSound('click');
    runLoggedRef.current = false;
    setGrid(createInitialGrid());
    setScore(0);
    setHistory(null);
    setWon(false);
    setKeepGoing(false);
    setGameOver(false);
    setIsNewBest(false);
  }, []);

  const undo = useCallback(() => {
    if (!history) return;
    playArcadeSound('click');
    setGrid(cloneGrid(history.grid));
    setScore(history.score);
    setGameOver(false);
    setHistory(null);
  }, [history]);

  const performMove = useCallback(
    (dir: Direction) => {
      const cur = stateRef.current;
      if (cur.gameOver || (cur.won && !cur.keepGoing)) return;
      const res = moveGrid(cur.grid, dir);
      if (!res.moved) return;

      setHistory({ grid: cloneGrid(cur.grid), score: cur.score });
      const withSpawn = spawnTile(res.grid);
      const nextScore = cur.score + res.gained;
      setGrid(withSpawn);
      setScore(nextScore);

      if (res.maxMerged > 0) {
        playArcadeSound('merge', Math.round(Math.log2(res.maxMerged)) - 1);
      } else {
        playArcadeSound('move');
      }

      if (recordScore('2048', nextScore)) {
        setIsNewBest(true);
      }

      if (!cur.won && res.maxMerged >= 2048) {
        setWon(true);
        playArcadeSound('win');
        void fireCelebration();
      } else if (!hasMoves(withSpawn)) {
        setGameOver(true);
        playArcadeSound('lose');
      }
    },
    [recordScore],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const map: Record<string, Direction | undefined> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        w: 'up',
        W: 'up',
        s: 'down',
        S: 'down',
        a: 'left',
        A: 'left',
        d: 'right',
        D: 'right',
      };
      const dir = map[event.key];
      if (!dir) return;
      event.preventDefault();
      performMove(dir);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [performMove]);

  const showOverlay = gameOver || (won && !keepGoing);

  return (
    <GameStage
      title={t.arcade2048Title}
      tag={t.arcadeGenrePuzzle}
      stats={[
        { label: t.arcadeScore, value: score, highlight: isNewBest },
        { label: t.arcadeBest, value: Math.max(best, score) },
      ]}
      hint={t.arcade2048Hint}
      onRestart={restart}
      controls={
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<UndoRoundedIcon />}
            disabled={!history}
            onClick={undo}
          >
            {t.arcadeUndo}
          </Button>
        </Stack>
      }
    >
      <Box
        onTouchStart={(event) => {
          const touch = event.touches[0];
          if (touch) swipeRef.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchEnd={(event) => {
          const start = swipeRef.current;
          swipeRef.current = null;
          const touch = event.changedTouches[0];
          if (!start || !touch) return;
          const dx = touch.clientX - start.x;
          const dy = touch.clientY - start.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
          if (Math.abs(dx) > Math.abs(dy)) performMove(dx > 0 ? 'right' : 'left');
          else performMove(dy > 0 ? 'down' : 'up');
        }}
        sx={{
          position: 'relative',
          width: 'min(380px, 100%)',
          aspectRatio: '1 / 1',
          p: 1.25,
          borderRadius: 3,
          bgcolor: dark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(24, 24, 27, 0.06)',
          border: 1,
          borderColor: 'divider',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gridTemplateRows: 'repeat(4, 1fr)',
          gap: 1.25,
          touchAction: 'none',
          userSelect: 'none',
        }}
      >
        {grid.flatMap((row, r) =>
          row.map((cell, c) => {
            if (!cell) {
              return (
                <Box
                  key={`empty-${r}-${c}`}
                  sx={{
                    borderRadius: 2,
                    bgcolor: dark ? 'rgba(255, 255, 255, 0.035)' : 'rgba(24, 24, 27, 0.045)',
                  }}
                />
              );
            }
            const colors = tileStyle(cell.value, dark);
            const digits = String(cell.value).length;
            return (
              <Box
                key={cell.id}
                sx={{
                  borderRadius: 2,
                  bgcolor: colors.bg,
                  color: colors.fg,
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 700,
                  fontSize: digits >= 4 ? '1.15rem' : digits === 3 ? '1.45rem' : '1.75rem',
                  boxShadow:
                    cell.value >= 128
                      ? '0 6px 18px -6px rgba(37, 99, 235, 0.45)'
                      : '0 2px 6px -2px rgba(0, 0, 0, 0.14)',
                  '@keyframes tile-pop': {
                    '0%': { transform: 'scale(0.65)', opacity: 0.4 },
                    '100%': { transform: 'scale(1)', opacity: 1 },
                  },
                  '@keyframes tile-merge': {
                    '0%': { transform: 'scale(0.85)' },
                    '55%': { transform: 'scale(1.09)' },
                    '100%': { transform: 'scale(1)' },
                  },
                  animation: cell.fresh
                    ? 'tile-pop 160ms cubic-bezier(0.22, 1, 0.36, 1)'
                    : cell.merged
                      ? 'tile-merge 200ms cubic-bezier(0.22, 1, 0.36, 1)'
                      : 'none',
                }}
              >
                {cell.value}
              </Box>
            );
          }),
        )}

        {showOverlay ? (
          <Stack
            spacing={1.5}
            sx={{
              position: 'absolute',
              inset: 0,
              borderRadius: 3,
              bgcolor: dark ? 'rgba(11, 12, 15, 0.78)' : 'rgba(255, 255, 255, 0.82)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              alignItems: 'center',
              justifyContent: 'center',
              p: 3,
              zIndex: 2,
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {won && !keepGoing ? t.arcadeVictory : t.arcadeGameOver}
            </Typography>
            {isNewBest ? (
              <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                {t.arcadeNewBest}
              </Typography>
            ) : null}
            <Stack direction="row" spacing={1}>
              {won && !keepGoing ? (
                <Button variant="contained" onClick={() => setKeepGoing(true)}>
                  {t.arcadeContinue}
                </Button>
              ) : null}
              <Button variant={won && !keepGoing ? 'outlined' : 'contained'} onClick={restart}>
                {t.arcadeRestart}
              </Button>
            </Stack>
          </Stack>
        ) : null}
      </Box>
    </GameStage>
  );
}
