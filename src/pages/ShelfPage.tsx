import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';

import { getJson, mediaSrc } from '../api/client';
import type { Anime, Game } from '../api/types';
import { PageHeader } from '../components/PageHeader';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/StateView';
import { animeStatuses, gameStatuses, labelOf, useTitle } from '../utils/format';

type Kind = 'game' | 'anime';

const copy = {
  game: { title: '游戏', path: '/games', statuses: gameStatuses },
  anime: { title: '番剧', path: '/anime', statuses: animeStatuses },
} as const;

export function ShelfPage({ kind }: { kind: Kind }) {
  const meta = copy[kind];
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  useTitle(meta.title);
  const query = useQuery({
    queryKey: [kind],
    queryFn: () => getJson<{ items: Array<Game | Anime> }>(meta.path),
  });
  const items = (query.data?.items ?? []).filter((item) => !status || item.status === status);

  return (
    <Stack spacing={2}>
      <PageHeader title={meta.title} />
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
        <Chip
          label="全部"
          color={status === '' ? 'primary' : 'default'}
          variant={status === '' ? 'filled' : 'outlined'}
          onClick={() => setParams({})}
        />
        {meta.statuses.map((item) => (
          <Chip
            key={item.value}
            label={item.label}
            color={status === item.value ? 'primary' : 'default'}
            variant={status === item.value ? 'filled' : 'outlined'}
            onClick={() => setParams({ status: item.value })}
          />
        ))}
      </Stack>
      {query.isPending ? <LoadingBlock /> : null}
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      {query.data && items.length === 0 ? (
        <EmptyBlock>{status ? '这个状态下面还没有。' : `还没有收录${meta.title}。`}</EmptyBlock>
      ) : null}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2.5 }}>
        {items.map((item) => (
          <Card key={item.id} elevation={0} sx={{ width: 180, bgcolor: 'transparent' }}>
            <CardActionArea component={Link} to={`${meta.path}/${item.id}`}>
              <Box sx={{ position: 'relative', borderRadius: 2, overflow: 'hidden', bgcolor: 'action.hover' }}>
                {item.coverUrl ? (
                  <Box
                    component="img"
                    src={mediaSrc(item.coverUrl)}
                    alt=""
                    sx={{ display: 'block', width: '100%', aspectRatio: '4 / 3', objectFit: 'cover' }}
                  />
                ) : (
                  <Box sx={{ aspectRatio: '4 / 3', display: 'grid', placeItems: 'center' }}>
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
                    {item.rating}
                  </Box>
                ) : null}
              </Box>
              <Typography sx={{ mt: 1 }}>{item.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {subtitle(item)}
              </Typography>
            </CardActionArea>
          </Card>
        ))}
      </Box>
    </Stack>
  );
}

function subtitle(item: Game | Anime): string {
  if ('platform' in item && item.platform) return item.platform;
  if ('episodes' in item && item.episodes) return `${item.episodes} 集`;
  const list = 'platform' in item ? gameStatuses : animeStatuses;
  return labelOf(list, item.status);
}
