import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink, useParams } from 'react-router';

import { getJson } from '../api/client';
import type { Project } from '../api/types';
import { Cover } from '../components/Cover';
import { DetailSkeleton } from '../components/Skeletons';
import { ErrorBlock } from '../components/StateView';
import { useI18n } from '../i18n';
import { useTitle } from '../utils/format';

export function ProjectPage() {
  const { id = '' } = useParams();
  const { t, path } = useI18n();
  const query = useQuery({
    queryKey: ['project', id],
    queryFn: () => getJson<Project>(`/projects/${id}`),
  });
  useTitle(query.data?.name ?? t.projects);
  const project = query.data;

  return (
    <Stack spacing={2}>
      <Button component={RouterLink} to={path('/projects')} startIcon={<ArrowBackIcon />} sx={{ alignSelf: 'flex-start' }}>
        {t.backTo(t.projects)}
      </Button>
      {query.isPending ? <DetailSkeleton /> : null}
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      {project ? (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ alignItems: 'flex-start' }}>
          {project.coverUrl ? (
            <Box sx={{ width: { xs: '100%', sm: 320 }, flexShrink: 0 }}>
              <Cover src={project.coverUrl} title={project.name} wide />
            </Box>
          ) : null}
          <Stack spacing={1.5} sx={{ minWidth: 0 }}>
            <Typography variant="h4" component="h1">
              {project.name}
            </Typography>
            {project.summary ? <Typography color="text.secondary">{project.summary}</Typography> : null}
            {project.tags.length > 0 ? (
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {project.tags.map((tag) => (
                  <Chip key={tag} label={tag} size="small" variant="outlined" />
                ))}
              </Stack>
            ) : null}
            {project.url ? <Address label={t.visitLink} href={project.url} /> : null}
            {project.repoUrl ? <Address label={t.repoLink} href={project.repoUrl} /> : null}
            {project.description ? (
              <Typography sx={{ whiteSpace: 'pre-wrap' }}>{project.description}</Typography>
            ) : null}
          </Stack>
        </Stack>
      ) : null}
    </Stack>
  );
}

function Address({ label, href }: { label: string; href: string }) {
  return (
    <Stack spacing={0.25} sx={{ minWidth: 0 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Link href={href} target="_blank" rel="noreferrer" sx={{ overflowWrap: 'anywhere' }}>
        {href}
      </Link>
    </Stack>
  );
}
