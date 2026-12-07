import { useEffect } from 'react';

export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function useTitle(title: string): void {
  useEffect(() => {
    document.title = title;
  }, [title]);
}

export const levelWord = ['', '了解', '接触', '熟悉', '熟练', '主力'];

export const gameStatuses = [
  { value: 'playing', label: '在玩' },
  { value: 'finished', label: '通关' },
  { value: 'shelved', label: '搁置' },
  { value: 'wishlist', label: '想玩' },
] as const;

export const animeStatuses = [
  { value: 'watching', label: '在看' },
  { value: 'finished', label: '看完' },
  { value: 'shelved', label: '搁置' },
  { value: 'planned', label: '想看' },
] as const;

export function formatScore(value: number): string {
  return String(Number(value.toFixed(2)));
}

export function labelOf(
  list: readonly { value: string; label: string }[],
  value: string,
): string {
  return list.find((item) => item.value === value)?.label ?? value;
}
