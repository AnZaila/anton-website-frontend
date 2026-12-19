import type { CSSProperties } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { mediaSrc } from '../api/client';
import type { MarqueeItem } from '../api/types';
import { useI18n } from '../i18n';
import { useAppearanceStore } from '../store/appearance';

function padded(items: MarqueeItem[]) {
  const row = [...items];
  while (row.length > 0 && row.length < 8) row.push(...items);
  return row;
}

function MarqueeCell({ item }: { item: MarqueeItem }) {
  const content = item.imageUrl ? (
    <Box
      component="img"
      src={mediaSrc(item.imageUrl)}
      alt={item.name}
      sx={{ display: 'block', height: 36, width: 'auto', maxWidth: 148, objectFit: 'contain' }}
    />
  ) : (
    <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
      {item.name}
    </Typography>
  );
  if (!item.url) return content;
  return (
    <Box
      component="a"
      href={item.url}
      target="_blank"
      rel="noreferrer"
      sx={{ display: 'flex', alignItems: 'center', color: 'inherit', textDecoration: 'none' }}
    >
      {content}
    </Box>
  );
}

function MarqueeRow({ items, reverse, reduce }: { items: MarqueeItem[]; reverse: boolean; reduce: boolean }) {
  const row = reduce ? items : padded(items);
  const copies = reduce ? [0] : [0, 1];
  return (
    <div className={reverse ? 'logo-marquee-track is-reverse' : 'logo-marquee-track'} style={{ '--marquee-duration': `${Math.max(24, row.length * 4)}s` } as CSSProperties}>
      {copies.map((copy) => (
        <div className="logo-marquee-group" key={copy} aria-hidden={copy === 1}>
          {row.map((item, index) => (
            <div className="logo-marquee-item" key={`${copy}-${item.id}-${index}`}>
              <MarqueeCell item={item} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function LogoMarquee({ items }: { items: MarqueeItem[] }) {
  const { t } = useI18n();
  const reducedPref = useAppearanceStore((state) => state.reducedMotion);
  if (items.length === 0) return null;
  const reduce = reducedPref || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rows = items.length >= 6
    ? [items.filter((_, index) => index % 2 === 0), items.filter((_, index) => index % 2 === 1)]
    : [items];
  return (
    <Box component="section" sx={{ pt: 1 }}>
      <Typography
        variant="caption"
        component="h2"
        color="text.disabled"
        sx={{
          display: 'block',
          textAlign: 'center',
          fontWeight: 600,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          mb: 1.5,
        }}
      >
        {t.siteSupport}
      </Typography>
      <Box className="logo-marquee">
        <Stack spacing={0}>
          {rows.map((row, index) => (
            <MarqueeRow key={index} items={row} reverse={index === 1} reduce={reduce} />
          ))}
        </Stack>
      </Box>
    </Box>
  );
}
