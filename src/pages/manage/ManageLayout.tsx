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
import type { AuthResponse, MenuItem } from '../../api/types';
import { MenuGlyph } from '../../components/MenuGlyph';
import { PageHeader } from '../../components/PageHeader';
import { ConfirmAction } from '../../components/manage/Bits';
import { usePermission } from '../../hooks/usePermission';
import { barePath, menuLabel, useI18n } from '../../i18n';
import { setToken, useAuthToken } from '../../store/auth';
import { enterArcadeGuestMode, loadArcadeForUser } from '../../store/arcade';
import { showNotice } from '../../store/notice';
import { enterGuestMode, loadPinyinForUser } from '../../store/pinyin';
import { useTitle } from '../../utils/format';
import { matches, navMenus, tabOf } from '../../utils/menus';

function LoginGate() {
  const { locale, t, path } = useI18n();
  const isEn = locale === 'en';
  const client = useQueryClient();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const config = useQuery({
    queryKey: ['auth-config'],
    queryFn: () => getJson<{ registrationEnabled: boolean }>('/auth/config'),
  });

  const login = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<AuthResponse>('/auth/login', {
        username: username.trim(),
        password,
      });
      return data;
    },
    onSuccess: async (data) => {
      setError(null);
      setToken(data.token);
      if (data.user) {
        await Promise.all([loadPinyinForUser(data.user.id), loadArcadeForUser(data.user.id)]);
      }
      void client.invalidateQueries({ queryKey: ['menus'] });
      void client.invalidateQueries({ queryKey: ['session'] });
    },
    onError: (err) => setError(errorText(err)),
  });

  return (
    <Card
      variant="outlined"
      className="reveal-up"
      sx={{ maxWidth: 420, mx: 'auto', my: { xs: 4, sm: 8 }, borderRadius: 3 }}
    >
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack
          component="form"
          spacing={2.25}
          onSubmit={(event) => {
            event.preventDefault();
            login.mutate();
          }}
        >
          <Stack spacing={1} sx={{ alignItems: 'center', textAlign: 'center' }}>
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
            <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
              {isEn ? 'Admin Sign In' : '管理员登录'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {isEn ? 'Sign in with your account username and password.' : '使用管理员账号与密码进入后台'}
            </Typography>
          </Stack>
          <TextField
            fullWidth
            size="small"
            label={isEn ? 'Username' : '用户名'}
            placeholder="admin"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
          />
          <TextField
            fullWidth
            size="small"
            label={isEn ? 'Password' : '密码'}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />
          {error ? <Alert severity="error">{error}</Alert> : null}
          <Button
            type="submit"
            variant="contained"
            fullWidth
            disabled={login.isPending || !username.trim() || !password}
          >
            {t.enter}
          </Button>
          {config.data?.registrationEnabled ? (
            <Button component={Link} to={path('/register')} size="small" color="inherit">
              {isEn ? 'Need a learner account? Register' : '普通用户？前往注册账号'}
            </Button>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  );
}

const MANAGE_PERMS = [
  'users:view',
  'users:write',
  'roles:view',
  'roles:write',
  'menus:view',
  'menus:write',
  'profile:view',
  'profile:write',
  'skills:view',
  'skills:write',
  'posts:write',
  'comments:view',
  'comments:write',
  'projects:write',
  'games:write',
  'anime:write',
  'places:write',
  'resume:write',
  'marquee:view',
  'marquee:write',
  'arcade:view',
  'arcade:write',
];

export function ManageLayout() {
  const client = useQueryClient();
  const token = useAuthToken();
  const session = usePermission();
  const location = useLocation();
  const { locale, t, path } = useI18n();
  const isEn = locale === 'en';
  const [confirmLogout, setConfirmLogout] = useState(false);
  useTitle(t.admin);
  const menus = useQuery({
    queryKey: ['menus', 'desk'],
    queryFn: () => getJson<{ items: MenuItem[] }>('/menus'),
    enabled: Boolean(token),
  });
  const items = navMenus(menus.data?.items ?? []);
  const manageDir = items.find((item) => item.kind === 'directory' && item.path === '/manage');
  // Even when the top-level /manage directory is hidden (visible: false) from the navbar,
  // still display all visible /manage/* child tabs that this account has permission to use.
  const tabs = (
    manageDir
      ? items.filter((item) => item.parentId === manageDir.id)
      : items.filter((item) => item.kind === 'menu' && item.path.startsWith('/manage/'))
  ).sort((left, right) => left.sortOrder - right.sortOrder || left.id.localeCompare(right.id));
  const bare = barePath(location.pathname);
  const current = manageDir
    ? tabOf(bare, items, manageDir.id)
    : tabs.find((item) => matches(bare, item.path));
  const hasManageAccess =
    session.data?.roles.includes('admin') || session.has(MANAGE_PERMS) || tabs.length > 0;
  const signedInNoManage =
    Boolean(token) && !session.isPending && !menus.isPending && !hasManageAccess;

  return (
    <>
      {token ? (
        signedInNoManage ? (
          <Card variant="outlined" sx={{ maxWidth: 460, mx: 'auto', my: { xs: 4, sm: 8 } }}>
            <CardContent sx={{ p: 4, textAlign: 'center' }}>
              <Stack spacing={2} sx={{ alignItems: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {isEn ? 'Admin Access Required' : '当前账号暂无后台管理权限'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {isEn
                    ? `Signed in as @${session.data?.user?.username ?? ''}. Switch to an administrator account to manage this site.`
                    : `当前已登录 @${session.data?.user?.username ?? ''}，如需进入管理后台请切换管理员账号。`}
                </Typography>
                <Stack direction="row" spacing={1.5}>
                  <Button component={Link} to={path('/pinyin')} variant="contained">
                    {isEn ? 'Go to Pinyin' : '前往拼音学习'}
                  </Button>
                  <Button variant="outlined" onClick={() => setConfirmLogout(true)}>
                    {isEn ? 'Switch Account' : '切换账号'}
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        ) : (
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
          </Stack>
        )
      ) : (
        <LoginGate />
      )}
      <ConfirmAction
        open={confirmLogout}
        title={t.logoutTitle}
        body={t.logoutBody}
        confirmLabel={t.logout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          setToken(null);
          enterGuestMode();
          enterArcadeGuestMode();
          void client.invalidateQueries({ queryKey: ['menus'] });
          void client.invalidateQueries({ queryKey: ['session'] });
          showNotice(t.loggedOut);
        }}
      />
    </>
  );
}
