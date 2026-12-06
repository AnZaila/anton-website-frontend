import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import { NavLink, Outlet } from 'react-router';
import { useMutation } from '@tanstack/react-query';

import { api, errorText } from '../../api/client';
import { setToken, useAdminToken } from '../../store/auth';
import { useTitle } from '../../utils/format';

const sections = [
  ['profile', '资料'],
  ['skills', '技能'],
  ['posts', '帖子'],
  ['projects', '项目'],
  ['games', '游戏'],
  ['anime', '番剧'],
  ['resume', '简历'],
] as const;

function LoginGate() {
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
    },
    onError: (err) => setError(errorText(err)),
  });

  return (
    <form
      className="grid max-w-md gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        login.mutate();
      }}
    >
      <h1>管理</h1>
      <p>输入管理密钥后，可以改资料、发帖、维护项目和收藏。</p>
      <TextField
        label="管理密钥"
        type="password"
        value={key}
        onChange={(event) => setKey(event.target.value)}
        autoComplete="current-password"
      />
      {error ? <Alert severity="error">{error}</Alert> : null}
      <div>
        <Button type="submit" variant="contained" disabled={login.isPending || key.length === 0}>
          进入
        </Button>
      </div>
    </form>
  );
}

export function ManageLayout() {
  const token = useAdminToken();
  useTitle('管理');

  return (
    <div className="wrap desk-page">
      {token ? (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h1 className="m-0">管理</h1>
            <Button variant="outlined" onClick={() => setToken(null)}>
              退出
            </Button>
          </div>
          <nav className="filter-row" aria-label="管理分区">
            {sections.map(([id, label]) => (
              <NavLink
                key={id}
                to={id}
                className={({ isActive }) => (isActive ? 'nav-chip is-on' : 'nav-chip')}
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <Outlet />
        </>
      ) : (
        <LoginGate />
      )}
    </div>
  );
}
