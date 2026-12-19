import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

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
      sx={(theme) => ({
        width: wide ? '100%' : 240,
        maxWidth: '100%',
        aspectRatio: ratio,
        borderRadius: 2,
        overflow: 'hidden',
        bgcolor: src ? 'transparent' : 'action.hover',
        backgroundImage: src
          ? 'none'
          : `linear-gradient(135deg, ${alpha(
              theme.palette.primary.main,
              theme.palette.mode === 'dark' ? 0.16 : 0.08,
            )} 0%, ${alpha(
              theme.palette.secondary.main,
              theme.palette.mode === 'dark' ? 0.12 : 0.05,
            )} 100%)`,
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
      })}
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
        <Typography
          variant="h4"
          aria-hidden="true"
          sx={{
            fontWeight: 700,
            color: 'primary.main',
            opacity: 0.45,
            userSelect: 'none',
          }}
        >
          {title.slice(0, 1) || t.emptyCover}
        </Typography>
      )}
    </Box>
  );
}
