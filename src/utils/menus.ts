import type { MenuItem } from '../api/types';

export function matches(pathname: string, path: string) {
  if (!path.startsWith('/')) return false;
  if (path === '/') return pathname === '/';
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function navMenus(items: MenuItem[]) {
  return items.filter((item) => item.kind !== 'button');
}

export function childMenus(items: MenuItem[], parent: MenuItem) {
  if (parent.path === '/manage') return [];
  return items.filter((item) => item.parentId === parent.id && item.kind !== 'button');
}

export function sameBranch(item: MenuItem, current: MenuItem | undefined, items: MenuItem[]) {
  if (!current) return false;
  let cursor: MenuItem | undefined = current;
  const seen = new Set<string>();
  while (cursor && !seen.has(cursor.id)) {
    if (cursor.id === item.id) return true;
    seen.add(cursor.id);
    cursor = items.find((entry) => entry.id === cursor?.parentId);
  }
  return false;
}

export function currentItem(pathname: string, items: MenuItem[]) {
  return items
    .filter((item) => item.kind !== 'button' && matches(pathname, item.path))
    .sort((left, right) => right.path.length - left.path.length)[0];
}

export function ancestorIds(items: MenuItem[], id: string) {
  const ids: string[] = [];
  let cursor = items.find((item) => item.id === id);
  const seen = new Set<string>();
  while (cursor?.parentId && !seen.has(cursor.parentId)) {
    seen.add(cursor.parentId);
    ids.push(cursor.parentId);
    cursor = items.find((item) => item.id === cursor?.parentId);
  }
  return ids;
}

export function descendantIds(items: MenuItem[], id: string) {
  const ids = new Set<string>();
  const walk = (parentId: string) => {
    for (const item of items) {
      if (item.parentId === parentId && !ids.has(item.id)) {
        ids.add(item.id);
        walk(item.id);
      }
    }
  };
  walk(id);
  return ids;
}

export function sortedChildren(items: MenuItem[], parentId: string | null) {
  return items
    .filter((item) => item.parentId === parentId)
    .sort((left, right) => left.sortOrder - right.sortOrder || left.id.localeCompare(right.id));
}

export function tabOf(pathname: string, items: MenuItem[], directoryId: string) {
  const matched = items
    .filter(
      (item) =>
        item.kind !== 'button' &&
        item.path.startsWith('/') &&
        item.path !== '/manage' &&
        (pathname === item.path || pathname.startsWith(`${item.path}/`)),
    )
    .sort((left, right) => right.path.length - left.path.length)[0];
  if (!matched) return undefined;
  let current = matched;
  const seen = new Set<string>();
  while (current.parentId != null && current.parentId !== directoryId && !seen.has(current.id)) {
    seen.add(current.id);
    const parent = items.find((entry) => entry.id === current.parentId);
    if (!parent) return undefined;
    current = parent;
  }
  return current.parentId === directoryId ? current : undefined;
}
