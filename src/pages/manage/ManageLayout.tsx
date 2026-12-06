import { useState } from 'react';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import MovieOutlinedIcon from '@mui/icons-material/MovieOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import SportsEsportsOutlinedIcon from '@mui/icons-material/SportsEsportsOutlined';
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, Outlet, useLocation } from 'react-router';

import { api, errorText } from '../../api/client';
import { setToken, useAdminToken } from '../../store/auth';
import { useTitle } from '../../utils/format';

const sections = [
  { id: 'menus', label: '菜单', icon: MenuIcon },
  { id: 'profile', label: '资料', icon: PersonOutlinedIcon },
  { id: 'skills', label: '技能', icon: CodeOutlinedIcon },
  { id: 'posts', label: '帖子', icon: ArticleOutlinedIcon },
  { id: 'projects', label: '项目', icon: WorkOutlineOutlinedIcon },
  { id: 'games', label: '游戏', icon: SportsEsportsOutlinedIcon },
  { id: 'anime', label: '番剧', icon: MovieOutlinedIcon },
  { id: 'resume', label: '简历', icon: DescriptionOutlinedIcon },
] as const;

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
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  useTitle('管理');
  const current = sections.find((section) => location.pathname.endsWith(`/manage/${section.id}`)) ?? sections[0];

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
      <Stack
        component="nav"
        direction="row"
        spacing={1}
        useFlexGap
        aria-label="管理分区"
        sx={{ display: { xs: 'none', md: 'flex' }, flexWrap: 'wrap' }}
      >
        {sections.map((section) => {
          const Icon = section.icon;
          const selected = section.id === current.id;
          return (
            <Button
              key={section.id}
              component={Link}
              to={`/manage/${section.id}`}
              variant={selected ? 'contained' : 'outlined'}
              startIcon={<Icon />}
              aria-current={selected ? 'page' : undefined}
            >
              {section.label}
            </Button>
          );
        })}
      </Stack>
      <Box sx={{ display: { md: 'none' } }}>
        <Button
          variant="outlined"
          startIcon={<MenuIcon />}
          aria-haspopup="true"
          aria-expanded={anchor ? true : undefined}
          aria-controls={anchor ? 'manage-nav' : undefined}
          onClick={(event) => setAnchor(event.currentTarget)}
        >
          {current.label}
        </Button>
        <Menu id="manage-nav" anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
          {sections.map((section) => {
            const Icon = section.icon;
            return (
              <MenuItem
                key={section.id}
                component={Link}
                to={`/manage/${section.id}`}
                selected={section.id === current.id}
                onClick={() => setAnchor(null)}
              >
                <ListItemIcon>
                  <Icon fontSize="small" />
                </ListItemIcon>
                <ListItemText>{section.label}</ListItemText>
              </MenuItem>
            );
          })}
        </Menu>
      </Box>
      <Outlet />
    </Stack>
  );
}
