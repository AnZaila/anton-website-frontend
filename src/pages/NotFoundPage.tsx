import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import SportsEsportsOutlinedIcon from '@mui/icons-material/SportsEsportsOutlined';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { Link } from 'react-router';

import { PageHeader } from '../components/PageHeader';
import { useI18n } from '../i18n';
import { useTitle } from '../utils/format';

export function NotFoundPage() {
  const { t, path } = useI18n();
  useTitle(t.notFound);
  return (
    <Stack spacing={2.5} sx={{ alignItems: 'flex-start' }}>
      <PageHeader title={t.notFound} />
      <Stack direction="row" spacing={1.25} useFlexGap sx={{ flexWrap: 'wrap' }}>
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
  );
}
