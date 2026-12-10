import { useState } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { Page, Project } from '../../api/types';
import { SearchField } from '../../components/SearchField';
import { ConfirmDelete, ImageField } from '../../components/manage/Bits';
import { RecordList } from '../../components/manage/RecordList';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { Can } from '../../components/Can';
import { ErrorBlock } from '../../components/StateView';
import { useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';

const empty = {
  name: '',
  summary: '',
  description: '',
  url: '',
  repoUrl: '',
  tags: '',
  coverUrl: '',
  featured: false,
  sortOrder: '0',
};

function toForm(project: Project) {
  return {
    name: project.name,
    summary: project.summary,
    description: project.description,
    url: project.url,
    repoUrl: project.repoUrl,
    tags: project.tags.join(', '),
    coverUrl: project.coverUrl,
    featured: project.featured,
    sortOrder: String(project.sortOrder),
  };
}

export function ProjectsPanel() {
  const { t } = useI18n();
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const [open, setOpen] = useState(false);
  const query = useQuery({
    queryKey: ['projects', 'manage', tag, q, page],
    queryFn: () => {
      const search = new URLSearchParams({ page: String(page), pageSize: '10' });
      if (tag) search.set('tag', tag);
      if (q) search.set('q', q);
      return getJson<Page<Project> & { tags: string[] }>(`/projects?${search}`);
    },
    placeholderData: keepPreviousData,
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  function body() {
    return {
      name: form.name,
      summary: form.summary,
      description: form.description,
      url: form.url,
      repoUrl: form.repoUrl,
      tags: form.tags.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean),
      coverUrl: form.coverUrl,
      featured: form.featured,
      sortOrder: Number(form.sortOrder) || 0,
    };
  }

  const save = useMutation({
    mutationFn: async () => {
      if (editing) return (await api.put<Project>(`/projects/${editing}`, body())).data;
      return (await api.post<Project>('/projects', body())).data;
    },
    onSuccess: async (project) => {
      setError(null);
      showNotice(editing ? t.saved : t.created);
      setEditing(project.id);
      await client.invalidateQueries({ queryKey: ['projects'] });
      await client.invalidateQueries({ queryKey: ['home'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  const remove = useMutation({
    mutationFn: async () => {
      if (editing) await api.delete(`/projects/${editing}`);
    },
    onSuccess: async () => {
      showNotice(t.deleted);
      const lastOnPage = (query.data?.items.length ?? 0) <= 1;
      setConfirming(false);
      setOpen(false);
      setEditing(null);
      setForm(empty);
      if (lastOnPage && page > 1) setPage(page - 1);
      await client.invalidateQueries({ queryKey: ['projects'] });
      await client.invalidateQueries({ queryKey: ['home'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  if (query.isPending) return <ManageEditorSkeleton />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;

  if (!open) {
    return (
      <RecordList
        createLabel={t.newProject}
        permission="projects:write"
        empty={q || tag ? t.noMatches : t.emptyList}
        search={<SearchField label={t.search} value={q} onChange={(value) => { setQ(value); setPage(1); }} />}
        filters={
          query.data.tags.length > 0 ? (
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <Chip label={t.all} color={tag === '' ? 'primary' : 'default'} variant={tag === '' ? 'filled' : 'outlined'} onClick={() => { setTag(''); setPage(1); }} />
              {query.data.tags.map((item) => (
                <Chip
                  key={item}
                  label={item}
                  color={tag === item ? 'primary' : 'default'}
                  variant={tag === item ? 'filled' : 'outlined'}
                  onClick={() => { setTag(item); setPage(1); }}
                />
              ))}
            </Stack>
          ) : null
        }
        page={query.data.page}
        pageSize={query.data.pageSize}
        total={query.data.total}
        onPage={setPage}
        items={query.data.items.map((project) => ({
          id: project.id,
          label: project.name,
          hint: project.summary,
          image: project.coverUrl,
          ratio: '4 / 3',
        }))}
        onCreate={() => {
          setEditing(null);
          setForm(empty);
          setOpen(true);
        }}
        onOpen={(id) => {
          const project = query.data.items.find((item) => item.id === id);
          if (!project) return;
          setEditing(project.id);
          setForm(toForm(project));
          setOpen(true);
        }}
      />
    );
  }

  return (
    <Stack spacing={2}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => setOpen(false)} sx={{ alignSelf: 'flex-start' }}>
        {t.backToList}
      </Button>
      <form
        className="grid max-w-2xl gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <TextField label={t.name} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <TextField label={t.projectSummary} value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} />
        <TextField
          label={t.fieldDescription}
          value={form.description}
          multiline
          minRows={4}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
        />
        <TextField label={t.visitUrl} value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })} />
        <TextField label={t.repoUrl} value={form.repoUrl} onChange={(event) => setForm({ ...form, repoUrl: event.target.value })} />
        <TextField
          label={t.tagsHint}
          value={form.tags}
          onChange={(event) => setForm({ ...form, tags: event.target.value })}
        />
        <TextField
          label={t.sort}
          type="number"
          value={form.sortOrder}
          onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
        />
        <ImageField url={form.coverUrl} onChange={(coverUrl) => setForm({ ...form, coverUrl })} />
        <FormControlLabel
          control={
            <Switch
              checked={form.featured}
              onChange={(_event, featured) => setForm({ ...form, featured })}
            />
          }
          label={t.featured}
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Can permission="projects:write">
          <div className="row-actions">
            <Button type="submit" variant="contained" disabled={save.isPending}>
              {t.save}
            </Button>
            {editing ? (
              <Button color="error" onClick={() => setConfirming(true)}>
                {t.delete}
              </Button>
            ) : null}
          </div>
        </Can>
      </form>
      <ConfirmDelete
        open={confirming}
        pending={remove.isPending}
        onClose={() => setConfirming(false)}
        onConfirm={() => remove.mutate()}
      />
    </Stack>
  );
}
