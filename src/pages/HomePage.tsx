import { useState } from 'react';
import OpenInNewOutlinedIcon from '@mui/icons-material/OpenInNewOutlined';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { getJson, mediaSrc } from '../api/client';
import type { HomePayload, Project, Skill } from '../api/types';
import { HomeSkeleton } from '../components/Skeletons';
import { ErrorBlock } from '../components/StateView';
import { useI18n } from '../i18n';
import { useTitle } from '../utils/format';

export function HomePage() {
  const query = useQuery({
    queryKey: ['home'],
    queryFn: () => getJson<HomePayload>('/home'),
  });
  const { t } = useI18n();
  useTitle(query.data ? query.data.profile.name : t.siteName);
  const [category, setCategory] = useState('');

  if (query.isPending) return <HomeSkeleton />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;

  const { profile, skills, projects } = query.data;
  const categories = [...new Set(skills.map((skill) => skill.category))];
  const visibleSkills = skills.filter((skill) => !category || skill.category === category);

  return (
    <Stack spacing={6}>
      {profile.bio || profile.avatarUrl ? (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={4} sx={{ alignItems: { sm: 'center' } }}>
          <Box
            sx={{
              width: { xs: 180, sm: 200 },
              flexShrink: 0,
              aspectRatio: '3 / 4',
              borderRadius: 2,
              overflow: 'hidden',
              bgcolor: profile.avatarUrl ? 'transparent' : 'action.hover',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            {profile.avatarUrl ? (
              <Box
                component="img"
                src={mediaSrc(profile.avatarUrl)}
                alt=""
                sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <Typography variant="h3" color="text.secondary">
                {profile.name.slice(0, 1)}
              </Typography>
            )}
          </Box>
          <Stack spacing={1}>
            <Typography variant="h5" component="h2">
              {t.about}
            </Typography>
            {profile.bio ? <Typography sx={{ whiteSpace: 'pre-wrap' }}>{profile.bio}</Typography> : null}
          </Stack>
        </Stack>
      ) : null}

      <section>
        <Typography variant="h5" component="h2" gutterBottom>
          {t.skills}
        </Typography>
        {categories.length > 1 ? (
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 2 }}>
            <Chip
              label={t.all}
              color={category === '' ? 'primary' : 'default'}
              variant={category === '' ? 'filled' : 'outlined'}
              onClick={() => setCategory('')}
            />
            {categories.map((item) => (
              <Chip
                key={item}
                label={item}
                color={category === item ? 'primary' : 'default'}
                variant={category === item ? 'filled' : 'outlined'}
                onClick={() => setCategory(item)}
              />
            ))}
          </Stack>
        ) : null}
        {visibleSkills.length === 0 ? (
          <Typography color="text.secondary">{t.noSkills}</Typography>
        ) : (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            {visibleSkills.map((skill) => (
              <SkillTile key={skill.id} skill={skill} />
            ))}
          </Box>
        )}
      </section>

      <section>
        <Typography variant="h5" component="h2" gutterBottom>
          {t.projects}
        </Typography>
        {projects.length === 0 ? (
          <Typography color="text.secondary">{t.noProjects}</Typography>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 2,
            }}
          >
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </Box>
        )}
      </section>
    </Stack>
  );
}

function SkillTile({ skill }: { skill: Skill }) {
  const body = (
    <>
      <Box
        sx={{
          aspectRatio: '1 / 1',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        {skill.iconUrl ? (
          <Box
            component="img"
            src={mediaSrc(skill.iconUrl)}
            alt=""
            sx={{ width: '72%', height: '72%', objectFit: 'contain' }}
          />
        ) : (
          <Typography variant="h5" color="text.secondary">
            {skill.name.slice(0, 1)}
          </Typography>
        )}
      </Box>
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', justifyContent: 'center', px: 1, pb: 1.5 }}>
        <Typography variant="body2">{skill.name}</Typography>
        {skill.url ? (
          <OpenInNewOutlinedIcon
            sx={{
              fontSize: 14,
              color: 'text.secondary',
              opacity: 0,
              transition: 'opacity 150ms ease',
              '.MuiCard-root:hover &, .MuiCard-root:focus-within &': { opacity: 1 },
              '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
            }}
          />
        ) : null}
      </Stack>
    </>
  );
  return (
    <Card variant="outlined" sx={{ width: 148, bgcolor: skill.iconUrl ? 'transparent' : 'background.paper' }}>
      {skill.url ? (
        <CardActionArea component="a" href={skill.url} target="_blank" rel="noreferrer">
          {body}
        </CardActionArea>
      ) : (
        body
      )}
    </Card>
  );
}

function clamp(lines: number) {
  return {
    display: '-webkit-box',
    WebkitLineClamp: lines,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    overflowWrap: 'anywhere',
  } as const;
}

function ProjectCard({ project }: { project: Project }) {
  const { path } = useI18n();
  const content = (
    <CardContent>
      <Typography variant="subtitle1" sx={clamp(2)}>
        {project.name}
      </Typography>
      {project.summary ? (
        <Typography variant="body2" color="text.secondary" sx={clamp(3)}>
          {project.summary}
        </Typography>
      ) : null}
    </CardContent>
  );
  return (
    <Card variant="outlined" sx={{ height: '100%', minWidth: 0 }}>
      <CardActionArea component={Link} to={path(`/projects/${project.id}`)}>
        {content}
      </CardActionArea>
    </Card>
  );
}
