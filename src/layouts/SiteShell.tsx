import { useState } from 'react';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import GitHubIcon from '@mui/icons-material/GitHub';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import MovieOutlinedIcon from '@mui/icons-material/MovieOutlined';
import SportsEsportsOutlinedIcon from '@mui/icons-material/SportsEsportsOutlined';
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';

import { getJson } from '../api/client';
import type { Profile } from '../api/types';
import { useThemeStore } from '../store/theme';

const links = [
  { to: '/', label: '主页', icon: HomeOutlinedIcon },
  { to: '/posts', label: '帖子', icon: ArticleOutlinedIcon },
  { to: '/projects', label: '项目', icon: WorkOutlineOutlinedIcon },
  { to: '/games', label: '游戏', icon: SportsEsportsOutlinedIcon },
  { to: '/anime', label: '番剧', icon: MovieOutlinedIcon },
  { to: '/resume', label: '简历', icon: DescriptionOutlinedIcon },
  { to: '/manage', label: '管理', icon: AdminPanelSettingsOutlinedIcon },
] as const;

function currentTab(pathname: string): string | false {
  const match = links.find((link) =>
    link.to === '/' ? pathname === '/' : pathname === link.to || pathname.startsWith(`${link.to}/`),
  );
  return match?.to ?? false;
}

export function SiteShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const mode = useThemeStore((state) => state.mode);
  const toggleMode = useThemeStore((state) => state.toggleMode);
  const profile = useQuery({
    queryKey: ['profile'],
    queryFn: () => getJson<Profile>('/profile'),
  });
  const name = profile.data?.name || '主页';
  const tab = currentTab(location.pathname);

  return (
    <>
      <a className="skip-link" href="#content">
        跳到内容
      </a>
      <AppBar position="sticky" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Container maxWidth="lg">
        <Toolbar disableGutters>
          <Typography
            component={Link}
            to="/"
            variant="h6"
            sx={{ color: 'text.primary', textDecoration: 'none', fontWeight: 600, mr: 2 }}
          >
            {name}
          </Typography>
          <Box sx={{ flex: 1 }} />
          <IconButton
            color="inherit"
            aria-label={mode === 'dark' ? '切换到浅色' : '切换到深色'}
            onClick={toggleMode}
          >
            {mode === 'dark' ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
          </IconButton>
          <IconButton
            color="inherit"
            aria-label="打开菜单"
            sx={{ display: { md: 'none' } }}
            onClick={() => setMenuOpen(true)}
          >
            <MenuIcon />
          </IconButton>
        </Toolbar>
        <Tabs
          value={tab}
          onChange={(_event, value: string) => navigate(value)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ display: { xs: 'none', md: 'flex' } }}
        >
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <Tab key={link.to} value={link.to} label={link.label} icon={<Icon />} iconPosition="start" />
            );
          })}
        </Tabs>
        </Container>
      </AppBar>
      <Drawer anchor="right" open={menuOpen} onClose={() => setMenuOpen(false)}>
        <List sx={{ width: 240 }} aria-label="主导航">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <ListItemButton
                key={link.to}
                selected={tab === link.to}
                onClick={() => {
                  setMenuOpen(false);
                  void navigate(link.to);
                }}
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
