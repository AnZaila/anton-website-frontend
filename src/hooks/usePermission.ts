import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { Session } from '../api/types';
import { useAdminToken } from '../store/auth';

export function useSession() {
  const token = useAdminToken();
  return useQuery({
    queryKey: ['session', token],
    queryFn: () => getJson<Session>('/auth/me'),
    staleTime: Infinity,
  });
}

export function usePermission() {
  const session = useSession();
  const permissions = session.data?.permissions ?? [];
  return {
    ...session,
    has: (code: string | string[]) => {
      const codes = Array.isArray(code) ? code : [code];
      return codes.some((item) => permissions.includes(item));
    },
  };
}
