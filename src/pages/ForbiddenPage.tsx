import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { Link } from 'react-router';

import { useI18n } from '../i18n';
import { useTitle } from '../utils/format';

export function ForbiddenPage() {
  const { t, path } = useI18n();
  useTitle(t.forbidden);
  return (
    <Card
      variant="outlined"
      className="reveal-up"
      sx={{ maxWidth: 460, mx: 'auto', my: { xs: 4, sm: 8 }, textAlign: 'center' }}
    >
      <CardContent sx={{ p: { xs: 3.5, sm: 5 } }}>
        <Stack spacing={2} sx={{ alignItems: 'center' }}>
          <Box
            sx={(theme) => ({
              width: 56,
              height: 56,
              borderRadius: 3,
              display: 'grid',
              placeItems: 'center',
              color: 'warning.main',
              bgcolor: alpha(theme.palette.warning.main, theme.palette.mode === 'dark' ? 0.16 : 0.12),
            })}
          >
            <LockOutlinedIcon />
          </Box>
          <Typography
            variant="caption"
            color="warning.main"
            sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700, letterSpacing: '0.12em' }}
          >
            403
          </Typography>
          <Typography variant="h4" component="h1" sx={{ fontSize: '1.65rem' }}>
            {t.forbidden}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t.forbiddenHint}
          </Typography>
          <Button component={Link} to={path('/')} variant="contained" startIcon={<HomeOutlinedIcon />} sx={{ mt: 0.5 }}>
            {t.backHome}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
