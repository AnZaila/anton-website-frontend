import { Link, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { Page, Post } from '../api/types';
import { Cover } from '../components/Cover';
import { ErrorBlock, EmptyBlock, LoadingBlock } from '../components/StateView';
import { formatDate, useTitle } from '../utils/format';

export function PostsPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  useTitle('帖子');
  const query = useQuery({
    queryKey: ['posts', page],
    queryFn: () => getJson<Page<Post>>(`/posts?page=${page}&pageSize=10`),
  });

  return (
    <div className="wrap">
      <header className="page-intro">
        <h1>帖子</h1>
        <p>近况和笔记。</p>
      </header>
      {query.isPending ? <LoadingBlock /> : null}
      {query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.data && query.data.items.length === 0 ? (
        <EmptyBlock>还没有公开的帖子。</EmptyBlock>
      ) : null}
      {query.data?.items.map((post) => (
        <article className="entry" key={post.id}>
          {post.coverUrl ? <Cover src={post.coverUrl} title={post.title} wide /> : null}
          <h2>
            <Link to={`/posts/${encodeURIComponent(post.slug)}`}>{post.title}</Link>
          </h2>
          <p className="muted">{formatDate(post.publishedAt)}</p>
          <p>{post.summary}</p>
        </article>
      ))}
      {query.data && query.data.total > query.data.pageSize ? (
        <div className="actions">
          <button
            className="button-quiet"
            type="button"
            disabled={page <= 1}
            onClick={() => setParams({ page: String(page - 1) })}
          >
            上一页
          </button>
          <button
            className="button-quiet"
            type="button"
            disabled={page * query.data.pageSize >= query.data.total}
            onClick={() => setParams({ page: String(page + 1) })}
          >
            下一页
          </button>
        </div>
      ) : null}
    </div>
  );
}
