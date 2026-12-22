import NorthEastRoundedIcon from '@mui/icons-material/NorthEastRounded';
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
import { handleSpotlightMove } from '../utils/spotlight';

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
    <Stack spacing={2.5}>
      <PageHeader
        title={t.projects}
        count={query.data?.total}
        action={
          <SearchField label={t.search} value={q} onChange={(value) => setParams(withFilters(params, { q: value }))} />
        }
      />
      {tags.length > 0 ? (
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Chip
            size="small"
            label={t.all}
            color={tag === '' ? 'primary' : 'default'}
            variant={tag === '' ? 'filled' : 'outlined'}
            onClick={() => setParams(withFilters(params, { tag: '' }))}
          />
          {tags.map((item) => (
            <Chip
              key={item}
              size="small"
              label={item}
              color={tag === item ? 'primary' : 'default'}
              variant={tag === item ? 'filled' : 'outlined'}
              onClick={() => setParams(withFilters(params, { tag: item }))}
            />
          ))}
        </Stack>
      ) : null}
      {query.isPending ? <ProjectGridSkeleton /> : null}
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      {query.data && items.length === 0 ? <EmptyBlock>{q || tag ? t.noMatches : t.noProjects}</EmptyBlock> : null}
      <Box
        className="reveal-up"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gridAutoRows: '1fr',
          gap: 2,
        }}
      >
        {items.map((project) => {
          const body = (
            <CardContent sx={{ p: 2.25, flex: 1, width: '100%', display: 'flex' }}>
              <Stack
                direction={{ xs: 'column', md: 'row' }}
                spacing={2}
                sx={{ width: '100%', alignItems: { md: 'stretch' } }}
              >
                <Box sx={{ width: { xs: '100%', md: 168 }, flexShrink: 0, alignSelf: { md: 'center' } }}>
                  <Cover src={project.coverUrl} title={project.name} wide />
                </Box>
                <Stack spacing={0.85} sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <Typography variant="h6" sx={{ ...lineClamp(2), fontWeight: 600, fontSize: '1.05rem' }}>
                      {project.name}
                    </Typography>
                    <NorthEastRoundedIcon
                      className="hover-arrow"
                      sx={{ fontSize: 17, color: 'text.secondary', flexShrink: 0, mt: 0.25 }}
                    />
                  </Stack>
                  {project.summary ? (
                    <Typography variant="body2" color="text.secondary" sx={lineClamp(2)}>
                      {project.summary}
                    </Typography>
                  ) : null}
                  {project.tags.length > 0 ? (
                    <Stack
                      direction="row"
                      spacing={0.6}
                      useFlexGap
                      sx={{ flexWrap: 'wrap', alignItems: 'center', mt: 'auto !important', pt: 0.5 }}
                    >
                      {project.tags.slice(0, 3).map((item) => (
                        <Chip key={item} size="small" variant="outlined" label={item} sx={{ height: 22, fontSize: '0.72rem' }} />
                      ))}
                    </Stack>
                  ) : null}
                </Stack>
              </Stack>
            </CardContent>
          );
          return (
            <Card
              key={project.id}
              variant="outlined"
              className="interactive-card"
              onMouseMove={handleSpotlightMove}
              sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}
            >
              <CardActionArea
                component={Link}
                to={path(`/projects/${project.id}`)}
                sx={{
                  flex: 1,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  justifyContent: 'flex-start',
                }}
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
