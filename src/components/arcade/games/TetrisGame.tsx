import { useCallback, useEffect, useRef, useState } from 'react';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import KeyboardArrowLeftRoundedIcon from '@mui/icons-material/KeyboardArrowLeftRounded';
import KeyboardArrowRightRoundedIcon from '@mui/icons-material/KeyboardArrowRightRounded';
import PauseRoundedIcon from '@mui/icons-material/PauseRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import RotateRightRoundedIcon from '@mui/icons-material/RotateRightRounded';
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded';
import VerticalAlignBottomRoundedIcon from '@mui/icons-material/VerticalAlignBottomRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import { useI18n } from '../../../i18n';
import { useArcadeStore } from '../../../store/arcade';
import { playArcadeSound } from '../../../utils/arcadeAudio';
import { fireCelebration } from '../../../utils/confetti';
import { GameStage } from '../GameStage';

type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';
type ActivePiece = {
  type: PieceType;
  matrix: number[][];
  x: number;
  y: number;
};
type Spark = { x: number; y: number; vx: number; vy: number; color: string; life: number };

const COLS = 10;
const ROWS = 20;
const CELL = 24;
const BOARD_W = COLS * CELL;
const BOARD_H = ROWS * CELL;

const SHAPES: Record<PieceType, number[][]> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

const COLORS: Record<PieceType, string> = {
  I: '#06B6D4',
  O: '#F59E0B',
  T: '#8B5CF6',
  S: '#10B981',
  Z: '#F43F5E',
  J: '#3B82F6',
  L: '#F97316',
};

const ALL_TYPES: PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

function shuffledBag(): PieceType[] {
  const bag = [...ALL_TYPES];
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function emptyBoard(): (PieceType | null)[][] {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null));
}

function rotateCW(matrix: number[][]): number[][] {
  const n = matrix.length;
  const out = Array.from({ length: n }, () => Array.from({ length: n }, () => 0));
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      out[c][n - 1 - r] = matrix[r][c];
    }
  }
  return out;
}

function collides(board: (PieceType | null)[][], piece: ActivePiece, dx = 0, dy = 0, mat = piece.matrix): boolean {
  for (let r = 0; r < mat.length; r += 1) {
    for (let c = 0; c < mat[r].length; c += 1) {
      if (!mat[r][c]) continue;
      const nx = piece.x + c + dx;
      const ny = piece.y + r + dy;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function spawnPiece(type: PieceType): ActivePiece {
  const matrix = SHAPES[type].map((row) => [...row]);
  return {
    type,
    matrix,
    x: Math.floor((COLS - matrix[0].length) / 2),
    y: type === 'I' ? -1 : 0,
  };
}

function MiniPreview({ type, label }: { type: PieceType | null; label: string }) {
  const matrix = type ? SHAPES[type] : null;
  const color = type ? COLORS[type] : 'transparent';
  return (
    <Box
      sx={{
        p: 1.25,
        borderRadius: 2,
        border: 1,
        borderColor: 'divider',
        bgcolor: 'action.hover',
        width: 84,
        textAlign: 'center',
      }}
    >
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: 'block', mb: 0.75, fontSize: '0.68rem', fontWeight: 600, letterSpacing: '0.04em' }}
      >
        {label}
      </Typography>
      <Box sx={{ height: 44, display: 'grid', placeItems: 'center' }}>
        {matrix ? (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: `repeat(${matrix[0].length}, 11px)`,
              gap: '2px',
            }}
          >
            {matrix.flatMap((row, r) =>
              row.map((val, c) => (
                <Box
                  key={`${r}-${c}`}
                  sx={{
                    width: 11,
                    height: 11,
                    borderRadius: '2.5px',
                    bgcolor: val ? color : 'transparent',
                  }}
                />
              )),
            )}
          </Box>
        ) : (
          <Typography variant="caption" color="text.disabled">
            —
          </Typography>
        )}
      </Box>
    </Box>
  );
}

