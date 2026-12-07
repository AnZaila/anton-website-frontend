import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Area } from 'react-easy-crop';

import { api, errorText, getJson, mediaSrc, uploadImage } from '../../api/client';
import type { Place } from '../../api/types';
import { ImageCropDialog } from '../../components/ImageCropDialog';
import { PlaceMap } from '../../components/PlaceMap';
import { ConfirmDelete, SavedNote } from '../../components/manage/Bits';
import { EntryList } from '../../components/manage/EntryList';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { ErrorBlock } from '../../components/StateView';
import { useI18n } from '../../i18n';
import { cropImage } from '../../utils/cropImage';

const empty = {
  name: '',
  note: '',
  latitude: null as number | null,
  longitude: null as number | null,
  visitedAt: '',
  images: [] as string[],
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
        createLabel={t.newPlace}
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
        <PlaceImages urls={form.images} onChange={(images) => setForm((current) => ({ ...current, images }))} />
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

function PlaceImages({ urls, onChange }: { urls: string[]; onChange: (urls: string[]) => void }) {
  const { t } = useI18n();
  const [queue, setQueue] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = queue[0] ?? null;

  function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const room = 12 - urls.length - queue.length;
    if (room <= 0) {
      setError(t.imageLimit);
      return;
    }
    const picked = [...files];
    if (picked.length > room) setError(t.imageLimit);
    else setError(null);
    setQueue((list) => [...list, ...picked.slice(0, room).map((file) => URL.createObjectURL(file))]);
  }

  function dropCurrent() {
    setQueue((list) => {
      const [first, ...rest] = list;
      if (first) URL.revokeObjectURL(first);
      return rest;
    });
  }

  async function confirmCrop(area: Area) {
    if (!current) return;
    const src = current;
    setQueue((list) => list.slice(1));
    setBusy(true);
    setError(null);
    try {
      const blob = await cropImage(src, area);
      const url = await uploadImage(new File([blob], 'image.png', { type: 'image/png' }));
      onChange([...urls, url]);
    } catch (err) {
      setError(errorText(err));
    } finally {
      URL.revokeObjectURL(src);
      setBusy(false);
    }
  }

  return (
    <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
      <Typography variant="body2" color="text.secondary">
        {t.images}
      </Typography>
      {urls.length > 0 ? (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {urls.map((url) => (
            <Box key={url} sx={{ position: 'relative', width: 148 }}>
              <Box
                component="img"
                src={mediaSrc(url)}
                alt=""
                sx={{ display: 'block', width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 1 }}
              />
              <IconButton
                aria-label={t.removeImage}
                size="small"
                onClick={() => onChange(urls.filter((item) => item !== url))}
                sx={{ position: 'absolute', top: 4, right: 4, bgcolor: 'background.paper' }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
          ))}
        </Box>
      ) : (
        <Typography color="text.secondary">{t.noImages}</Typography>
      )}
      <Button component="label" variant="outlined" disabled={busy || urls.length + queue.length >= 12}>
        {busy ? t.uploading : queue.length > 0 ? t.cropsLeft(queue.length) : t.uploadImage}
        <input
          hidden
          multiple
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = '';
          }}
        />
      </Button>
      {error ? (
        <Typography color="error" role="alert">
          {error}
        </Typography>
      ) : null}
      <ImageCropDialog src={current} ratio="4:3" onClose={dropCurrent} onConfirm={(area) => void confirmCrop(area)} />
    </Stack>
  );
}
