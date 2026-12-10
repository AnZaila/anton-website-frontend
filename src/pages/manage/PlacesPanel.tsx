import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { Place } from '../../api/types';
import { PlaceMap } from '../../components/PlaceMap';
import { ConfirmDelete } from '../../components/manage/Bits';
import { EntryList } from '../../components/manage/EntryList';
import { ImageQueue } from '../../components/manage/ImageQueue';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { Can } from '../../components/Can';
import { ErrorBlock } from '../../components/StateView';
import { useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';
import { dayOf } from '../../utils/format';

const empty = {
  name: '',
  note: '',
  latitude: null as number | null,
  longitude: null as number | null,
  visitedAt: '',
  images: [] as string[],
  sortOrder: '0',
};

function fromPlace(place: Place) {
  return {
    name: place.name,
    note: place.note,
    latitude: place.latitude,
    longitude: place.longitude,
    visitedAt: dayOf(place.visitedAt),
    images: place.images,
    sortOrder: String(place.sortOrder),
  };
}

export function PlacesPanel() {
  const { t } = useI18n();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['places'],
    queryFn: () => getJson<{ items: Place[] }>('/places'),
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  function body() {
    return {
      name: form.name,
      note: form.note,
      latitude: form.latitude,
      longitude: form.longitude,
      visitedAt: form.visitedAt || null,
      images: form.images,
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
      showNotice(editing ? t.saved : t.created);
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
      showNotice(t.deleted);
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
        createLabel={t.newPlace}
        permission="places:write"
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
            setError(t.pickPlace);
            return;
          }
          save.mutate();
        }}
      >
        <TextField label={t.placeName} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <TextField
          label={t.visitedOn}
          type="date"
          value={form.visitedAt}
          slotProps={{ inputLabel: { shrink: true } }}
          onChange={(event) => setForm({ ...form, visitedAt: event.target.value })}
        />
        <TextField
          label={t.note}
          value={form.note}
          multiline
          minRows={2}
          onChange={(event) => setForm({ ...form, note: event.target.value })}
        />
        <TextField
          label={t.sort}
          type="number"
          value={form.sortOrder}
          onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
        />
        <ImageQueue
          label={t.images}
          ratio="4:3"
          width={148}
          urls={form.images}
          onChange={(images) => setForm((current) => ({ ...current, images }))}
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
              image: place.images[0],
            }))}
          onPick={(latitude, longitude) => setForm((current) => ({ ...current, latitude, longitude }))}
        />
        <Typography variant="body2" color="text.secondary">
          {form.latitude == null || form.longitude == null
            ? t.pickPlace
            : t.markedAt(form.latitude.toFixed(6), form.longitude.toFixed(6))}
        </Typography>
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Can permission="places:write">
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
