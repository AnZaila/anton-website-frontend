import { useCallback, useEffect, useRef, useState, type ElementType } from 'react';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CameraAltRoundedIcon from '@mui/icons-material/CameraAltRounded';
import CoffeeRoundedIcon from '@mui/icons-material/CoffeeRounded';
import DiamondRoundedIcon from '@mui/icons-material/DiamondRounded';
import ExploreRoundedIcon from '@mui/icons-material/ExploreRounded';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import MusicNoteRoundedIcon from '@mui/icons-material/MusicNoteRounded';
import PaletteRoundedIcon from '@mui/icons-material/PaletteRounded';
import PetsRoundedIcon from '@mui/icons-material/PetsRounded';
import RocketLaunchRoundedIcon from '@mui/icons-material/RocketLaunchRounded';
import SpaRoundedIcon from '@mui/icons-material/SpaRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';

import { useI18n } from '../../../i18n';
import { useArcadeStore, type MemoryLevel } from '../../../store/arcade';
import { playArcadeSound } from '../../../utils/arcadeAudio';
import { fireCelebration } from '../../../utils/confetti';
import { GameStage } from '../GameStage';

type SymbolSpec = {
  key: string;
  Icon: ElementType;
  color: string;
};

type CardTile = {
  uid: number;
  symbol: SymbolSpec;
  flipped: boolean;
  matched: boolean;
};

const SYMBOLS: readonly SymbolSpec[] = [
  { key: 'bolt', Icon: BoltRoundedIcon, color: '#F59E0B' },
  { key: 'diamond', Icon: DiamondRoundedIcon, color: '#06B6D4' },
  { key: 'rocket', Icon: RocketLaunchRoundedIcon, color: '#3B82F6' },
  { key: 'sparkle', Icon: AutoAwesomeRoundedIcon, color: '#8B5CF6' },
  { key: 'fire', Icon: LocalFireDepartmentRoundedIcon, color: '#F43F5E' },
  { key: 'pets', Icon: PetsRoundedIcon, color: '#EC4899' },
  { key: 'music', Icon: MusicNoteRoundedIcon, color: '#6366F1' },
  { key: 'camera', Icon: CameraAltRoundedIcon, color: '#0EA5E9' },
  { key: 'coffee', Icon: CoffeeRoundedIcon, color: '#D97706' },
  { key: 'explore', Icon: ExploreRoundedIcon, color: '#10B981' },
  { key: 'palette', Icon: PaletteRoundedIcon, color: '#F97316' },
  { key: 'spa', Icon: SpaRoundedIcon, color: '#14B8A6' },
];

