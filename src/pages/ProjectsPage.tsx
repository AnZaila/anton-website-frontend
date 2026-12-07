import { useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { Project } from '../api/types';
import { Cover } from '../components/Cover';
import { PageHeader } from '../components/PageHeader';
import { ProjectGridSkeleton } from '../components/Skeletons';
import { EmptyBlock, ErrorBlock } from '../components/StateView';
import { useI18n } from '../i18n';
import { useTitle } from '../utils/format';

function clamp(lines: number) {
  return {
    display: '-webkit-box',
    WebkitLineClamp: lines,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    overflowWrap: 'anywhere',
  } as const;
}

export function ProjectsPage() {
  const { t } = useI18n();
  useTitle(t.projects);
  const [tag, setTag] = useState('');
  const query = useQuery({
    queryKey: ['projects'],
    queryFn: () => getJson<{ items: Project[] }>('/projects'),
  });
  const items = query.data?.items ?? [];
  const tags = [...new Set(items.flatMap((project) => project.tags))];
  const shown = items.filter((project) => !tag || project.tags.includes(tag));

  return (
    <Stack spacing={2}>
      <PageHeader title={t.projects} />
      {tags.length > 0 ? (
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Chip label={t.all} color={tag === '' ? 'primary' : 'default'} variant={tag === '' ? 'filled' : 'outlined'} onClick={() => setTag('')} />
          {tags.map((item) => (
            <Chip
              key={item}
              label={item}
              color={tag === item ? 'primary' : 'default'}
              variant={tag === item ? 'filled' : 'outlined'}
              onClick={() => setTag(item)}
            />
          ))}
        </Stack>
      ) : null}
      {query.isPending ? <ProjectGridSkeleton /> : null}
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      {query.data && shown.length === 0 ? <EmptyBlock>{t.noProjects}</EmptyBlock> : null}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        {shown.map((project) => {
          const body = (
            <CardContent>
              <Stack
                direction={{ xs: 'column', md: 'row' }}
                spacing={2}
                sx={{ alignItems: { md: 'flex-start' } }}
              >
                {project.coverUrl ? (
                  <Box sx={{ width: { xs: '100%', md: 180 }, flexShrink: 0 }}>
                    <Cover src={project.coverUrl} title={project.name} wide />
                  </Box>
                ) : null}
                <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="h5" sx={clamp(2)}>
                    {project.name}
                  </Typography>
                  <Typography sx={clamp(3)}>{project.summary}</Typography>
                </Stack>
              </Stack>
            </CardContent>
          );
          return (
            <Card key={project.id} variant="outlined" sx={{ height: '100%' }}>
              {project.url ? (
                <CardActionArea component="a" href={project.url} target="_blank" rel="noreferrer" sx={{ height: '100%', alignItems: 'stretch' }}>
                  {body}
                </CardActionArea>
              ) : (
                body
              )}
            </Card>
          );
        })}
      </Box>
    </Stack>
  );
}
