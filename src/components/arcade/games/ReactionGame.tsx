import { useCallback, useEffect, useRef, useState } from 'react';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import HourglassTopRoundedIcon from '@mui/icons-material/HourglassTopRounded';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';

import { useI18n } from '../../../i18n';
import { useArcadeStore } from '../../../store/arcade';
import { playArcadeSound } from '../../../utils/arcadeAudio';
import { fireCelebration } from '../../../utils/confetti';
import { GameStage } from '../GameStage';

type Phase = 'idle' | 'waiting' | 'ready' | 'early' | 'result' | 'done';

const TOTAL_ROUNDS = 5;

export default function ReactionGame() {
  const { t } = useI18n();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const bestMs = useArcadeStore((state) => state.bestReactionMs);
  const recordReactionMs = useArcadeStore((state) => state.recordReactionMs);
  const markPlayed = useArcadeStore((state) => state.markPlayed);

  const [phase, setPhase] = useState<Phase>('idle');
  const [results, setResults] = useState<number[]>([]);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const waitTimerRef = useRef<number | null>(null);
  const readyAtRef = useRef<number>(0);
  const phaseRef = useRef<Phase>(phase);
  const resultsRef = useRef<number[]>(results);

  useEffect(() => {
    phaseRef.current = phase;
    resultsRef.current = results;
  }, [phase, results]);

  useEffect(() => {
    markPlayed('reaction');
  }, [markPlayed]);

  const clearWait = useCallback(() => {
    if (waitTimerRef.current !== null) {
      window.clearTimeout(waitTimerRef.current);
      waitTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearWait, [clearWait]);

  const startRound = useCallback(() => {
    clearWait();
    setPhase('waiting');
    playArcadeSound('click');
    const delay = 1400 + Math.random() * 2300;
    waitTimerRef.current = window.setTimeout(() => {
      waitTimerRef.current = null;
      readyAtRef.current = performance.now();
      setPhase('ready');
      playArcadeSound('eat');
    }, delay);
  }, [clearWait]);

  const restart = useCallback(() => {
    clearWait();
    playArcadeSound('click');
    setPhase('idle');
    setResults([]);
    setLastMs(null);
    setIsNewBest(false);
  }, [clearWait]);

  const handleAction = useCallback(() => {
    const cur = phaseRef.current;
    if (cur === 'idle' || cur === 'early' || cur === 'result') {
      startRound();
      return;
    }
    if (cur === 'done') {
      setResults([]);
      setLastMs(null);
      setIsNewBest(false);
      startRound();
      return;
    }
    if (cur === 'waiting') {
      clearWait();
      setPhase('early');
      playArcadeSound('lose');
      return;
    }
    if (cur === 'ready') {
      const ms = Math.max(1, Math.round(performance.now() - readyAtRef.current));
      const next = [...resultsRef.current, ms];
      setLastMs(ms);
      setResults(next);

      if (next.length >= TOTAL_ROUNDS) {
        const avg = Math.round(next.reduce((sum, v) => sum + v, 0) / next.length);
        setPhase('done');
        playArcadeSound('win');
        const broke = recordReactionMs(avg);
        setIsNewBest(broke);
        if (broke || avg <= 220) void fireCelebration();
      } else {
        setPhase('result');
        playArcadeSound('merge', next.length);
      }
    }
  }, [clearWait, recordReactionMs, startRound]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.code !== 'Space' || event.repeat) return;
      event.preventDefault();
      handleAction();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAction]);

  const avgMs =
    results.length > 0
      ? Math.round(results.reduce((sum, v) => sum + v, 0) / results.length)
      : null;

  const visual = (() => {
    switch (phase) {
      case 'waiting':
        return {
          bg: dark ? 'rgba(225, 29, 72, 0.24)' : 'rgba(225, 29, 72, 0.1)',
          border: '#E11D48',
          color: dark ? '#FDA4AF' : '#BE123C',
          icon: <HourglassTopRoundedIcon sx={{ fontSize: 44 }} />,
          title: t.arcadeReactionWait,
          sub: `${results.length + 1} / ${TOTAL_ROUNDS}`,
        };
      case 'ready':
        return {
          bg: dark ? '#059669' : '#10B981',
          border: '#10B981',
          color: '#FFFFFF',
          icon: <BoltRoundedIcon sx={{ fontSize: 50 }} />,
          title: t.arcadeReactionGo,
          sub: '',
        };
      case 'early':
        return {
          bg: dark ? 'rgba(245, 158, 11, 0.2)' : 'rgba(245, 158, 11, 0.12)',
          border: '#F59E0B',
          color: dark ? '#FCD34D' : '#B45309',
          icon: <ErrorOutlineRoundedIcon sx={{ fontSize: 44 }} />,
          title: t.arcadeReactionEarly,
          sub: t.arcadeReactionEarlySub,
        };
      case 'result':
        return {
          bg: alpha(theme.palette.primary.main, dark ? 0.16 : 0.08),
          border: theme.palette.primary.main,
          color: theme.palette.primary.main,
          icon: <BoltRoundedIcon sx={{ fontSize: 42 }} />,
          title: `${lastMs ?? 0} ms`,
          sub: t.arcadeReactionNextSub,
        };
      case 'done':
        return {
          bg: alpha(theme.palette.primary.main, dark ? 0.18 : 0.1),
          border: theme.palette.primary.main,
          color: theme.palette.primary.main,
          icon: <CheckCircleOutlineRoundedIcon sx={{ fontSize: 46 }} />,
          title: t.arcadeReactionDone(avgMs ?? 0),
          sub: isNewBest ? t.arcadeNewBest : t.arcadeReactionReady,
        };
      default:
        return {
          bg: dark ? 'rgba(255, 255, 255, 0.035)' : 'rgba(24, 24, 27, 0.04)',
          border: theme.palette.divider,
          color: theme.palette.text.primary,
          icon: <BoltRoundedIcon sx={{ fontSize: 46, color: 'primary.main' }} />,
          title: t.arcadeReactionReady,
          sub: `0 / ${TOTAL_ROUNDS}`,
        };
    }
  })();

  return (
    <GameStage
      title={t.arcadeReactionTitle}
      tag={t.arcadeGenreReflex}
      stats={[
        { label: t.arcadeRound, value: `${Math.min(results.length + (phase === 'waiting' || phase === 'ready' ? 1 : 0), TOTAL_ROUNDS)} / ${TOTAL_ROUNDS}` },
        { label: t.arcadeAvg, value: avgMs != null ? `${avgMs}ms` : '--', highlight: phase === 'done' && isNewBest },
        { label: t.arcadeBest, value: bestMs != null ? `${bestMs}ms` : '--' },
      ]}
      hint={t.arcadeReactionHint}
      onRestart={restart}
    >
      <Stack spacing={2} sx={{ width: 'min(520px, 100%)', alignItems: 'center' }}>
        <Box
          role="button"
          tabIndex={0}
          onPointerDown={(event) => {
            if (event.button === 0 || event.pointerType !== 'mouse') handleAction();
          }}
          sx={{
            width: '100%',
            minHeight: 280,
            borderRadius: 3,
            border: '2px solid',
            borderColor: visual.border,
            bgcolor: visual.bg,
            color: visual.color,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1.5,
            p: 3,
            textAlign: 'center',
            cursor: 'pointer',
            userSelect: 'none',
            touchAction: 'manipulation',
            transition: 'background-color 120ms ease, border-color 120ms ease, transform 120ms ease',
            '&:active': { transform: 'scale(0.99)' },
          }}
        >
          {visual.icon}
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              fontFamily: phase === 'result' || phase === 'done' ? 'var(--font-mono)' : undefined,
              fontSize: { xs: '1.45rem', sm: '1.85rem' },
            }}
          >
            {visual.title}
          </Typography>
          {visual.sub ? (
            <Typography variant="body2" sx={{ opacity: 0.82, fontWeight: 500 }}>
              {visual.sub}
            </Typography>
          ) : null}
        </Box>

        {results.length > 0 ? (
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', justifyContent: 'center' }}>
            {results.map((ms, idx) => (
              <Chip
                key={`${idx}-${ms}`}
                size="small"
                variant="outlined"
                label={`#${idx + 1} · ${ms}ms`}
                sx={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}
              />
            ))}
          </Stack>
        ) : null}
      </Stack>
    </GameStage>
  );
}
