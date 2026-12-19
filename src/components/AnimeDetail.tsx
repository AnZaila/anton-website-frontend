import OpenInNewOutlinedIcon from '@mui/icons-material/OpenInNewOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import type { Anime } from '../api/types';
import { statusText, useI18n } from '../i18n';
import { formatDate, formatScore } from '../utils/format';
import { Cover } from './Cover';

export function AnimeDetail({ anime }: { anime: Anime }) {
  const { locale, t } = useI18n();
  return (
    <Card variant="outlined" className="reveal-up">
      <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3.5} sx={{ alignItems: 'flex-start' }}>
          <Box sx={{ width: { xs: '100%', sm: 240 }, flexShrink: 0 }}>
            <Cover src={anime.coverUrl} title={anime.title} ratio="3 / 4" wide />
          </Box>
          <Stack spacing={1.5} sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="h4" component="h1" sx={{ fontSize: { xs: '1.65rem', sm: '2rem' } }}>
              {anime.title}
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
              <Chip label={statusText(t.animeStatus, anime.status)} size="small" color="primary" variant="outlined" />
              {anime.rating ? (
                <Chip
                  label={t.rating(formatScore(anime.rating))}
                  size="small"
                  sx={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}
                />
              ) : null}
              {anime.episodes ? (
                <Typography variant="body2" color="text.secondary">
                  {t.episodes(anime.episodes)}
                </Typography>
              ) : null}
              {anime.releasedAt ? (
                <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)' }}>
                  {formatDate(anime.releasedAt, locale)}
                </Typography>
              ) : null}
            </Stack>
            {anime.tags.length > 0 ? (
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {anime.tags.map((tag) => (
                  <Chip key={tag} label={tag} size="small" variant="outlined" />
                ))}
              </Stack>
            ) : null}
            {anime.description ? (
              <Typography color="text.secondary" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.75 }}>
                {anime.description}
              </Typography>
            ) : null}
            {anime.url ? (
              <Button
                component="a"
                href={anime.url}
                target="_blank"
                rel="noreferrer"
                variant="contained"
                startIcon={<OpenInNewOutlinedIcon />}
                sx={{ alignSelf: 'flex-start', mt: 0.5 }}
              >
                {t.openLink}
              </Button>
            ) : null}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
