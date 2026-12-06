import { useState } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import GitHubIcon from '@mui/icons-material/GitHub';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { useColorScheme } from '@mui/material/styles';
import { useQuery } from '@tanstack/react-query';
import { Link, Outlet, useLocation } from 'react-router';

import { getJson } from '../api/client';
import type { MenuItem, Profile } from '../api/types';
import { MenuGlyph } from '../components/MenuGlyph';
import { NavSkeleton } from '../components/Skeletons';

function matches(pathname: string, path: string) {
  if (!path.startsWith('/')) return false;
  if (path === '/') return pathname === '/';
  return pathname === path || pathname.startsWith(`${path}/`);
}

function currentItem(pathname: string, items: MenuItem[]) {
  return items
    .filter((item) => matches(pathname, item.path))
    .sort((left, right) => right.path.length - left.path.length)[0];
}

export function SiteShell() {
  const location = useLocation();
  const { mode, setMode } = useColorScheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const profile = useQuery({
    queryKey: ['profile'],
    queryFn: () => getJson<Profile>('/profile'),
  });
  const menus = useQuery({
    queryKey: ['menus'],
    queryFn: () => getJson<{ items: MenuItem[] }>('/menus'),
  });
  const name = profile.data?.name || '主页';
  const items = menus.data?.items ?? [];
  const current = currentItem(location.pathname, items);
  const dark = mode === 'dark';

  return (
    <>
      <a className="skip-link" href="#content">
        跳到内容
      </a>
      <AppBar position="sticky" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ position: 'relative' }}>
            {profile.isPending ? (
              <Skeleton width={88} height={32} />
            ) : (
              <Typography
                component={Link}
                to="/"
                variant="h6"
                sx={{ color: 'text.primary', textDecoration: 'none', fontWeight: 600 }}
              >
                {name}
              </Typography>
            )}
            <Stack
              component="nav"
              direction="row"
              aria-label="主导航"
              sx={{
                display: { xs: 'none', md: 'flex' },
                position: 'absolute',
                left: '50%',
                transform: 'translateX(-50%)',
                alignItems: 'center',
              }}
            >
              {menus.isPending ? <NavSkeleton /> : null}
              {items.map((item) => {
                const selected = item.id === current?.id;
                const internal = item.path.startsWith('/');
                return (
                  <Button
                    key={item.id}
                    {...(internal
                      ? { component: Link, to: item.path }
                      : { component: 'a', href: item.path, target: '_blank', rel: 'noreferrer' })}
                    color={selected ? 'primary' : 'inherit'}
                    startIcon={<MenuGlyph name={item.icon} />}
                    aria-current={selected ? 'page' : undefined}
                  >
                    {item.label}
                  </Button>
                );
              })}
            </Stack>
            <Box sx={{ flex: 1 }} />
            <IconButton
              color="inherit"
              aria-label="打开菜单"
              aria-expanded={menuOpen}
              aria-controls="site-nav"
              sx={{ display: { md: 'none' } }}
              onClick={() => setMenuOpen(true)}
            >
              <MenuIcon />
            </IconButton>
            <IconButton
              color="inherit"
              aria-label={dark ? '切换到浅色' : '切换到深色'}
              onClick={() => setMode(dark ? 'light' : 'dark')}
            >
              {dark ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
            </IconButton>
          </Toolbar>
          <Drawer
            id="site-nav"
            anchor="top"
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            slotProps={{ paper: { sx: { width: '100%', height: '100%' } } }}
          >
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1 }}>
              {profile.isPending ? <Skeleton width={88} height={32} /> : <Typography variant="h6">{name}</Typography>}
              <IconButton aria-label="关闭菜单" onClick={() => setMenuOpen(false)}>
                <CloseIcon />
              </IconButton>
            </Stack>
            <List aria-label="主导航">
              {menus.isPending
                ? Array.from({ length: 6 }, (_, index) => (
                    <ListItemButton key={index} disabled>
                      <ListItemIcon>
                        <Skeleton variant="circular" width={24} height={24} />
                      </ListItemIcon>
                      <ListItemText primary={<Skeleton width={96} />} />
                    </ListItemButton>
                  ))
                : null}
              {items.map((item) => {
                const selected = item.id === current?.id;
                const internal = item.path.startsWith('/');
                return (
                  <ListItemButton
                    key={item.id}
                    {...(internal
                      ? { component: Link, to: item.path }
                      : { component: 'a', href: item.path, target: '_blank', rel: 'noreferrer' })}
                    selected={selected}
                    onClick={() => setMenuOpen(false)}
                  >
                    <ListItemIcon>
                      <MenuGlyph name={item.icon} />
                    </ListItemIcon>
                    <ListItemText primary={item.label} />
                  </ListItemButton>
                );
              })}
            </List>
          </Drawer>
        </Container>
      </AppBar>
      <Container component="main" id="content" maxWidth="lg" sx={{ py: 4 }}>
        <Outlet />
      </Container>
      <Box component="footer" sx={{ borderTop: 1, borderColor: 'divider', py: 3 }}>
        <Container maxWidth="lg">
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            {profile.isPending ? (
              <Skeleton width={72} />
            ) : (
              <Typography color="text.secondary">{profile.data?.name ?? ''}</Typography>
            )}
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              {profile.data?.github ? (
                <IconButton
                  component="a"
                  href={profile.data.github}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                >
                  <GitHubIcon />
                </IconButton>
              ) : null}
              {profile.data?.email ? (
                <Typography
                  component="a"
                  href={`mailto:${profile.data.email}`}
                  color="text.secondary"
                  sx={{ textDecoration: 'none' }}
                >
                  {profile.data.email}
                </Typography>
              ) : null}
            </Stack>
          </Stack>
        </Container>
      </Box>
    </>
  );
}
