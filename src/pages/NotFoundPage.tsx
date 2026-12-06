import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import Button from '@mui/material/Button';
import { Link } from 'react-router';

import { PageHeader } from '../components/PageHeader';
import { useTitle } from '../utils/format';

export function NotFoundPage() {
  useTitle('没有这一页');
  return (
    <>
      <PageHeader title="没有这一页" />
      <Button component={Link} to="/" variant="contained" startIcon={<HomeOutlinedIcon />}>
        回主页
      </Button>
    </>
  );
}
