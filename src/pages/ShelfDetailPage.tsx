import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { Anime, Game } from '../api/types';
import { Cover } from '../components/Cover';
import { ErrorBlock, LoadingBlock } from '../components/StateView';
import { animeStatuses, gameStatuses, labelOf, useTitle } from '../utils/format';

export function ShelfDetailPage({ kind }: { kind: 'game' | 'anime' }) {
  const { id = '' } = useParams();
  const meta =
    kind === 'game'
      ? { title: '游戏', path: '/games', statuses: gameStatuses }
      : { title: '番剧', path: '/anime', statuses: animeStatuses };
  const query = useQuery({
    queryKey: [kind, id],
    queryFn: () => getJson<Game | Anime>(`${meta.path}/${id}`),
  });
  useTitle(query.data?.title ?? meta.title);
  const item = query.data;

  return (
    <div className="wrap">
      <p className="page-intro">
        <Link className="back-link" to={meta.path}>
          返回{meta.title}
        </Link>
      </p>
      {query.isPending ? <LoadingBlock /> : null}
      {query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {item ? (
        <article className="detail">
          <Cover src={item.coverUrl} title={item.title} />
          <div>
            <h1>{item.title}</h1>
            <p className="muted">{labelOf(meta.statuses, item.status)}</p>
            {'platform' in item && item.platform ? <p>平台 {item.platform}</p> : null}
            {'episodes' in item && item.episodes ? <p>{item.episodes} 集</p> : null}
            {item.rating ? <p>评分 {item.rating} / 10</p> : null}
            {item.description ? <p className="about-copy">{item.description}</p> : null}
          </div>
        </article>
      ) : null}
    </div>
  );
}
