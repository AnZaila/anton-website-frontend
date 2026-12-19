import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useI18n } from '../i18n';
import { loadWeather } from '../utils/weather';

let pendingOptions: { fresh?: boolean; promptGeo?: boolean } = {};

export function useWeather() {
  const { locale, t } = useI18n();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['weather', locale],
    queryFn: () => {
      const opts = pendingOptions;
      pendingOptions = {};
      return loadWeather(locale, t.cityChaoyang, opts);
    },
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });

  function refresh() {
    pendingOptions = { fresh: true };
    void client.invalidateQueries({ queryKey: ['weather', locale] });
  }

  function locate() {
    pendingOptions = { fresh: true, promptGeo: true };
    void client.invalidateQueries({ queryKey: ['weather', locale] });
  }

  return { query, refresh, locate };
}
