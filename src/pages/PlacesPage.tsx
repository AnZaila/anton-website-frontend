import { useState } from 'react';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';

import { getJson, mediaSrc } from '../api/client';
import type { Place } from '../api/types';
import { PlaceMap } from '../components/PlaceMap';
import { ErrorBlock } from '../components/StateView';
import { useI18n } from '../i18n';
import { openLightboxFromContainer } from '../store/lightbox';
import { formatDate, useTitle } from '../utils/format';

export function PlacesPage() {
  const { locale, t } = useI18n();
  useTitle(t.places);
  const query = useQuery({
    queryKey: ['places'],
    queryFn: () => getJson<{ items: Place[] }>('/places'),
  });
  const [params] = useSearchParams();
  const focusId = params.get('id');
  const items = query.data?.items ?? [];
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = items.find((item) => item.id === activeId) ?? null;

  return (
    <Box sx={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex' }}>
      {query.isError ? (
        <Box sx={{ position: 'absolute', top: 84, left: 16, zIndex: 5, maxWidth: 420 }}>
          <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
        </Box>
      ) : null}
      <PlaceMap
        fill
        markers={items.map((item) => ({
          id: item.id,
          latitude: item.latitude,
          longitude: item.longitude,
          label: item.name,
          image: item.images[0],
        }))}
        focusId={focusId}
        onOpen={setActiveId}
      />
      {query.data && items.length === 0 ? (
        <Typography
          color="text.secondary"
          sx={{
            position: 'absolute',
            left: 16,
            bottom: 16,
            zIndex: 4,
            px: 1.5,
            py: 0.5,
            borderRadius: 1,
            bgcolor: 'background.paper',
          }}
        >
          {t.noPlaces}
        </Typography>
      ) : null}
      <Dialog open={active !== null} onClose={() => setActiveId(null)} fullWidth maxWidth="md">
        {active ? (
          <>
            <DialogTitle sx={{ pr: 6 }}>
              {active.name}
              <IconButton
                aria-label={t.close}
                onClick={() => setActiveId(null)}
                sx={{ position: 'absolute', right: 8, top: 8 }}
              >
                <CloseIcon />
              </IconButton>
            </DialogTitle>
            <DialogContent>
              {active.visitedAt ? (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  {formatDate(active.visitedAt, locale)}
                </Typography>
              ) : null}
              {active.note ? (
                <Typography sx={{ whiteSpace: 'pre-wrap', mb: 2 }}>{active.note}</Typography>
              ) : null}
              {active.images.length > 0 ? (
                <Box
                  onClick={(event) => {
                    const target = event.target;
                    if (target instanceof HTMLImageElement) {
                      openLightboxFromContainer(event.currentTarget, target);
                    }
                  }}
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                    gap: 1.5,
                  }}
                >
                  {active.images.map((url) => (
                    <Box
                      key={url}
                      component="img"
                      src={mediaSrc(url)}
                      alt={active.name}
                      sx={{
                        width: '100%',
                        aspectRatio: '4 / 3',
                        objectFit: 'cover',
                        borderRadius: 2,
                        bgcolor: 'transparent',
                        cursor: 'zoom-in',
                        transition: 'transform 260ms var(--ease-out-expo)',
                        '&:hover': { transform: 'scale(1.015)' },
                      }}
                    />
                  ))}
                </Box>
              ) : null}
            </DialogContent>
          </>
        ) : null}
      </Dialog>
    </Box>
  );
}