export default function TetrisGame() {
  const { t } = useI18n();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const best = useArcadeStore((state) => state.bestScores.tetris);
  const recordScore = useArcadeStore((state) => state.recordScore);
  const recordPlaySession = useArcadeStore((state) => state.recordPlaySession);
  const markPlayed = useArcadeStore((state) => state.markPlayed);

  const [initialSetup] = useState(() => {
    const bag = shuffledBag();
    const first = bag.pop() ?? 'T';
    const second = bag.pop() ?? 'I';
    return { bag, first, second };
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [nextType, setNextType] = useState<PieceType>(initialSetup.second);
  const [holdType, setHoldType] = useState<PieceType | null>(null);
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused' | 'over'>('idle');
  const [isNewBest, setIsNewBest] = useState(false);

  const stateRef = useRef({
    board: emptyBoard(),
    bag: [...initialSetup.bag],
    piece: spawnPiece(initialSetup.first),
    next: initialSetup.second,
    hold: null as PieceType | null,
    holdUsed: false,
    score: 0,
    lines: 0,
    level: 1,
    status: 'idle' as 'idle' | 'playing' | 'paused' | 'over',
    lastFall: 0,
    sparks: [] as Spark[],
    dark,
    celebrated: false,
  });

  const runLoggedRef = useRef(false);

  useEffect(() => {
    stateRef.current.dark = dark;
  }, [dark]);

  useEffect(() => {
    if (status === 'over' && !runLoggedRef.current) {
      runLoggedRef.current = true;
      recordPlaySession('tetris', `${score} 分`, isNewBest ? '新纪录' : undefined);
    } else if (status === 'playing' || status === 'idle') {
      runLoggedRef.current = false;
    }
  }, [isNewBest, recordPlaySession, score, status]);

  useEffect(() => {
    markPlayed('tetris');
  }, [markPlayed]);

  const pullType = useCallback((): PieceType => {
    const g = stateRef.current;
    if (g.bag.length === 0) g.bag = shuffledBag();
    return g.bag.pop() ?? 'T';
  }, []);

  const restart = useCallback(
    (autoStart = true) => {
      playArcadeSound('click');
      const g = stateRef.current;
      g.board = emptyBoard();
      g.bag = shuffledBag();
      const first = pullType();
      const second = pullType();
      g.piece = spawnPiece(first);
      g.next = second;
      g.hold = null;
      g.holdUsed = false;
      g.score = 0;
      g.lines = 0;
      g.level = 1;
      g.sparks = [];
      g.celebrated = false;
      g.status = autoStart ? 'playing' : 'idle';
      g.lastFall = performance.now();
      setScore(0);
      setLines(0);
      setLevel(1);
      setNextType(second);
      setHoldType(null);
      setIsNewBest(false);
      setStatus(autoStart ? 'playing' : 'idle');
    },
    [pullType],
  );

  const lockPiece = useCallback(() => {
    const g = stateRef.current;
    const { piece, board } = g;
    for (let r = 0; r < piece.matrix.length; r += 1) {
      for (let c = 0; c < piece.matrix[r].length; c += 1) {
        if (!piece.matrix[r][c]) continue;
        const ny = piece.y + r;
        const nx = piece.x + c;
        if (ny < 0) {
          g.status = 'over';
          setStatus('over');
          playArcadeSound('lose');
          return;
        }
        board[ny][nx] = piece.type;
      }
    }

    // Clear full lines
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r -= 1) {
      if (board[r].every((cell) => cell !== null)) {
        for (let c = 0; c < COLS; c += 1) {
          const col = board[r][c];
          if (col) {
            g.sparks.push({
              x: (c + 0.5) * CELL,
              y: (r + 0.5) * CELL,
              vx: (Math.random() - 0.5) * 4,
              vy: -1 - Math.random() * 2.5,
              color: COLORS[col],
              life: 1,
            });
          }
        }
        board.splice(r, 1);
        board.unshift(Array.from({ length: COLS }, () => null));
        cleared += 1;
        r += 1;
      }
    }

    if (cleared > 0) {
      const pts = [0, 100, 300, 500, 800][cleared] ?? cleared * 250;
      g.score += pts * g.level;
      g.lines += cleared;
      g.level = Math.floor(g.lines / 10) + 1;
      setScore(g.score);
      setLines(g.lines);
      setLevel(g.level);
      playArcadeSound('merge', cleared * 2);
      if (recordScore('tetris', g.score)) {
        setIsNewBest(true);
        if (!g.celebrated && g.score >= 600) {
          g.celebrated = true;
          void fireCelebration();
        }
      }
      if (cleared === 4) void fireCelebration();
    } else {
      playArcadeSound('drop');
    }

    const nextActive = spawnPiece(g.next);
    const upcoming = pullType();
    g.piece = nextActive;
    g.next = upcoming;
    g.holdUsed = false;
    setNextType(upcoming);

    if (collides(g.board, nextActive)) {
      g.status = 'over';
      setStatus('over');
      playArcadeSound('lose');
    }
  }, [pullType, recordScore]);

  const moveHorizontal = useCallback((dx: number) => {
    const g = stateRef.current;
    if (g.status !== 'playing') return;
    if (!collides(g.board, g.piece, dx, 0)) {
      g.piece.x += dx;
      playArcadeSound('move');
    }
  }, []);

  const softDrop = useCallback(() => {
    const g = stateRef.current;
    if (g.status !== 'playing') return;
    if (!collides(g.board, g.piece, 0, 1)) {
      g.piece.y += 1;
      g.score += 1;
      g.lastFall = performance.now();
      setScore(g.score);
      if (recordScore('tetris', g.score)) setIsNewBest(true);
    } else {
      lockPiece();
    }
  }, [lockPiece, recordScore]);

  const hardDrop = useCallback(() => {
    const g = stateRef.current;
    if (g.status !== 'playing') return;
    let dist = 0;
    while (!collides(g.board, g.piece, 0, dist + 1)) dist += 1;
    g.piece.y += dist;
    g.score += dist * 2;
    setScore(g.score);
    if (recordScore('tetris', g.score)) setIsNewBest(true);
    lockPiece();
    g.lastFall = performance.now();
  }, [lockPiece, recordScore]);

  const rotatePiece = useCallback(() => {
    const g = stateRef.current;
    if (g.status !== 'playing' || g.piece.type === 'O') return;
    const rotated = rotateCW(g.piece.matrix);
    for (const kick of [0, -1, 1, -2, 2]) {
      if (!collides(g.board, g.piece, kick, 0, rotated)) {
        g.piece.x += kick;
        g.piece.matrix = rotated;
        playArcadeSound('click');
        return;
      }
    }
  }, []);

  const holdPiece = useCallback(() => {
    const g = stateRef.current;
    if (g.status !== 'playing' || g.holdUsed) return;
    playArcadeSound('click');
    const currentType = g.piece.type;
    if (g.hold) {
      g.piece = spawnPiece(g.hold);
      g.hold = currentType;
    } else {
      g.hold = currentType;
      g.piece = spawnPiece(g.next);
      g.next = pullType();
      setNextType(g.next);
    }
    g.holdUsed = true;
    setHoldType(g.hold);
  }, [pullType]);

  const togglePause = useCallback(() => {
    const g = stateRef.current;
    if (g.status === 'playing') {
      g.status = 'paused';
      setStatus('paused');
    } else if (g.status === 'paused' || g.status === 'idle') {
      g.status = 'playing';
      g.lastFall = performance.now();
      setStatus('playing');
    }
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const g = stateRef.current;
      if (event.key === 'p' || event.key === 'P') {
        event.preventDefault();
        if (g.status !== 'over') togglePause();
        return;
      }
      if (g.status === 'idle' && (event.key === ' ' || event.key.startsWith('Arrow'))) {
        event.preventDefault();
        togglePause();
        return;
      }
      if (g.status !== 'playing') return;
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        event.preventDefault();
        moveHorizontal(-1);
      } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        event.preventDefault();
        moveHorizontal(1);
      } else if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
        event.preventDefault();
        softDrop();
      } else if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
        event.preventDefault();
        rotatePiece();
      } else if (event.key === ' ') {
        event.preventDefault();
        hardDrop();
      } else if (event.key === 'c' || event.key === 'C' || event.key === 'Shift') {
        event.preventDefault();
        holdPiece();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hardDrop, holdPiece, moveHorizontal, rotatePiece, softDrop, togglePause]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = BOARD_W * dpr;
    canvas.height = BOARD_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;

    function drawCell(x: number, y: number, color: string, ghost = false) {
      if (!ctx || y < 0) return;
      const px = x * CELL + 1.5;
      const py = y * CELL + 1.5;
      const s = CELL - 3;
      if (ghost) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.38;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(px + 1, py + 1, s - 2, s - 2, 4);
        ctx.stroke();
        ctx.restore();
        return;
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(px, py, s, s, 4.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.roundRect(px + 2, py + 2, s - 4, 4, 2);
      ctx.fill();
    }

    function loop(now: number) {
      if (!ctx) return;
      const g = stateRef.current;

      if (g.status === 'playing') {
        const dropMs = Math.max(95, 760 - (g.level - 1) * 65);
        if (now - g.lastFall >= dropMs) {
          g.lastFall = now;
          if (!collides(g.board, g.piece, 0, 1)) {
            g.piece.y += 1;
          } else {
            lockPiece();
          }
        }
      }

      ctx.clearRect(0, 0, BOARD_W, BOARD_H);
      ctx.fillStyle = g.dark ? '#0D1016' : '#F3F4F6';
      ctx.fillRect(0, 0, BOARD_W, BOARD_H);

      // Subtle grid lines
      ctx.strokeStyle = g.dark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(24, 24, 27, 0.05)';
      ctx.lineWidth = 1;
      for (let c = 1; c < COLS; c += 1) {
        ctx.beginPath();
        ctx.moveTo(c * CELL, 0);
        ctx.lineTo(c * CELL, BOARD_H);
        ctx.stroke();
      }
      for (let r = 1; r < ROWS; r += 1) {
        ctx.beginPath();
        ctx.moveTo(0, r * CELL);
        ctx.lineTo(BOARD_W, r * CELL);
        ctx.stroke();
      }

      // Settled blocks
      for (let r = 0; r < ROWS; r += 1) {
        for (let c = 0; c < COLS; c += 1) {
          const cell = g.board[r][c];
          if (cell) drawCell(c, r, COLORS[cell]);
        }
      }

      // Ghost landing preview + active piece
      if (g.status !== 'idle') {
        let ghostDy = 0;
        while (!collides(g.board, g.piece, 0, ghostDy + 1)) ghostDy += 1;
        const color = COLORS[g.piece.type];
        for (let r = 0; r < g.piece.matrix.length; r += 1) {
          for (let c = 0; c < g.piece.matrix[r].length; c += 1) {
            if (!g.piece.matrix[r][c]) continue;
            if (ghostDy > 0) drawCell(g.piece.x + c, g.piece.y + r + ghostDy, color, true);
            drawCell(g.piece.x + c, g.piece.y + r, color, false);
          }
        }
      }

      // Line clear sparks
      for (let i = g.sparks.length - 1; i >= 0; i -= 1) {
        const s = g.sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.12;
        s.life -= 0.035;
        if (s.life <= 0) {
          g.sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = s.life;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.5 * s.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      raf = window.requestAnimationFrame(loop);
    }

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [lockPiece]);

  return (
    <GameStage
      title={t.arcadeTetrisTitle}
      tag={t.arcadeGenreBlocks}
      stats={[
        { label: t.arcadeScore, value: score, highlight: isNewBest },
        { label: t.arcadeBest, value: Math.max(best, score) },
        { label: t.arcadeLines, value: lines },
        { label: t.arcadeLevel, value: level },
      ]}
      hint={t.arcadeTetrisHint}
      onRestart={() => restart(true)}
      controls={
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<SwapHorizRoundedIcon fontSize="small" />}
            disabled={status !== 'playing'}
            onClick={holdPiece}
          >
            {t.arcadeHold}
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={status === 'playing' ? <PauseRoundedIcon /> : <PlayArrowRoundedIcon />}
            disabled={status === 'over'}
            onClick={togglePause}
          >
            {status === 'playing' ? t.arcadePause : t.arcadeResume}
          </Button>
        </Stack>
      }
    >
      <Stack spacing={2} sx={{ alignItems: 'center' }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Box
            sx={{
              position: 'relative',
              width: BOARD_W,
              maxWidth: 'calc(100vw - 140px)',
              aspectRatio: `${BOARD_W} / ${BOARD_H}`,
              borderRadius: 2.5,
              overflow: 'hidden',
              border: 1,
              borderColor: 'divider',
            }}
          >
            <Box component="canvas" ref={canvasRef} sx={{ display: 'block', width: '100%', height: '100%' }} />
            {status === 'idle' || status === 'paused' || status === 'over' ? (
              <Stack
                spacing={1.5}
                sx={{
                  position: 'absolute',
                  inset: 0,
                  bgcolor: dark ? 'rgba(11, 12, 15, 0.76)' : 'rgba(255, 255, 255, 0.8)',
                  backdropFilter: 'blur(6px)',
                  WebkitBackdropFilter: 'blur(6px)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  p: 2,
                }}
              >
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  {status === 'over'
                    ? t.arcadeGameOver
                    : status === 'paused'
                      ? t.arcadePause
                      : t.arcadeTetrisTitle}
                </Typography>
                {status === 'over' && isNewBest ? (
                  <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                    {t.arcadeNewBest}
                  </Typography>
                ) : null}
                <Button
                  variant="contained"
                  onClick={() => (status === 'over' ? restart(true) : togglePause())}
                >
                  {status === 'over'
                    ? t.arcadeRestart
                    : status === 'paused'
                      ? t.arcadeResume
                      : t.arcadeStart}
                </Button>
              </Stack>
            ) : null}
          </Box>

          <Stack spacing={1.5}>
            <MiniPreview type={nextType} label={t.arcadeNext} />
            <MiniPreview type={holdType} label={t.arcadeHold} />
          </Stack>
        </Stack>

        {/* Touch controls on mobile */}
        <Stack direction="row" spacing={1} sx={{ display: { xs: 'flex', sm: 'none' } }}>
          <IconButton aria-label="Left" onClick={() => moveHorizontal(-1)} sx={{ border: 1, borderColor: 'divider' }}>
            <KeyboardArrowLeftRoundedIcon />
          </IconButton>
          <IconButton aria-label="Rotate" onClick={rotatePiece} sx={{ border: 1, borderColor: 'divider' }}>
            <RotateRightRoundedIcon />
          </IconButton>
          <IconButton aria-label="Soft drop" onClick={softDrop} sx={{ border: 1, borderColor: 'divider' }}>
            <KeyboardArrowDownRoundedIcon />
          </IconButton>
          <IconButton aria-label="Hard drop" onClick={hardDrop} sx={{ border: 1, borderColor: 'divider' }}>
            <VerticalAlignBottomRoundedIcon />
          </IconButton>
          <IconButton aria-label="Right" onClick={() => moveHorizontal(1)} sx={{ border: 1, borderColor: 'divider' }}>
            <KeyboardArrowRightRoundedIcon />
          </IconButton>
        </Stack>
      </Stack>
    </GameStage>
  );
}
