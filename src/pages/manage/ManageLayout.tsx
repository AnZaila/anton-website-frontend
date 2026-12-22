import { useState } from 'react';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Outlet, useLocation } from 'react-router';

import { api, errorText, getJson } from '../../api/client';
import type { MenuItem } from '../../api/types';
import { MenuGlyph } from '../../components/MenuGlyph';
import { PageHeader } from '../../components/PageHeader';
import { ConfirmAction, NoticeBar } from '../../components/manage/Bits';
import { barePath, menuLabel, useI18n } from '../../i18n';
import { setToken, useAdminToken } from '../../store/auth';
import { showNotice } from '../../store/notice';
import { useTitle } from '../../utils/format';
import { navMenus, tabOf } from '../../utils/menus';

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
      void client.invalidateQueries({ queryKey: ['session'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  return (
    <Card
      variant="outlined"
      className="reveal-up"
      sx={{ maxWidth: 420, mx: 'auto', my: { xs: 4, sm: 8 } }}
    >
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack
          component="form"
          spacing={2.5}
          onSubmit={(event) => {
            event.preventDefault();
            login.mutate();
          }}
        >
          <Stack spacing={1.25} sx={{ alignItems: 'center', textAlign: 'center' }}>
            <Box
              sx={(theme) => ({
                width: 48,
                height: 48,
                borderRadius: 2.5,
                display: 'grid',
                placeItems: 'center',
                color: 'primary.main',
                bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.16 : 0.1),
              })}
            >
              <LockOutlinedIcon />
            </Box>
            <Typography variant="h5" component="h1">
              {t.admin}
            </Typography>
          </Stack>
          <TextField
            fullWidth
            size="small"
            label={t.adminKey}
            type="password"
            value={key}
            onChange={(event) => setKey(event.target.value)}
            autoComplete="current-password"
          />
          {error ? <Alert severity="error">{error}</Alert> : null}
          <Button type="submit" variant="contained" fullWidth disabled={login.isPending || key.length === 0}>
            {t.enter}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function ManageLayout() {
  const client = useQueryClient();
  const token = useAdminToken();
  const location = useLocation();
  const { locale, t, path } = useI18n();
  const [confirmLogout, setConfirmLogout] = useState(false);
  useTitle(t.admin);
  const menus = useQuery({
    queryKey: ['menus', 'desk'],
    queryFn: () => getJson<{ items: MenuItem[] }>('/menus'),
    enabled: Boolean(token),
  });
  const items = navMenus(menus.data?.items ?? []);
  const manageDir = items.find((item) => item.kind === 'directory' && item.path === '/manage');
  const tabs = manageDir
    ? items
        .filter((item) => item.parentId === manageDir.id)
        .sort((left, right) => left.sortOrder - right.sortOrder || left.id.localeCompare(right.id))
    : [];
  const current = manageDir ? tabOf(barePath(location.pathname), items, manageDir.id) : undefined;

  return (
    <>
    {token ? (
    <Stack spacing={2.5}>
      <PageHeader
        title={t.admin}
        action={
          <Button
            size="small"
            variant="outlined"
            startIcon={<LogoutOutlinedIcon fontSize="small" />}
            onClick={() => setConfirmLogout(true)}
          >
            {t.logout}
          </Button>
        }
      />
      {menus.isPending ? <Skeleton variant="rounded" height={48} /> : null}
      {tabs.length > 0 ? (
        <Tabs
          value={current && tabs.some((item) => item.id === current.id) ? current.id : false}
          aria-label={t.sections}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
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
      <ConfirmAction
        open={confirmLogout}
        title={t.logoutTitle}
        body={t.logoutBody}
        confirmLabel={t.logout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          setToken(null);
          void client.invalidateQueries({ queryKey: ['menus'] });
          void client.invalidateQueries({ queryKey: ['session'] });
          showNotice(t.loggedOut);
        }}
      />
    </Stack>
    ) : (
      <LoginGate />
    )}
    <NoticeBar />
    </>
  );
}
