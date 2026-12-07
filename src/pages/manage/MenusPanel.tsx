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
import type { MenuItem as SiteMenu, MenuPlacement, Role } from '../../api/types';
import { menuIconOptions } from '../../utils/menuIcons';
import { ConfirmDelete, SavedNote } from '../../components/manage/Bits';
import { MenuTree } from '../../components/manage/MenuTree';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { ErrorBlock } from '../../components/StateView';

const empty = {
  label: '',
  path: '/',
  icon: 'link',
  placement: 'site' as MenuPlacement,
  parentId: '',
  sortOrder: '0',
  visible: true,
  roleIds: [] as number[],
};

function blank(roleIds: number[], placement: MenuPlacement = 'site') {
  return { ...empty, roleIds, placement };
}

function descendantIds(items: SiteMenu[], id: number) {
  const ids = new Set<number>();
  const walk = (parentId: number) => {
    for (const item of items) {
      if (item.parentId === parentId && !ids.has(item.id)) {
        ids.add(item.id);
        walk(item.id);
      }
    }
  };
  walk(id);
  return ids;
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
      placement: form.placement,
      parentId: form.parentId === '' ? null : Number(form.parentId),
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
      setForm(blank(roles.data?.items.map((role) => role.id) ?? [], form.placement));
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
        setForm(blank(roles.data?.items.map((role) => role.id) ?? [], form.placement));
      }
      await refresh();
    },
    onError: (err) => setError(errorText(err)),
  });

  if (query.isPending || roles.isPending) return <ManageEditorSkeleton />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;
  if (roles.isError) return <ErrorBlock error={roles.error} onRetry={() => void roles.refetch()} />;

  const menuItems = query.data.items;
  const roleIds = roles.data.items.map((role) => role.id);
  const blocked = new Set<number>();
  if (editing) {
    blocked.add(editing);
    for (const id of descendantIds(menuItems, editing)) blocked.add(id);
  }
  const parents = menuItems.filter((item) => item.placement === form.placement && !blocked.has(item.id));
  const selectedTreeId = editing ? String(editing) : form.placement === 'manage' ? 'group-manage' : 'group-site';

  function choose(id: string) {
    if (id === 'group-site' || id === 'group-manage') {
      setEditing(null);
      setForm(blank(roleIds, id === 'group-manage' ? 'manage' : 'site'));
      return;
    }
    const item = menuItems.find((entry) => entry.id === Number(id));
    if (!item) return;
    setEditing(item.id);
    setForm({
      label: item.label,
      path: item.path,
      icon: item.icon,
      placement: item.placement,
      parentId: item.parentId == null ? '' : String(item.parentId),
      sortOrder: String(item.sortOrder),
      visible: item.visible,
      roleIds: item.roles.map((role) => role.id),
    });
  }

  return (
    <div className="grid items-start gap-8 md:grid-cols-[18rem_minmax(0,1fr)]">
      <div>
        <Button variant="outlined" onClick={() => choose(form.placement === 'manage' ? 'group-manage' : 'group-site')} sx={{ mb: 1 }}>
          新菜单
        </Button>
        <MenuTree items={menuItems} selectedId={selectedTreeId} onSelect={choose} />
      </div>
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
          label="位置"
          value={form.placement}
          onChange={(event) => setForm({ ...form, placement: event.target.value as MenuPlacement, parentId: '' })}
        >
          <MenuItem value="site">站点导航</MenuItem>
          <MenuItem value="manage">管理分区</MenuItem>
        </TextField>
        <TextField
          select
          label="上级菜单"
          value={form.parentId}
          onChange={(event) => setForm({ ...form, parentId: event.target.value })}
        >
          <MenuItem value="">最外层</MenuItem>
          {parents.map((item) => (
            <MenuItem key={item.id} value={String(item.id)}>
              {item.label}
            </MenuItem>
          ))}
        </TextField>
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
            最外层会出现在站点导航或管理页标签上。选了上级后，就收在那一项下面。访客是未登录，管理员是输入密钥之后。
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
          label={form.placement === 'manage' ? '在管理页显示' : '在导航里显示'}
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
