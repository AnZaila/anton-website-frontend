import { useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { A11y, Autoplay, FreeMode, Navigation, Thumbs } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperClass } from 'swiper';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/free-mode';

import { mediaSrc } from '../api/client';
import type { Game } from '../api/types';
import { statusText, useI18n } from '../i18n';
import { formatDate, formatScore } from '../utils/format';

export function GameDetail({ game }: { game: Game }) {
  const { locale, t } = useI18n();
  const shots = game.images;
  const rows = [
    game.price ? { label: t.price, value: game.price, strong: true } : null,
    game.releasedAt ? { label: t.releaseDate, value: formatDate(game.releasedAt, locale) } : null,
    game.playedAt ? { label: t.playedOn, value: formatDate(game.playedAt, locale) } : null,
    game.developer ? { label: t.developer, value: game.developer } : null,
    game.publisher ? { label: t.publisher, value: game.publisher } : null,
    game.platform ? { label: t.platformField, value: game.platform } : null,
    { label: t.status, value: statusText(t.gameStatus, game.status) },
    game.rating == null ? null : { label: t.score, value: `${formatScore(game.rating)} / 10` },
  ].filter((row) => row !== null);

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 3,
        alignItems: 'start',
        gridTemplateColumns: shots.length > 0
          ? { xs: '1fr', md: 'minmax(0, 1.65fr) minmax(260px, 0.9fr)' }
          : { xs: '1fr', md: '280px minmax(0, 1fr)' },
      }}
    >
      {shots.length > 0 ? (
        <GameGallery key={shots.join('|')} shots={shots} title={game.title} />
      ) : game.coverUrl ? (
        <Box
          component="img"
          src={mediaSrc(game.coverUrl)}
          alt={game.title}
          sx={{ display: 'block', width: '100%', aspectRatio: '3 / 4', objectFit: 'cover' }}
        />
      ) : null}
      <Stack spacing={2} sx={shots.length === 0 && !game.coverUrl ? { gridColumn: '1 / -1', maxWidth: 480 } : undefined}>
        <Typography variant="h4" component="h1">
          {game.title}
        </Typography>
        {game.description ? (
          <Typography sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{game.description}</Typography>
        ) : null}
        <Stack spacing={0.75}>
          {rows.map((row) => (
            <Fact key={row.label} label={row.label} strong={'strong' in row && row.strong}>
              {row.value}
            </Fact>
          ))}
          {game.url ? (
            <Fact label={t.link}>
              <Link href={game.url} target="_blank" rel="noreferrer">
                {t.openLink}
              </Link>
            </Fact>
          ) : null}
        </Stack>
        {game.tags.length > 0 ? (
          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">
              {t.tags}
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {game.tags.map((tag) => (
                <Chip key={tag} label={tag} size="small" variant="outlined" />
              ))}
            </Stack>
          </Stack>
        ) : null}
      </Stack>
    </Box>
  );
}

function Fact({ label, strong, children }: { label: string; strong?: boolean; children: ReactNode }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '6.5rem minmax(0, 1fr)', columnGap: 2, alignItems: 'baseline' }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" component="div" sx={{ textAlign: 'right', fontWeight: strong ? 600 : undefined }}>
        {children}
      </Typography>
    </Box>
  );
}

function GameGallery({ shots, title }: { shots: string[]; title: string }) {
  const { t } = useI18n();
  const [thumbs, setThumbs] = useState<SwiperClass | null>(null);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cycling = shots.length > 1;
  return (
    <Box className="game-gallery" sx={{ minWidth: 0 }}>
      <Swiper
        modules={[A11y, Autoplay, Navigation, Thumbs]}
        navigation={cycling}
        loop={cycling}
        speed={reduce ? 0 : 400}
        autoplay={cycling && !reduce ? { delay: 4000, disableOnInteraction: false, pauseOnMouseEnter: true } : false}
        a11y={{ prevSlideMessage: t.previousImage, nextSlideMessage: t.nextImage }}
        thumbs={{ swiper: thumbs && !thumbs.destroyed ? thumbs : null }}
        style={{ borderRadius: 4, overflow: 'hidden' }}
      >
        {shots.map((src, index) => (
          <SwiperSlide key={src}>
            <Box
              component="img"
              src={mediaSrc(src)}
              alt={index === 0 ? title : ''}
              sx={{ display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' }}
            />
          </SwiperSlide>
        ))}
      </Swiper>
      {shots.length > 1 ? (
        <Swiper
          className="game-thumbs"
          modules={[FreeMode, Thumbs]}
          onSwiper={setThumbs}
          watchSlidesProgress
          freeMode
          slidesPerView="auto"
          spaceBetween={8}
          speed={reduce ? 0 : 400}
        >
          {shots.map((src) => (
            <SwiperSlide key={src}>
              <Box
                component="img"
                src={mediaSrc(src)}
                alt=""
                sx={{ display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' }}
              />
            </SwiperSlide>
          ))}
        </Swiper>
      ) : null}
    </Box>
  );
}
