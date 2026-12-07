import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { Anime, Game } from '../../api/types';
import { ConfirmDelete, ImageField, SavedNote } from '../../components/manage/Bits';
import { EntryList } from '../../components/manage/EntryList';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { ErrorBlock } from '../../components/StateView';
import { animeStatuses, formatScore, gameStatuses } from '../../utils/format';

type Kind = 'game' | 'anime';

const empty = {
  title: '',
  coverUrl: '',
  url: '',
  description: '',
  status: '',
  extra: '',
  rating: '',
  sortOrder: '0',
};

export function ShelfPanel({ kind }: { kind: Kind }) {
  const meta =
    kind === 'game'
      ? { path: '/games', noun: '游戏', extra: '平台', statuses: gameStatuses, initial: 'playing' }
      : { path: '/anime', noun: '番剧', extra: '集数', statuses: animeStatuses, initial: 'watching' };
  const client = useQueryClient();
  const query = useQuery({
    queryKey: [kind],
    queryFn: () => getJson<{ items: Array<Game | Anime> }>(meta.path),
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({ ...empty, status: meta.initial });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  function fill(item: Game | Anime) {
    setEditing(item.id);
    setForm({
      title: item.title,
      coverUrl: item.coverUrl,
      url: item.url,
      description: item.description,
      status: item.status,
      extra: 'platform' in item ? item.platform : item.episodes ? String(item.episodes) : '',
      rating: item.rating == null ? '' : formatScore(item.rating),
      sortOrder: String(item.sortOrder),
    });
  }

  function body() {
    const shared = {
      title: form.title,
      coverUrl: form.coverUrl,
      url: form.url,
      description: form.description,
      status: form.status,
      rating: form.rating.trim() === '' ? null : Number(form.rating),
      sortOrder: Number(form.sortOrder) || 0,
    };
    if (kind === 'game') return { ...shared, platform: form.extra };
    return {
      ...shared,
      episodes: form.extra.trim() === '' ? null : Number(form.extra),
    };
  }

  const save = useMutation({
    mutationFn: async () => {
      if (editing) return (await api.put(`${meta.path}/${editing}`, body())).data as Game | Anime;
      return (await api.post(meta.path, body())).data as Game | Anime;
    },
    onSuccess: async (item) => {
      setError(null);
      setSaved(true);
      setEditing(item.id);
      await client.invalidateQueries({ queryKey: [kind] });
      await client.invalidateQueries({ queryKey: ['home'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  const remove = useMutation({
    mutationFn: async () => {
      if (editing) await api.delete(`${meta.path}/${editing}`);
    },
    onSuccess: async () => {
      setConfirming(false);
      setEditing(null);
      setForm({ ...empty, status: meta.initial });
      await client.invalidateQueries({ queryKey: [kind] });
      await client.invalidateQueries({ queryKey: ['home'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  if (query.isPending) return <ManageEditorSkeleton />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;

  return (
    <div className="grid items-start gap-8 md:grid-cols-[16rem_minmax(0,1fr)]">
      <EntryList
        createLabel={`新${meta.noun}`}
        activeId={editing}
        items={query.data.items.map((item) => ({ id: item.id, label: item.title }))}
        onCreate={() => {
          setEditing(null);
          setForm({ ...empty, status: meta.initial });
        }}
        onSelect={(id) => {
          const item = query.data.items.find((entry) => entry.id === id);
          if (item) fill(item);
        }}
      />
      <form
        className="grid max-w-2xl gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <TextField label="名称" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
        <TextField
          select
          label="状态"
          value={form.status}
          onChange={(event) => setForm({ ...form, status: event.target.value })}
        >
          {meta.statuses.map((status) => (
            <MenuItem key={status.value} value={status.value}>
              {status.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label={meta.extra}
          value={form.extra}
          onChange={(event) => setForm({ ...form, extra: event.target.value })}
        />
        <TextField
          label="链接"
          value={form.url}
          onChange={(event) => setForm({ ...form, url: event.target.value })}
        />
        <TextField
          label="评分，1 到 10，最多两位小数，可以留空"
          type="number"
          value={form.rating}
          slotProps={{ htmlInput: { min: 1, max: 10, step: 0.01 } }}
          onChange={(event) => setForm({ ...form, rating: event.target.value })}
        />
        <TextField
          label="排序"
          type="number"
          value={form.sortOrder}
          onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
        />
        <TextField
          label="描述"
          value={form.description}
          multiline
          minRows={4}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
        />
        <ImageField ratio="3:4" url={form.coverUrl} onChange={(coverUrl) => setForm({ ...form, coverUrl })} />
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
