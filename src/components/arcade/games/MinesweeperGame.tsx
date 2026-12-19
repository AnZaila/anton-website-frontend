import { useCallback, useEffect, useState } from 'react';
import Brightness7RoundedIcon from '@mui/icons-material/Brightness7Rounded';
import FlagRoundedIcon from '@mui/icons-material/FlagRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import { useI18n } from '../../../i18n';
import { useArcadeStore, type MinesweeperLevel } from '../../../store/arcade';
import { playArcadeSound } from '../../../utils/arcadeAudio';
import { fireCelebration } from '../../../utils/confetti';
import { GameStage } from '../GameStage';

type Cell = {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
  exploded?: boolean;
};

type Config = { rows: number; cols: number; mines: number };

const LEVELS: Record<MinesweeperLevel, Config> = {
  easy: { rows: 9, cols: 9, mines: 10 },
  medium: { rows: 12, cols: 12, mines: 24 },
  hard: { rows: 14, cols: 16, mines: 42 },
};

const NUM_COLORS_LIGHT = ['', '#2563EB', '#059669', '#DC2626', '#4F46E5', '#B45309', '#0891B2', '#18181B', '#71717A'];
const NUM_COLORS_DARK = ['', '#60A5FA', '#34D399', '#F87171', '#818CF8', '#FBBF24', '#22D3EE', '#F4F4F5', '#A1A1AA'];

function createEmptyBoard(cfg: Config): Cell[][] {
  return Array.from({ length: cfg.rows }, () =>
    Array.from({ length: cfg.cols }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    })),
  );
}

function neighbors(r: number, c: number, rows: number, cols: number): [number, number][] {
  const res: [number, number][] = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) res.push([nr, nc]);
    }
  }
  return res;
}

function seedMines(board: Cell[][], cfg: Config, safeR: number, safeC: number): Cell[][] {
  const next = board.map((row) => row.map((cell) => ({ ...cell })));
  const excluded = new Set<string>([`${safeR},${safeC}`]);
  for (const [nr, nc] of neighbors(safeR, safeC, cfg.rows, cfg.cols)) {
    excluded.add(`${nr},${nc}`);
  }
  const pool: [number, number][] = [];
  for (let r = 0; r < cfg.rows; r += 1) {
    for (let c = 0; c < cfg.cols; c += 1) {
      if (!excluded.has(`${r},${c}`)) pool.push([r, c]);
    }
  }
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const count = Math.min(cfg.mines, pool.length);
  for (let i = 0; i < count; i += 1) {
    const [r, c] = pool[i];
    next[r][c].mine = true;
  }
  for (let r = 0; r < cfg.rows; r += 1) {
    for (let c = 0; c < cfg.cols; c += 1) {
      if (next[r][c].mine) continue;
      let adj = 0;
      for (const [nr, nc] of neighbors(r, c, cfg.rows, cfg.cols)) {
        if (next[nr][nc].mine) adj += 1;
      }
      next[r][c].adjacent = adj;
    }
  }
  return next;
}

function floodReveal(board: Cell[][], startR: number, startC: number) {
  const rows = board.length;
  const cols = board[0].length;
  const queue: [number, number][] = [[startR, startC]];
  while (queue.length > 0) {
    const pair = queue.shift();
    if (!pair) break;
    const [r, c] = pair;
    const cell = board[r][c];
    if (cell.revealed || cell.flagged) continue;
    cell.revealed = true;
    if (cell.adjacent === 0 && !cell.mine) {
      for (const [nr, nc] of neighbors(r, c, rows, cols)) {
        if (!board[nr][nc].revealed && !board[nr][nc].flagged) {
          queue.push([nr, nc]);
        }
      }
    }
  }
}

function checkWin(board: Cell[][], mines: number): boolean {
  let hidden = 0;
  for (const row of board) {
    for (const cell of row) {
      if (!cell.revealed) hidden += 1;
    }
  }
  return hidden === mines;
}

