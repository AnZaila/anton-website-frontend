import { useState } from 'react';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Outlet, useLocation } from 'react-router';

import { api, errorText, getJson } from '../../api/client';
import type { MenuItem } from '../../api/types';
import { MenuGlyph } from '../../components/MenuGlyph';
import { barePath, menuLabel, useI18n } from '../../i18n';
import { setToken, useAdminToken } from '../../store/auth';
import { useTitle } from '../../utils/format';

function tabOf(pathname: string, items: MenuItem[], directoryId: string) {
  const matched = items
    .filter(
      (item) =>
        item.path.startsWith('/') &&
        item.path !== '/manage' &&
        (pathname === item.path || pathname.startsWith(`${item.path}/`)),
    )
    .sort((left, right) => right.path.length - left.path.length)[0];
  if (!matched) return undefined;
  let current = matched;
  const seen = new Set<string>();
  while (current.parentId != null && current.parentId !== directoryId && !seen.has(current.id)) {
    seen.add(current.id);
    const parent = items.find((entry) => entry.id === current.parentId);
    if (!parent) return undefined;
    current = parent;
  }
  return current.parentId === directoryId ? current : undefined;
}

function LoginGate() {
  const { t } = useI18n();
  const client = useQueryClient();
  const [key, setKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const login = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ token: string }>('/auth/login', { key });
      return data.token;
    },
    onSuccess: (token) => {
      setError(null);
      setToken(token);
      void client.invalidateQueries({ queryKey: ['menus'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  return (
    <Box
      component="form"
      className="grid max-w-md gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        login.mutate();
      }}
    >
      <Typography variant="h4" component="h1">
        {t.admin}
      </Typography>
      <TextField
        label={t.adminKey}
        type="password"
        value={key}
        onChange={(event) => setKey(event.target.value)}
        autoComplete="current-password"
      />
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Box>
        <Button type="submit" variant="contained" disabled={login.isPending || key.length === 0}>
          {t.enter}
        </Button>
      </Box>
    </Box>
  );
}

export function ManageLayout() {
  const client = useQueryClient();
  const token = useAdminToken();
  const location = useLocation();
  const { locale, t, path } = useI18n();
  useTitle(t.admin);
  const menus = useQuery({
    queryKey: ['menus', 'desk'],
    queryFn: () => getJson<{ items: MenuItem[] }>('/menus'),
    enabled: Boolean(token),
  });
  const items = menus.data?.items ?? [];
  const manageDir = items.find((item) => item.kind === 'directory' && item.path === '/manage');
  const tabs = manageDir
    ? items
        .filter((item) => item.parentId === manageDir.id)
        .sort((left, right) => left.sortOrder - right.sortOrder || left.id.localeCompare(right.id))
    : [];
  const current = manageDir ? tabOf(barePath(location.pathname), items, manageDir.id) : undefined;

  if (!token) return <LoginGate />;

  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h4" component="h1">
          {t.admin}
        </Typography>
        <Button
          variant="outlined"
          startIcon={<LogoutOutlinedIcon />}
          onClick={() => {
            setToken(null);
            void client.invalidateQueries({ queryKey: ['menus'] });
          }}
        >
          {t.logout}
        </Button>
      </Stack>
      {menus.isPending ? <Skeleton variant="rounded" height={48} /> : null}
      {tabs.length > 0 ? (
        <Tabs value={current && tabs.some((item) => item.id === current.id) ? current.id : false} aria-label={t.sections} variant="scrollable" scrollButtons="auto">
          {tabs.map((item) => {
            const internal = item.path.startsWith('/');
            const external = /^https?:\/\/\S+$/.test(item.path);
            return (
              <Tab
                key={item.id}
                value={item.id}
                label={menuLabel(locale, item)}
                icon={<MenuGlyph name={item.icon} />}
                iconPosition="start"
                {...(internal
                  ? { component: Link, to: path(item.path) }
                  : external
                    ? { component: 'a', href: item.path, target: '_blank', rel: 'noreferrer' }
                    : {})}
              />
            );
          })}
        </Tabs>
      ) : null}
      <Outlet />
    </Stack>
  );
}
