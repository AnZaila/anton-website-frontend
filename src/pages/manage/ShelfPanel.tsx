import { useState } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Area } from 'react-easy-crop';

import { api, errorText, getJson, mediaSrc, uploadImage } from '../../api/client';
import type { Anime, Game } from '../../api/types';
import { ImageCropDialog } from '../../components/ImageCropDialog';
import { ConfirmDelete, ImageField, SavedNote } from '../../components/manage/Bits';
import { EntryList } from '../../components/manage/EntryList';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { ErrorBlock } from '../../components/StateView';
import { useI18n } from '../../i18n';
import { cropImage } from '../../utils/cropImage';
import { dayOf, formatScore } from '../../utils/format';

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
  price: '',
  releasedAt: '',
  playedAt: '',
  developer: '',
  publisher: '',
  tags: '',
  images: [] as string[],
};

export function ShelfPanel({ kind }: { kind: Kind }) {
  const { t } = useI18n();
  const meta =
    kind === 'game'
      ? { path: '/games', create: t.newGame, extra: t.platformField, statuses: t.gameStatus, initial: 'playing' }
      : { path: '/anime', create: t.newAnime, extra: t.episodesField, statuses: t.animeStatus, initial: 'watching' };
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
    const game = 'images' in item ? item : null;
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
      price: game?.price ?? '',
      releasedAt: dayOf(item.releasedAt),
      playedAt: game ? dayOf(game.playedAt) : '',
      developer: game?.developer ?? '',
      publisher: game?.publisher ?? '',
      tags: item.tags.join(', '),
      images: game?.images ?? [],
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
    if (kind === 'game') {
      return {
        ...shared,
        platform: form.extra,
        price: form.price,
        releasedAt: form.releasedAt || null,
        playedAt: form.playedAt || null,
        developer: form.developer,
        publisher: form.publisher,
        tags: form.tags.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean),
        images: form.images,
      };
    }
    return {
      ...shared,
      episodes: form.extra.trim() === '' ? null : Number(form.extra),
      releasedAt: form.releasedAt || null,
      tags: form.tags.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean),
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
        createLabel={meta.create}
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
        <TextField label={t.name} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
        <TextField
          select
          label={t.status}
          value={form.status}
          onChange={(event) => setForm({ ...form, status: event.target.value })}
        >
          {Object.entries(meta.statuses).map(([value, label]) => (
            <MenuItem key={value} value={value}>
              {label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label={meta.extra}
          value={form.extra}
          onChange={(event) => setForm({ ...form, extra: event.target.value })}
        />
        <TextField
          label={t.link}
          value={form.url}
          onChange={(event) => setForm({ ...form, url: event.target.value })}
        />
        <TextField
          label={t.ratingHint}
          type="number"
          value={form.rating}
          slotProps={{ htmlInput: { min: 1, max: 10, step: 0.01 } }}
          onChange={(event) => setForm({ ...form, rating: event.target.value })}
        />
        <TextField
          label={t.sort}
          type="number"
          value={form.sortOrder}
          onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
        />
        <TextField
          label={t.releaseDate}
          type="date"
          value={form.releasedAt}
          slotProps={{ inputLabel: { shrink: true } }}
          onChange={(event) => setForm({ ...form, releasedAt: event.target.value })}
        />
        {kind === 'game' ? (
          <>
            <TextField label={t.price} value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} />
            <TextField
              label={t.playedOn}
              type="date"
              value={form.playedAt}
              slotProps={{ inputLabel: { shrink: true } }}
              onChange={(event) => setForm({ ...form, playedAt: event.target.value })}
            />
            <TextField label={t.developer} value={form.developer} onChange={(event) => setForm({ ...form, developer: event.target.value })} />
            <TextField label={t.publisher} value={form.publisher} onChange={(event) => setForm({ ...form, publisher: event.target.value })} />
          </>
        ) : null}
        <TextField
          label={t.tagsHint}
          value={form.tags}
          onChange={(event) => setForm({ ...form, tags: event.target.value })}
        />
        <TextField
          label={t.fieldDescription}
          value={form.description}
          multiline
          minRows={4}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
        />
        <ImageField ratio="3:4" url={form.coverUrl} onChange={(coverUrl) => setForm({ ...form, coverUrl })} />
        {kind === 'game' ? <Screenshots urls={form.images} onChange={(images) => setForm({ ...form, images })} /> : null}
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

function Screenshots({ urls, onChange }: { urls: string[]; onChange: (urls: string[]) => void }) {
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
        {t.screenshots}
      </Typography>
      {urls.length > 0 ? (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {urls.map((url) => (
            <Box key={url} sx={{ position: 'relative', width: 160 }}>
              <Box
                component="img"
                src={mediaSrc(url)}
                alt=""
                sx={{ display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 1 }}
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
      <ImageCropDialog src={current} ratio="16:9" onClose={dropCurrent} onConfirm={(area) => void confirmCrop(area)} />
    </Stack>
  );
}
