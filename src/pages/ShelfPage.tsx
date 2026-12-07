import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';

import { getJson, mediaSrc } from '../api/client';
import type { Anime, Game } from '../api/types';
import { PageHeader } from '../components/PageHeader';
import { PosterGridSkeleton } from '../components/Skeletons';
import { EmptyBlock, ErrorBlock } from '../components/StateView';
import { statusText, useI18n } from '../i18n';
import { formatScore, useTitle } from '../utils/format';

type Kind = 'game' | 'anime';

export function ShelfPage({ kind }: { kind: Kind }) {
  const { t, path } = useI18n();
  const meta =
    kind === 'game'
      ? { title: t.games, api: '/games', empty: t.noGames, statuses: t.gameStatus }
      : { title: t.anime, api: '/anime', empty: t.noAnime, statuses: t.animeStatus };
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  useTitle(meta.title);
  const query = useQuery({
    queryKey: [kind],
    queryFn: () => getJson<{ items: Array<Game | Anime> }>(meta.api),
  });
  const selected = status in meta.statuses ? status : '';
  const items = (query.data?.items ?? []).filter((item) => !selected || item.status === selected);

  return (
    <Stack spacing={2}>
      <PageHeader title={meta.title} />
      <Tabs
        value={selected}
        aria-label={t.filterStatus}
        variant="scrollable"
        scrollButtons="auto"
        onChange={(_event, value: string) => {
          if (value) setParams({ status: value });
          else setParams({});
        }}
      >
        <Tab value="" label={t.all} />
        {Object.entries(meta.statuses).map(([value, label]) => (
          <Tab key={value} value={value} label={label} />
        ))}
      </Tabs>
      {query.isPending ? <PosterGridSkeleton /> : null}
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      {query.data && items.length === 0 ? (
        <EmptyBlock>{selected ? t.emptyStatus : meta.empty}</EmptyBlock>
      ) : null}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2.5 }}>
        {items.map((item) => (
          <Card key={item.id} elevation={0} sx={{ width: 180, bgcolor: 'transparent' }}>
            <CardActionArea component={Link} to={path(`${meta.api}/${item.id}`)}>
              <Box
                sx={{
                  position: 'relative',
                  borderRadius: 2,
                  overflow: 'hidden',
                  bgcolor: item.coverUrl ? 'transparent' : 'action.hover',
                }}
              >
                {item.coverUrl ? (
                  <Box
                    component="img"
                    src={mediaSrc(item.coverUrl)}
                    alt=""
                    sx={{ display: 'block', width: '100%', aspectRatio: '3 / 4', objectFit: 'cover' }}
                  />
                ) : (
                  <Box sx={{ aspectRatio: '3 / 4', display: 'grid', placeItems: 'center' }}>
                    <Typography variant="h4" color="text.secondary">
                      {item.title.slice(0, 1)}
                    </Typography>
                  </Box>
                )}
                {item.rating ? (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      px: 0.8,
                      py: 0.2,
                      borderRadius: 10,
                      bgcolor: 'rgba(0,0,0,0.72)',
                      color: '#fff',
                      fontSize: 12,
                      lineHeight: 1.6,
                    }}
                  >
                    {formatScore(item.rating)}
                  </Box>
                ) : null}
              </Box>
              <Typography sx={{ mt: 1 }}>{item.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {subtitle(item, meta.statuses, t.episodes)}
              </Typography>
            </CardActionArea>
          </Card>
        ))}
      </Box>
    </Stack>
  );
}

function subtitle(
  item: Game | Anime,
  statuses: object,
  episodes: (count: number) => string,
): string {
  if ('platform' in item && item.platform) return item.platform;
  if ('episodes' in item && item.episodes) return episodes(item.episodes);
  return statusText(statuses, item.status);
}
