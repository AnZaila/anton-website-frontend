import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import MenuItem from '@mui/material/MenuItem';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { MenuItem as SiteMenu, Role } from '../../api/types';
import { menuIconOptions } from '../../utils/menuIcons';
import { ConfirmDelete, SavedNote } from '../../components/manage/Bits';
import { EntryList } from '../../components/manage/EntryList';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { ErrorBlock } from '../../components/StateView';

const empty = { label: '', path: '/', icon: 'link', sortOrder: '0', visible: true, roleIds: [] as number[] };

function blank(roleIds: number[]) {
  return { ...empty, roleIds };
}

export function MenusPanel() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['menus', 'all'],
    queryFn: () => getJson<{ items: SiteMenu[] }>('/menus?all=1'),
  });
  const roles = useQuery({
    queryKey: ['roles'],
    queryFn: () => getJson<{ items: Role[] }>('/roles'),
  });
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState(empty);
  const [seeded, setSeeded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<number | null>(null);
  if (!seeded && roles.data && editing === null && form.roleIds.length === 0 && form.label === '') {
    setSeeded(true);
    setForm(blank(roles.data.items.map((role) => role.id)));
  }

  function payload() {
    return {
      label: form.label,
      path: form.path,
      icon: form.icon,
      sortOrder: Number(form.sortOrder) || 0,
      visible: form.visible,
      roleIds: form.roleIds,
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
      setForm(blank(roles.data?.items.map((role) => role.id) ?? []));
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
        setForm(blank(roles.data?.items.map((role) => role.id) ?? []));
      }
      await refresh();
    },
    onError: (err) => setError(errorText(err)),
  });

  if (query.isPending || roles.isPending) return <ManageEditorSkeleton />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;
  if (roles.isError) return <ErrorBlock error={roles.error} onRetry={() => void roles.refetch()} />;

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
          setForm(blank(roles.data.items.map((role) => role.id)));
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
            roleIds: item.roles.map((role) => role.id),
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
        <div>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
            访客是未登录，管理员是输入密钥之后。勾选的身份才能看到这项。
          </Typography>
          <FormGroup row>
            {roles.data.items.map((role) => (
              <FormControlLabel
                key={role.id}
                control={
                  <Checkbox
                    checked={form.roleIds.includes(role.id)}
                    onChange={(_event, checked) =>
                      setForm({
                        ...form,
                        roleIds: checked
                          ? [...form.roleIds, role.id]
                          : form.roleIds.filter((id) => id !== role.id),
                      })
                    }
                  />
                }
                label={role.name}
              />
            ))}
          </FormGroup>
        </div>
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
