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
import type { Anime, Game, Page } from '../api/types';
import { PageHeader } from '../components/PageHeader';
import { Pager } from '../components/Pager';
import { SearchField } from '../components/SearchField';
import { PosterGridSkeleton } from '../components/Skeletons';
import { EmptyBlock, ErrorBlock } from '../components/StateView';
import { statusText, useI18n } from '../i18n';
import { formatScore, useTitle } from '../utils/format';
import { lineClamp } from '../utils/lineClamp';
import { pageOf, withFilters, withPage } from '../utils/paging';

const pageSize = 12;

type Kind = 'game' | 'anime';

export function ShelfPage({ kind }: { kind: Kind }) {
  const { t, path } = useI18n();
  const meta =
    kind === 'game'
      ? { title: t.games, api: '/games', empty: t.noGames, statuses: t.gameStatus }
      : { title: t.anime, api: '/anime', empty: t.noAnime, statuses: t.animeStatus };
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const q = params.get('q') ?? '';
  const page = pageOf(params);
  useTitle(meta.title);
  const selected = status in meta.statuses ? status : '';
  const query = useQuery({
    queryKey: [kind, 'public', selected, q, page],
    queryFn: () => {
      const search = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
      if (selected) search.set('status', selected);
      if (q) search.set('q', q);
      return getJson<Page<Game | Anime>>(`${meta.api}?${search}`);
    },
  });
  const items = query.data?.items ?? [];

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title={meta.title}
        count={query.data?.total}
        action={
          <SearchField label={t.search} value={q} onChange={(value) => setParams(withFilters(params, { q: value }))} />
        }
      />
      <Tabs
        value={selected}
        aria-label={t.filterStatus}
        variant="scrollable"
        scrollButtons="auto"
        onChange={(_event, value: string) => {
          setParams(withFilters(params, { status: value }));
        }}
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab value="" label={t.all} />
        {Object.entries(meta.statuses).map(([value, label]) => (
          <Tab key={value} value={value} label={label} />
        ))}
      </Tabs>
      {query.isPending ? <PosterGridSkeleton /> : null}
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      {query.data && items.length === 0 ? (
        <EmptyBlock>{q ? t.noMatches : selected ? t.emptyStatus : meta.empty}</EmptyBlock>
      ) : null}
      <Box
        className="reveal-up"
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(172px, 1fr))',
          gridAutoRows: '1fr',
          gap: 2.5,
        }}
      >
        {items.map((item) => (
          <Card
            key={item.id}
            elevation={0}
            className="poster-card"
            sx={{
              height: '100%',
              bgcolor: 'transparent',
              overflow: 'visible',
              '&:hover .poster-title': { color: 'primary.main' },
            }}
          >
            <CardActionArea
              component={Link}
              to={path(`${meta.api}/${item.id}`)}
              sx={{
                height: '100%',
                borderRadius: 2.5,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'stretch',
                justifyContent: 'flex-start',
                '& .MuiCardActionArea-focusHighlight': { bgcolor: 'transparent' },
              }}
            >
              <Box
                className="poster-frame"
                sx={{
                  bgcolor: item.coverUrl ? 'transparent' : 'action.hover',
                }}
              >
                {item.coverUrl ? (
                  <Box
                    component="img"
                    className="cover-zoom"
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
                      px: 0.9,
                      py: 0.25,
                      borderRadius: 999,
                      bgcolor: 'rgba(15, 17, 21, 0.68)',
                      backdropFilter: 'blur(8px)',
                      WebkitBackdropFilter: 'blur(8px)',
                      border: '1px solid rgba(255, 255, 255, 0.18)',
                      color: '#fff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: 12,
                      fontWeight: 600,
                      lineHeight: 1.4,
                    }}
                  >
                    {formatScore(item.rating)}
                  </Box>
                ) : null}
              </Box>
              <Typography
                className="poster-title"
                sx={{
                  mt: 1.15,
                  fontWeight: 600,
                  fontSize: '0.94rem',
                  lineHeight: 1.35,
                  transition: 'color 180ms ease',
                  ...lineClamp(2),
                }}
              >
                {item.title}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.25 }}>
                {subtitle(item, meta.statuses, t.episodes)}
              </Typography>
            </CardActionArea>
          </Card>
        ))}
      </Box>
      {query.data ? (
        <Pager
          page={query.data.page}
          pageSize={query.data.pageSize}
          total={query.data.total}
          onChange={(next) => setParams(withPage(params, next))}
        />
      ) : null}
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
