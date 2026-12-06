import { Link, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { Anime, Game } from '../api/types';
import { Cover } from '../components/Cover';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/StateView';
import { animeStatuses, gameStatuses, labelOf, useTitle } from '../utils/format';

type Kind = 'game' | 'anime';

const copy = {
  game: {
    title: '游戏',
    lede: '在玩的、通关的、想玩的。',
    path: '/games',
    statuses: gameStatuses,
  },
  anime: {
    title: '番剧',
    lede: '在看的和看完的。',
    path: '/anime',
    statuses: animeStatuses,
  },
} as const;

export function ShelfPage({ kind }: { kind: Kind }) {
  const meta = copy[kind];
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  useTitle(meta.title);
  const query = useQuery({
    queryKey: [kind],
    queryFn: () => getJson<{ items: Array<Game | Anime> }>(meta.path),
  });
  const items = (query.data?.items ?? []).filter((item) => !status || item.status === status);

  return (
    <div className="wrap">
      <header className="page-intro">
        <h1>{meta.title}</h1>
        <p>{meta.lede}</p>
      </header>
      <div className="filter-row">
        <button type="button" aria-pressed={status === ''} onClick={() => setParams({})}>
          全部
        </button>
        {meta.statuses.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={status === item.value}
            onClick={() => setParams({ status: item.value })}
          >
            {item.label}
          </button>
        ))}
      </div>
      {query.isPending ? <LoadingBlock /> : null}
      {query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.data && items.length === 0 ? (
        <EmptyBlock>{status ? '这个状态下面还没有。' : `还没有收录${meta.title}。`}</EmptyBlock>
      ) : null}
      <div className="shelf-grid">
        {items.map((item) => (
          <Link className="cover-card" key={item.id} to={`${meta.path}/${item.id}`}>
            <Cover src={item.coverUrl} title={item.title} />
            <span>{item.title}</span>
            <span className="muted">{labelOf(meta.statuses, item.status)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
