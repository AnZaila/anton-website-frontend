import type { ReactNode } from 'react';

import { usePermission } from '../hooks/usePermission';

export function Can({
  permission,
  children,
}: {
  permission: string | string[];
  children: ReactNode;
}) {
  const { has, isPending } = usePermission();
  if (isPending || !has(permission)) return null;
  return children;
}
