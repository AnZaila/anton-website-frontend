import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { Profile } from '../api/types';
import { useI18n } from '../i18n';

export function intlLocale(locale: 'zh' | 'en'): string {
  return locale === 'en' ? 'en-US' : 'zh-CN';
}

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function dayOf(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

export function formatDate(value: string, locale: 'zh' | 'en' = 'zh'): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(intlLocale(locale), {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function useTitle(page = ''): void {
  const { t } = useI18n();
  const profile = useQuery({
    queryKey: ['profile'],
    queryFn: () => getJson<Profile>('/profile'),
    staleTime: Infinity,
    refetchOnMount: false,
  });
  const site = profile.data?.name?.trim() || t.siteName;
  useEffect(() => {
    const label = page.trim();
    document.title = label ? `${site} · ${label}` : site;
  }, [site, page]);
}

export function formatScore(value: number): string {
  return String(Number(value.toFixed(2)));
}
