import { useCallback, useEffect, useRef, useState } from 'react';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import KeyboardArrowLeftRoundedIcon from '@mui/icons-material/KeyboardArrowLeftRounded';
import KeyboardArrowRightRoundedIcon from '@mui/icons-material/KeyboardArrowRightRounded';
import KeyboardArrowUpRoundedIcon from '@mui/icons-material/KeyboardArrowUpRounded';
import NavigateNextRoundedIcon from '@mui/icons-material/NavigateNextRounded';
import UndoRoundedIcon from '@mui/icons-material/UndoRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';

import { useI18n } from '../../../i18n';
import { useArcadeStore } from '../../../store/arcade';
import { playArcadeSound } from '../../../utils/arcadeAudio';
import { fireCelebration } from '../../../utils/confetti';
import { GameStage } from '../GameStage';
import { SOKOBAN_LEVELS } from './sokobanLevels';

type Coord = { r: number; c: number };
type ParsedLevel = {
  rows: number;
  cols: number;
  walls: boolean[][];
  goals: boolean[][];
  player: Coord;
  boxes: Coord[];
};
type Snapshot = {
  player: Coord;
  boxes: Coord[];
};

function parseLevel(lines: readonly string[]): ParsedLevel {
  const rows = lines.length;
  const cols = Math.max(...lines.map((l) => l.length));
  const walls: boolean[][] = [];
  const goals: boolean[][] = [];
  const boxes: Coord[] = [];
  let player: Coord = { r: 1, c: 1 };

  for (let r = 0; r < rows; r += 1) {
    const wRow: boolean[] = [];
    const gRow: boolean[] = [];
    const line = lines[r];
    for (let c = 0; c < cols; c += 1) {
      const ch = line[c] ?? ' ';
      wRow.push(ch === '#');
      gRow.push(ch === '.' || ch === '*' || ch === '+');
      if (ch === '$' || ch === '*') boxes.push({ r, c });
      if (ch === '@' || ch === '+') player = { r, c };
    }
    walls.push(wRow);
    goals.push(gRow);
  }
  return { rows, cols, walls, goals, player, boxes };
}

function isSolved(boxes: Coord[], goals: boolean[][]): boolean {
  return boxes.length > 0 && boxes.every((b) => goals[b.r]?.[b.c]);
}

