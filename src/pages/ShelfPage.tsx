import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';

import { getJson } from '../api/client';
import type { Anime, Game } from '../api/types';
import { Cover } from '../components/Cover';
import { PageHeader } from '../components/PageHeader';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/StateView';
import { animeStatuses, gameStatuses, labelOf, useTitle } from '../utils/format';

type Kind = 'game' | 'anime';

const copy = {
  game: {
    title: '游戏',
    lede: '在玩的、通关的、想玩的。',
    path: '/games',
    statuses: gameStatuses,
  },
  anime: {
    title: '番剧',
    lede: '在看的和看完的。',
    path: '/anime',
    statuses: animeStatuses,
  },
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
      <PageHeader title={meta.title} description={meta.lede} />
      <ToggleButtonGroup
        exclusive
        size="small"
        value={status}
        aria-label="按状态筛选"
        onChange={(_event, value: string | null) => {
          if (value === null) return;
          if (value === '') setParams({});
          else setParams({ status: value });
        }}
        sx={{ flexWrap: 'wrap' }}
      >
        <ToggleButton value="">全部</ToggleButton>
        {meta.statuses.map((item) => (
          <ToggleButton key={item.value} value={item.value}>
            {item.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      {query.isPending ? <LoadingBlock /> : null}
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      {query.data && items.length === 0 ? (
        <EmptyBlock>{status ? '这个状态下面还没有。' : `还没有收录${meta.title}。`}</EmptyBlock>
      ) : null}
      <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
        {items.map((item) => (
          <Card key={item.id} variant="outlined" sx={{ width: 180 }}>
            <CardActionArea component={Link} to={`${meta.path}/${item.id}`}>
              <Cover src={item.coverUrl} title={item.title} />
              <CardContent>
                <Typography>{item.title}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {labelOf(meta.statuses, item.status)}
                </Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Stack>
    </Stack>
  );
}
