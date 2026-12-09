import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';

function Frame({ children }: { children: ReactNode }) {
  return (
    <Box aria-busy="true" aria-live="polite">
      {children}
    </Box>
  );
}

function lines(count: number) {
  return Array.from({ length: count }, (_, index) => (
    <Skeleton key={index} width={index === count - 1 ? '70%' : '100%'} />
  ));
}

export function HomeSkeleton() {
  return (
    <Frame>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 260px' },
          gap: { xs: 3, md: 4 },
          alignItems: 'start',
        }}
      >
        <Stack spacing={6} sx={{ minWidth: 0 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={4} sx={{ alignItems: { sm: 'center' } }}>
            <Skeleton variant="rounded" sx={{ width: { xs: 180, sm: 200 }, height: 'auto', aspectRatio: '3 / 4' }} />
            <Stack spacing={1} sx={{ flex: 1, width: '100%' }}>
              <Skeleton width={96} height={40} />
              {lines(3)}
            </Stack>
          </Stack>
          <Box>
            <Skeleton width={88} height={40} />
            <Stack direction="row" spacing={1} sx={{ my: 2 }}>
              <Skeleton variant="rounded" width={64} height={32} />
              <Skeleton variant="rounded" width={64} height={32} />
              <Skeleton variant="rounded" width={64} height={32} />
            </Stack>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(148px, 1fr))',
                gap: 2,
              }}
            >
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} variant="rounded" sx={{ width: '100%', height: 'auto', aspectRatio: '1 / 1.2' }} />
              ))}
            </Box>
          </Box>
        </Stack>
        <Stack spacing={2} sx={{ order: { xs: -1, md: 0 } }}>
          <Skeleton variant="rounded" height={180} />
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <Skeleton variant="rounded" height={88} />
            <Skeleton variant="rounded" height={88} />
          </Box>
          <Skeleton variant="rounded" height={88} />
          <Skeleton variant="rounded" height={88} />
          <Skeleton variant="rounded" height={88} />
          <Skeleton variant="rounded" height={140} />
        </Stack>
      </Box>
    </Frame>
  );
}

export function CardListSkeleton() {
  return (
    <Frame>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        {Array.from({ length: 4 }, (_, index) => (
          <Stack key={index} direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'flex-start' } }}>
            <Skeleton variant="rounded" sx={{ width: { xs: '100%', md: 180 }, height: 'auto', aspectRatio: '4 / 3' }} />
            <Stack spacing={1} sx={{ flex: 1, width: '100%' }}>
              <Skeleton width="46%" height={32} />
              <Skeleton width={96} />
              {lines(2)}
            </Stack>
          </Stack>
        ))}
      </Box>
    </Frame>
  );
}

export function ProjectGridSkeleton() {
  return (
    <Frame>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        {Array.from({ length: 4 }, (_, index) => (
          <Stack key={index} direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'flex-start' } }}>
            <Skeleton variant="rounded" sx={{ width: { xs: '100%', md: 180 }, height: 'auto', aspectRatio: '4 / 3' }} />
            <Stack spacing={1} sx={{ flex: 1, width: '100%' }}>
              <Skeleton width="46%" height={32} />
              {lines(2)}
            </Stack>
          </Stack>
        ))}
      </Box>
    </Frame>
  );
}

export function PosterGridSkeleton() {
  return (
    <Frame>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(168px, 1fr))',
          gap: 2.5,
        }}
      >
        {Array.from({ length: 6 }, (_, index) => (
          <Stack key={index} spacing={1}>
            <Skeleton variant="rounded" sx={{ width: '100%', height: 'auto', aspectRatio: '3 / 4' }} />
            <Skeleton width="80%" />
            <Skeleton width="50%" />
          </Stack>
        ))}
      </Box>
    </Frame>
  );
}

export function ArticleSkeleton() {
  return (
    <Frame>
      <Stack spacing={1.5}>
        <Skeleton width="60%" height={48} />
        <Skeleton width={120} />
        <Skeleton variant="rounded" sx={{ width: '100%', height: 'auto', aspectRatio: '4 / 3', maxHeight: 360 }} />
        {lines(6)}
      </Stack>
    </Frame>
  );
}

export function DetailSkeleton() {
  return (
    <Frame>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ alignItems: 'flex-start' }}>
        <Skeleton variant="rounded" sx={{ width: { xs: '100%', sm: 240 }, flexShrink: 0, height: 'auto', aspectRatio: '3 / 4' }} />
        <Stack spacing={1} sx={{ flex: 1 }}>
          <Skeleton width="50%" height={48} />
          <Skeleton width={96} />
          {lines(4)}
        </Stack>
      </Stack>
    </Frame>
  );
}

export function ResumeSkeleton() {
  return (
    <Frame>
      <Stack spacing={2}>
        <Skeleton variant="rounded" width={140} height={36} />
        {lines(5)}
        <PdfSkeleton />
      </Stack>
    </Frame>
  );
}

export function PdfSkeleton() {
  return (
    <Skeleton
      variant="rounded"
      sx={{ width: '100%', height: { xs: 420, sm: 560 } }}
    />
  );
}

export function FormSkeleton() {
  return (
    <Frame>
      <Stack spacing={2} sx={{ maxWidth: 672 }}>
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} variant="rounded" height={56} />
        ))}
      </Stack>
    </Frame>
  );
}

export function EditorSkeleton() {
  return (
    <Frame>
      <Stack spacing={2} sx={{ maxWidth: 768 }}>
        <Skeleton variant="rounded" height={360} />
        <Stack direction="row" spacing={1}>
          <Skeleton variant="rounded" width={120} height={36} />
          <Skeleton variant="rounded" width={120} height={36} />
        </Stack>
      </Stack>
    </Frame>
  );
}

export function ManageEditorSkeleton() {
  return (
    <Frame>
      <Box
        sx={{
          display: 'grid',
          alignItems: 'start',
          gap: 4,
          gridTemplateColumns: { xs: '1fr', md: '16rem minmax(0, 1fr)' },
        }}
      >
        <Stack spacing={1}>
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} variant="rounded" height={36} />
          ))}
        </Stack>
        <Stack spacing={2} sx={{ maxWidth: 560 }}>
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} variant="rounded" height={56} />
          ))}
        </Stack>
      </Box>
    </Frame>
  );
}

export function NavSkeleton() {
  return (
    <Stack direction="row" spacing={1} aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} variant="rounded" width={72} height={32} />
      ))}
    </Stack>
  );
}
