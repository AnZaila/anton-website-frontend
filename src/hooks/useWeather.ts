import { useRef } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useI18n } from '../i18n';
import { loadWeather } from '../utils/weather';

export function useWeather() {
  const { locale, t } = useI18n();
  const fresh = useRef(false);
  const query = useQuery({
    queryKey: ['weather', locale],
    queryFn: () => {
      const force = fresh.current;
      fresh.current = false;
      return loadWeather(locale, t.cityChaoyang, force);
    },
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });

  function refresh() {
    fresh.current = true;
    void query.refetch();
  }

  return { query, refresh };
}
