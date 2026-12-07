import { apiErrorEn } from './errors';
import { menuEn, roleEn } from './menus';

export type Locale = 'zh' | 'en';

export function localeOf(pathname: string): Locale {
  return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'zh';
}

export function barePath(pathname: string): string {
  if (pathname === '/en') return '/';
  if (pathname.startsWith('/en/')) return pathname.slice(3) || '/';
  return pathname || '/';
}

export function localizedPath(path: string, locale: Locale): string {
  if (!path.startsWith('/')) return path;
  if (locale === 'zh') return path;
  return path === '/' ? '/en' : `/en${path}`;
}

export function switchedPath(pathname: string, search: string, hash: string): string {
  const next: Locale = localeOf(pathname) === 'zh' ? 'en' : 'zh';
  return `${localizedPath(barePath(pathname), next)}${search}${hash}`;
}

export function menuLabel(locale: Locale, item: { path: string; label: string }): string {
  if (locale === 'zh') return item.label;
  return menuEn[item.path] || item.label;
}

export function roleLabel(locale: Locale, role: { code: string; name: string }): string {
  if (locale === 'zh') return role.name;
  return roleEn[role.code] || role.name;
}

export function translateError(message: string, locale: Locale): string {
  if (locale === 'zh') return message;
  return apiErrorEn[message] ?? message;
}

export function statusText(table: object, value: string): string {
  const label = (table as Record<string, string>)[value];
  return label ?? value;
}
