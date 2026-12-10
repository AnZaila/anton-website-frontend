import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { Skill } from '../../api/types';
import { ConfirmDelete, ImageField } from '../../components/manage/Bits';
import { EntryList } from '../../components/manage/EntryList';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { Can } from '../../components/Can';
import { ErrorBlock } from '../../components/StateView';
import { useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';

const empty = { name: '', category: '', level: '3', sortOrder: '0', iconUrl: '', url: '' };

export function SkillsPanel() {
  const { t } = useI18n();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['skills'],
    queryFn: () => getJson<{ items: Skill[] }>('/skills'),
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);

  function payload() {
    return {
      name: form.name,
      category: form.category,
      level: Number(form.level),
      iconUrl: form.iconUrl,
      url: form.url,
      sortOrder: Number(form.sortOrder) || 0,
    };
  }

  const save = useMutation({
    mutationFn: async () => {
      if (editing) return api.put(`/skills/${editing}`, payload());
      return api.post('/skills', payload());
    },
    onSuccess: async () => {
      setError(null);
      showNotice(editing ? t.saved : t.created);
      setEditing(null);
      setForm(empty);
      await client.invalidateQueries({ queryKey: ['skills'] });
      await client.invalidateQueries({ queryKey: ['home'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => api.delete(`/skills/${id}`),
    onSuccess: async () => {
      showNotice(t.deleted);
      setRemoveId(null);
      if (editing === removeId) {
        setEditing(null);
        setForm(empty);
      }
      await client.invalidateQueries({ queryKey: ['skills'] });
      await client.invalidateQueries({ queryKey: ['home'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  if (query.isPending) return <ManageEditorSkeleton />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;

  return (
    <div className="grid items-start gap-8 md:grid-cols-[16rem_minmax(0,1fr)]">
      <EntryList
        createLabel={t.newSkill}
        permission="skills:write"
        activeId={editing}
        items={query.data.items.map((skill) => ({ id: skill.id, label: skill.name }))}
        onCreate={() => {
          setEditing(null);
          setForm(empty);
        }}
        onSelect={(id) => {
          const skill = query.data.items.find((item) => item.id === id);
          if (!skill) return;
          setEditing(skill.id);
          setForm({
            name: skill.name,
            category: skill.category,
            level: String(skill.level),
            iconUrl: skill.iconUrl,
            url: skill.url,
            sortOrder: String(skill.sortOrder),
          });
        }}
      />
      <form
        className="grid max-w-xl gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <TextField label={t.name} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <TextField
          label={t.category}
          value={form.category}
          onChange={(event) => setForm({ ...form, category: event.target.value })}
        />
        <TextField
          select
          label={t.level}
          value={form.level}
          onChange={(event) => setForm({ ...form, level: event.target.value })}
        >
          {[1, 2, 3, 4, 5].map((level) => (
            <MenuItem key={level} value={String(level)}>
              {t.levels[level]}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label={t.sort}
          type="number"
          value={form.sortOrder}
          onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
        />
        <TextField
          label={t.link}
          value={form.url}
          onChange={(event) => setForm({ ...form, url: event.target.value })}
        />
        <ImageField label={t.icon} ratio="1:1" url={form.iconUrl} onChange={(iconUrl) => setForm({ ...form, iconUrl })} />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Can permission="skills:write">
          <div className="row-actions">
            <Button type="submit" variant="contained" disabled={save.isPending}>
              {t.save}
            </Button>
            {editing ? (
              <Button color="error" onClick={() => setRemoveId(editing)}>
                {t.delete}
              </Button>
            ) : null}
          </div>
        </Can>
      </form>
      <ConfirmDelete
        open={removeId !== null}
        pending={remove.isPending}
        onClose={() => setRemoveId(null)}
        onConfirm={() => {
          if (removeId) remove.mutate(removeId);
        }}
      />
    </div>
  );
}
