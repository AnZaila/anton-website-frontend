import { useState } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';

import { getJson, mediaSrc } from '../api/client';
import type { HomePayload } from '../api/types';
import { HomeAside } from '../components/HomeAside';
import { LogoMarquee } from '../components/LogoMarquee';
import { ProjectCard } from '../components/ProjectCard';
import { SkillTile } from '../components/SkillTile';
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

  const { profile, skills, projects, posts, playing, watching, place, marquees } = query.data;
  const categories = [...new Set(skills.map((skill) => skill.category))];
  const visibleSkills = skills.filter((skill) => !category || skill.category === category);

  return (
    <Stack spacing={6}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 260px' },
          gap: { xs: 3, md: 4 },
          alignItems: 'start',
        }}
      >
        <Stack spacing={6} sx={{ minWidth: 0 }}>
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
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(148px, 1fr))',
                  gap: 2,
                }}
              >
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
        <HomeAside playing={playing} watching={watching} place={place} posts={posts} />
      </Box>
      <LogoMarquee items={marquees} />
    </Stack>
  );
}
