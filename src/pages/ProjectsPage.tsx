import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';

import { getJson } from '../api/client';
import type { Page, Project } from '../api/types';
import { Cover } from '../components/Cover';
import { PageHeader } from '../components/PageHeader';
import { Pager } from '../components/Pager';
import { SearchField } from '../components/SearchField';
import { ProjectGridSkeleton } from '../components/Skeletons';
import { EmptyBlock, ErrorBlock } from '../components/StateView';
import { useI18n } from '../i18n';
import { useTitle } from '../utils/format';
import { lineClamp } from '../utils/lineClamp';
import { pageOf, withFilters, withPage } from '../utils/paging';

const pageSize = 12;

export function ProjectsPage() {
  const { t, path } = useI18n();
  useTitle(t.projects);
  const [params, setParams] = useSearchParams();
  const tag = params.get('tag') ?? '';
  const q = params.get('q') ?? '';
  const page = pageOf(params);
  const query = useQuery({
    queryKey: ['projects', 'public', tag, q, page],
    queryFn: () => {
      const search = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
      if (tag) search.set('tag', tag);
      if (q) search.set('q', q);
      return getJson<Page<Project> & { tags: string[] }>(`/projects?${search}`);
    },
  });
  const items = query.data?.items ?? [];
  const tags = query.data?.tags ?? [];

  return (
    <Stack spacing={2}>
      <PageHeader title={t.projects} />
      {tags.length > 0 ? (
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Chip
            label={t.all}
            color={tag === '' ? 'primary' : 'default'}
            variant={tag === '' ? 'filled' : 'outlined'}
            onClick={() => setParams(withFilters(params, { tag: '' }))}
          />
          {tags.map((item) => (
            <Chip
              key={item}
              label={item}
              color={tag === item ? 'primary' : 'default'}
              variant={tag === item ? 'filled' : 'outlined'}
              onClick={() => setParams(withFilters(params, { tag: item }))}
            />
          ))}
        </Stack>
      ) : null}
      <SearchField label={t.search} value={q} onChange={(value) => setParams(withFilters(params, { q: value }))} />
      {query.isPending ? <ProjectGridSkeleton /> : null}
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      {query.data && items.length === 0 ? <EmptyBlock>{q || tag ? t.noMatches : t.noProjects}</EmptyBlock> : null}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        {items.map((project) => {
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
                <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="h6" sx={{ ...lineClamp(2), fontWeight: 600 }}>
                    {project.name}
                  </Typography>
                  {project.tags.length > 0 ? (
                    <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                      {project.tags.map((item) => (
                        <Chip key={item} size="small" variant="outlined" label={item} />
                      ))}
                    </Stack>
                  ) : null}
                  <Typography sx={lineClamp(3)}>{project.summary}</Typography>
                </Stack>
              </Stack>
            </CardContent>
          );
          return (
            <Card key={project.id} variant="outlined" sx={{ height: '100%' }}>
              <CardActionArea
                component={Link}
                to={path(`/projects/${project.id}`)}
                sx={{ height: '100%', alignItems: 'stretch' }}
              >
                {body}
              </CardActionArea>
            </Card>
          );
        })}
      </Box>
      {query.data ? (
        <Pager
          page={query.data.page}
          pageSize={query.data.pageSize}
          total={query.data.total}
          onChange={(next) => setParams(withPage(params, next))}
        />
      ) : null}
    </Stack>
  );
}
