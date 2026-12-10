import { useEffect, useState } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { Anime, Game, Page } from '../../api/types';
import { SearchField } from '../../components/SearchField';
import { ConfirmDelete, ImageField } from '../../components/manage/Bits';
import { RecordList } from '../../components/manage/RecordList';
import { ImageQueue } from '../../components/manage/ImageQueue';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { Can } from '../../components/Can';
import { ErrorBlock } from '../../components/StateView';
import { statusText, useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';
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
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setPage(1);
    setQ('');
    setStatus('');
    setOpen(false);
  }, [kind]);
  const query = useQuery({
    queryKey: [kind, 'manage', status, q, page],
    queryFn: () => {
      const search = new URLSearchParams({ page: String(page), pageSize: '10' });
      if (status) search.set('status', status);
      if (q) search.set('q', q);
      return getJson<Page<Game | Anime>>(`${meta.path}?${search}`);
    },
    placeholderData: keepPreviousData,
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({ ...empty, status: meta.initial });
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
      showNotice(editing ? t.saved : t.created);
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
      showNotice(t.deleted);
      const lastOnPage = (query.data?.items.length ?? 0) <= 1;
      setConfirming(false);
      setOpen(false);
      setEditing(null);
      setForm({ ...empty, status: meta.initial });
      if (lastOnPage && page > 1) setPage(page - 1);
      await client.invalidateQueries({ queryKey: [kind] });
      await client.invalidateQueries({ queryKey: ['home'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  if (query.isPending) return <ManageEditorSkeleton />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;

  if (!open) {
    return (
      <RecordList
        createLabel={meta.create}
        permission={kind === 'game' ? 'games:write' : 'anime:write'}
        empty={q || status ? t.noMatches : t.emptyList}
        search={<SearchField label={t.search} value={q} onChange={(value) => { setQ(value); setPage(1); }} />}
        filters={
          <Tabs
            value={status}
            aria-label={t.filterStatus}
            variant="scrollable"
            scrollButtons="auto"
            onChange={(_event, value: string) => {
              setStatus(value);
              setPage(1);
            }}
          >
            <Tab value="" label={t.all} />
            {Object.entries(meta.statuses).map(([value, label]) => (
              <Tab key={value} value={value} label={label} />
            ))}
          </Tabs>
        }
        page={query.data.page}
        pageSize={query.data.pageSize}
        total={query.data.total}
        onPage={setPage}
        items={query.data.items.map((item) => ({
          id: item.id,
          label: item.title,
          hint: statusText(meta.statuses, item.status),
          image: item.coverUrl,
          ratio: '3 / 4',
        }))}
        onCreate={() => {
          setEditing(null);
          setForm({ ...empty, status: meta.initial });
          setOpen(true);
        }}
        onOpen={(id) => {
          const item = query.data.items.find((entry) => entry.id === id);
          if (!item) return;
          fill(item);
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
        {kind === 'game' ? (
          <ImageQueue
            label={t.screenshots}
            ratio="16:9"
            urls={form.images}
            onChange={(images) => setForm({ ...form, images })}
          />
        ) : null}
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Can permission={kind === 'game' ? 'games:write' : 'anime:write'}>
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
