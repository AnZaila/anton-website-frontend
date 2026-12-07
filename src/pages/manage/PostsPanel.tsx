import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { Page, Post } from '../../api/types';
import { RichTextEditor } from '../../components/RichTextEditor';
import { ConfirmDelete, ImageField, SavedNote } from '../../components/manage/Bits';
import { EntryList } from '../../components/manage/EntryList';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { ErrorBlock } from '../../components/StateView';

const empty = {
  title: '',
  slug: '',
  summary: '',
  content: '',
  coverUrl: '',
  published: false,
};

function fromPost(post: Post) {
  return {
    title: post.title,
    slug: post.slug,
    summary: post.summary,
    content: post.content ?? '',
    coverUrl: post.coverUrl,
    published: post.published,
  };
}

export function PostsPanel() {
  const client = useQueryClient();
  const list = useQuery({
    queryKey: ['posts', 'manage'],
    queryFn: () => getJson<Page<Post>>('/posts?all=1&pageSize=50'),
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [draftKey, setDraftKey] = useState<string | 'new' | null>(null);
  const [draft, setDraft] = useState<typeof empty | null>(null);
  const detail = useQuery({
    queryKey: ['post-edit', editing],
    enabled: editing !== null,
    queryFn: () => getJson<Post>(`/posts/id/${editing}`),
  });
  const key = editing ?? 'new';
  const loaded = detail.data && detail.data.id === editing ? fromPost(detail.data) : empty;
  const form = draftKey === key && draft ? draft : loaded;
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  function patch(next: typeof empty) {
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
      setSaved(true);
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
      setConfirming(false);
      setEditing(null);
      setDraftKey('new');
      setDraft(empty);
      await refresh();
    },
    onError: (err) => setError(errorText(err)),
  });

  if (list.isPending) return <ManageEditorSkeleton />;
  if (list.isError) return <ErrorBlock error={list.error} onRetry={() => void list.refetch()} />;

  return (
    <div className="grid items-start gap-8 md:grid-cols-[16rem_minmax(0,1fr)]">
      <EntryList
        createLabel="新帖子"
        activeId={editing}
        items={list.data.items.map((post) => ({
          id: post.id,
          label: post.published ? post.title : `${post.title}（草稿）`,
        }))}
        onCreate={() => {
          setEditing(null);
          setDraftKey('new');
          setDraft(empty);
        }}
        onSelect={(id) => {
          setEditing(id);
          setDraft(null);
          setDraftKey(null);
        }}
      />
      <form
        className="grid max-w-5xl gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <TextField label="标题" value={form.title} onChange={(event) => patch({ ...form, title: event.target.value })} />
        <TextField
          label="地址标识，留空则按标题生成"
          value={form.slug}
          onChange={(event) => patch({ ...form, slug: event.target.value })}
        />
        <TextField
          label="摘要"
          value={form.summary}
          multiline
          minRows={2}
          onChange={(event) => patch({ ...form, summary: event.target.value })}
        />
        {editing !== null && detail.data?.id !== editing ? (
          <Skeleton variant="rounded" height={320} />
        ) : (
          <RichTextEditor key={key} label="正文" value={form.content} onChange={(content) => patch({ ...form, content })} />
        )}
        <ImageField url={form.coverUrl} onChange={(coverUrl) => patch({ ...form, coverUrl })} />
        <FormControlLabel
          control={
            <Switch
              checked={form.published}
              onChange={(_event, published) => patch({ ...form, published })}
            />
          }
          label="公开"
        />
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
