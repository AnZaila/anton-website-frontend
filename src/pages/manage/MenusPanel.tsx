import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { MenuItem as SiteMenu, MenuKind } from '../../api/types';
import { ConfirmDelete } from '../../components/manage/Bits';
import { IconPicker } from '../../components/manage/IconPicker';
import { MenuTree } from '../../components/manage/MenuTree';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { Can } from '../../components/Can';
import { ErrorBlock } from '../../components/StateView';
import { useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';
import { descendantIds } from '../../utils/menus';

const rootParent = 'root';

const empty = {
  label: '',
  path: '/',
  icon: 'link',
  kind: 'menu' as MenuKind,
  permissionCode: '',
  parentId: rootParent,
  sortOrder: '0',
  visible: true,
};

export function MenusPanel() {
  const { t } = useI18n();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['menus', 'all'],
    queryFn: () => getJson<{ items: SiteMenu[] }>('/menus?all=1'),
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);

  function payload() {
    return {
      label: form.label,
      path: form.kind === 'button' ? '' : form.path.trim(),
      icon: form.icon,
      kind: form.kind,
      permissionCode: form.permissionCode.trim(),
      parentId: form.parentId === rootParent ? null : form.parentId,
      sortOrder: Number(form.sortOrder) || 0,
      visible: form.visible,
    };
  }

  async function refresh() {
    await client.invalidateQueries({ queryKey: ['menus'] });
    await client.invalidateQueries({ queryKey: ['session'] });
  }

  const save = useMutation({
    mutationFn: async () => {
      if (editing) return api.put(`/menus/${editing}`, payload());
      return api.post('/menus', payload());
    },
    onSuccess: async () => {
      setError(null);
      showNotice(editing ? t.saved : t.created);
      setEditing(null);
      setForm(empty);
      await refresh();
    },
    onError: (err) => setError(errorText(err)),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => api.delete(`/menus/${id}`),
    onSuccess: async () => {
      showNotice(t.deleted);
      setRemoveId(null);
      if (editing === removeId) {
        setEditing(null);
        setForm(empty);
      }
      await refresh();
    },
    onError: (err) => setError(errorText(err)),
  });

  if (query.isPending) return <ManageEditorSkeleton />;
  if (query.isError) return <ErrorBlock error={query.error} onRetry={() => void query.refetch()} />;

  const menuItems = query.data.items;
  const blocked = new Set<string>();
  if (editing) {
    blocked.add(editing);
    for (const id of descendantIds(menuItems, editing)) blocked.add(id);
  }
  const parents = menuItems.filter((item) => {
    if (blocked.has(item.id)) return false;
    if (form.kind === 'button') return item.kind === 'directory' || item.kind === 'menu';
    return item.kind === 'directory';
  });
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
      permissionCode: item.permissionCode,
      parentId: item.parentId == null ? rootParent : item.parentId,
      sortOrder: String(item.sortOrder),
      visible: item.visible,
    });
  }

  return (
    <div className="grid items-start gap-8 md:grid-cols-[18rem_minmax(0,1fr)]">
      <div>
        <Can permission="menus:write">
          <Button variant="outlined" onClick={() => { setEditing(null); setForm(empty); }} sx={{ mb: 1 }}>
            {t.newMenu}
          </Button>
        </Can>
        <MenuTree items={menuItems} selectedId={editing ? String(editing) : null} onSelect={choose} />
      </div>
      <form
        className="grid max-w-xl gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <Typography variant="body2" color="text.secondary">
          {t.menuHelp}
        </Typography>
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
          <MenuItem value="button" disabled={childCount > 0}>
            {t.button}
          </MenuItem>
        </TextField>
        <TextField label={t.name} value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} />
        {form.kind === 'button' ? null : (
          <TextField
            label={form.kind === 'directory' ? t.pathOptional : t.pathRequired}
            value={form.path}
            onChange={(event) => setForm({ ...form, path: event.target.value })}
            required={form.kind === 'menu'}
          />
        )}
        <TextField
          label={t.permissionCode}
          value={form.permissionCode}
          onChange={(event) => setForm({ ...form, permissionCode: event.target.value })}
          helperText={t.permissionHelp}
          required={form.kind === 'button'}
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
          <MenuItem value={rootParent} disabled={form.kind === 'button'}>
            {t.topLevel}
          </MenuItem>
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
        <FormControlLabel
          control={
            <Switch checked={form.visible} onChange={(_event, visible) => setForm({ ...form, visible })} />
          }
          label={t.visible}
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Can permission="menus:write">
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
        </Can>
      </form>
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
