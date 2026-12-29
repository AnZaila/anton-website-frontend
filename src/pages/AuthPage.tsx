import { useEffect, useState } from 'react';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import CloudDoneOutlinedIcon from '@mui/icons-material/CloudDoneOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router';

import { api, errorText, getJson } from '../api/client';
import type { AuthResponse } from '../api/types';
import { useSession } from '../hooks/usePermission';
import { useI18n } from '../i18n';
import { setToken } from '../store/auth';
import { loadArcadeForUser } from '../store/arcade';
import { loadPinyinForUser } from '../store/pinyin';
import { useTitle } from '../utils/format';

export function AuthPage({ defaultMode = 'login' }: { defaultMode?: 'login' | 'register' }) {
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const client = useQueryClient();
  const session = useSession();

  const config = useQuery({
    queryKey: ['auth-config'],
    queryFn: () => getJson<{ registrationEnabled: boolean }>('/auth/config'),
  });
  const registrationEnabled = config.data?.registrationEnabled ?? true;

  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  useTitle(mode === 'register' ? (isEn ? 'Create Account' : '注册账号') : isEn ? 'Sign In' : '登录');

  useEffect(() => {
    setMode(defaultMode);
    setError(null);
  }, [defaultMode]);

  const rawNext = searchParams.get('next');
  const safeNext = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : null;

  async function finishAuth(res: AuthResponse) {
    setError(null);
    setToken(res.token);
    await Promise.all([
      res.user ? loadPinyinForUser(res.user.id) : Promise.resolve(),
      res.user ? loadArcadeForUser(res.user.id) : Promise.resolve(),
      client.invalidateQueries({ queryKey: ['menus'] }),
      client.invalidateQueries({ queryKey: ['session'] }),
    ]);
    if (safeNext) {
      navigate(safeNext, { replace: true });
      return;
    }
    const target = res.user?.roleCode === 'admin' ? path('/manage') : path('/pinyin');
    navigate(target, { replace: true });
  }

  const loginMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<AuthResponse>('/auth/login', {
        username: username.trim(),
        password,
      });
      return data;
    },
    onSuccess: (res) => {
      void finishAuth(res);
    },
    onError: (err) => setError(errorText(err)),
  });

  const registerMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<AuthResponse>('/auth/register', {
        username: username.trim(),
        password,
        displayName: displayName.trim() || undefined,
        email: email.trim() || undefined,
      });
      return data;
    },
    onSuccess: (res) => {
      void finishAuth(res);
    },
    onError: (err) => setError(errorText(err)),
  });

  const busy = loginMutation.isPending || registerMutation.isPending;

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (mode === 'register') {
      if (!registrationEnabled) {
        setError(isEn ? 'New registrations are currently closed.' : '当前已关闭新用户注册');
        return;
      }
      if (password !== confirmPassword) {
        setError(isEn ? 'Passwords do not match.' : '两次输入的密码不一致');
        return;
      }
      registerMutation.mutate();
    } else {
      loginMutation.mutate();
    }
  }

  if (session.data?.user) {
    const u = session.data.user;
    return (
      <Card variant="outlined" className="reveal-up" sx={{ maxWidth: 440, mx: 'auto', my: { xs: 4, sm: 8 } }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={2.5} sx={{ alignItems: 'center', textAlign: 'center' }}>
            <Box
              sx={(theme) => ({
                width: 56,
                height: 56,
                borderRadius: 3,
                display: 'grid',
                placeItems: 'center',
                color: 'primary.main',
                bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.18 : 0.1),
              })}
            >
              <AccountCircleOutlinedIcon fontSize="large" />
            </Box>
            <Stack spacing={0.5}>
              <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
                {isEn ? `Signed in as ${u.displayName}` : `已登录：${u.displayName}`}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                @{u.username}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1.5} sx={{ width: '100%' }}>
              <Button component={Link} to={path('/pinyin')} variant="contained" fullWidth>
                {isEn ? 'Open Pinyin Lab' : '进入拼音学习'}
              </Button>
              <Button component={Link} to={path('/')} variant="outlined" fullWidth>
                {isEn ? 'Home' : '回主页'}
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      variant="outlined"
      className="reveal-up"
      sx={{ maxWidth: 440, mx: 'auto', my: { xs: 3, sm: 6 }, borderRadius: 3 }}
    >
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack spacing={2.5}>
          <Stack spacing={1} sx={{ alignItems: 'center', textAlign: 'center' }}>
            <Box
              sx={(theme) => ({
                width: 50,
                height: 50,
                borderRadius: 2.5,
                display: 'grid',
                placeItems: 'center',
                color: 'primary.main',
                bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.16 : 0.1),
              })}
            >
              {mode === 'register' ? <PersonAddAltOutlinedIcon /> : <LockOutlinedIcon />}
            </Box>
            <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
              {mode === 'register'
                ? isEn
                  ? 'Create an Account'
                  : '注册新账号'
                : isEn
                  ? 'Welcome Back'
                  : '账号登录'}
            </Typography>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: 'text.secondary' }}>
              <CloudDoneOutlinedIcon sx={{ fontSize: 16 }} />
              <Typography variant="body2" color="text.secondary">
                {isEn
                  ? 'Sync your Pinyin progress & unlock site features'
                  : '登录后自动云端同步拼音学习进度与管理权限'}
              </Typography>
            </Stack>
          </Stack>

          <Tabs
            value={mode}
            variant="fullWidth"
            onChange={(_e, next: 'login' | 'register') => {
              setMode(next);
              setError(null);
            }}
            sx={{ borderBottom: 1, borderColor: 'divider' }}
          >
            <Tab value="login" label={isEn ? 'Sign In' : '登录'} />
            <Tab value="register" label={isEn ? 'Register' : '注册'} />
          </Tabs>

          {mode === 'register' && !registrationEnabled ? (
            <Stack spacing={2}>
              <Alert severity="info">
                {isEn
                  ? 'New account registration is currently paused by the administrator. Please sign in with an existing account or contact the site owner.'
                  : '当前已暂停新用户注册，请联系管理员开通，或切换到「登录」使用已有账号。'}
              </Alert>
              <Button
                variant="outlined"
                fullWidth
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
              >
                {isEn ? 'Back to Sign In' : '返回登录'}
              </Button>
            </Stack>
          ) : (
          <Stack component="form" spacing={2} onSubmit={handleSubmit}>
            <TextField
              fullWidth
              size="small"
              label={mode === 'login' ? (isEn ? 'Username or Email' : '用户名 / 邮箱') : isEn ? 'Username' : '用户名'}
              placeholder={mode === 'register' ? '3-32 位字母、数字、_ . -' : 'admin'}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              required
              disabled={busy || (mode === 'register' && !registrationEnabled)}
            />

            {mode === 'register' ? (
              <>
                <TextField
                  fullWidth
                  size="small"
                  label={isEn ? 'Display Name (optional)' : '昵称（选填）'}
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  disabled={busy || !registrationEnabled}
                />
                <TextField
                  fullWidth
                  size="small"
                  type="email"
                  label={isEn ? 'Email (optional)' : '邮箱（选填）'}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  disabled={busy || !registrationEnabled}
                />
              </>
            ) : null}

            <TextField
              fullWidth
              size="small"
              type="password"
              label={isEn ? 'Password' : '密码'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              required
              disabled={busy || (mode === 'register' && !registrationEnabled)}
            />

            {mode === 'register' ? (
              <TextField
                fullWidth
                size="small"
                type="password"
                label={isEn ? 'Confirm Password' : '确认密码'}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                required
                disabled={busy || !registrationEnabled}
              />
            ) : null}

            {error ? <Alert severity="error">{error}</Alert> : null}

            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={
                busy ||
                !username.trim() ||
                !password ||
                (mode === 'register' && !confirmPassword)
              }
            >
              {mode === 'register'
                ? isEn
                  ? 'Create Account'
                  : '注册并进入'
                : isEn
                  ? 'Sign In'
                  : '登录'}
            </Button>
          </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
