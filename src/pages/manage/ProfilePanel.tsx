import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { Profile } from '../../api/types';
import { ImageField } from '../../components/manage/Bits';
import { FormSkeleton } from '../../components/Skeletons';
import { useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';
import { Can } from '../../components/Can';
import { ErrorBlock } from '../../components/StateView';

const empty: Omit<Profile, 'id' | 'updatedAt'> = {
  name: '',
  title: '',
  bio: '',
  location: '',
  email: '',
  github: '',
  avatarUrl: '',
  logoUrl: '',
};

export function ProfilePanel() {
  const { t } = useI18n();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['profile'],
    queryFn: () => getJson<Profile>('/profile'),
  });
  const [draft, setDraft] = useState<typeof empty | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = draft ?? (query.data
    ? {
        name: query.data.name,
        title: query.data.title,
        bio: query.data.bio,
        location: query.data.location,
        email: query.data.email,
        github: query.data.github,
        avatarUrl: query.data.avatarUrl,
        logoUrl: query.data.logoUrl,
      }
    : empty);

  const save = useMutation({
    mutationFn: async () => {
      const { data } = await api.put<Profile>('/profile', form);
      return data;
    },
    onSuccess: async (profile) => {
      setError(null);
      showNotice(t.saved);
      setDraft(null);
      await client.setQueryData(['profile'], profile);
      await client.invalidateQueries({ queryKey: ['home'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  if (query.isPending) return <FormSkeleton />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;

  function set<K extends keyof typeof empty>(key: K, value: (typeof empty)[K]) {
    setDraft({ ...form, [key]: value });
  }

  return (
    <form
      className="grid max-w-2xl gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <TextField label={t.displayName} value={form.name} onChange={(event) => set('name', event.target.value)} />
      <TextField
        label={t.tagline}
        value={form.title}
        onChange={(event) => set('title', event.target.value)}
      />
      <TextField
        label={t.bio}
        value={form.bio}
        multiline
        minRows={4}
        onChange={(event) => set('bio', event.target.value)}
      />
      <TextField
        label={t.location}
        value={form.location}
        onChange={(event) => set('location', event.target.value)}
      />
      <TextField label={t.email} value={form.email} onChange={(event) => set('email', event.target.value)} />
      <TextField
        label="GitHub"
        value={form.github}
        onChange={(event) => set('github', event.target.value)}
      />
      <ImageField label={t.logo} ratio="1:1" url={form.logoUrl} onChange={(logoUrl) => set('logoUrl', logoUrl)} />
      <ImageField label={t.photo} ratio="3:4" url={form.avatarUrl} onChange={(avatarUrl) => set('avatarUrl', avatarUrl)} />
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Can permission="profile:write">
        <div>
          <Button type="submit" variant="contained" disabled={save.isPending}>
            {t.saveProfile}
          </Button>
        </div>
      </Can>
    </form>
  );
}
