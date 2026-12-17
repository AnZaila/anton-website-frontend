import { useState } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { Page, Post, PostKind } from '../../api/types';
import { RichTextEditor } from '../../components/RichTextEditor';
import { SearchField } from '../../components/SearchField';
import { ConfirmDelete, ImageField } from '../../components/manage/Bits';
import { RecordList } from '../../components/manage/RecordList';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { Can } from '../../components/Can';
import { ErrorBlock } from '../../components/StateView';
import { useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';

const empty = {
  title: '',
  slug: '',
  summary: '',
  content: '',
  coverUrl: '',
  category: '',
  kind: 'life' as PostKind | '',
  published: false,
};

type Draft = typeof empty;

function fromPost(post: Post): Draft {
  return {
    title: post.title,
    slug: post.slug,
    summary: post.summary,
    content: post.content ?? '',
    coverUrl: post.coverUrl,
    category: post.category ?? '',
    kind: post.kind === 'work' ? 'work' : post.kind === 'life' ? 'life' : '',
    published: post.published,
  };
}

export function PostsPanel() {
  const { t } = useI18n();
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const list = useQuery({
    queryKey: ['posts', 'manage', q, page],
    queryFn: () => {
      const search = new URLSearchParams({ all: '1', page: String(page), pageSize: '10' });
      if (q) search.set('q', q);
      return getJson<Page<Post>>(`/posts?${search}`);
    },
    placeholderData: keepPreviousData,
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [draftKey, setDraftKey] = useState<string | 'new' | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const detail = useQuery({
    queryKey: ['post-edit', editing],
    enabled: editing !== null,
    queryFn: () => getJson<Post>(`/posts/${editing}`),
  });
  const key = editing ?? 'new';
  const loaded = detail.data && detail.data.id === editing ? fromPost(detail.data) : empty;
  const form = draftKey === key && draft ? draft : loaded;
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const categories = useQuery({
    queryKey: ['post-categories', 'manage'],
    queryFn: () => getJson<string[]>('/posts/categories?all=1'),
  });

  function patch(next: Draft) {
    setDraftKey(key);
    setDraft(next);
  }

  async function refresh() {
    await client.invalidateQueries({ queryKey: ['posts'] });
    await client.invalidateQueries({ queryKey: ['home'] });
    await client.invalidateQueries({ queryKey: ['post'] });
  }

  const save = useMutation({
    mutationFn: async () => {
      if (editing) {
        const { data } = await api.put<Post>(`/posts/${editing}`, form);
        return data;
      }
      const { data } = await api.post<Post>('/posts', form);
      return data;
    },
    onSuccess: async (post) => {
      setError(null);
      showNotice(editing ? t.saved : t.created);
      setEditing(post.id);
      setDraftKey(post.id);
      setDraft(fromPost(post));
      await refresh();
    },
    onError: (err) => setError(errorText(err)),
  });

  const remove = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      await api.delete(`/posts/${editing}`);
    },
    onSuccess: async () => {
      showNotice(t.deleted);
      const lastOnPage = (list.data?.items.length ?? 0) <= 1;
      setConfirming(false);
      setOpen(false);
      setEditing(null);
      setDraftKey('new');
      setDraft(empty);
      if (lastOnPage && page > 1) setPage(page - 1);
      await refresh();
    },
    onError: (err) => setError(errorText(err)),
  });

  if (list.isPending) return <ManageEditorSkeleton />;
  if (list.isError) return <ErrorBlock error={list.error} onRetry={() => void list.refetch()} />;

  if (!open) {
    return (
      <RecordList
        createLabel={t.newPost}
        permission="posts:write"
        empty={q ? t.noMatches : t.emptyList}
        search={<SearchField label={t.search} value={q} onChange={(value) => { setQ(value); setPage(1); }} />}
        page={list.data.page}
        pageSize={list.data.pageSize}
        total={list.data.total}
        onPage={setPage}
        items={list.data.items.map((post) => ({
          id: post.id,
          label: post.published ? post.title : t.draftMark(post.title),
          hint: [post.kind === 'life' ? t.lifePost : post.kind === 'work' ? t.workPost : '', post.category, post.summary]
            .filter(Boolean)
            .join(' · '),
          image: post.coverUrl,
          ratio: '4 / 3',
        }))}
        onCreate={() => {
          setEditing(null);
          setDraftKey('new');
          setDraft(empty);
          setOpen(true);
        }}
        onOpen={(id) => {
          setEditing(id);
          setDraft(null);
          setDraftKey(null);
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
      <Stack
        component="form"
        spacing={2}
        sx={{ maxWidth: 1024 }}
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <TextField label={t.title} value={form.title} onChange={(event) => patch({ ...form, title: event.target.value })} />
        <TextField
          label={t.category}
          value={form.category}
          onChange={(event) => patch({ ...form, category: event.target.value })}
        />
        {(categories.data ?? []).length > 0 ? (
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {categories.data?.map((item) => (
              <Chip
                key={item}
                label={item}
                size="small"
                color={form.category === item ? 'primary' : 'default'}
                variant={form.category === item ? 'filled' : 'outlined'}
                onClick={() => patch({ ...form, category: item })}
              />
            ))}
          </Stack>
        ) : null}
        <Stack spacing={0.75} sx={{ alignItems: 'flex-start' }}>
          <Typography variant="body2" color="text.secondary">
            {t.postKind}
          </Typography>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={form.kind}
            onChange={(_event, kind: PostKind | null) => {
              if (kind) patch({ ...form, kind });
            }}
            aria-label={t.postKind}
          >
            <ToggleButton value="life">{t.lifePost}</ToggleButton>
            <ToggleButton value="work">{t.workPost}</ToggleButton>
          </ToggleButtonGroup>
        </Stack>
        <TextField
          label={t.summary}
          value={form.summary}
          multiline
          minRows={2}
          onChange={(event) => patch({ ...form, summary: event.target.value })}
        />
        {editing !== null && detail.data?.id !== editing ? (
          <Skeleton variant="rounded" height={320} />
        ) : (
          <RichTextEditor key={key} label={t.body} value={form.content} onChange={(content) => patch({ ...form, content })} />
        )}
        <ImageField url={form.coverUrl} onChange={(coverUrl) => patch({ ...form, coverUrl })} />
        <FormControlLabel
          control={
            <Switch
              checked={form.published}
              onChange={(_event, published) => patch({ ...form, published })}
            />
          }
          label={t.published}
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Can permission="posts:write">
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
      </Stack>
      <ConfirmDelete
        open={confirming}
        pending={remove.isPending}
        onClose={() => setConfirming(false)}
        onConfirm={() => remove.mutate()}
      />
    </Stack>
  );
}
