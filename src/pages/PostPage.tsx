import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { Post } from '../api/types';
import { Cover } from '../components/Cover';
import { Markdown } from '../components/Markdown';
import { ErrorBlock, LoadingBlock } from '../components/StateView';
import { formatDate, useTitle } from '../utils/format';

export function PostPage() {
  const { slug = '' } = useParams();
  const query = useQuery({
    queryKey: ['post', slug],
    queryFn: () => getJson<Post>(`/posts/${encodeURIComponent(slug)}`),
  });
  useTitle(query.data?.title ?? '帖子');

  return (
    <div className="wrap">
      <p className="page-intro">
        <Link className="back-link" to="/posts">
          返回帖子
        </Link>
      </p>
      {query.isPending ? <LoadingBlock /> : null}
      {query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.data ? (
        <article>
          <header className="page-intro">
            <h1>{query.data.title}</h1>
            <p className="muted">{formatDate(query.data.publishedAt)}</p>
          </header>
          {query.data.coverUrl ? (
            <p>
              <Cover src={query.data.coverUrl} title={query.data.title} wide />
            </p>
          ) : null}
          <Markdown text={query.data.content ?? ''} />
        </article>
      ) : null}
    </div>
  );
}
