import { useCallback, useEffect, useRef, useState } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import FullscreenExitRoundedIcon from '@mui/icons-material/FullscreenExitRounded';
import FullscreenRoundedIcon from '@mui/icons-material/FullscreenRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Link, useSearchParams } from 'react-router';

import { useI18n } from '../../../i18n';
import { useArcadeStore } from '../../../store/arcade';
import { formatLapTime, readDawnBayBestLap } from '../../../utils/dawnBay';

const GAME_URL = '/games/dawn-bay/index.html';

export default function DawnBayGame() {
  const { t, path } = useI18n();
  const [searchParams] = useSearchParams();
  const initialRoom = (searchParams.get('room') ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const gameUrl = initialRoom ? `${GAME_URL}?room=${encodeURIComponent(initialRoom)}` : GAME_URL;
  const markPlayed = useArcadeStore((state) => state.markPlayed);
  const storeBestLap = useArcadeStore((state) => state.dawnBayBestLap);
  const recordDawnBayLap = useArcadeStore((state) => state.recordDawnBayLap);
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [localLap, setLocalLap] = useState<number | null>(() => readDawnBayBestLap());
  const bestLap =
    storeBestLap != null && localLap != null
      ? Math.min(storeBestLap, localLap)
      : storeBestLap ?? localLap;

  useEffect(() => {
    markPlayed('dawn-bay');
  }, [markPlayed]);

  useEffect(() => {
    const syncBest = () => {
      const latest = readDawnBayBestLap();
      setLocalLap(latest);
      if (latest != null) {
        recordDawnBayLap(latest);
      }
    };
    syncBest();
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === stageRef.current);
      iframeRef.current?.focus();
    };
    window.addEventListener('focus', syncBest);
    window.addEventListener('storage', syncBest);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    const timer = window.setInterval(syncBest, 5000);
    return () => {
      window.removeEventListener('focus', syncBest);
      window.removeEventListener('storage', syncBest);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.clearInterval(timer);
    };
  }, [recordDawnBayLap]);

  const focusGame = useCallback(() => {
    iframeRef.current?.focus();
    iframeRef.current?.contentWindow?.focus();
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const host = stageRef.current;
    if (!host) return;
    try {
      if (document.fullscreenElement === host) {
        await document.exitFullscreen();
      } else if (host.requestFullscreen) {
        await host.requestFullscreen();
      }
    } catch {
      /* ignore fullscreen permission rejection */
    }
  }, []);

  return (
    <Stack spacing={2.5} sx={{ width: '100%' }}>
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
      >
        <Button
          component={Link}
          to={path('/arcade')}
          startIcon={<ArrowBackIcon />}
          color="inherit"
          sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary' } }}
        >
          {t.backTo(t.arcade)}
        </Button>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={isFullscreen ? <FullscreenExitRoundedIcon /> : <FullscreenRoundedIcon />}
            onClick={() => void toggleFullscreen()}
          >
            {isFullscreen ? t.arcadeExitFullscreen : t.arcadeFullscreen}
          </Button>
          <Button
            component="a"
            href={gameUrl}
            target="_blank"
            rel="noreferrer"
            size="small"
            variant="outlined"
            endIcon={<OpenInNewRoundedIcon fontSize="small" />}
          >
            {t.arcadeOpenStandalone}
          </Button>
          <Tooltip title={t.arcadeRestart}>
            <IconButton
              size="small"
              aria-label={t.arcadeRestart}
              onClick={() => setReloadKey((k) => k + 1)}
              sx={{ border: 1, borderColor: 'divider' }}
            >
              <ReplayRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <Card variant="outlined" className="reveal-up" sx={{ overflow: 'hidden' }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{
            px: { xs: 2, sm: 2.5 },
            py: 1.5,
            borderBottom: 1,
            borderColor: 'divider',
            alignItems: { xs: 'flex-start', sm: 'center' },
            justifyContent: 'space-between',
          }}
        >
          <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Typography variant="h6" component="h1" sx={{ fontWeight: 700 }}>
              {t.arcadeDawnBayTitle}
            </Typography>
            <Chip size="small" label={t.arcadeGenreRacing} variant="outlined" />
            <Chip
              size="small"
              label="WebGPU / WebGL"
              sx={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.72rem',
                fontWeight: 600,
                bgcolor: 'action.selected',
                color: 'primary.main',
              }}
            />
          </Stack>

          <Box
            sx={{
              px: 1.5,
              py: 0.5,
              borderRadius: 2,
              border: 1,
              borderColor: bestLap != null ? 'primary.main' : 'divider',
              bgcolor: bestLap != null ? 'action.selected' : 'action.hover',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontSize: '0.7rem', letterSpacing: '0.04em', textTransform: 'uppercase', fontWeight: 600 }}
            >
              {t.arcadeBestLap}
            </Typography>
            <Typography
              variant="body2"
              color={bestLap != null ? 'primary.main' : 'text.primary'}
              sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
            >
              {bestLap != null ? formatLapTime(bestLap) : '--:--.-'}
            </Typography>
          </Box>
        </Stack>

        <Box
          ref={stageRef}
          onClick={focusGame}
          sx={{
            position: 'relative',
            width: '100%',
            aspectRatio: isFullscreen ? 'auto' : { xs: '4 / 3', sm: '16 / 9' },
            minHeight: isFullscreen ? '100vh' : { xs: 420, sm: 540 },
            maxHeight: isFullscreen ? '100vh' : '76vh',
            height: isFullscreen ? '100vh' : 'auto',
            bgcolor: '#0a0d0f',
            overflow: 'hidden',
          }}
        >
          <Box
            key={reloadKey}
            ref={iframeRef}
            component="iframe"
            src={gameUrl}
            title={t.arcadeDawnBayTitle}
            allow="fullscreen; autoplay"
            allowFullScreen
            onLoad={focusGame}
            sx={{
              display: 'block',
              width: '100%',
              height: '100%',
              border: 0,
              bgcolor: '#0a0d0f',
            }}
          />
          {isFullscreen ? (
            <Tooltip title={t.arcadeExitFullscreen}>
              <IconButton
                size="small"
                aria-label={t.arcadeExitFullscreen}
                onClick={(event) => {
                  event.stopPropagation();
                  void toggleFullscreen();
                }}
                sx={{
                  position: 'absolute',
                  bottom: 16,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 10,
                  bgcolor: 'rgba(10, 13, 15, 0.72)',
                  color: '#e9e4da',
                  border: '1px solid rgba(233, 228, 218, 0.24)',
                  backdropFilter: 'blur(8px)',
                  '&:hover': { bgcolor: 'rgba(10, 13, 15, 0.92)' },
                }}
              >
                <FullscreenExitRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          ) : null}
        </Box>

        <Box
          sx={{
            px: { xs: 2, sm: 2.5 },
            py: 1.25,
            borderTop: 1,
            borderColor: 'divider',
            bgcolor: 'action.hover',
          }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center' }}>
            {t.arcadeDawnBayHint}
          </Typography>
        </Box>
      </Card>
    </Stack>
  );
}
