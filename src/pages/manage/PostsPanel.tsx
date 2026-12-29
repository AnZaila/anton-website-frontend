import { useState } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { Page, Post, Profile } from '../../api/types';
import { RichTextEditor } from '../../components/RichTextEditor';
import { SearchField } from '../../components/SearchField';
import { ConfirmDelete, ImageField } from '../../components/manage/Bits';
import { RecordList } from '../../components/manage/RecordList';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { Can } from '../../components/Can';
import { ErrorBlock } from '../../components/StateView';
import { useSession } from '../../hooks/usePermission';
import { useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';

const empty = {
  title: '',
  slug: '',
  summary: '',
  content: '',
  coverUrl: '',
  tags: '',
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
    tags: post.tags.join(', '),
    published: post.published,
  };
}

export function PostsPanel() {
  const { t } = useI18n();
  const client = useQueryClient();
  const session = useSession();
  const siteProfile = useQuery({
    queryKey: ['profile'],
    queryFn: () => getJson<Profile>('/profile'),
    staleTime: 10 * 60 * 1000,
  });
  const siteName = siteProfile.data?.name || t.siteName;
  const authorNickname =
    session.data?.user?.displayName || session.data?.user?.username || siteName;
  const watermarkText = `${siteName}·@${authorNickname}`;
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const [open, setOpen] = useState(false);
  const list = useQuery({
    queryKey: ['posts', 'manage', tag, q, page],
    queryFn: () => {
      const search = new URLSearchParams({ all: '1', page: String(page), pageSize: '10' });
      if (tag) search.set('tag', tag);
      if (q) search.set('q', q);
      return getJson<Page<Post> & { tags: string[] }>(`/posts?${search}`);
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

  function patch(next: Draft) {
    setDraftKey(key);
    setDraft(next);
  }

  async function refresh() {
    await client.invalidateQueries({ queryKey: ['posts'] });
    await client.invalidateQueries({ queryKey: ['home'] });
    await client.invalidateQueries({ queryKey: ['post'] });
  }

  function body() {
    return {
      title: form.title,
      slug: form.slug,
      summary: form.summary,
      content: form.content,
      coverUrl: form.coverUrl,
      tags: form.tags.split(/[,，]/).map((item) => item.trim()).filter(Boolean),
      published: form.published,
    };
  }

  const save = useMutation({
    mutationFn: async () => {
      if (editing) {
        const { data } = await api.put<Post>(`/posts/${editing}`, body());
        return data;
      }
      const { data } = await api.post<Post>('/posts', body());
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
        empty={q || tag ? t.noMatches : t.emptyList}
        search={<SearchField label={t.search} value={q} onChange={(value) => { setQ(value); setPage(1); }} />}
        filters={
          list.data.tags.length > 0 ? (
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <Chip label={t.all} color={tag === '' ? 'primary' : 'default'} variant={tag === '' ? 'filled' : 'outlined'} onClick={() => { setTag(''); setPage(1); }} />
              {list.data.tags.map((item) => (
                <Chip
                  key={item}
                  label={item}
                  color={tag === item ? 'primary' : 'default'}
                  variant={tag === item ? 'filled' : 'outlined'}
                  onClick={() => { setTag(item); setPage(1); }}
                />
              ))}
            </Stack>
          ) : null
        }
        page={list.data.page}
        pageSize={list.data.pageSize}
        total={list.data.total}
        onPage={setPage}
        items={list.data.items.map((post) => ({
          id: post.id,
          label: post.published ? post.title : t.draftMark(post.title),
          hint: [post.tags.join(', '), post.summary].filter(Boolean).join(' · '),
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
          label={t.tagsHint}
          value={form.tags}
          onChange={(event) => patch({ ...form, tags: event.target.value })}
        />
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
          <RichTextEditor
            key={key}
            label={t.body}
            value={form.content}
            watermarkText={watermarkText}
            onChange={(content) => patch({ ...form, content })}
          />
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
