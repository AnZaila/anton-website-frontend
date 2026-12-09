export function pageOf(params: URLSearchParams) {
  return Math.max(1, Number(params.get('page')) || 1);
}

export function withPage(params: URLSearchParams, page: number) {
  const next = new URLSearchParams(params);
  if (page <= 1) next.delete('page');
  else next.set('page', String(page));
  return next;
}
