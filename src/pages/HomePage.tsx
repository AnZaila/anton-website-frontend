import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { getJson, mediaSrc } from '../api/client';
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

  if (query.isPending) return <LoadingBlock />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;

  const { profile, skills, projects, posts, playing, watching } = query.data;
  const now = playing ?? watching;

  return (
    <Stack spacing={4}>
      <Stack spacing={2}>
        <Typography variant="h3" component="h1">
          {profile.name}
        </Typography>
        <Typography variant="h6" component="p" color="text.secondary" sx={{ fontWeight: 400 }}>
          {profile.title}
        </Typography>
        <Stack direction="row" spacing={1.5}>
          <Button component={Link} to="/projects" variant="contained">
            看项目
          </Button>
          <Button component={Link} to="/posts" variant="outlined">
            读帖子
          </Button>
        </Stack>
      </Stack>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <SummaryCard label="最近的帖子" empty="还没有帖子" text={posts[0]?.title} to={posts[0] ? `/posts/${encodeURIComponent(posts[0].slug)}` : undefined} />
        <SummaryCard label="项目" empty="还没有项目" text={projects[0]?.name} to={projects[0] ? '/projects' : undefined} />
        <SummaryCard
          label={playing ? '在玩' : watching ? '在看' : '正在'}
          empty="还没有在玩或在看的"
          text={now?.title}
          to={playing ? `/games/${playing.id}` : watching ? `/anime/${watching.id}` : undefined}
        />
      </Stack>

      {profile.bio ? (
        <section>
          <Typography variant="h5" component="h2" gutterBottom>
            关于
          </Typography>
          <Typography sx={{ whiteSpace: 'pre-wrap', maxWidth: '68ch' }}>{profile.bio}</Typography>
        </section>
      ) : null}

      <section>
        <Typography variant="h5" component="h2" gutterBottom>
          技术栈
        </Typography>
        {skills.length === 0 ? (
          <Typography color="text.secondary">还没有写下技术栈。</Typography>
        ) : (
          <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {groupsOf(skills).map(([category, items]) => (
              <Card key={category} variant="outlined" sx={{ width: { xs: '100%', sm: 280 } }}>
                <CardContent>
                  <Typography variant="subtitle1" gutterBottom>
                    {category}
                  </Typography>
                  <Stack spacing={1}>
                    {items.map((skill) => (
                      <Stack key={skill.id} direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
                          <Avatar
                            src={skill.iconUrl ? mediaSrc(skill.iconUrl) : undefined}
                            alt=""
                            sx={{ width: 28, height: 28, fontSize: 14 }}
                          >
                            {skill.name.slice(0, 1)}
                          </Avatar>
                          <Typography variant="body2">{skill.name}</Typography>
                        </Stack>
                        <Chip size="small" variant="outlined" label={levelWord[skill.level] ?? ''} />
                      </Stack>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
      </section>

      <section>
        <Typography variant="h5" component="h2" gutterBottom>
          项目
        </Typography>
        {projects.length === 0 ? (
          <Typography color="text.secondary">还没有放上项目。</Typography>
        ) : (
          <Stack spacing={1.5}>
            {projects.map((project) => (
              <Card key={project.id} variant="outlined">
                <CardContent>
                  <Typography variant="h6" component={Link} to="/projects" sx={{ color: 'inherit', textDecoration: 'none' }}>
                    {project.name}
                  </Typography>
                  <Typography color="text.secondary">{project.summary}</Typography>
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
      </section>

      <section>
        <Typography variant="h5" component="h2" gutterBottom>
          最近的帖子
        </Typography>
        {posts.length === 0 ? (
          <Typography color="text.secondary">还没有公开的帖子。</Typography>
        ) : (
          <Stack spacing={1.5}>
            {posts.map((post) => (
              <Card key={post.id} variant="outlined">
                <CardContent>
                  <Typography
                    variant="h6"
                    component={Link}
                    to={`/posts/${encodeURIComponent(post.slug)}`}
                    sx={{ color: 'inherit', textDecoration: 'none' }}
                  >
                    {post.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {formatDate(post.publishedAt)}
                  </Typography>
                  <Typography>{post.summary}</Typography>
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
      </section>
    </Stack>
  );
}

function SummaryCard({
  label,
  empty,
  text,
  to,
}: {
  label: string;
  empty: string;
  text?: string;
  to?: string;
}) {
  return (
    <Card variant="outlined" sx={{ flex: 1 }}>
      <CardContent>
        <Typography variant="overline" color="text.secondary">
          {label}
        </Typography>
        {text && to ? (
          <Typography component={Link} to={to} sx={{ display: 'block', color: 'inherit', textDecoration: 'none' }}>
            {text}
          </Typography>
        ) : (
          <Typography color="text.secondary">{empty}</Typography>
        )}
      </CardContent>
    </Card>
  );
}
