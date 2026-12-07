import { useState } from 'react';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { Place } from '../api/types';
import { PageHeader } from '../components/PageHeader';
import { PlaceMap } from '../components/PlaceMap';
import { ErrorBlock } from '../components/StateView';
import { formatDate, useTitle } from '../utils/format';

export function PlacesPage() {
  useTitle('去过');
  const query = useQuery({
    queryKey: ['places'],
    queryFn: () => getJson<{ items: Place[] }>('/places'),
  });
  const items = query.data?.items ?? [];
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = items.find((item) => item.id === activeId) ?? null;

  return (
    <Stack spacing={2}>
      <PageHeader title="去过" />
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      <PlaceMap
        markers={items.map((item) => ({
          id: item.id,
          latitude: item.latitude,
          longitude: item.longitude,
          label: item.name,
        }))}
        activeId={activeId}
        onOpen={setActiveId}
      />
      {active ? (
        <Stack spacing={0.5}>
          <Typography variant="h5">{active.name}</Typography>
          {active.visitedAt ? (
            <Typography variant="body2" color="text.secondary">
              {formatDate(active.visitedAt)}
            </Typography>
          ) : null}
          {active.note ? <Typography sx={{ whiteSpace: 'pre-wrap' }}>{active.note}</Typography> : null}
        </Stack>
      ) : null}
      {query.data && items.length === 0 ? (
        <Typography color="text.secondary">还没有标记去过的地方。</Typography>
      ) : null}
    </Stack>
  );
}
