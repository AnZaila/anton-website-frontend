import NorthEastRoundedIcon from '@mui/icons-material/NorthEastRounded';
import SportsEsportsOutlinedIcon from '@mui/icons-material/SportsEsportsOutlined';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { Link } from 'react-router';

import type { Anime, Game, Place, Post } from '../api/types';
import { Cover } from './Cover';
import { NowCards } from './NowCards';
import { WeatherNow } from './WeatherNow';
import { useI18n } from '../i18n';
import { formatDate } from '../utils/format';
import { lineClamp } from '../utils/lineClamp';
import { handleSpotlightMove } from '../utils/spotlight';

function ShelfPeek({
  label,
  title,
  coverUrl,
  to,
  hint,
  ratio = '3 / 4',
}: {
  label: string;
  title: string;
  coverUrl: string;
  to: string;
  hint?: string;
  ratio?: '4 / 3' | '3 / 4';
}) {
  return (
    <Card variant="outlined" className="interactive-card" onMouseMove={handleSpotlightMove}>
      <CardActionArea component={Link} to={to} sx={{ display: 'block' }}>
        <Stack direction="row" spacing={1.5} sx={{ p: 1.5, alignItems: 'center' }}>
          <Box sx={{ width: 54, flexShrink: 0 }}>
            <Cover src={coverUrl} title={title} ratio={ratio} wide />
          </Box>
          <Stack spacing={0.3} sx={{ minWidth: 0, flex: 1 }}>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontSize: '0.7rem', letterSpacing: '0.04em', textTransform: 'uppercase', fontWeight: 600 }}
              >
                {label}
              </Typography>
              <NorthEastRoundedIcon className="hover-arrow" sx={{ fontSize: 14, color: 'text.secondary' }} />
            </Stack>
            <Typography variant="body2" sx={{ ...lineClamp(2), fontWeight: 600, lineHeight: 1.35 }}>
              {title}
            </Typography>
            {hint ? (
              <Typography variant="caption" color="text.secondary" sx={lineClamp(1)}>
                {hint}
              </Typography>
            ) : null}
          </Stack>
        </Stack>
      </CardActionArea>
    </Card>
  );
}

export function HomeAside({
  playing,
  watching,
  place,
  posts,
}: {
  playing: Game | null;
  watching: Anime | null;
  place: Place | null;
  posts: Post[];
}) {
  const { locale, t, path } = useI18n();
  const recent = posts.slice(0, 4);

  return (
    <Stack spacing={2}>
      <WeatherNow />
      <NowCards />
      <Card variant="outlined" className="interactive-card" onMouseMove={handleSpotlightMove}>
        <CardActionArea component={Link} to={path('/arcade')} sx={{ display: 'block' }}>
          <Stack direction="row" spacing={1.5} sx={{ p: 1.5, alignItems: 'center' }}>
            <Box
              sx={(theme) => ({
                width: 44,
                height: 44,
                flexShrink: 0,
                borderRadius: 2.25,
                display: 'grid',
                placeItems: 'center',
                color: 'primary.main',
                bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.18 : 0.1),
                transition: 'transform 260ms var(--ease-out-expo)',
                '.interactive-card:hover &': { transform: 'scale(1.07)' },
              })}
            >
              <SportsEsportsOutlinedIcon fontSize="small" />
            </Box>
            <Stack spacing={0.2} sx={{ minWidth: 0, flex: 1 }}>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {t.arcade}
                </Typography>
                <NorthEastRoundedIcon className="hover-arrow" sx={{ fontSize: 14, color: 'text.secondary' }} />
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={lineClamp(1)}>
                {t.arcadeAsideHint}
              </Typography>
            </Stack>
          </Stack>
        </CardActionArea>
      </Card>
      {playing ? (
        <ShelfPeek
          label={t.gameStatus.playing}
          title={playing.title}
          coverUrl={playing.coverUrl}
          to={path(`/games/${playing.id}`)}
        />
      ) : null}
      {watching ? (
        <ShelfPeek
          label={t.animeStatus.watching}
          title={watching.title}
          coverUrl={watching.coverUrl}
          to={path(`/anime/${watching.id}`)}
        />
      ) : null}
      {place ? (
        <ShelfPeek
          label={t.latestPlace}
          title={place.name}
          coverUrl={place.images[0] ?? ''}
          to={`${path('/places')}?id=${encodeURIComponent(place.id)}`}
          hint={place.note}
          ratio="4 / 3"
        />
      ) : null}
      {recent.length > 0 ? (
        <Card variant="outlined">
          <CardContent sx={{ p: 1.75, '&:last-child': { pb: 1.5 } }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: 'block',
                fontSize: '0.7rem',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                fontWeight: 600,
                mb: 0.75,
              }}
            >
              {t.latestPosts}
            </Typography>
            <Stack spacing={0.5} sx={{ mx: -1 }}>
              {recent.map((post) => (
                <Stack
                  key={post.id}
                  component={Link}
                  to={path(`/posts/${post.id}`)}
                  spacing={0.25}
                  sx={{
                    color: 'inherit',
                    textDecoration: 'none',
                    minWidth: 0,
                    px: 1,
                    py: 0.85,
                    borderRadius: 2,
                    transition: 'background-color 180ms ease, color 180ms ease',
                    '&:hover': {
                      bgcolor: 'action.hover',
                      '& .post-title': { color: 'primary.main' },
                    },
                  }}
                >
                  <Typography
                    className="post-title"
                    variant="body2"
                    sx={{ ...lineClamp(2), fontWeight: 600, lineHeight: 1.4, transition: 'color 180ms ease' }}
                  >
                    {post.title}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.disabled"
                    sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}
                  >
                    {formatDate(post.publishedAt, locale)}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
      ) : null}
    </Stack>
  );
}
