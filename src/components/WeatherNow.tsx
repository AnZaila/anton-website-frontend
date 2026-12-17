import { useRef, type ElementType } from 'react';
import AcUnitOutlinedIcon from '@mui/icons-material/AcUnitOutlined';
import CloudOutlinedIcon from '@mui/icons-material/CloudOutlined';
import CloudQueueOutlinedIcon from '@mui/icons-material/CloudQueueOutlined';
import FilterDramaOutlinedIcon from '@mui/icons-material/FilterDramaOutlined';
import GrainOutlinedIcon from '@mui/icons-material/GrainOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import ThunderstormOutlinedIcon from '@mui/icons-material/ThunderstormOutlined';
import WaterDropOutlinedIcon from '@mui/icons-material/WaterDropOutlined';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { useQuery } from '@tanstack/react-query';

import { useI18n } from '../i18n';
import { loadWeather, weatherKind, weatherLabel, weatherTint, type WeatherKind } from '../utils/weather';

const weatherIcon: Record<WeatherKind, ElementType> = {
  clear: WbSunnyOutlinedIcon,
  partly: FilterDramaOutlinedIcon,
  cloudy: CloudOutlinedIcon,
  overcast: CloudQueueOutlinedIcon,
  fog: CloudQueueOutlinedIcon,
  drizzle: GrainOutlinedIcon,
  rain: WaterDropOutlinedIcon,
  snow: AcUnitOutlinedIcon,
  storm: ThunderstormOutlinedIcon,
  unknown: CloudOutlinedIcon,
};

export function WeatherNow() {
  const { locale, t } = useI18n();
  const fresh = useRef(false);
  const query = useQuery({
    queryKey: ['weather', locale],
    queryFn: () => {
      const force = fresh.current;
      fresh.current = false;
      return loadWeather(locale, t.cityChaoyang, force);
    },
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });

  function refreshWeather() {
    fresh.current = true;
    void query.refetch();
  }

  if (query.isError && !query.data) return null;

  const kind = query.data ? weatherKind(query.data.code) : 'unknown';
  const Icon = weatherIcon[kind];
  const tint = weatherTint(kind);

  return (
    <Card
      variant="outlined"
      aria-label={t.weatherLabel}
      sx={(theme) => ({
        width: '100%',
        overflow: 'hidden',
        bgcolor: alpha(theme.palette[tint].main, theme.palette.mode === 'dark' ? 0.16 : 0.08),
        borderColor: alpha(theme.palette[tint].main, theme.palette.mode === 'dark' ? 0.32 : 0.18),
      })}
    >
      <CardContent sx={{ position: 'relative', p: 2.25, '&:last-child': { pb: 2.25 } }}>
        <IconButton
          aria-label={t.refreshWeather}
          size="small"
          disabled={query.isFetching}
          onClick={refreshWeather}
          sx={{ position: 'absolute', top: 8, right: 8 }}
        >
          <RefreshOutlinedIcon
            fontSize="small"
            sx={{
              '@keyframes weather-spin': { to: { transform: 'rotate(360deg)' } },
              animation: query.isFetching ? 'weather-spin 0.8s linear infinite' : 'none',
            }}
          />
        </IconButton>
        {query.isPending ? (
          <Stack spacing={1.5}>
            <Skeleton width="70%" />
            <Skeleton variant="rounded" height={72} />
            <Skeleton width="90%" />
          </Stack>
        ) : null}
        {query.data ? (
          <Stack spacing={2}>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0, pr: 4 }}>
              <PlaceOutlinedIcon sx={{ fontSize: 18, color: 'text.secondary', flexShrink: 0 }} />
              <Typography variant="body2" color="text.secondary" sx={{ minWidth: 0, overflowWrap: 'break-word' }}>
                {query.data.city}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Box
                sx={(theme) => ({
                  width: 64,
                  height: 64,
                  flexShrink: 0,
                  borderRadius: 2,
                  display: 'grid',
                  placeItems: 'center',
                  color: `${tint}.main`,
                  bgcolor: alpha(theme.palette[tint].main, theme.palette.mode === 'dark' ? 0.22 : 0.14),
                })}
              >
                <Icon sx={{ fontSize: 36 }} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h3" component="p" sx={{ fontWeight: 600, lineHeight: 1, letterSpacing: '-0.04em' }}>
                  {t.tempNow(query.data.temperature)}
                </Typography>
                <Typography color="text.secondary">{weatherLabel(query.data.code, t)}</Typography>
              </Box>
            </Stack>
            <Stack
              direction="row"
              sx={(theme) => ({
                borderTop: '1px solid',
                borderColor: alpha(theme.palette[tint].main, theme.palette.mode === 'dark' ? 0.28 : 0.16),
                pt: 1.5,
              })}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary">
                  {t.weatherLow}
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                  {t.tempNow(query.data.low)}
                </Typography>
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary">
                  {t.weatherHigh}
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                  {t.tempNow(query.data.high)}
                </Typography>
              </Box>
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {t.weatherSource}
            </Typography>
          </Stack>
        ) : null}
      </CardContent>
    </Card>
  );
}
