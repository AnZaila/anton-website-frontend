import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { Project } from '../api/types';
import { Cover } from '../components/Cover';
import { PageHeader } from '../components/PageHeader';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../components/StateView';
import { useTitle } from '../utils/format';

export function ProjectsPage() {
  useTitle('项目');
  const query = useQuery({
    queryKey: ['projects'],
    queryFn: () => getJson<{ items: Project[] }>('/projects'),
  });

  return (
    <Stack spacing={2}>
      <PageHeader title="项目" description="做过的东西，点进去就能访问。" />
      {query.isPending ? <LoadingBlock /> : null}
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      {query.data && query.data.items.length === 0 ? <EmptyBlock>还没有放上项目。</EmptyBlock> : null}
      {query.data?.items.map((project) => (
        <Card key={project.id} variant="outlined">
          <CardContent>
            {project.coverUrl ? <Cover src={project.coverUrl} title={project.name} wide /> : null}
            <Typography variant="h5" component="h2" gutterBottom>
              {project.name}
            </Typography>
            <Typography gutterBottom>{project.summary}</Typography>
            {project.description ? (
              <Typography color="text.secondary" sx={{ whiteSpace: 'pre-wrap', mb: 1.5 }}>
                {project.description}
              </Typography>
            ) : null}
            {project.tags.length > 0 ? (
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 1.5 }}>
                {project.tags.map((tag) => (
                  <Chip key={tag} size="small" label={tag} variant="outlined" />
                ))}
              </Stack>
            ) : null}
            <Stack direction="row" spacing={1}>
              {project.url ? (
                <Button href={project.url} target="_blank" rel="noreferrer" variant="contained" endIcon={<OpenInNewIcon />}>
                  访问
                </Button>
              ) : null}
              {project.repoUrl ? (
                <Button href={project.repoUrl} target="_blank" rel="noreferrer" variant="outlined" endIcon={<OpenInNewIcon />}>
                  仓库
                </Button>
              ) : null}
            </Stack>
          </CardContent>
        </Card>
      ))}
    </Stack>
  );
}
