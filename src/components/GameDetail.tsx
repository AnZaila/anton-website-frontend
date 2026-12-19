import { useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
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
import { useAppearanceStore } from '../store/appearance';
import { openLightbox } from '../store/lightbox';
import { formatDate, formatScore } from '../utils/format';

export function GameDetail({ game }: { game: Game }) {
  const { locale, t } = useI18n();
  const shots = game.images;
  const rows = [
    game.price ? { label: t.price, value: game.price, strong: true, mono: true } : null,
    game.releasedAt ? { label: t.releaseDate, value: formatDate(game.releasedAt, locale), mono: true } : null,
    game.playedAt ? { label: t.playedOn, value: formatDate(game.playedAt, locale), mono: true } : null,
    game.developer ? { label: t.developer, value: game.developer } : null,
    game.publisher ? { label: t.publisher, value: game.publisher } : null,
    game.platform ? { label: t.platformField, value: game.platform } : null,
    { label: t.status, value: statusText(t.gameStatus, game.status) },
    game.rating == null ? null : { label: t.score, value: `${formatScore(game.rating)} / 10`, strong: true, mono: true },
  ].filter((row) => row !== null);

  return (
    <Box
      className="reveal-up"
      sx={{
        display: 'grid',
        gap: 3.5,
        alignItems: 'start',
        gridTemplateColumns: shots.length > 0
          ? { xs: '1fr', md: 'minmax(0, 1.65fr) minmax(280px, 0.9fr)' }
          : { xs: '1fr', md: '260px minmax(0, 1fr)' },
      }}
    >
      {shots.length > 0 ? (
        <GameGallery key={shots.join('|')} shots={shots} title={game.title} />
      ) : game.coverUrl ? (
        <Box className="poster-frame">
          <Box
            component="img"
            src={mediaSrc(game.coverUrl)}
            alt={game.title}
            onClick={(event) => {
              const img = event.currentTarget;
              openLightbox([{ src: img.currentSrc || img.src, alt: game.title, sourceEl: img }], 0);
            }}
            sx={{ display: 'block', width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', cursor: 'zoom-in' }}
          />
        </Box>
      ) : null}
      <Card
        variant="outlined"
        sx={shots.length === 0 && !game.coverUrl ? { gridColumn: '1 / -1', maxWidth: 520 } : undefined}
      >
        <CardContent sx={{ p: 2.75 }}>
          <Stack spacing={2.25}>
            <Typography variant="h4" component="h1" sx={{ fontSize: { xs: '1.6rem', sm: '1.9rem' } }}>
              {game.title}
            </Typography>
            {game.description ? (
              <Typography color="text.secondary" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.75 }}>
                {game.description}
              </Typography>
            ) : null}
            <Stack divider={<Divider flexItem />} spacing={1}>
              {rows.map((row) => (
                <Fact
                  key={row.label}
                  label={row.label}
                  strong={'strong' in row && row.strong}
                  mono={'mono' in row && row.mono}
                >
                  {row.value}
                </Fact>
              ))}
              {game.url ? (
                <Fact label={t.link}>
                  <Link href={game.url} target="_blank" rel="noreferrer" underline="hover">
                    {t.openLink}
                  </Link>
                </Fact>
              ) : null}
            </Stack>
            {game.tags.length > 0 ? (
              <Stack spacing={1}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                  {t.tags}
                </Typography>
                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {game.tags.map((tag) => (
                    <Chip key={tag} label={tag} size="small" variant="outlined" />
                  ))}
                </Stack>
              </Stack>
            ) : null}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}

function Fact({
  label,
  strong,
  mono,
  children,
}: {
  label: string;
  strong?: boolean;
  mono?: boolean;
  children: ReactNode;
}) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '6.5rem minmax(0, 1fr)', columnGap: 2, alignItems: 'baseline' }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography
        variant="body2"
        component="div"
        sx={{
          textAlign: 'right',
          fontWeight: strong ? 600 : 500,
          fontFamily: mono ? 'var(--font-mono)' : undefined,
        }}
      >
        {children}
      </Typography>
    </Box>
  );
}

function GameGallery({ shots, title }: { shots: string[]; title: string }) {
  const { t } = useI18n();
  const reducedPref = useAppearanceStore((state) => state.reducedMotion);
  const [thumbs, setThumbs] = useState<SwiperClass | null>(null);
  const reduce = reducedPref || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
        style={{ borderRadius: 10, overflow: 'hidden' }}
      >
        {shots.map((src, index) => (
          <SwiperSlide key={src}>
            <Box
              component="img"
              src={mediaSrc(src)}
              alt={index === 0 ? title : ''}
              onClick={(event) => {
                const clicked = event.currentTarget;
                openLightbox(
                  shots.map((shot, idx) => ({
                    src: mediaSrc(shot),
                    alt: idx === 0 ? title : undefined,
                    sourceEl: idx === index ? clicked : null,
                  })),
                  index,
                );
              }}
              sx={{ display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', cursor: 'zoom-in' }}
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
                sx={{ display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 1 }}
              />
            </SwiperSlide>
          ))}
        </Swiper>
      ) : null}
    </Box>
  );
}
