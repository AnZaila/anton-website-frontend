import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { Project } from '../api/types';
import { Cover } from '../components/Cover';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/StateView';
import { useTitle } from '../utils/format';

export function ProjectsPage() {
  useTitle('项目');
  const query = useQuery({
    queryKey: ['projects'],
    queryFn: () => getJson<{ items: Project[] }>('/projects'),
  });

  return (
    <div className="wrap">
      <header className="page-intro">
        <h1>项目</h1>
        <p>做过的东西，点进去就能访问。</p>
      </header>
      {query.isPending ? <LoadingBlock /> : null}
      {query.isError ? (
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.data && query.data.items.length === 0 ? (
        <EmptyBlock>还没有放上项目。</EmptyBlock>
      ) : null}
      {query.data?.items.map((project) => (
        <article className="entry" key={project.id}>
          {project.coverUrl ? <Cover src={project.coverUrl} title={project.name} wide /> : null}
          <h2>{project.name}</h2>
          <p>{project.summary}</p>
          {project.description ? <p className="about-copy">{project.description}</p> : null}
          {project.tags.length > 0 ? <p className="muted">{project.tags.join('  ')}</p> : null}
          <div className="foot-links">
            {project.url ? (
              <a href={project.url} target="_blank" rel="noreferrer">
                访问
              </a>
            ) : null}
            {project.repoUrl ? (
              <a href={project.repoUrl} target="_blank" rel="noreferrer">
                仓库
              </a>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  );
}
