import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import { Navigate, Outlet, useLocation, useMatches } from 'react-router';

import { ErrorBlock } from './StateView';
import { barePath, useI18n } from '../i18n';
import { usePermission } from '../hooks/usePermission';
import { useAdminToken } from '../store/auth';

type AccessHandle = { permission?: string | string[] };

export function PageAccess() {
  const location = useLocation();
  const matches = useMatches();
  const token = useAdminToken();
  const { path } = useI18n();
  const pathname = barePath(location.pathname);
  const manage = pathname === '/manage' || pathname.startsWith('/manage/');
  const waitLogin = manage && !token;
  const permission = [...matches]
    .reverse()
    .map((item) => (item.handle as AccessHandle | undefined)?.permission)
    .find((item) => item);
  const session = usePermission();

  if (waitLogin || !permission) return <Outlet />;
  const mapFill = pathname === '/places';
  if (session.isPending) {
    const loader = <Skeleton variant="rounded" height={120} />;
    return mapFill ? <Box sx={{ flex: 1, p: 2, pt: 11 }}>{loader}</Box> : loader;
  }
  if (session.isError) {
    const error = <ErrorBlock error={session.error} onRetry={() => void session.refetch()} />;
    return mapFill ? <Box sx={{ flex: 1, p: 2, pt: 11 }}>{error}</Box> : error;
  }
  if (!session.has(permission)) return <Navigate to={path('/403')} replace />;
  return <Outlet />;
}
