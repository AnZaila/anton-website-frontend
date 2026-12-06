import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { Project } from '../../api/types';
import { ConfirmDelete, ImageField, SavedNote } from '../../components/manage/Bits';
import { EntryList } from '../../components/manage/EntryList';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { ErrorBlock } from '../../components/StateView';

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
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['projects'],
    queryFn: () => getJson<{ items: Project[] }>('/projects'),
  });
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState(empty);
  const [saved, setSaved] = useState(false);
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
      setSaved(true);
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
      setConfirming(false);
      setEditing(null);
      setForm(empty);
      await client.invalidateQueries({ queryKey: ['projects'] });
      await client.invalidateQueries({ queryKey: ['home'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  if (query.isPending) return <ManageEditorSkeleton />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;

  return (
    <div className="grid items-start gap-8 md:grid-cols-[16rem_minmax(0,1fr)]">
      <EntryList
        createLabel="新项目"
        activeId={editing}
        items={query.data.items.map((project) => ({ id: project.id, label: project.name }))}
        onCreate={() => {
          setEditing(null);
          setForm(empty);
        }}
        onSelect={(id) => {
          const project = query.data.items.find((item) => item.id === id);
          if (!project) return;
          setEditing(project.id);
          setForm(toForm(project));
        }}
      />
      <form
        className="grid max-w-2xl gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <TextField label="名称" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <TextField label="简介" value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} />
        <TextField
          label="描述"
          value={form.description}
          multiline
          minRows={4}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
        />
        <TextField label="访问链接" value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })} />
        <TextField label="仓库链接" value={form.repoUrl} onChange={(event) => setForm({ ...form, repoUrl: event.target.value })} />
        <TextField
          label="标签，用逗号分开"
          value={form.tags}
          onChange={(event) => setForm({ ...form, tags: event.target.value })}
        />
        <TextField
          label="排序"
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
          label="放在主页"
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <div className="row-actions">
          <Button type="submit" variant="contained" disabled={save.isPending}>
            保存
          </Button>
          {editing ? (
            <Button color="error" onClick={() => setConfirming(true)}>
              删除
            </Button>
          ) : null}
        </div>
      </form>
      <SavedNote open={saved} onClose={() => setSaved(false)} />
      <ConfirmDelete
        open={confirming}
        pending={remove.isPending}
        onClose={() => setConfirming(false)}
        onConfirm={() => remove.mutate()}
      />
    </div>
  );
}
