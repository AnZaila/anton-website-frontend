import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { MenuItem as SiteMenu } from '../../api/types';
import { menuIconOptions } from '../../utils/menuIcons';
import { ConfirmDelete, SavedNote } from '../../components/manage/Bits';
import { EntryList } from '../../components/manage/EntryList';
import { ErrorBlock, LoadingBlock } from '../../components/StateView';

const empty = { label: '', path: '/', icon: 'link', sortOrder: '0', visible: true };

export function MenusPanel() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['menus', 'all'],
    queryFn: () => getJson<{ items: SiteMenu[] }>('/menus?all=1'),
  });
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState(empty);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<number | null>(null);

  function payload() {
    return {
      label: form.label,
      path: form.path,
      icon: form.icon,
      sortOrder: Number(form.sortOrder) || 0,
      visible: form.visible,
    };
  }

  async function refresh() {
    await client.invalidateQueries({ queryKey: ['menus'] });
  }

  const save = useMutation({
    mutationFn: async () => {
      if (editing) return api.put(`/menus/${editing}`, payload());
      return api.post('/menus', payload());
    },
    onSuccess: async () => {
      setError(null);
      setSaved(true);
      setEditing(null);
      setForm(empty);
      await refresh();
    },
    onError: (err) => setError(errorText(err)),
  });

  const remove = useMutation({
    mutationFn: async (id: number) => api.delete(`/menus/${id}`),
    onSuccess: async () => {
      setRemoveId(null);
      if (editing === removeId) {
        setEditing(null);
        setForm(empty);
      }
      await refresh();
    },
    onError: (err) => setError(errorText(err)),
  });

  if (query.isPending) return <LoadingBlock />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;

  return (
    <div className="grid items-start gap-8 md:grid-cols-[16rem_minmax(0,1fr)]">
      <EntryList
        createLabel="新菜单"
        activeId={editing}
        items={query.data.items.map((item) => ({
          id: item.id,
          label: item.visible ? item.label : `${item.label}（隐藏）`,
        }))}
        onCreate={() => {
          setEditing(null);
          setForm(empty);
        }}
        onSelect={(id) => {
          const item = query.data.items.find((entry) => entry.id === id);
          if (!item) return;
          setEditing(item.id);
          setForm({
            label: item.label,
            path: item.path,
            icon: item.icon,
            sortOrder: String(item.sortOrder),
            visible: item.visible,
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
        <TextField label="名称" value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} />
        <TextField
          label="路径，站内以 / 开头"
          value={form.path}
          onChange={(event) => setForm({ ...form, path: event.target.value })}
        />
        <TextField
          select
          label="图标"
          value={form.icon}
          onChange={(event) => setForm({ ...form, icon: event.target.value })}
        >
          {menuIconOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="排序"
          type="number"
          value={form.sortOrder}
          onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
        />
        <FormControlLabel
          control={
            <Switch checked={form.visible} onChange={(_event, visible) => setForm({ ...form, visible })} />
          }
          label="在导航里显示"
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <div className="row-actions">
          <Button type="submit" variant="contained" disabled={save.isPending}>
            保存
          </Button>
          {editing ? (
            <Button color="error" onClick={() => setRemoveId(editing)}>
              删除
            </Button>
          ) : null}
        </div>
      </form>
      <SavedNote open={saved} onClose={() => setSaved(false)} />
      <ConfirmDelete
        open={removeId !== null}
        pending={remove.isPending}
        onClose={() => setRemoveId(null)}
        onConfirm={() => {
          if (removeId) remove.mutate(removeId);
        }}
      />
    </div>
  );
}
