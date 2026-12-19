import { useState, type CSSProperties } from 'react';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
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

function SectionTitle({ title, count }: { title: string; count?: number }) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'baseline', mb: 2 }}>
      <Typography variant="h5" component="h2">
        {title}
      </Typography>
      {count != null && count > 0 ? (
        <Typography
          variant="caption"
          color="text.disabled"
          sx={{ fontFamily: 'var(--font-mono)', fontWeight: 500 }}
        >
          {String(count).padStart(2, '0')}
        </Typography>
      ) : null}
    </Stack>
  );
}

export function HomePage() {
  const query = useQuery({
    queryKey: ['home'],
    queryFn: () => getJson<HomePayload>('/home'),
  });
  const { t } = useI18n();
  useTitle();
  const [category, setCategory] = useState('');

  if (query.isPending) return <HomeSkeleton />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;

  const { profile, skills, projects, posts, playing, watching, place, marquees } = query.data;
  const categories = [...new Set(skills.map((skill) => skill.category).filter(Boolean))];
  const visibleSkills = skills.filter((skill) => !category || skill.category === category);
  const showHero = Boolean(profile.name || profile.title || profile.bio || profile.avatarUrl);

  return (
    <Stack spacing={7}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 280px' },
          gap: { xs: 4, md: 5 },
          alignItems: 'start',
        }}
      >
        <Stack spacing={6} sx={{ minWidth: 0 }}>
          {showHero ? (
            <Box
              component="section"
              className="reveal-up hero-surface"
              style={{ '--reveal-delay': '0ms' } as CSSProperties}
              sx={(theme) => ({
                p: { xs: 2.5, sm: 3.5 },
                borderRadius: 3,
                border: 1,
                borderColor: 'divider',
                bgcolor: 'rgba(255, 255, 255, 0.86)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                boxShadow: '0 1px 2px rgba(24, 24, 27, 0.03), 0 12px 32px -20px rgba(24, 24, 27, 0.12)',
                ...theme.applyStyles('dark', {
                  bgcolor: 'rgba(19, 21, 27, 0.8)',
                  boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 16px 40px -24px rgba(0, 0, 0, 0.7)',
                }),
              })}
            >
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={{ xs: 2.5, sm: 3.5 }}
                sx={{ alignItems: { xs: 'flex-start', sm: 'center' } }}
              >
                <Box
                  className="poster-frame"
                  sx={{
                    width: { xs: 132, sm: 164 },
                    flexShrink: 0,
                    aspectRatio: '3 / 4',
                    borderRadius: 2.5,
                    bgcolor: profile.avatarUrl ? 'transparent' : 'action.hover',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {profile.avatarUrl ? (
                    <Box
                      component="img"
                      className="cover-zoom"
                      src={mediaSrc(profile.avatarUrl)}
                      alt={profile.name}
                      sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <Typography variant="h3" color="text.secondary">
                      {profile.name.slice(0, 1)}
                    </Typography>
                  )}
                </Box>
                <Stack spacing={1.5} sx={{ minWidth: 0, flex: 1 }}>
                  <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                    <Typography
                      variant="caption"
                      sx={{
                        color: 'primary.main',
                        fontWeight: 600,
                        letterSpacing: '0.06em',
                        textTransform: 'uppercase',
                      }}
                    >
                      {t.about}
                    </Typography>
                    {profile.location ? (
                      <Stack
                        direction="row"
                        spacing={0.35}
                        sx={{
                          alignItems: 'center',
                          color: 'text.secondary',
                          px: 1,
                          py: 0.2,
                          borderRadius: 999,
                          bgcolor: 'action.hover',
                        }}
                      >
                        <PlaceOutlinedIcon sx={{ fontSize: 13 }} />
                        <Typography variant="caption">{profile.location}</Typography>
                      </Stack>
                    ) : null}
                  </Stack>
                  {profile.name ? (
                    <Typography
                      variant="h3"
                      component="h1"
                      sx={{ fontSize: { xs: '1.85rem', sm: '2.35rem' }, lineHeight: 1.15 }}
                    >
                      {profile.name}
                    </Typography>
                  ) : null}
                  {profile.title ? (
                    <Typography variant="subtitle1" color="text.secondary" sx={{ fontWeight: 500, mt: '-6px !important' }}>
                      {profile.title}
                    </Typography>
                  ) : null}
                  {profile.bio ? (
                    <Typography color="text.secondary" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.75 }}>
                      {profile.bio}
                    </Typography>
                  ) : null}
                </Stack>
              </Stack>
            </Box>
          ) : null}

          <Box
            component="section"
            className="reveal-up"
            style={{ '--reveal-delay': '70ms' } as CSSProperties}
          >
            <SectionTitle title={t.skills} count={visibleSkills.length} />
            {categories.length > 1 ? (
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', mb: 2 }}>
                <Chip
                  size="small"
                  label={t.all}
                  color={category === '' ? 'primary' : 'default'}
                  variant={category === '' ? 'filled' : 'outlined'}
                  onClick={() => setCategory('')}
                />
                {categories.map((item) => (
                  <Chip
                    key={item}
                    size="small"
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
                  gridTemplateColumns: 'repeat(auto-fill, minmax(168px, 1fr))',
                  gridAutoRows: '1fr',
                  gap: 1.5,
                }}
              >
                {visibleSkills.map((skill) => (
                  <SkillTile key={skill.id} skill={skill} />
                ))}
              </Box>
            )}
          </Box>

          <Box
            component="section"
            className="reveal-up"
            style={{ '--reveal-delay': '140ms' } as CSSProperties}
          >
            <SectionTitle title={t.projects} count={projects.length} />
            {projects.length === 0 ? (
              <Typography color="text.secondary">{t.noProjects}</Typography>
            ) : (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                  gridAutoRows: '1fr',
                  gap: 2,
                }}
              >
                {projects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </Box>
            )}
          </Box>
        </Stack>
        <Box className="reveal-up" style={{ '--reveal-delay': '100ms' } as CSSProperties}>
          <HomeAside playing={playing} watching={watching} place={place} posts={posts} />
        </Box>
      </Box>
      <Box className="reveal-up" style={{ '--reveal-delay': '180ms' } as CSSProperties}>
        <LogoMarquee items={marquees} />
      </Box>
    </Stack>
  );
}
