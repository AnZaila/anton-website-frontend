import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { Place } from '../../api/types';
import { PlaceMap } from '../../components/PlaceMap';
import { ConfirmDelete, SavedNote } from '../../components/manage/Bits';
import { EntryList } from '../../components/manage/EntryList';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { ErrorBlock } from '../../components/StateView';

const empty = {
  name: '',
  note: '',
  latitude: null as number | null,
  longitude: null as number | null,
  visitedAt: '',
  sortOrder: '0',
};

function dayOf(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${date.getUTCFullYear()}-${month}-${day}`;
}

function fromPlace(place: Place) {
  return {
    name: place.name,
    note: place.note,
    latitude: place.latitude,
    longitude: place.longitude,
    visitedAt: dayOf(place.visitedAt),
    sortOrder: String(place.sortOrder),
  };
}

export function PlacesPanel() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['places'],
    queryFn: () => getJson<{ items: Place[] }>('/places'),
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  function body() {
    return {
      name: form.name,
      note: form.note,
      latitude: form.latitude,
      longitude: form.longitude,
      visitedAt: form.visitedAt || null,
      sortOrder: Number(form.sortOrder) || 0,
    };
  }

  const save = useMutation({
    mutationFn: async () => {
      if (editing) return (await api.put<Place>(`/places/${editing}`, body())).data;
      return (await api.post<Place>('/places', body())).data;
    },
    onSuccess: async (place) => {
      setError(null);
      setSaved(true);
      setEditing(place.id);
      setForm(fromPlace(place));
      await client.invalidateQueries({ queryKey: ['places'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  const remove = useMutation({
    mutationFn: async () => {
      if (editing) await api.delete(`/places/${editing}`);
    },
    onSuccess: async () => {
      setConfirming(false);
      setEditing(null);
      setForm(empty);
      await client.invalidateQueries({ queryKey: ['places'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  if (query.isPending) return <ManageEditorSkeleton />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;

  return (
    <div className="grid items-start gap-8 md:grid-cols-[16rem_minmax(0,1fr)]">
      <EntryList
        createLabel="新地方"
        activeId={editing}
        items={query.data.items.map((place) => ({ id: place.id, label: place.name }))}
        onCreate={() => {
          setEditing(null);
          setForm(empty);
        }}
        onSelect={(id) => {
          const place = query.data.items.find((item) => item.id === id);
          if (!place) return;
          setEditing(place.id);
          setForm(fromPlace(place));
        }}
      />
      <form
        className="grid max-w-3xl gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (form.latitude == null || form.longitude == null) {
            setError('在地图上点一个位置');
            return;
          }
          save.mutate();
        }}
      >
        <TextField label="地名" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <TextField
          label="去过的日期"
          type="date"
          value={form.visitedAt}
          slotProps={{ inputLabel: { shrink: true } }}
          onChange={(event) => setForm({ ...form, visitedAt: event.target.value })}
        />
        <TextField
          label="备注"
          value={form.note}
          multiline
          minRows={2}
          onChange={(event) => setForm({ ...form, note: event.target.value })}
        />
        <TextField
          label="排序"
          type="number"
          value={form.sortOrder}
          onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
        />
        <PlaceMap
          key={editing ?? 'new'}
          pick
          height="420px"
          latitude={form.latitude}
          longitude={form.longitude}
          markers={query.data.items
            .filter((place) => place.id !== editing)
            .map((place) => ({
              id: place.id,
              latitude: place.latitude,
              longitude: place.longitude,
              label: place.name,
            }))}
          onPick={(latitude, longitude) => setForm((current) => ({ ...current, latitude, longitude }))}
        />
        <Typography variant="body2" color="text.secondary">
          {form.latitude == null || form.longitude == null
            ? '在地图上点一个位置'
            : `已标记 ${form.latitude.toFixed(6)}, ${form.longitude.toFixed(6)}`}
        </Typography>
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