function formatSec(sec: number | undefined): string {
  if (sec == null) return '--';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}s`;
}

export default function MinesweeperGame() {
  const { t } = useI18n();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const bestTimes = useArcadeStore((state) => state.bestTimes);
  const recordTime = useArcadeStore((state) => state.recordTime);
  const markPlayed = useArcadeStore((state) => state.markPlayed);

  const [level, setLevel] = useState<MinesweeperLevel>('easy');
  const [board, setBoard] = useState<Cell[][]>(() => createEmptyBoard(LEVELS.easy));
  const [seeded, setSeeded] = useState(false);
  const [status, setStatus] = useState<'idle' | 'playing' | 'won' | 'lost'>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [flagMode, setFlagMode] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);

  const cfg = LEVELS[level];

  useEffect(() => {
    markPlayed('minesweeper');
  }, [markPlayed]);

  useEffect(() => {
    if (status !== 'playing') return;
    const handle = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(handle);
  }, [status]);

  const resetBoard = useCallback((nextLevel: MinesweeperLevel) => {
    playArcadeSound('click');
    setLevel(nextLevel);
    setBoard(createEmptyBoard(LEVELS[nextLevel]));
    setSeeded(false);
    setStatus('idle');
    setElapsed(0);
    setIsNewBest(false);
  }, []);

  function flagCell(r: number, c: number) {
    if (status === 'won' || status === 'lost') return;
    const cell = board[r][c];
    if (cell.revealed) return;
    playArcadeSound('flag');
    const next = board.map((row) => row.map((item) => ({ ...item })));
    next[r][c].flagged = !next[r][c].flagged;
    setBoard(next);
  }

  function revealAt(r: number, c: number) {
    if (status === 'won' || status === 'lost') return;
    let working = board.map((row) => row.map((item) => ({ ...item })));
    if (!seeded) {
      working = seedMines(working, cfg, r, c);
      setSeeded(true);
      setStatus('playing');
    }

    const target = working[r][c];
    if (target.flagged) return;

    // Chord reveal when clicking an already-revealed number whose adjacent flags match
    if (target.revealed) {
      if (target.adjacent === 0) return;
      const adj = neighbors(r, c, cfg.rows, cfg.cols);
      const flags = adj.filter(([nr, nc]) => working[nr][nc].flagged).length;
      if (flags !== target.adjacent) return;

      let hitMine = false;
      for (const [nr, nc] of adj) {
        const nb = working[nr][nc];
        if (!nb.revealed && !nb.flagged) {
          if (nb.mine) {
            nb.revealed = true;
            nb.exploded = true;
            hitMine = true;
          } else {
            floodReveal(working, nr, nc);
          }
        }
      }
      if (hitMine) {
        for (const row of working) {
          for (const item of row) {
            if (item.mine) item.revealed = true;
          }
        }
        setBoard(working);
        setStatus('lost');
        playArcadeSound('lose');
        return;
      }
      playArcadeSound('move');
    } else if (target.mine) {
      target.revealed = true;
      target.exploded = true;
      for (const row of working) {
        for (const item of row) {
          if (item.mine) item.revealed = true;
        }
      }
      setBoard(working);
      setStatus('lost');
      playArcadeSound('lose');
      return;
    } else {
      floodReveal(working, r, c);
      playArcadeSound('click');
    }

    if (checkWin(working, cfg.mines)) {
      for (const row of working) {
        for (const item of row) {
          if (item.mine) item.flagged = true;
        }
      }
      setBoard(working);
      setStatus('won');
      playArcadeSound('win');
      const finalSec = Math.max(1, elapsed);
      if (recordTime(level, finalSec)) setIsNewBest(true);
      void fireCelebration();
    } else {
      setBoard(working);
    }
  }

  const flaggedCount = board.reduce(
    (sum, row) => sum + row.filter((cell) => cell.flagged).length,
    0,
  );
  const minesLeft = Math.max(0, cfg.mines - flaggedCount);
  const numColors = dark ? NUM_COLORS_DARK : NUM_COLORS_LIGHT;
  const cellSize = level === 'hard' ? 28 : level === 'medium' ? 32 : 36;

  return (
    <GameStage
      title={t.arcadeMinesTitle}
      tag={t.arcadeGenreLogic}
      stats={[
        { label: t.arcadeMines, value: minesLeft },
        { label: t.arcadeTime, value: `${elapsed}s`, highlight: status === 'won' && isNewBest },
        { label: t.arcadeBestTime, value: formatSec(bestTimes[level]) },
      ]}
      hint={t.arcadeMinesHint}
      onRestart={() => resetBoard(level)}
      controls={
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}
        >
          <ToggleButtonGroup
            size="small"
            exclusive
            value={level}
            onChange={(_event, next: MinesweeperLevel | null) => {
              if (next) resetBoard(next);
            }}
          >
            <ToggleButton value="easy">{t.arcadeMinesEasy}</ToggleButton>
            <ToggleButton value="medium">{t.arcadeMinesMedium}</ToggleButton>
            <ToggleButton value="hard">{t.arcadeMinesHard}</ToggleButton>
          </ToggleButtonGroup>
          <Button
            size="small"
            variant={flagMode ? 'contained' : 'outlined'}
            startIcon={<FlagRoundedIcon fontSize="small" />}
            onClick={() => setFlagMode((prev) => !prev)}
          >
            {t.arcadeFlagMode}
          </Button>
        </Stack>
      }
    >
      <Box sx={{ maxWidth: '100%', overflowX: 'auto', pb: 0.5 }}>
        <Box
          sx={{
            position: 'relative',
            display: 'inline-grid',
            gridTemplateColumns: `repeat(${cfg.cols}, ${cellSize}px)`,
            gap: '3px',
            p: 1,
            borderRadius: 2.5,
            border: 1,
            borderColor: 'divider',
            bgcolor: dark ? 'rgba(255, 255, 255, 0.035)' : 'rgba(24, 24, 27, 0.05)',
            userSelect: 'none',
          }}
        >
          {board.map((row, r) =>
            row.map((cell, c) => (
              <Box
                key={`${r}-${c}`}
                component="button"
                type="button"
                onClick={() => {
                  if (flagMode && !cell.revealed) flagCell(r, c);
                  else revealAt(r, c);
                }}
                onContextMenu={(event) => {
                  event.preventDefault();
                  flagCell(r, c);
                }}
                sx={{
                  width: cellSize,
                  height: cellSize,
                  p: 0,
                  border: 1,
                  borderColor: cell.revealed
                    ? 'transparent'
                    : dark
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'rgba(24, 24, 27, 0.09)',
                  borderRadius: 1.25,
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 700,
                  fontSize: level === 'hard' ? '0.82rem' : '0.92rem',
                  cursor: status === 'won' || status === 'lost' ? 'default' : 'pointer',
                  bgcolor: cell.exploded
                    ? 'error.main'
                    : cell.revealed
                      ? dark
                        ? 'rgba(255, 255, 255, 0.025)'
                        : 'rgba(255, 255, 255, 0.72)'
                      : dark
                        ? '#1C202A'
                        : '#E7E5DF',
                  color: cell.exploded ? '#fff' : numColors[cell.adjacent] || 'text.primary',
                  transition: 'background-color 120ms ease, transform 100ms ease',
                  '&:hover':
                    !cell.revealed && status !== 'won' && status !== 'lost'
                      ? { bgcolor: dark ? '#262C3B' : '#DBD8CF' }
                      : undefined,
                }}
              >
                {cell.revealed ? (
                  cell.mine ? (
                    <Brightness7RoundedIcon sx={{ fontSize: 16, color: cell.exploded ? '#fff' : 'error.main' }} />
                  ) : cell.adjacent > 0 ? (
                    cell.adjacent
                  ) : null
                ) : cell.flagged ? (
                  <FlagRoundedIcon sx={{ fontSize: 16, color: 'primary.main' }} />
                ) : null}
              </Box>
            )),
          )}

          {status === 'won' || status === 'lost' ? (
            <Stack
              spacing={1.25}
              sx={{
                position: 'absolute',
                inset: 0,
                borderRadius: 2.5,
                bgcolor: dark ? 'rgba(11, 12, 15, 0.74)' : 'rgba(255, 255, 255, 0.78)',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
                alignItems: 'center',
                justifyContent: 'center',
                p: 2,
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {status === 'won' ? t.arcadeVictory : t.arcadeGameOver}
              </Typography>
              {status === 'won' && isNewBest ? (
                <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                  {t.arcadeNewBest}
                </Typography>
              ) : null}
              <Button variant="contained" size="small" onClick={() => resetBoard(level)}>
                {t.arcadeRestart}
              </Button>
            </Stack>
          ) : null}
        </Box>
      </Box>
    </GameStage>
  );
}
