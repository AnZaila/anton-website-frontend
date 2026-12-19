import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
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
    <Stack spacing={2.5}>
      <Button
        component={RouterLink}
        to={path('/projects')}
        startIcon={<ArrowBackIcon />}
        color="inherit"
        sx={{ alignSelf: 'flex-start', color: 'text.secondary', '&:hover': { color: 'text.primary' } }}
      >
        {t.backTo(t.projects)}
      </Button>
      {query.isPending ? <DetailSkeleton /> : null}
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      {project ? (
        <Card variant="outlined" className="reveal-up">
          <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3.5} sx={{ alignItems: 'flex-start' }}>
              {project.coverUrl ? (
                <Box sx={{ width: { xs: '100%', sm: 320 }, flexShrink: 0 }}>
                  <Cover src={project.coverUrl} title={project.name} wide />
                </Box>
              ) : null}
              <Stack spacing={1.75} sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="h4" component="h1" sx={{ fontSize: { xs: '1.65rem', sm: '2rem' } }}>
                  {project.name}
                </Typography>
                {project.summary ? (
                  <Typography color="text.secondary" sx={{ fontSize: '1.02rem' }}>
                    {project.summary}
                  </Typography>
                ) : null}
                {project.tags.length > 0 ? (
                  <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                    {project.tags.map((tag) => (
                      <Chip key={tag} label={tag} size="small" variant="outlined" />
                    ))}
                  </Stack>
                ) : null}
                {project.url ? <Address label={t.visitLink} href={project.url} /> : null}
                {project.repoUrl ? <Address label={t.repoLink} href={project.repoUrl} /> : null}
                {project.description ? (
                  <Typography color="text.secondary" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.75 }}>
                    {project.description}
                  </Typography>
                ) : null}
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      ) : null}
    </Stack>
  );
}

function Address({ label, href }: { label: string; href: string }) {
  return (
    <Stack spacing={0.25} sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
        {label}
      </Typography>
      <Link
        href={href}
        target="_blank"
        rel="noreferrer"
        underline="hover"
        sx={{ overflowWrap: 'anywhere', fontFamily: 'var(--font-mono)', fontSize: '0.88rem' }}
      >
        {href}
      </Link>
    </Stack>
  );
}
