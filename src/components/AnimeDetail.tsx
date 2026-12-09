import OpenInNewOutlinedIcon from '@mui/icons-material/OpenInNewOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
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
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ alignItems: 'flex-start' }}>
      <Box sx={{ width: { xs: '100%', sm: 240 }, flexShrink: 0 }}>
        <Cover src={anime.coverUrl} title={anime.title} ratio="3 / 4" wide />
      </Box>
      <Stack spacing={1}>
        <Typography variant="h4" component="h1">
          {anime.title}
        </Typography>
        <Typography color="text.secondary">{statusText(t.animeStatus, anime.status)}</Typography>
        {anime.episodes ? <Typography>{t.episodes(anime.episodes)}</Typography> : null}
        {anime.releasedAt ? (
          <Typography>
            {t.releaseDate} {formatDate(anime.releasedAt, locale)}
          </Typography>
        ) : null}
        {anime.tags.length > 0 ? (
          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">
              {t.tags}
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {anime.tags.map((tag) => (
                <Chip key={tag} label={tag} size="small" variant="outlined" />
              ))}
            </Stack>
          </Stack>
        ) : null}
        {anime.rating ? <Typography>{t.rating(formatScore(anime.rating))}</Typography> : null}
        {anime.url ? (
          <Button
            component="a"
            href={anime.url}
            target="_blank"
            rel="noreferrer"
            variant="contained"
            startIcon={<OpenInNewOutlinedIcon />}
            sx={{ alignSelf: 'flex-start' }}
          >
            {t.openLink}
          </Button>
        ) : null}
        {anime.description ? <Typography sx={{ whiteSpace: 'pre-wrap' }}>{anime.description}</Typography> : null}
      </Stack>
    </Stack>
  );
}
