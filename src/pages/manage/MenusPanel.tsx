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
import type { MenuItem as SiteMenu, MenuKind, Role } from '../../api/types';
import { ConfirmDelete, SavedNote } from '../../components/manage/Bits';
import { IconPicker } from '../../components/manage/IconPicker';
import { MenuTree } from '../../components/manage/MenuTree';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { ErrorBlock } from '../../components/StateView';
import { roleLabel, useI18n } from '../../i18n';

const rootParent = 'root';

const empty = {
  label: '',
  path: '/',
  icon: 'link',
  kind: 'menu' as MenuKind,
  parentId: rootParent,
  sortOrder: '0',
  visible: true,
  roleIds: [] as string[],
};

function blank(roleIds: string[]) {
  return { ...empty, roleIds };
}

function descendantIds(items: SiteMenu[], id: string) {
  const ids = new Set<string>();
  const walk = (parentId: string) => {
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
  const { locale, t } = useI18n();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['menus', 'all'],
    queryFn: () => getJson<{ items: SiteMenu[] }>('/menus?all=1'),
  });
  const roles = useQuery({
    queryKey: ['roles'],
    queryFn: () => getJson<{ items: Role[] }>('/roles'),
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [seeded, setSeeded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  if (!seeded && roles.data && editing === null && form.roleIds.length === 0 && form.label === '') {
    setSeeded(true);
    setForm(blank(roles.data.items.map((role) => role.id)));
  }

  function payload() {
    return {
      label: form.label,
      path: form.kind === 'directory' ? form.path.trim() : form.path.trim(),
      icon: form.icon,
      kind: form.kind,
      parentId: form.parentId === rootParent ? null : form.parentId,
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
    mutationFn: async (id: string) => api.delete(`/menus/${id}`),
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

  const menuItems = query.data.items;
  const roleIds = roles.data.items.map((role) => role.id);
  const blocked = new Set<string>();
  if (editing) {
    blocked.add(editing);
    for (const id of descendantIds(menuItems, editing)) blocked.add(id);
  }
  const parents = menuItems.filter((item) => item.kind === 'directory' && !blocked.has(item.id));
  const childCount = editing ? menuItems.filter((item) => item.parentId === editing).length : 0;

  function choose(id: string) {
    const item = menuItems.find((entry) => entry.id === id);
    if (!item) return;
    setEditing(item.id);
    setForm({
      label: item.label,
      path: item.path,
      icon: item.icon,
      kind: item.kind,
      parentId: item.parentId == null ? rootParent : item.parentId,
      sortOrder: String(item.sortOrder),
      visible: item.visible,
      roleIds: item.roles.map((role) => role.id),
    });
  }

  function startNew() {
    setEditing(null);
    setForm(blank(roleIds));
  }

  return (
    <div className="grid items-start gap-8 md:grid-cols-[18rem_minmax(0,1fr)]">
      <div>
        <Button variant="outlined" onClick={startNew} sx={{ mb: 1 }}>
          {t.newMenu}
        </Button>
        <MenuTree items={menuItems} selectedId={editing ? String(editing) : null} onSelect={choose} />
      </div>
      <form
        className="grid max-w-xl gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <TextField
          select
          label={t.kind}
          value={form.kind}
          onChange={(event) => setForm({ ...form, kind: event.target.value as MenuKind })}
        >
          <MenuItem value="directory">{t.directory}</MenuItem>
          <MenuItem value="menu" disabled={childCount > 0}>
            {t.menu}
          </MenuItem>
        </TextField>
        <TextField label={t.name} value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} />
        <TextField
          label={form.kind === 'directory' ? t.pathOptional : t.pathRequired}
          value={form.path}
          onChange={(event) => setForm({ ...form, path: event.target.value })}
          required={form.kind === 'menu'}
        />
        <TextField
          select
          label={t.parentMenu}
          value={form.parentId}
          onChange={(event) => setForm({ ...form, parentId: event.target.value })}
          slotProps={{
            select: {
              renderValue: (selected) => {
                if (selected === rootParent) return t.topLevel;
                return parents.find((item) => item.id === selected)?.label ?? '';
              },
            },
          }}
        >
          <MenuItem value={rootParent}>{t.topLevel}</MenuItem>
          {parents.map((item) => (
            <MenuItem key={item.id} value={item.id}>
              {item.label}
            </MenuItem>
          ))}
        </TextField>
        <IconPicker value={form.icon} onChange={(icon) => setForm({ ...form, icon })} />
        <TextField
          label={t.sort}
          type="number"
          value={form.sortOrder}
          onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
        />
        <div>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
            {t.menuHelp}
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
                label={roleLabel(locale, role)}
              />
            ))}
          </FormGroup>
        </div>
        <FormControlLabel
          control={
            <Switch checked={form.visible} onChange={(_event, visible) => setForm({ ...form, visible })} />
          }
          label={t.visible}
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <div className="row-actions">
          <Button type="submit" variant="contained" disabled={save.isPending}>
            {t.save}
          </Button>
          {editing ? (
            <Button color="error" onClick={() => setRemoveId(editing)}>
              {t.delete}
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