export default function SokobanGame() {
  const { t } = useI18n();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const cleared = useArcadeStore((state) => state.sokobanCleared);
  const recordSokobanClear = useArcadeStore((state) => state.recordSokobanClear);
  const markPlayed = useArcadeStore((state) => state.markPlayed);

  const [levelIdx, setLevelIdx] = useState(0);
  const [parsed, setParsed] = useState<ParsedLevel>(() => parseLevel(SOKOBAN_LEVELS[0]));
  const [player, setPlayer] = useState<Coord>(() => parseLevel(SOKOBAN_LEVELS[0]).player);
  const [boxes, setBoxes] = useState<Coord[]>(() => parseLevel(SOKOBAN_LEVELS[0]).boxes);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [won, setWon] = useState(false);

  const swipeRef = useRef<{ x: number; y: number } | null>(null);
  const stateRef = useRef({ parsed, player, boxes, won, levelIdx });

  useEffect(() => {
    stateRef.current = { parsed, player, boxes, won, levelIdx };
  }, [parsed, player, boxes, won, levelIdx]);

  useEffect(() => {
    markPlayed('sokoban');
  }, [markPlayed]);

  const loadLevel = useCallback((idx: number) => {
    playArcadeSound('click');
    const nextParsed = parseLevel(SOKOBAN_LEVELS[idx]);
    setLevelIdx(idx);
    setParsed(nextParsed);
    setPlayer(nextParsed.player);
    setBoxes(nextParsed.boxes);
    setHistory([]);
    setWon(false);
  }, []);

  const undo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      playArcadeSound('click');
      const last = prev[prev.length - 1];
      setPlayer(last.player);
      setBoxes(last.boxes);
      setWon(false);
      return prev.slice(0, -1);
    });
  }, []);

  const move = useCallback(
    (dr: number, dc: number) => {
      const cur = stateRef.current;
      if (cur.won) return;
      const nr = cur.player.r + dr;
      const nc = cur.player.c + dc;
      if (nr < 0 || nr >= cur.parsed.rows || nc < 0 || nc >= cur.parsed.cols) return;
      if (cur.parsed.walls[nr][nc]) return;

      const boxIdx = cur.boxes.findIndex((b) => b.r === nr && b.c === nc);
      let nextBoxes = cur.boxes;
      let pushed = false;

      if (boxIdx >= 0) {
        const br = nr + dr;
        const bc = nc + dc;
        if (br < 0 || br >= cur.parsed.rows || bc < 0 || bc >= cur.parsed.cols) return;
        if (cur.parsed.walls[br][bc]) return;
        if (cur.boxes.some((b) => b.r === br && b.c === bc)) return;
        nextBoxes = cur.boxes.map((b, i) => (i === boxIdx ? { r: br, c: bc } : b));
        pushed = true;
      }

      setHistory((prev) => [...prev, { player: cur.player, boxes: cur.boxes }]);
      setPlayer({ r: nr, c: nc });
      setBoxes(nextBoxes);

      if (pushed) {
        const landedOnGoal = cur.parsed.goals[nr + dr]?.[nc + dc];
        playArcadeSound(landedOnGoal ? 'eat' : 'drop');
      } else {
        playArcadeSound('move');
      }

      if (isSolved(nextBoxes, cur.parsed.goals)) {
        setWon(true);
        recordSokobanClear(cur.levelIdx);
        playArcadeSound('win');
        void fireCelebration();
      }
    },
    [recordSokobanClear],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'z' || event.key === 'Z') {
        event.preventDefault();
        undo();
        return;
      }
      if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        loadLevel(stateRef.current.levelIdx);
        return;
      }
      const map: Record<string, [number, number] | undefined> = {
        ArrowUp: [-1, 0],
        w: [-1, 0],
        W: [-1, 0],
        ArrowDown: [1, 0],
        s: [1, 0],
        S: [1, 0],
        ArrowLeft: [0, -1],
        a: [0, -1],
        A: [0, -1],
        ArrowRight: [0, 1],
        d: [0, 1],
        D: [0, 1],
      };
      const delta = map[event.key];
      if (!delta) return;
      event.preventDefault();
      move(delta[0], delta[1]);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [loadLevel, move, undo]);

  const cellSize = parsed.cols >= 9 ? 38 : 44;
  const boxMap = new Set(boxes.map((b) => `${b.r},${b.c}`));
  const hasNext = levelIdx + 1 < SOKOBAN_LEVELS.length;

  return (
    <GameStage
      title={t.arcadeSokobanTitle}
      tag={t.arcadeGenreSokoban}
      stats={[
        { label: t.arcadeSokobanLevel, value: `${levelIdx + 1} / ${SOKOBAN_LEVELS.length}` },
        { label: t.arcadeMoves, value: history.length },
        { label: t.arcadeSokobanCleared, value: `${cleared.length} / ${SOKOBAN_LEVELS.length}`, highlight: won },
      ]}
      hint={t.arcadeSokobanHint}
      onRestart={() => loadLevel(levelIdx)}
      controls={
        <Stack spacing={1.25}>
          <Stack direction="row" spacing={0.6} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
            {SOKOBAN_LEVELS.map((_lv, idx) => {
              const active = idx === levelIdx;
              const done = cleared.includes(idx);
              return (
                <Button
                  key={idx}
                  size="small"
                  variant={active ? 'contained' : 'outlined'}
                  color={done && !active ? 'success' : 'primary'}
                  onClick={() => loadLevel(idx)}
                  sx={{
                    minWidth: 34,
                    px: 0.75,
                    py: 0.25,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.76rem',
                  }}
                >
                  {done && !active ? <CheckRoundedIcon sx={{ fontSize: 13, mr: 0.2 }} /> : null}
                  {idx + 1}
                </Button>
              );
            })}
            <Box sx={{ flex: 1 }} />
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
        </Stack>
      }
    >
      <Stack spacing={2} sx={{ alignItems: 'center', maxWidth: '100%' }}>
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
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
            if (Math.abs(dx) > Math.abs(dy)) move(0, dx > 0 ? 1 : -1);
            else move(dy > 0 ? 1 : -1, 0);
          }}
          sx={{
            position: 'relative',
            p: 1.5,
            borderRadius: 3,
            border: 1,
            borderColor: 'divider',
            bgcolor: dark ? '#0D1016' : '#F4F4F1',
            touchAction: 'none',
            userSelect: 'none',
            maxWidth: '100%',
            overflowX: 'auto',
          }}
        >
          <Box
            sx={{
              display: 'inline-grid',
              gridTemplateColumns: `repeat(${parsed.cols}, ${cellSize}px)`,
              gridTemplateRows: `repeat(${parsed.rows}, ${cellSize}px)`,
              gap: '2px',
            }}
          >
            {Array.from({ length: parsed.rows }, (_, r) =>
              Array.from({ length: parsed.cols }, (__, c) => {
                const isWall = parsed.walls[r][c];
                const isGoal = parsed.goals[r][c];
                const isBox = boxMap.has(`${r},${c}`);
                const isPlayer = player.r === r && player.c === c;

                if (isWall) {
                  return (
                    <Box
                      key={`${r}-${c}`}
                      sx={{
                        borderRadius: 1.25,
                        bgcolor: dark ? '#252A36' : '#CBD5E1',
                        boxShadow: dark
                          ? 'inset 0 1px 0 rgba(255,255,255,0.08)'
                          : 'inset 0 1px 0 rgba(255,255,255,0.7)',
                      }}
                    />
                  );
                }

                return (
                  <Box
                    key={`${r}-${c}`}
                    sx={{
                      position: 'relative',
                      borderRadius: 1,
                      bgcolor: isGoal
                        ? alpha(theme.palette.primary.main, dark ? 0.14 : 0.08)
                        : 'transparent',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    {isGoal && !isBox ? (
                      <Box
                        sx={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          border: '2px solid',
                          borderColor: 'primary.main',
                          opacity: 0.75,
                        }}
                      />
                    ) : null}

                    {isBox ? (
                      <Box
                        sx={{
                          width: '82%',
                          height: '82%',
                          borderRadius: 1.5,
                          bgcolor: isGoal ? '#10B981' : '#D97706',
                          border: '2px solid',
                          borderColor: isGoal ? '#34D399' : '#FBBF24',
                          boxShadow: isGoal
                            ? '0 4px 14px -4px rgba(16, 185, 129, 0.7)'
                            : '0 4px 10px -4px rgba(217, 119, 6, 0.5)',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        <Box
                          sx={{
                            width: '44%',
                            height: '44%',
                            borderRadius: 0.75,
                            border: '1.5px solid rgba(255,255,255,0.55)',
                          }}
                        />
                      </Box>
                    ) : null}

                    {isPlayer ? (
                      <Box
                        sx={{
                          position: 'absolute',
                          width: '72%',
                          height: '72%',
                          borderRadius: '50%',
                          background: 'radial-gradient(circle at 35% 30%, #93C5FD 0%, #2563EB 70%, #1D4ED8 100%)',
                          boxShadow: '0 4px 14px -2px rgba(37, 99, 235, 0.65)',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#fff' }} />
                      </Box>
                    ) : null}
                  </Box>
                );
              }),
            )}
          </Box>

          {won ? (
            <Stack
              spacing={1.25}
              sx={{
                position: 'absolute',
                inset: 0,
                borderRadius: 3,
                bgcolor: dark ? 'rgba(11, 12, 15, 0.78)' : 'rgba(255, 255, 255, 0.84)',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
                alignItems: 'center',
                justifyContent: 'center',
                p: 2,
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {hasNext ? t.arcadeVictory : t.arcadeSokobanAllClear}
              </Typography>
              <Stack direction="row" spacing={1}>
                {hasNext ? (
                  <Button
                    variant="contained"
                    endIcon={<NavigateNextRoundedIcon />}
                    onClick={() => loadLevel(levelIdx + 1)}
                  >
                    {t.arcadeSokobanNextLevel}
                  </Button>
                ) : null}
                <Button variant={hasNext ? 'outlined' : 'contained'} onClick={() => loadLevel(levelIdx)}>
                  {t.arcadeRestart}
                </Button>
              </Stack>
            </Stack>
          ) : null}
        </Box>

        {/* Mobile touch D-pad */}
        <Box
          sx={{
            display: { xs: 'grid', sm: 'none' },
            gridTemplateColumns: 'repeat(3, 44px)',
            gridTemplateRows: 'repeat(2, 44px)',
            gap: 0.75,
            justifyItems: 'center',
            alignItems: 'center',
          }}
        >
          <Box />
          <IconButton aria-label="Up" onClick={() => move(-1, 0)} sx={{ border: 1, borderColor: 'divider' }}>
            <KeyboardArrowUpRoundedIcon />
          </IconButton>
          <Box />
          <IconButton aria-label="Left" onClick={() => move(0, -1)} sx={{ border: 1, borderColor: 'divider' }}>
            <KeyboardArrowLeftRoundedIcon />
          </IconButton>
          <IconButton aria-label="Down" onClick={() => move(1, 0)} sx={{ border: 1, borderColor: 'divider' }}>
            <KeyboardArrowDownRoundedIcon />
          </IconButton>
          <IconButton aria-label="Right" onClick={() => move(0, 1)} sx={{ border: 1, borderColor: 'divider' }}>
            <KeyboardArrowRightRoundedIcon />
          </IconButton>
        </Box>
      </Stack>
    </GameStage>
  );
}
