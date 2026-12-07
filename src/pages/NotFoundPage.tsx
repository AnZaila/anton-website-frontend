import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import Button from '@mui/material/Button';
import { Link } from 'react-router';

import { PageHeader } from '../components/PageHeader';
import { useI18n } from '../i18n';
import { useTitle } from '../utils/format';

export function NotFoundPage() {
  const { t, path } = useI18n();
  useTitle(t.notFound);
  return (
    <>
      <PageHeader title={t.notFound} />
      <Button component={Link} to={path('/')} variant="contained" startIcon={<HomeOutlinedIcon />}>
        {t.backHome}
      </Button>
    </>
  );
}
