import { useState, type ReactNode } from 'react';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import BlurOnOutlinedIcon from '@mui/icons-material/BlurOnOutlined';
import GrainOutlinedIcon from '@mui/icons-material/GrainOutlined';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import TranslateOutlinedIcon from '@mui/icons-material/TranslateOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Popover from '@mui/material/Popover';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { useLocation, useNavigate } from 'react-router';

import { useWeather } from '../hooks/useWeather';
import { switchedPath, useI18n } from '../i18n';
import {
  DEFAULT_APPEARANCE,
  useAppearanceStore,
  type BackgroundEffect,
} from '../store/appearance';
import { weatherLabel } from '../utils/weather';

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{ alignItems: 'center', justifyContent: 'space-between', py: 0.4 }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.35 }}>
          {label}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>
          {hint}
        </Typography>
      </Box>
      <Switch
        size="small"
        checked={checked}
        onChange={(_event, next) => onChange(next)}
        slotProps={{ input: { 'aria-label': label } }}
      />
    </Stack>
  );
}

function BgChoice({
  active,
  icon,
  label,
  fullWidth = false,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  fullWidth?: boolean;
  onClick: () => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      aria-pressed={active}
      onClick={onClick}
      sx={(theme) => ({
        gridColumn: fullWidth ? '1 / -1' : undefined,
        display: 'flex',
        alignItems: 'center',
        justifyContent: fullWidth ? 'center' : 'flex-start',
        gap: 1,
        px: 1.35,
        py: fullWidth ? 0.85 : 1.1,
        borderRadius: 2,
        border: '1px solid',
        borderColor: active ? 'primary.main' : 'divider',
        bgcolor: active
          ? alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.16 : 0.08)
          : 'transparent',
        color: active ? 'primary.main' : 'text.primary',
        font: 'inherit',
        cursor: 'pointer',
        textAlign: 'left',
        transition:
          'border-color 180ms ease, background-color 180ms ease, color 180ms ease, transform 180ms ease',
        '&:hover': {
          borderColor: active ? 'primary.main' : 'text.disabled',
          bgcolor: active
            ? alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.2 : 0.11)
            : 'action.hover',
        },
        '&:active': {
          transform: 'scale(0.98)',
        },
      })}
    >
      <Box sx={{ display: 'inline-flex', alignItems: 'center', fontSize: 18, opacity: active ? 1 : 0.72 }}>
        {icon}
      </Box>
      <Typography variant="body2" sx={{ fontWeight: active ? 600 : 500, fontSize: '0.84rem' }}>
        {label}
      </Typography>
    </Box>
  );
}