function createDeck(level: MemoryLevel): CardTile[] {
  const pairs = level === '6x4' ? 12 : 8;
  const chosen = SYMBOLS.slice(0, pairs);
  const deck: CardTile[] = [];
  let uid = 1;
  for (const symbol of chosen) {
    deck.push({ uid: uid++, symbol, flipped: false, matched: false });
    deck.push({ uid: uid++, symbol, flipped: false, matched: false });
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export default function MemoryGame() {
  const { t } = useI18n();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const bestMoves = useArcadeStore((state) => state.bestMemoryMoves);
  const recordMemoryMoves = useArcadeStore((state) => state.recordMemoryMoves);
  const markPlayed = useArcadeStore((state) => state.markPlayed);

  const [level, setLevel] = useState<MemoryLevel>('4x4');
  const [cards, setCards] = useState<CardTile[]>(() => createDeck('4x4'));
  const [picked, setPicked] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [status, setStatus] = useState<'idle' | 'playing' | 'won'>('idle');
  const [isNewBest, setIsNewBest] = useState(false);

  const lockRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    markPlayed('memory');
  }, [markPlayed]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (status !== 'playing') return;
    const handle = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(handle);
  }, [status]);

  const restart = useCallback((nextLevel: MemoryLevel) => {
    playArcadeSound('click');
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    lockRef.current = false;
    setLevel(nextLevel);
    setCards(createDeck(nextLevel));
    setPicked([]);
    setMoves(0);
    setElapsed(0);
    setStatus('idle');
    setIsNewBest(false);
  }, []);

  function flipCard(idx: number) {
    if (lockRef.current || status === 'won') return;
    const target = cards[idx];
    if (!target || target.flipped || target.matched) return;

    if (status === 'idle') setStatus('playing');
    playArcadeSound('click');

    const nextCards = cards.map((card, i) => (i === idx ? { ...card, flipped: true } : card));
    const nextPicked = [...picked, idx];
    setCards(nextCards);
    setPicked(nextPicked);

    if (nextPicked.length === 2) {
      const [firstIdx, secondIdx] = nextPicked;
      const first = nextCards[firstIdx];
      const second = nextCards[secondIdx];
      const nextMoves = moves + 1;
      setMoves(nextMoves);

      if (first.symbol.key === second.symbol.key) {
        const matchedDeck = nextCards.map((card, i) =>
          i === firstIdx || i === secondIdx ? { ...card, matched: true } : card,
        );
        const matchedPairs = matchedDeck.filter((c) => c.matched).length / 2;
        setCards(matchedDeck);
        setPicked([]);
        playArcadeSound('merge', matchedPairs);

        if (matchedDeck.every((card) => card.matched)) {
          setStatus('won');
          playArcadeSound('win');
          if (recordMemoryMoves(level, nextMoves)) setIsNewBest(true);
          void fireCelebration();
        }
      } else {
        lockRef.current = true;
        timerRef.current = window.setTimeout(() => {
          setCards((prev) =>
            prev.map((card, i) =>
              i === firstIdx || i === secondIdx ? { ...card, flipped: false } : card,
            ),
          );
          setPicked([]);
          lockRef.current = false;
          timerRef.current = null;
        }, 680);
      }
    }
  }

  const cols = level === '6x4' ? { xs: 4, sm: 6 } : 4;
  const bestForLevel = bestMoves[level];

  return (
    <GameStage
      title={t.arcadeMemoryTitle}
      tag={t.arcadeGenreMemory}
      stats={[
        { label: t.arcadeMoves, value: moves, highlight: status === 'won' && isNewBest },
        { label: t.arcadeBest, value: bestForLevel != null ? bestForLevel : '--' },
        { label: t.arcadeTime, value: `${elapsed}s` },
      ]}
      hint={t.arcadeMemoryHint}
      onRestart={() => restart(level)}
      controls={
        <Stack direction="row" sx={{ justifyContent: 'flex-start' }}>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={level}
            onChange={(_event, next: MemoryLevel | null) => {
              if (next) restart(next);
            }}
          >
            <ToggleButton value="4x4">{t.arcadeMemory4x4}</ToggleButton>
            <ToggleButton value="6x4">{t.arcadeMemory6x4}</ToggleButton>
          </ToggleButtonGroup>
        </Stack>
      }
    >
      <Box
        sx={{
          position: 'relative',
          width: level === '6x4' ? 'min(560px, 100%)' : 'min(400px, 100%)',
          display: 'grid',
          gridTemplateColumns:
            typeof cols === 'number'
              ? `repeat(${cols}, 1fr)`
              : { xs: `repeat(${cols.xs}, 1fr)`, sm: `repeat(${cols.sm}, 1fr)` },
          gap: 1.35,
          userSelect: 'none',
        }}
      >
        {cards.map((card, index) => {
          const Icon = card.symbol.Icon;
          const open = card.flipped || card.matched;
          return (
            <Box
              key={card.uid}
              component="button"
              type="button"
              aria-label={open ? card.symbol.key : `Card ${index + 1}`}
              onClick={() => flipCard(index)}
              sx={{
                p: 0,
                border: 0,
                bgcolor: 'transparent',
                aspectRatio: '1 / 1',
                perspective: '800px',
                cursor: open ? 'default' : 'pointer',
              }}
            >
              <Box
                sx={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  transformStyle: 'preserve-3d',
                  transform: open ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {/* Card back */}
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    backfaceVisibility: 'hidden',
                    borderRadius: 2.5,
                    border: 1,
                    borderColor: 'divider',
                    bgcolor: dark ? '#1A1E28' : '#ECEAE4',
                    display: 'grid',
                    placeItems: 'center',
                    transition: 'background-color 180ms ease, border-color 180ms ease',
                    'button:hover &': {
                      borderColor: 'primary.main',
                      bgcolor: dark ? '#222836' : '#E3E0D7',
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      bgcolor: dark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(24, 24, 27, 0.14)',
                    }}
                  />
                </Box>

                {/* Card face */}
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                    borderRadius: 2.5,
                    border: '1.5px solid',
                    borderColor: card.matched
                      ? alpha(card.symbol.color, dark ? 0.65 : 0.55)
                      : 'divider',
                    bgcolor: card.matched
                      ? alpha(card.symbol.color, dark ? 0.18 : 0.1)
                      : 'background.paper',
                    display: 'grid',
                    placeItems: 'center',
                    boxShadow: card.matched
                      ? `0 6px 18px -6px ${alpha(card.symbol.color, 0.45)}`
                      : '0 2px 8px -4px rgba(0, 0, 0, 0.15)',
                  }}
                >
                  <Icon sx={{ fontSize: { xs: 26, sm: 32 }, color: card.symbol.color }} />
                </Box>
              </Box>
            </Box>
          );
        })}

        {status === 'won' ? (
          <Stack
            spacing={1.25}
            sx={{
              position: 'absolute',
              inset: 0,
              borderRadius: 2.5,
              bgcolor: dark ? 'rgba(11, 12, 15, 0.78)' : 'rgba(255, 255, 255, 0.82)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              alignItems: 'center',
              justifyContent: 'center',
              p: 3,
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {t.arcadeVictory}
            </Typography>
            {isNewBest ? (
              <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                {t.arcadeNewBest}
              </Typography>
            ) : null}
            <Button variant="contained" onClick={() => restart(level)}>
              {t.arcadeRestart}
            </Button>
          </Stack>
        ) : null}
      </Box>
    </GameStage>
  );
}
