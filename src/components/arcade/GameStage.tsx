import type { ReactNode } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import VolumeOffOutlinedIcon from '@mui/icons-material/VolumeOffOutlined';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';

import { useI18n } from '../../i18n';
import { useArcadeStore } from '../../store/arcade';

export type StageStat = {
  label: string;
  value: string | number;
  highlight?: boolean;
};

export function GameStage({
  title,
  tag,
  stats,
  hint,
  controls,
  onRestart,
  maxWidth = 820,
  children,
}: {
  title: string;
  tag: string;
  stats: StageStat[];
  hint: string;
  controls?: ReactNode;
  onRestart: () => void;
  maxWidth?: number | string;
  children: ReactNode;
}) {
  const { t, path } = useI18n();
  const soundEnabled = useArcadeStore((state) => state.soundEnabled);
  const setSoundEnabled = useArcadeStore((state) => state.setSoundEnabled);

  return (
    <Stack spacing={2.5} sx={{ maxWidth, mx: 'auto', width: '100%' }}>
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
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <IconButton
            size="small"
            aria-label={soundEnabled ? t.arcadeMute : t.arcadeUnmute}
            onClick={() => setSoundEnabled(!soundEnabled)}
            sx={{ border: 1, borderColor: 'divider' }}
          >
            {soundEnabled ? <VolumeUpOutlinedIcon fontSize="small" /> : <VolumeOffOutlinedIcon fontSize="small" />}
          </IconButton>
          <Button
            size="small"
            variant="outlined"
            startIcon={<ReplayRoundedIcon />}
            onClick={onRestart}
          >
            {t.arcadeRestart}
          </Button>
        </Stack>
      </Stack>

      <Card variant="outlined" className="reveal-up">
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack spacing={2.5}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
            >
              <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                <Typography variant="h5" component="h1">
                  {title}
                </Typography>
                <Chip size="small" label={tag} variant="outlined" />
              </Stack>

              <Stack direction="row" spacing={1.25} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {stats.map((stat) => (
                  <Box
                    key={stat.label}
                    sx={{
                      px: 1.5,
                      py: 0.6,
                      borderRadius: 2,
                      border: 1,
                      borderColor: stat.highlight ? 'primary.main' : 'divider',
                      bgcolor: stat.highlight ? 'action.selected' : 'action.hover',
                      minWidth: 78,
                      textAlign: 'center',
                    }}
                  >
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{
                        display: 'block',
                        fontSize: '0.68rem',
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                        fontWeight: 600,
                      }}
                    >
                      {stat.label}
                    </Typography>
                    <Typography
                      variant="body1"
                      color={stat.highlight ? 'primary.main' : 'text.primary'}
                      sx={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums',
                        lineHeight: 1.25,
                      }}
                    >
                      {stat.value}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Stack>

            {controls ? <Box>{controls}</Box> : null}

            <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
              {children}
            </Box>

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ textAlign: 'center', display: 'block' }}
            >
              {hint}
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
