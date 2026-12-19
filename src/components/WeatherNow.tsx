import { useId, useState, type ElementType } from 'react';
import AcUnitOutlinedIcon from '@mui/icons-material/AcUnitOutlined';
import CloudOutlinedIcon from '@mui/icons-material/CloudOutlined';
import CloudQueueOutlinedIcon from '@mui/icons-material/CloudQueueOutlined';
import FilterDramaOutlinedIcon from '@mui/icons-material/FilterDramaOutlined';
import GrainOutlinedIcon from '@mui/icons-material/GrainOutlined';
import MyLocationOutlinedIcon from '@mui/icons-material/MyLocationOutlined';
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
import { alpha, useTheme } from '@mui/material/styles';

import { useWeather } from '../hooks/useWeather';
import { useI18n, type Locale } from '../i18n';
import { intlLocale } from '../utils/format';
import {
  weatherKind,
  weatherLabel,
  weatherTint,
  type DailyForecast,
  type WeatherKind,
} from '../utils/weather';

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

type Point = { x: number; y: number };

function smoothPath(points: Point[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function bandPath(upper: Point[], lower: Point[]): string {
  if (upper.length === 0 || lower.length === 0) return '';
  const top = smoothPath(upper);
  const rev = [...lower].reverse();
  const bottom = smoothPath(rev).replace(/^M/, 'L');
  return `${top} ${bottom} Z`;
}

function shortDayLabel(dateStr: string, index: number, locale: Locale, todayLabel: string): string {
  if (index === 0) return todayLabel;
  const date = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  if (locale === 'zh') {
    const names = ['日', '一', '二', '三', '四', '五', '六'];
    return names[date.getDay()] ?? '';
  }
  return new Intl.DateTimeFormat(intlLocale(locale), { weekday: 'short' }).format(date).slice(0, 2);
}

function fullDayLabel(dateStr: string, index: number, locale: Locale, todayLabel: string): string {
  if (index === 0) return locale === 'zh' ? '今天' : todayLabel;
  const date = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat(intlLocale(locale), {
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  }).format(date);
}

function WeeklyTrend({ daily, borderColor }: { daily: DailyForecast[]; borderColor: string }) {
  const { locale, t } = useI18n();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const gradId = useId();
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (daily.length < 2) return null;

  const vw = 236;
  const vh = 86;
  const padX = 16;
  const padTop = 18;
  const padBottom = 18;

  const allTemps = daily.flatMap((d) => [d.high, d.low]);
  const minTemp = Math.min(...allTemps);
  const maxTemp = Math.max(...allTemps);
  const span = Math.max(4, maxTemp - minTemp);

  const stepX = (vw - padX * 2) / (daily.length - 1);
  const mapY = (temp: number) =>
    padTop + ((maxTemp - temp) / span) * (vh - padTop - padBottom);

  const highPts: Point[] = daily.map((d, i) => ({ x: padX + i * stepX, y: mapY(d.high) }));
  const lowPts: Point[] = daily.map((d, i) => ({ x: padX + i * stepX, y: mapY(d.low) }));

  const highColor = dark ? '#FBBF24' : '#EA580C';
  const lowColor = dark ? '#60A5FA' : '#2563EB';
  const focused = activeIdx != null ? daily[activeIdx] : null;

  return (
    <Box
      onMouseLeave={() => setActiveIdx(null)}
      sx={{
        borderTop: '1px solid',
        borderColor,
        pt: 1.5,
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.75, minHeight: 20 }}
      >
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ fontSize: '0.7rem', fontWeight: 600, letterSpacing: '0.03em' }}
        >
          {focused && activeIdx != null
            ? `${fullDayLabel(focused.date, activeIdx, locale, t.weatherToday)} · ${weatherLabel(focused.code, t)}`
            : t.weatherWeek}
        </Typography>
        {focused ? (
          <Typography
            variant="caption"
            sx={{
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
              fontSize: '0.72rem',
              whiteSpace: 'nowrap',
            }}
          >
            <Box component="span" sx={{ color: highColor }}>
              {focused.high}°
            </Box>
            <Box component="span" sx={{ color: 'text.disabled', mx: 0.4 }}>
              /
            </Box>
            <Box component="span" sx={{ color: lowColor }}>
              {focused.low}°
            </Box>
          </Typography>
        ) : null}
      </Stack>

      <Box sx={{ width: '100%' }}>
        <svg
          viewBox={`0 0 ${vw} ${vh}`}
          width="100%"
          height={vh}
          role="img"
          aria-label={t.weatherWeek}
          style={{ display: 'block', overflow: 'visible' }}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={highColor} stopOpacity={dark ? 0.24 : 0.18} />
              <stop offset="100%" stopColor={lowColor} stopOpacity={dark ? 0.22 : 0.14} />
            </linearGradient>
          </defs>

          {/* Soft temperature range fill */}
          <path d={bandPath(highPts, lowPts)} fill={`url(#${gradId})`} />

          {/* Active vertical guide */}
          {activeIdx != null ? (
            <line
              x1={highPts[activeIdx].x}
              y1={padTop - 8}
              x2={highPts[activeIdx].x}
              y2={vh - padBottom + 8}
              stroke={dark ? 'rgba(255,255,255,0.22)' : 'rgba(24,24,27,0.18)'}
              strokeWidth="1"
              strokeDasharray="2 2"
            />
          ) : null}

          {/* High & Low smooth curves */}
          <path
            d={smoothPath(highPts)}
            fill="none"
            stroke={highColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d={smoothPath(lowPts)}
            fill="none"
            stroke={lowColor}
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Data dots & temperature labels */}
          {daily.map((day, idx) => {
            const hp = highPts[idx];
            const lp = lowPts[idx];
            const isActive = activeIdx === idx;
            const showLabel = isActive || (activeIdx == null && (idx === 0 || idx === daily.length - 1 || day.high === maxTemp || day.low === minTemp));
            return (
              <g key={day.date}>
                <circle
                  cx={hp.x}
                  cy={hp.y}
                  r={isActive ? 4 : 2.3}
                  fill={highColor}
                  stroke={dark ? '#13151B' : '#FFFFFF'}
                  strokeWidth={isActive ? 1.5 : 1}
                />
                <circle
                  cx={lp.x}
                  cy={lp.y}
                  r={isActive ? 4 : 2.3}
                  fill={lowColor}
                  stroke={dark ? '#13151B' : '#FFFFFF'}
                  strokeWidth={isActive ? 1.5 : 1}
                />
                {showLabel ? (
                  <text
                    x={hp.x}
                    y={hp.y - 7}
                    textAnchor="middle"
                    fill={highColor}
                    fontSize="9.5"
                    fontWeight={isActive ? '700' : '600'}
                    fontFamily="var(--font-mono)"
                  >
                    {day.high}°
                  </text>
                ) : null}
                {showLabel ? (
                  <text
                    x={lp.x}
                    y={lp.y + 13}
                    textAnchor="middle"
                    fill={lowColor}
                    fontSize="9.5"
                    fontWeight={isActive ? '700' : '600'}
                    fontFamily="var(--font-mono)"
                  >
                    {day.low}°
                  </text>
                ) : null}
                {/* Invisible interactive hit strip for effortless hover/tap */}
                <rect
                  x={hp.x - stepX / 2}
                  y={0}
                  width={stepX}
                  height={vh}
                  fill="transparent"
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx((prev) => (prev === idx ? null : idx))}
                />
              </g>
            );
          })}
        </svg>
      </Box>

      {/* 7-day weekday & icon strip */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(${daily.length}, 1fr)`,
          gap: 0.25,
          mt: 0.5,
        }}
      >
        {daily.map((day, idx) => {
          const DayIcon = weatherIcon[weatherKind(day.code)];
          const isActive = activeIdx === idx;
          return (
            <Box
              key={day.date}
              component="button"
              type="button"
              onMouseEnter={() => setActiveIdx(idx)}
              onFocus={() => setActiveIdx(idx)}
              onClick={() => setActiveIdx((prev) => (prev === idx ? null : idx))}
              sx={{
                p: 0.35,
                border: 0,
                borderRadius: 1.5,
                bgcolor: isActive ? 'action.hover' : 'transparent',
                color: isActive ? 'text.primary' : 'text.secondary',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 0.3,
                cursor: 'pointer',
                font: 'inherit',
                transition: 'background-color 150ms ease, color 150ms ease',
              }}
            >
              <DayIcon sx={{ fontSize: 14, opacity: isActive ? 1 : 0.78 }} />
              <Typography
                variant="caption"
                sx={{
                  fontSize: '0.68rem',
                  fontWeight: idx === 0 || isActive ? 600 : 500,
                  lineHeight: 1.1,
                }}
              >
                {shortDayLabel(day.date, idx, locale, t.weatherToday)}
              </Typography>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

export function WeatherNow() {
  const { t } = useI18n();
  const { query, refresh: refreshWeather, locate } = useWeather();

  if (query.isError && !query.data) return null;

  const kind = query.data ? weatherKind(query.data.code) : 'unknown';
  const Icon = weatherIcon[kind];
  const tint = weatherTint(kind);
  const glyphClass = kind === 'clear' ? 'weather-glyph-clear' : 'weather-glyph-float';

  return (
    <Card
      variant="outlined"
      aria-label={t.weatherLabel}
      sx={(theme) => ({
        width: '100%',
        overflow: 'hidden',
        bgcolor: alpha(theme.palette[tint].main, theme.palette.mode === 'dark' ? 0.14 : 0.075),
        borderColor: alpha(theme.palette[tint].main, theme.palette.mode === 'dark' ? 0.28 : 0.18),
        backgroundImage: `radial-gradient(circle at 100% 0%, ${alpha(
          theme.palette[tint].main,
          theme.palette.mode === 'dark' ? 0.18 : 0.12,
        )}, transparent 65%)`,
      })}
    >
      <CardContent sx={{ position: 'relative', p: 2, '&:last-child': { pb: 2 } }}>
        <Stack direction="row" spacing={0.25} sx={{ position: 'absolute', top: 10, right: 10 }}>
          {typeof navigator !== 'undefined' && 'geolocation' in navigator ? (
            <IconButton
              aria-label={t.locateWeather}
              title={t.locateWeather}
              size="small"
              disabled={query.isFetching}
              onClick={locate}
              sx={{ color: query.data?.source === 'gps' ? `${tint}.main` : 'text.secondary' }}
            >
              <MyLocationOutlinedIcon sx={{ fontSize: 17 }} />
            </IconButton>
          ) : null}
          <IconButton
            aria-label={t.refreshWeather}
            title={t.refreshWeather}
            size="small"
            disabled={query.isFetching}
            onClick={refreshWeather}
          >
            <RefreshOutlinedIcon
              fontSize="small"
              sx={{
                '@keyframes weather-spin': { to: { transform: 'rotate(360deg)' } },
                animation: query.isFetching ? 'weather-spin 0.8s linear infinite' : 'none',
              }}
            />
          </IconButton>
        </Stack>
        {query.isPending ? (
          <Stack spacing={1.5}>
            <Skeleton width="70%" />
            <Skeleton variant="rounded" height={68} />
            <Skeleton variant="rounded" height={112} />
          </Stack>
        ) : null}
        {query.data ? (
          <Stack spacing={1.6}>
            <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center', minWidth: 0, pr: 7.5 }}>
              <PlaceOutlinedIcon sx={{ fontSize: 16, color: `${tint}.main`, flexShrink: 0 }} />
              <Typography variant="body2" color="text.secondary" sx={{ minWidth: 0, fontWeight: 500, overflowWrap: 'break-word' }}>
                {query.data.city}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1.75} sx={{ alignItems: 'center' }}>
              <Box
                sx={(theme) => ({
                  width: 58,
                  height: 58,
                  flexShrink: 0,
                  borderRadius: 2.5,
                  display: 'grid',
                  placeItems: 'center',
                  color: `${tint}.main`,
                  bgcolor: alpha(theme.palette[tint].main, theme.palette.mode === 'dark' ? 0.2 : 0.14),
                  boxShadow: `inset 0 1px 0 ${alpha('#ffffff', theme.palette.mode === 'dark' ? 0.12 : 0.45)}`,
                })}
              >
                <Icon className={glyphClass} sx={{ fontSize: 32 }} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="h3"
                  component="p"
                  sx={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 600,
                    lineHeight: 1,
                    letterSpacing: '-0.05em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {t.tempNow(query.data.temperature)}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4, fontWeight: 500 }}>
                  {weatherLabel(query.data.code, t)}
                </Typography>
              </Box>
            </Stack>
            <Stack
              direction="row"
              sx={(theme) => ({
                borderTop: '1px solid',
                borderColor: alpha(theme.palette[tint].main, theme.palette.mode === 'dark' ? 0.24 : 0.16),
                pt: 1.25,
              })}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary">
                  {t.weatherLow}
                </Typography>
                <Typography
                  variant="body1"
                  sx={{ fontFamily: 'var(--font-mono)', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
                >
                  {t.tempNow(query.data.low)}
                </Typography>
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary">
                  {t.weatherHigh}
                </Typography>
                <Typography
                  variant="body1"
                  sx={{ fontFamily: 'var(--font-mono)', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
                >
                  {t.tempNow(query.data.high)}
                </Typography>
              </Box>
            </Stack>
            {query.data.daily.length >= 2 ? (
              <WeeklyTrend
                daily={query.data.daily}
                borderColor={alpha(
                  tint === 'warning' ? '#F59E0B' : tint === 'info' ? '#0284C7' : '#2563EB',
                  0.2,
                )}
              />
            ) : null}
            <Typography variant="caption" color="text.disabled" sx={{ fontSize: '0.7rem' }}>
              {t.weatherSource}
            </Typography>
          </Stack>
        ) : null}
      </CardContent>
    </Card>
  );
}
