import ExploreOffOutlinedIcon from '@mui/icons-material/ExploreOffOutlined';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import SportsEsportsOutlinedIcon from '@mui/icons-material/SportsEsportsOutlined';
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

export function NotFoundPage() {
  const { t, path } = useI18n();
  useTitle(t.notFound);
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
              color: 'primary.main',
              bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.16 : 0.1),
            })}
          >
            <ExploreOffOutlinedIcon />
          </Box>
          <Typography
            variant="caption"
            color="primary.main"
            sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700, letterSpacing: '0.12em' }}
          >
            404
          </Typography>
          <Typography variant="h4" component="h1" sx={{ fontSize: '1.65rem' }}>
            {t.notFound}
          </Typography>
          <Stack direction="row" spacing={1.25} useFlexGap sx={{ flexWrap: 'wrap', justifyContent: 'center', pt: 1 }}>
            <Button component={Link} to={path('/')} variant="contained" startIcon={<HomeOutlinedIcon />}>
              {t.backHome}
            </Button>
            <Button
              component={Link}
              to={path('/arcade')}
              variant="outlined"
              startIcon={<SportsEsportsOutlinedIcon />}
            >
              {t.arcadeNotFoundBtn}
            </Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
