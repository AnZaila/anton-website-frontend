import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { mediaSrc } from '../api/client';
import { useI18n } from '../i18n';

export function Cover({
  src,
  title,
  wide = false,
  ratio = '4 / 3',
}: {
  src: string;
  title: string;
  wide?: boolean;
  ratio?: '4 / 3' | '3 / 4';
}) {
  const { t } = useI18n();
  return (
    <Box
      sx={{
        width: wide ? '100%' : 240,
        maxWidth: '100%',
        aspectRatio: ratio,
        borderRadius: 2.5,
        overflow: 'hidden',
        bgcolor: src ? 'transparent' : 'action.hover',
        display: 'grid',
        placeItems: 'center',
        position: 'relative',
        '&::after': {
          content: '""',
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          boxShadow: 'inset 0 0 0 1px rgba(128, 128, 128, 0.14)',
          pointerEvents: 'none',
        },
      }}
    >
      {src ? (
        <Box
          component="img"
          className="cover-zoom"
          src={mediaSrc(src)}
          alt=""
          sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <Typography variant="h4" color="text.secondary" aria-hidden="true">
          {title.slice(0, 1) || t.emptyCover}
        </Typography>
      )}
    </Box>
  );
}
