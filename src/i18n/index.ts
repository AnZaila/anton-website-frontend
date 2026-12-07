import { useLocation } from 'react-router';

import { localeOf, localizedPath } from './locale';
import { en, zh } from './messages';

export type { Locale } from './locale';
export {
  barePath,
  localeOf,
  localizedPath,
  menuLabel,
  roleLabel,
  statusText,
  switchedPath,
  translateError,
} from './locale';

const copy = { zh, en };

export function useI18n() {
  const { pathname } = useLocation();
  const locale = localeOf(pathname);
  return {
    locale,
    t: copy[locale],
    path: (to: string) => localizedPath(to, locale),
  };
}
