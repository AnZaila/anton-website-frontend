import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { HomePayload, Skill } from '../api/types';
import { ErrorBlock, LoadingBlock } from '../components/StateView';
import { formatDate, levelWord, useTitle } from '../utils/format';

function groupsOf(skills: Skill[]) {
  const groups = new Map<string, Skill[]>();
  for (const skill of skills) {
    const list = groups.get(skill.category) ?? [];
    list.push(skill);
    groups.set(skill.category, list);
  }
  return [...groups.entries()];
}

export function HomePage() {
  const query = useQuery({
    queryKey: ['home'],
    queryFn: () => getJson<HomePayload>('/home'),
  });
  useTitle(query.data ? query.data.profile.name : '主页');

  if (query.isPending) {
    return (
      <div className="wrap hero">
        <LoadingBlock />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="wrap">
        <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }

  const { profile, skills, projects, posts, playing, watching } = query.data;
  const now = playing ?? watching;

  return (
    <>
      <div className="wrap hero">
        <div>
          <h1>{profile.name}</h1>
          <p className="lede">{profile.title}</p>
          <div className="actions">
            <Link className="button-primary" to="/projects">
              看项目
            </Link>
            <Link className="button-quiet" to="/posts">
              读帖子
            </Link>
          </div>
        </div>
        <aside className="shelf" aria-label="最近在做的事">
          <div>
            <p>最近的帖子</p>
            {posts[0] ? (
              <Link to={`/posts/${encodeURIComponent(posts[0].slug)}`}>{posts[0].title}</Link>
            ) : (
              <p>还没有帖子</p>
            )}
          </div>
          <div>
            <p>项目</p>
            {projects[0] ? (
              <Link to="/projects">{projects[0].name}</Link>
            ) : (
              <p>还没有项目</p>
            )}
          </div>
          <div>
            <p>{playing ? '在玩' : watching ? '在看' : '正在'}</p>
            {now ? (
              <Link to={playing ? `/games/${playing.id}` : `/anime/${watching?.id}`}>
                {now.title}
              </Link>
            ) : (
              <p>还没有在玩或在看的</p>
            )}
          </div>
        </aside>
      </div>

      {profile.bio ? (
        <section className="wrap section">
          <h2>关于</h2>
          <p className="about-copy">{profile.bio}</p>
        </section>
      ) : null}

      <section className="band">
        <div className="wrap">
          <h2>技术栈</h2>
          {skills.length === 0 ? (
            <p>还没有写下技术栈。</p>
          ) : (
            <div className="skill-grid">
              {groupsOf(skills).map(([category, items]) => (
                <div className="skill-group" key={category}>
                  <h3>{category}</h3>
                  {items.map((skill) => (
                    <div className="skill-row" key={skill.id}>
                      <span>{skill.name}</span>
                      <span>{levelWord[skill.level] ?? ''}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="wrap section">
        <h2>项目</h2>
        {projects.length === 0 ? (
          <p>还没有放上项目。</p>
        ) : (
          projects.map((project) => (
            <article className="entry" key={project.id}>
              <h3>
                <Link to="/projects">{project.name}</Link>
              </h3>
              <p>{project.summary}</p>
            </article>
          ))
        )}
      </section>

      <section className="wrap section">
        <h2>最近的帖子</h2>
        {posts.length === 0 ? (
          <p>还没有公开的帖子。</p>
        ) : (
          posts.map((post) => (
            <article className="entry" key={post.id}>
              <h3>
                <Link to={`/posts/${encodeURIComponent(post.slug)}`}>{post.title}</Link>
              </h3>
              <p className="muted">{formatDate(post.publishedAt)}</p>
              <p>{post.summary}</p>
            </article>
          ))
        )}
      </section>
    </>
  );
}
