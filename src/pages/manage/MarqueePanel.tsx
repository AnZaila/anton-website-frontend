import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { MarqueeItem } from '../../api/types';
import { ConfirmDelete, ImageField } from '../../components/manage/Bits';
import { EntryList } from '../../components/manage/EntryList';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { Can } from '../../components/Can';
import { ErrorBlock } from '../../components/StateView';
import { useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';

const empty = { name: '', imageUrl: '', url: '', sortOrder: '0' };

export function MarqueePanel() {
  const { t } = useI18n();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['marquee'],
    queryFn: () => getJson<{ items: MarqueeItem[] }>('/marquee'),
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  function payload() {
    return {
      name: form.name,
      imageUrl: form.imageUrl,
      url: form.url,
      sortOrder: Number(form.sortOrder) || 0,
    };
  }

  const save = useMutation({
    mutationFn: async () => {
      if (editing) return (await api.put(`/marquee/${editing}`, payload())).data as MarqueeItem;
      return (await api.post('/marquee', payload())).data as MarqueeItem;
    },
    onSuccess: async (item) => {
      setError(null);
      showNotice(editing ? t.saved : t.created);
      setEditing(item.id);
      await client.invalidateQueries({ queryKey: ['marquee'] });
      await client.invalidateQueries({ queryKey: ['home'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  const remove = useMutation({
    mutationFn: async () => {
      if (editing) await api.delete(`/marquee/${editing}`);
    },
    onSuccess: async () => {
      showNotice(t.deleted);
      setConfirming(false);
      setEditing(null);
      setForm(empty);
      await client.invalidateQueries({ queryKey: ['marquee'] });
      await client.invalidateQueries({ queryKey: ['home'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  if (query.isPending) return <ManageEditorSkeleton />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;

  return (
    <div className="grid items-start gap-8 md:grid-cols-[16rem_minmax(0,1fr)]">
      <EntryList
        createLabel={t.newMarquee}
        permission="marquee:write"
        activeId={editing}
        items={query.data.items.map((item) => ({ id: item.id, label: item.name }))}
        onCreate={() => {
          setEditing(null);
          setForm(empty);
        }}
        onSelect={(id) => {
          const item = query.data.items.find((entry) => entry.id === id);
          if (!item) return;
          setEditing(item.id);
          setForm({
            name: item.name,
            imageUrl: item.imageUrl,
            url: item.url,
            sortOrder: String(item.sortOrder),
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
        <TextField label={t.link} value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })} />
        <TextField
          label={t.sort}
          type="number"
          value={form.sortOrder}
          onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
        />
        <ImageField ratio="16:9" label={t.image} url={form.imageUrl} onChange={(imageUrl) => setForm({ ...form, imageUrl })} />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Can permission="marquee:write">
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
    </div>
  );
}
