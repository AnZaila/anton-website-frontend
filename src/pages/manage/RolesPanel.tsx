import { useEffect, useState } from 'react';
import AdsClickOutlinedIcon from '@mui/icons-material/AdsClickOutlined';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { MenuItem, Role } from '../../api/types';
import { Can } from '../../components/Can';
import { MenuGlyph } from '../../components/MenuGlyph';
import { ManageEditorSkeleton } from '../../components/Skeletons';
import { ErrorBlock } from '../../components/StateView';
import { menuLabel, roleLabel, useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';
import { ancestorIds, descendantIds, sortedChildren } from '../../utils/menus';

function ResourceBranch({
  items,
  parentId,
  checked,
  onToggle,
}: {
  items: MenuItem[];
  parentId: string | null;
  checked: Set<string>;
  onToggle: (id: string, on: boolean) => void;
}) {
  const { locale, t } = useI18n();
  return sortedChildren(items, parentId).map((item) => {
    const kids = descendantIds(items, item.id);
    const selectedKids = [...kids].filter((id) => checked.has(id)).length;
    const allKids = kids.size > 0 && selectedKids === kids.size;
    const someKids = selectedKids > 0 && !allKids;
    const self = checked.has(item.id);
    return (
      <Box key={item.id} sx={{ pl: parentId ? 2 : 0 }}>
        <FormControlLabel
          sx={{ alignItems: 'flex-start', ml: 0 }}
          control={
            <Checkbox
              checked={kids.size > 0 ? allKids : self}
              indeterminate={someKids}
              onChange={(_event, on) => onToggle(item.id, on)}
            />
          }
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pt: 1 }}>
              {item.kind === 'directory' ? (
                <FolderOutlinedIcon fontSize="small" />
              ) : item.kind === 'button' ? (
                <AdsClickOutlinedIcon fontSize="small" />
              ) : (
                <MenuGlyph name={item.icon} />
              )}
              {item.visible ? menuLabel(locale, item) : t.hiddenMark(menuLabel(locale, item))}
              {item.permissionCode ? (
                <Typography variant="caption" color="text.secondary">
                  {item.permissionCode}
                </Typography>
              ) : null}
            </Box>
          }
        />
        <ResourceBranch items={items} parentId={item.id} checked={checked} onToggle={onToggle} />
      </Box>
    );
  });
}

export function RolesPanel() {
  const { locale, t } = useI18n();
  const client = useQueryClient();
  const roles = useQuery({
    queryKey: ['roles'],
    queryFn: () => getJson<{ items: Role[] }>('/roles'),
  });
  const menus = useQuery({
    queryKey: ['menus', 'all'],
    queryFn: () => getJson<{ items: MenuItem[] }>('/menus?all=1'),
  });
  const [roleId, setRoleId] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const items = menus.data?.items ?? [];
  const roleList = roles.data?.items ?? [];
  const current = roleList.find((item) => item.id === roleId) ?? roleList[0];

  useEffect(() => {
    if (!roles.data?.items.length) return;
    const next = roles.data.items.find((item) => item.id === roleId) ?? roles.data.items[0];
    if (next.id === roleId) return;
    setRoleId(next.id);
    setChecked(new Set(next.menuIds));
  }, [roles.data, roleId]);

  function pick(role: Role) {
    setRoleId(role.id);
    setChecked(new Set(role.menuIds));
    setError(null);
  }

  function toggle(id: string, on: boolean) {
    setChecked((prev) => {
      const next = new Set(prev);
      const down = [id, ...descendantIds(items, id)];
      if (on) {
        for (const item of down) next.add(item);
        for (const item of ancestorIds(items, id)) next.add(item);
      } else {
        for (const item of down) next.delete(item);
        for (const ancestor of ancestorIds(items, id)) {
          const kids = descendantIds(items, ancestor);
          if (![...kids].some((kid) => next.has(kid))) next.delete(ancestor);
        }
      }
      return next;
    });
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!current) return;
      return api.put(`/roles/${current.id}/menus`, { menuIds: [...checked] });
    },
    onSuccess: async (res) => {
      const data = res?.data as Role | undefined;
      if (data) setChecked(new Set(data.menuIds));
      setError(null);
      showNotice(t.saved);
      await client.invalidateQueries({ queryKey: ['roles'] });
      await client.invalidateQueries({ queryKey: ['menus'] });
      await client.invalidateQueries({ queryKey: ['session'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  if (roles.isPending || menus.isPending) return <ManageEditorSkeleton />;
  if (roles.isError) return <ErrorBlock error={roles.error} onRetry={() => void roles.refetch()} />;
  if (menus.isError) return <ErrorBlock error={menus.error} onRetry={() => void menus.refetch()} />;
  if (!current) return null;

  return (
    <div className="grid items-start gap-8 md:grid-cols-[14rem_minmax(0,1fr)]">
      <List dense sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}>
        {roleList.map((role) => (
          <ListItemButton key={role.id} selected={role.id === current.id} onClick={() => pick(role)}>
            <ListItemText
              primary={roleLabel(locale, role)}
              secondary={role.builtin ? t.builtinRole : role.code}
            />
          </ListItemButton>
        ))}
      </List>
      <div className="grid max-w-xl gap-4">
        <div>
          <Typography variant="h6" component="h2">
            {roleLabel(locale, current)}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t.roleHelp}
          </Typography>
        </div>
        {current.permissions.length > 0 ? (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {current.permissions.map((code) => (
              <Chip key={code} size="small" label={code} />
            ))}
          </Box>
        ) : null}
        <Typography variant="subtitle2">{t.roleResources}</Typography>
        <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 1, maxHeight: 480, overflow: 'auto' }}>
          <ResourceBranch items={items} parentId={null} checked={checked} onToggle={toggle} />
        </Box>
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Can permission="roles:write">
          <div className="row-actions">
            <Button variant="contained" disabled={save.isPending} onClick={() => save.mutate()}>
              {t.save}
            </Button>
          </div>
        </Can>
      </div>
    </div>
  );
}
