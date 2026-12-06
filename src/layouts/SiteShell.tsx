import { useState } from 'react';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import GitHubIcon from '@mui/icons-material/GitHub';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import CloseIcon from '@mui/icons-material/Close';
import MenuIcon from '@mui/icons-material/Menu';
import MovieOutlinedIcon from '@mui/icons-material/MovieOutlined';
import SportsEsportsOutlinedIcon from '@mui/icons-material/SportsEsportsOutlined';
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined';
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
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { useColorScheme } from '@mui/material/styles';
import { useQuery } from '@tanstack/react-query';
import { Link, Outlet, useLocation } from 'react-router';

import { getJson } from '../api/client';
import type { Profile } from '../api/types';

const links = [
  { to: '/', label: '主页', icon: HomeOutlinedIcon },
  { to: '/posts', label: '帖子', icon: ArticleOutlinedIcon },
  { to: '/projects', label: '项目', icon: WorkOutlineOutlinedIcon },
  { to: '/games', label: '游戏', icon: SportsEsportsOutlinedIcon },
  { to: '/anime', label: '番剧', icon: MovieOutlinedIcon },
  { to: '/resume', label: '简历', icon: DescriptionOutlinedIcon },
  { to: '/manage', label: '管理', icon: AdminPanelSettingsOutlinedIcon },
] as const;

function currentLink(pathname: string) {
  return (
    links.find((link) =>
      link.to === '/' ? pathname === '/' : pathname === link.to || pathname.startsWith(`${link.to}/`),
    ) ?? links[0]
  );
}

export function SiteShell() {
  const location = useLocation();
  const { mode, setMode } = useColorScheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const profile = useQuery({
    queryKey: ['profile'],
    queryFn: () => getJson<Profile>('/profile'),
  });
  const name = profile.data?.name || '主页';
  const current = currentLink(location.pathname);
  const dark = mode === 'dark';

  return (
    <>
      <a className="skip-link" href="#content">
        跳到内容
      </a>
      <AppBar position="sticky" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ position: 'relative' }}>
            <Typography
              component={Link}
              to="/"
              variant="h6"
              sx={{ color: 'text.primary', textDecoration: 'none', fontWeight: 600 }}
            >
              {name}
            </Typography>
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
              {links.map((link) => {
                const Icon = link.icon;
                const selected = link.to === current.to;
                return (
                  <Button
                    key={link.to}
                    component={Link}
                    to={link.to}
                    color={selected ? 'primary' : 'inherit'}
                    startIcon={<Icon />}
                    aria-current={selected ? 'page' : undefined}
                  >
                    {link.label}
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
              <Typography variant="h6">{name}</Typography>
              <IconButton aria-label="关闭菜单" onClick={() => setMenuOpen(false)}>
                <CloseIcon />
              </IconButton>
            </Stack>
            <List aria-label="主导航">
              {links.map((link) => {
                const Icon = link.icon;
                const selected = link.to === current.to;
                return (
                  <ListItemButton
                    key={link.to}
                    component={Link}
                    to={link.to}
                    selected={selected}
                    onClick={() => setMenuOpen(false)}
                  >
                    <ListItemIcon>
                      <Icon />
                    </ListItemIcon>
                    <ListItemText primary={link.label} />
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
            <Typography color="text.secondary">{profile.data?.name ?? ''}</Typography>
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