export function AppearancePopover() {
  const { locale, t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const { query: weatherQuery } = useWeather();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const background = useAppearanceStore((state) => state.background);
  const autoDayNight = useAppearanceStore((state) => state.autoDayNight);
  const cursorGlow = useAppearanceStore((state) => state.cursorGlow);
  const cardGlass = useAppearanceStore((state) => state.cardGlass);
  const reducedMotion = useAppearanceStore((state) => state.reducedMotion);
  const setBackground = useAppearanceStore((state) => state.setBackground);
  const setAutoDayNight = useAppearanceStore((state) => state.setAutoDayNight);
  const setCursorGlow = useAppearanceStore((state) => state.setCursorGlow);
  const setCardGlass = useAppearanceStore((state) => state.setCardGlass);
  const setReducedMotion = useAppearanceStore((state) => state.setReducedMotion);
  const reset = useAppearanceStore((state) => state.reset);

  const isDefault =
    background === DEFAULT_APPEARANCE.background &&
    autoDayNight === DEFAULT_APPEARANCE.autoDayNight &&
    cursorGlow === DEFAULT_APPEARANCE.cursorGlow &&
    cardGlass === DEFAULT_APPEARANCE.cardGlass &&
    reducedMotion === DEFAULT_APPEARANCE.reducedMotion;

  const options: { id: BackgroundEffect; label: string; icon: ReactNode }[] = [
    { id: 'constellation', label: t.appearanceBgConstellation, icon: <HubOutlinedIcon fontSize="inherit" /> },
    { id: 'weather', label: t.appearanceBgWeather, icon: <WbSunnyOutlinedIcon fontSize="inherit" /> },
    { id: 'dots', label: t.appearanceBgDots, icon: <GrainOutlinedIcon fontSize="inherit" /> },
    { id: 'aurora', label: t.appearanceBgAurora, icon: <BlurOnOutlinedIcon fontSize="inherit" /> },
    { id: 'fireflies', label: t.appearanceBgFireflies, icon: <AutoAwesomeOutlinedIcon fontSize="inherit" /> },
    { id: 'none', label: t.appearanceBgNone, icon: <BlockOutlinedIcon fontSize="inherit" /> },
  ];

  return (
    <>
      <IconButton
        color="inherit"
        aria-label={t.appearance}
        aria-haspopup="dialog"
        aria-expanded={anchor ? true : undefined}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ position: 'relative' }}
      >
        <TuneOutlinedIcon fontSize="small" />
        {isDefault ? null : (
          <Box
            aria-hidden="true"
            sx={{
              position: 'absolute',
              top: 7,
              right: 7,
              width: 6,
              height: 6,
              borderRadius: '50%',
              bgcolor: 'primary.main',
            }}
          />
        )}
      </IconButton>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        disableScrollLock
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: (theme) => ({
              mt: 1.25,
              width: 'min(324px, calc(100vw - 24px))',
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'var(--surface-elevated)',
              backdropFilter: 'blur(20px) saturate(180%)',
              WebkitBackdropFilter: 'blur(20px) saturate(180%)',
              backgroundImage: 'none',
              boxShadow: '0 16px 40px -12px rgba(24, 24, 27, 0.18)',
              ...theme.applyStyles('dark', {
                borderColor: 'rgba(255, 255, 255, 0.1)',
                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 20px 48px -12px rgba(0, 0, 0, 0.72)',
              }),
            }),
          },
        }}
      >
        <Stack spacing={1.75} sx={{ p: 2 }}>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {t.appearance}
            </Typography>
            <Button
              size="small"
              color="inherit"
              disabled={isDefault}
              startIcon={<RestartAltRoundedIcon sx={{ fontSize: '16px !important' }} />}
              onClick={reset}
              sx={{
                px: 1,
                py: 0.25,
                minHeight: 26,
                fontSize: '0.76rem',
                color: 'text.secondary',
              }}
            >
              {t.appearanceReset}
            </Button>
          </Stack>

          <Box>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: 'block',
                mb: 1,
                fontWeight: 600,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                fontSize: '0.7rem',
              }}
            >
              {t.appearanceBg}
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
              {options.map((option) => (
                <BgChoice
                  key={option.id}
                  active={background === option.id}
                  icon={option.icon}
                  label={option.label}
                  onClick={() => setBackground(option.id)}
                />
              ))}
            </Box>
            {background === 'weather' && weatherQuery.data ? (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: 'block', mt: 1, fontSize: '0.72rem' }}
              >
                {t.appearanceBgWeatherSynced(
                  weatherQuery.data.city,
                  weatherLabel(weatherQuery.data.code, t),
                )}
              </Typography>
            ) : null}
          </Box>

          <Divider />

          <Box>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: 'block',
                mb: 0.75,
                fontWeight: 600,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                fontSize: '0.7rem',
              }}
            >
              {t.appearanceEffects}
            </Typography>
            <Stack spacing={0.75}>
              <ToggleRow
                label={t.appearanceAutoDayNight}
                hint={t.appearanceAutoDayNightHint}
                checked={autoDayNight}
                onChange={setAutoDayNight}
              />
              <ToggleRow
                label={t.appearanceCursorGlow}
                hint={t.appearanceCursorGlowHint}
                checked={cursorGlow}
                onChange={setCursorGlow}
              />
              <ToggleRow
                label={t.appearanceCardGlass}
                hint={t.appearanceCardGlassHint}
                checked={cardGlass}
                onChange={setCardGlass}
              />
              <ToggleRow
                label={t.appearanceReduceMotion}
                hint={t.appearanceReduceMotionHint}
                checked={reducedMotion}
                onChange={setReducedMotion}
              />
            </Stack>
          </Box>

          <Divider />

          <Box>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: 'block',
                mb: 1,
                fontWeight: 600,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                fontSize: '0.7rem',
              }}
            >
              {locale === 'en' ? 'Language' : '语言 / Language'}
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
              <BgChoice
                active={locale === 'zh'}
                icon={<TranslateOutlinedIcon fontSize="inherit" />}
                label="简体中文"
                onClick={() => {
                  if (locale !== 'zh') {
                    setAnchor(null);
                    navigate(switchedPath(location.pathname, location.search, location.hash));
                  }
                }}
              />
              <BgChoice
                active={locale === 'en'}
                icon={<TranslateOutlinedIcon fontSize="inherit" />}
                label="English"
                onClick={() => {
                  if (locale !== 'en') {
                    setAnchor(null);
                    navigate(switchedPath(location.pathname, location.search, location.hash));
                  }
                }}
              />
            </Box>
          </Box>
        </Stack>
      </Popover>
    </>
  );
}
