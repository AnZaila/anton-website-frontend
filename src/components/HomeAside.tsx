import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';

import type { Anime, Game, Post } from '../api/types';
import { Cover } from './Cover';
import { WeatherNow } from './WeatherNow';
import { useI18n } from '../i18n';
import { formatDate } from '../utils/format';
import { lineClamp } from '../utils/lineClamp';

function ShelfPeek({
  label,
  title,
  coverUrl,
  to,
}: {
  label: string;
  title: string;
  coverUrl: string;
  to: string;
}) {
  return (
    <Card variant="outlined">
      <CardActionArea component={Link} to={to} sx={{ display: 'block' }}>
        <Stack direction="row" spacing={1.5} sx={{ p: 1.5, alignItems: 'center' }}>
          <Box sx={{ width: 56, flexShrink: 0 }}>
            <Cover src={coverUrl} title={title} ratio="3 / 4" wide />
          </Box>
          <Stack spacing={0.25} sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary">
              {label}
            </Typography>
            <Typography variant="body2" sx={{ ...lineClamp(2), fontWeight: 600 }}>
              {title}
            </Typography>
          </Stack>
        </Stack>
      </CardActionArea>
    </Card>
  );
}

export function HomeAside({
  playing,
  watching,
  posts,
}: {
  playing: Game | null;
  watching: Anime | null;
  posts: Post[];
}) {
  const { locale, t, path } = useI18n();
  const recent = posts.slice(0, 4);

  return (
    <Stack spacing={2} sx={{ order: { xs: -1, md: 0 } }}>
      <WeatherNow />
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
      {recent.length > 0 ? (
        <Card variant="outlined">
          <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
            <Typography variant="caption" color="text.secondary">
              {t.latestPosts}
            </Typography>
            <Stack spacing={1.25} sx={{ mt: 1 }}>
              {recent.map((post) => (
                <Stack
                  key={post.id}
                  component={Link}
                  to={path(`/posts/${post.id}`)}
                  spacing={0.25}
                  sx={{ color: 'inherit', textDecoration: 'none', minWidth: 0 }}
                >
                  <Typography variant="body2" sx={{ ...lineClamp(2), fontWeight: 600 }}>
                    {post.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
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
