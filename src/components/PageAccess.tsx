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
  if (session.isPending) return <Skeleton variant="rounded" height={120} />;
  if (session.isError) return <ErrorBlock error={session.error} onRetry={() => void session.refetch()} />;
  if (!session.has(permission)) return <Navigate to={path('/403')} replace />;
  return <Outlet />;
}
