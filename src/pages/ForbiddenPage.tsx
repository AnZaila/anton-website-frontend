import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';

import { PageHeader } from '../components/PageHeader';
import { useI18n } from '../i18n';
import { useTitle } from '../utils/format';

export function ForbiddenPage() {
  const { t, path } = useI18n();
  useTitle(t.forbidden);
  return (
    <>
      <PageHeader title={t.forbidden} />
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        {t.forbiddenHint}
      </Typography>
      <Button component={Link} to={path('/')} variant="contained" startIcon={<HomeOutlinedIcon />}>
        {t.backHome}
      </Button>
    </>
  );
}
