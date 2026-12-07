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
import { setToken, useAdminToken } from '../../store/auth';
import { useTitle } from '../../utils/format';

function rootOf(item: MenuItem, items: MenuItem[]) {
  let current = item;
  const seen = new Set<number>();
  while (current.parentId != null && !seen.has(current.id)) {
    seen.add(current.id);
    const parent = items.find((entry) => entry.id === current.parentId);
    if (!parent) break;
    current = parent;
  }
  return current;
}

function LoginGate() {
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
        管理
      </Typography>
      <TextField
        label="管理密钥"
        type="password"
        value={key}
        onChange={(event) => setKey(event.target.value)}
        autoComplete="current-password"
      />
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Box>
        <Button type="submit" variant="contained" disabled={login.isPending || key.length === 0}>
          进入
        </Button>
      </Box>
    </Box>
  );
}

export function ManageLayout() {
  const client = useQueryClient();
  const token = useAdminToken();
  const location = useLocation();
  useTitle('管理');
  const menus = useQuery({
    queryKey: ['menus', 'manage'],
    queryFn: () => getJson<{ items: MenuItem[] }>('/menus?placement=manage'),
    enabled: Boolean(token),
  });
  const items = menus.data?.items ?? [];
  const roots = items.filter((item) => item.parentId == null);
  const matched = items
    .filter((item) => item.path.startsWith('/') && (location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)))
    .sort((left, right) => right.path.length - left.path.length)[0];
  const current = matched ? rootOf(matched, items) : undefined;

  if (!token) return <LoginGate />;

  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h4" component="h1">
          管理
        </Typography>
        <Button
          variant="outlined"
          startIcon={<LogoutOutlinedIcon />}
          onClick={() => {
            setToken(null);
            void client.invalidateQueries({ queryKey: ['menus'] });
          }}
        >
          退出
        </Button>
      </Stack>
      {menus.isPending ? <Skeleton variant="rounded" height={48} /> : null}
      {roots.length > 0 ? (
        <Tabs value={current && roots.some((item) => item.id === current.id) ? current.id : false} aria-label="管理分区" variant="scrollable" scrollButtons="auto">
          {roots.map((item) => {
            const internal = item.path.startsWith('/');
            return (
              <Tab
                key={item.id}
                value={item.id}
                label={item.label}
                icon={<MenuGlyph name={item.icon} />}
                iconPosition="start"
                {...(internal
                  ? { component: Link, to: item.path }
                  : { component: 'a', href: item.path, target: '_blank', rel: 'noreferrer' })}
              />
            );
          })}
        </Tabs>
      ) : null}
      <Outlet />
    </Stack>
  );
}
