import { useEffect, useLayoutEffect, useState } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import GitHubIcon from '@mui/icons-material/GitHub';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import ArrowDropDownOutlinedIcon from '@mui/icons-material/ArrowDropDownOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import Menu from '@mui/material/Menu';
import NavMenuItem from '@mui/material/MenuItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { useColorScheme } from '@mui/material/styles';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router';
import { getJson, mediaSrc } from '../api/client';
import type { MenuItem, Profile } from '../api/types';
import { BackToTop } from '../components/BackToTop';
import { MenuGlyph } from '../components/MenuGlyph';
import { NavigationProgress } from '../components/NavigationProgress';
import { PageAccess } from '../components/PageAccess';
import { NavSkeleton } from '../components/Skeletons';
import { barePath, localizedPath, menuLabel, switchedPath, useI18n, type Locale } from '../i18n';
import { childMenus, currentItem, navMenus, sameBranch } from '../utils/menus';

function siteLogo(profile: Profile | undefined) {
  return profile?.logoUrl || '/logo.png';
}

function SiteMark({ name, logo, compact = false }: { name: string; logo: string; compact?: boolean }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
      <Box
        component="img"
        src={mediaSrc(logo)}
        alt=""
        sx={{ width: compact ? 24 : 32, height: compact ? 24 : 32, objectFit: 'contain', flexShrink: 0 }}
      />
      <Typography variant={compact ? 'body1' : 'h6'} color={compact ? 'text.secondary' : 'inherit'} sx={{ fontWeight: compact ? 400 : 600 }}>
        {name}
      </Typography>
    </Stack>
  );
}

function linkProps(path: string, locale: Locale) {
  if (path.startsWith('/')) return { component: Link, to: localizedPath(path, locale) };
  if (/^https?:\/\/\S+$/.test(path)) {
    return { component: 'a' as const, href: path, target: '_blank', rel: 'noreferrer' };
  }
  return {};
}

function NavBranch({
  item,
  items,
  current,
  locale,
}: {
  item: MenuItem;
  items: MenuItem[];
  current: MenuItem | undefined;
  locale: Locale;
}) {
  const children = childMenus(items, item);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const selected = sameBranch(item, current, items);
  const label = menuLabel(locale, item);
  if (children.length === 0) {
    return (
      <Button
        {...linkProps(item.path, locale)}
        color={selected ? 'primary' : 'inherit'}
        startIcon={<MenuGlyph name={item.icon} />}
        aria-current={selected ? 'page' : undefined}
      >
        {label}
      </Button>
    );
  }
  return (
    <>
      <Button
        color={selected ? 'primary' : 'inherit'}
        startIcon={<MenuGlyph name={item.icon} />}
        endIcon={<ArrowDropDownOutlinedIcon />}
        aria-haspopup="true"
        aria-expanded={anchor ? true : undefined}
        aria-current={selected ? 'page' : undefined}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        {label}
      </Button>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {item.path ? (
          <NavMenuItem {...linkProps(item.path, locale)} onClick={() => setAnchor(null)}>
            {label}
          </NavMenuItem>
        ) : null}
        {children.map((child) => (
          <NavMenuItem
            key={child.id}
            {...linkProps(child.path, locale)}
            selected={child.id === current?.id}
            onClick={() => setAnchor(null)}
          >
            {menuLabel(locale, child)}
          </NavMenuItem>
        ))}
      </Menu>
    </>
  );
}

function DrawerBranch({
  items,
  parentId,
  current,
  depth,
  locale,
  onClose,
}: {
  items: MenuItem[];
  parentId: string | null;
  current: MenuItem | undefined;
  depth: number;
  locale: Locale;
  onClose: () => void;
}) {
  return items
    .filter((item) => item.parentId === parentId)
    .map((item) => (
      <Box key={item.id}>
        <ListItemButton
          {...linkProps(item.path, locale)}
          selected={item.id === current?.id}
          sx={{ pl: 2 + depth * 2 }}
          onClick={onClose}
        >
          <ListItemIcon>
            <MenuGlyph name={item.icon} />
          </ListItemIcon>
          <ListItemText primary={menuLabel(locale, item)} />
        </ListItemButton>
        {item.path === '/manage' ? null : (
          <DrawerBranch
            items={items}
            parentId={item.id}
            current={current}
            depth={depth + 1}
            locale={locale}
            onClose={onClose}
          />
        )}
      </Box>
    ));
}

export function SiteShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { locale, t } = useI18n();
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
  const name = profile.data?.name || t.siteName;
  const logo = siteLogo(profile.data);
  const items = navMenus(menus.data?.items ?? []);
  const bare = barePath(location.pathname);
  const current = currentItem(bare, items);
  const dark = mode === 'dark';
  const mapFill = bare === '/places';
  const [raised, setRaised] = useState(false);
  const lifted = raised || mapFill;

  useEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    return () => {
      history.scrollRestoration = previous;
    };
  }, []);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [location.pathname]);

  useEffect(() => {
    const update = () => setRaised(window.scrollY > 12);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [location.pathname]);

  useEffect(() => {
    document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN';
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.description);
  }, [locale, t.description]);

  useEffect(() => {
    const href = profile.data?.logoUrl
      ? `/api/profile/favicon.ico?v=${encodeURIComponent(profile.data.updatedAt)}`
      : '/favicon.ico';
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = 'image/x-icon';
    link.href = href;
  }, [profile.data?.logoUrl, profile.data?.updatedAt]);

  return (
    <Box
      sx={
        mapFill ? { height: '100vh', display: 'flex', flexDirection: 'column' } : undefined
      }
    >
      <NavigationProgress />
      <a className="skip-link" href="#content">
        {t.skip}
      </a>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{
          height: 0,
          display: 'flow-root',
          overflow: 'visible',
          bgcolor: 'transparent',
          backgroundImage: 'none',
          boxShadow: 'none',
          border: 0,
        }}
      >
        <Container
          maxWidth={false}
          disableGutters
          sx={(theme) => ({
            mx: 'auto',
            mt: lifted ? 1.5 : { xs: 2, sm: 3 },
            height: lifted ? 56 : { xs: 64, sm: 72 },
            width: lifted
              ? { xs: 'calc(100% - 16px)', sm: 'min(1120px, calc(100% - 24px))' }
              : { xs: 'calc(100% - 16px)', md: 'min(1280px, calc(100% - 48px))' },
            px: lifted ? { xs: 1, sm: 1.5 } : { xs: 2, md: 3 },
            borderRadius: 999,
            border: '1px solid',
            borderColor: lifted ? 'divider' : 'transparent',
            bgcolor: lifted ? 'rgba(var(--mui-palette-background-paperChannel) / 0.25)' : 'transparent',
            backdropFilter: lifted ? 'blur(12px)' : 'blur(0px)',
            WebkitBackdropFilter: lifted ? 'blur(12px)' : 'blur(0px)',
            boxShadow: lifted
              ? '0 1px 2px rgba(21, 21, 21, 0.04), 0 8px 24px -8px rgba(21, 21, 21, 0.16)'
              : '0 1px 2px rgba(21, 21, 21, 0), 0 8px 24px -8px rgba(21, 21, 21, 0)',
            transition:
              'margin-top 500ms cubic-bezier(0.22, 1, 0.36, 1), height 500ms cubic-bezier(0.22, 1, 0.36, 1), width 500ms cubic-bezier(0.22, 1, 0.36, 1), padding 500ms cubic-bezier(0.22, 1, 0.36, 1), background-color 500ms cubic-bezier(0.22, 1, 0.36, 1), border-color 500ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 500ms cubic-bezier(0.22, 1, 0.36, 1), backdrop-filter 500ms cubic-bezier(0.22, 1, 0.36, 1)',
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
            ...theme.applyStyles('dark', {
              boxShadow: lifted
                ? '0 1px 2px rgba(0, 0, 0, 0.4), 0 8px 24px -8px rgba(0, 0, 0, 0.55)'
                : 'none',
            }),
          })}
        >
          <Toolbar
            disableGutters
            sx={{ position: 'relative', containerType: 'inline-size', height: '100%', minHeight: '0 !important' }}
          >
            {profile.isPending ? (
              <Skeleton width={120} height={32} />
            ) : (
              <Box component={Link} to={localizedPath('/', locale)} sx={{ color: 'text.primary', textDecoration: 'none' }}>
                <SiteMark name={name} logo={logo} />
              </Box>
            )}
            <Stack
              component="nav"
              direction="row"
              aria-label={t.nav}
              sx={{
                display: 'none',
                '@container (min-width: 1080px)': { display: 'flex' },
                position: 'absolute',
                left: '50%',
                width: 'max-content',
                transform: 'translateX(-50%)',
                alignItems: 'center',
                '& .MuiButton-root': { whiteSpace: 'nowrap', flexShrink: 0 },
              }}
            >
              {menus.isPending ? <NavSkeleton /> : null}
              {items
                .filter((item) => item.parentId == null)
                .map((item) => (
                  <NavBranch key={item.id} item={item} items={items} current={current} locale={locale} />
                ))}
            </Stack>
            <Box sx={{ flex: 1 }} />
            <IconButton
              color="inherit"
              aria-label={dark ? t.themeToLight : t.themeToDark}
              onClick={() => setMode(dark ? 'light' : 'dark')}
            >
              {dark ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
            </IconButton>
            <Button
              color="inherit"
              aria-label={t.switchLang}
              onClick={() => navigate(switchedPath(location.pathname, location.search, location.hash))}
              sx={{ minWidth: 40, px: 1, fontWeight: 700 }}
            >
              {t.switchMark}
            </Button>
            {profile.isPending ? <Skeleton variant="circular" width={40} height={40} /> : null}
            {profile.data?.github ? (
              <IconButton
                component="a"
                href={profile.data.github}
                target="_blank"
                rel="noreferrer"
                color="inherit"
                aria-label="GitHub"
              >
                <GitHubIcon />
              </IconButton>
            ) : null}
            <IconButton
              color="inherit"
              aria-label={t.openMenu}
              aria-expanded={menuOpen}
              aria-controls="site-nav"
              sx={{ '@container (min-width: 1080px)': { display: 'none' } }}
              onClick={() => setMenuOpen(true)}
            >
              <MenuIcon />
            </IconButton>
          </Toolbar>
          <Drawer
            id="site-nav"
            anchor="right"
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            slotProps={{ paper: { sx: { width: 'min(20rem, 100%)' } } }}
          >
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1 }}>
              {profile.isPending ? <Skeleton width={120} height={32} /> : <SiteMark name={name} logo={logo} />}
              <IconButton aria-label={t.closeMenu} onClick={() => setMenuOpen(false)}>
                <CloseIcon />
              </IconButton>
            </Stack>
            <List aria-label={t.nav}>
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
              {menus.isPending ? null : (
                <DrawerBranch
                  items={items}
                  parentId={null}
                  current={current}
                  depth={0}
                  locale={locale}
                  onClose={() => setMenuOpen(false)}
                />
              )}
            </List>
          </Drawer>
        </Container>
      </AppBar>
      <Container
        component="main"
        id="content"
        maxWidth={mapFill ? false : 'lg'}
        disableGutters={mapFill}
        sx={
          mapFill
            ? { flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden', p: 0 }
            : { pt: { xs: 13, sm: 15 }, pb: 4 }
        }
      >
        <PageAccess />
      </Container>
      {mapFill ? null : <BackToTop />}
      {mapFill ? null : (
        <Box component="footer" sx={{ borderTop: 1, borderColor: 'divider', py: 3 }}>
          <Container maxWidth="lg">
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                {profile.isPending ? (
                  <Skeleton width={72} />
                ) : (
                  <SiteMark name={profile.data?.name ?? ''} logo={logo} compact />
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
              <Typography
                component="a"
                href="https://beian.miit.gov.cn/"
                target="_blank"
                rel="noreferrer"
                variant="body2"
                color="text.secondary"
                sx={{ alignSelf: 'center', textDecoration: 'none' }}
              >
                湘ICP备2026062852号-1
              </Typography>
            </Stack>
          </Container>
        </Box>
      )}
    </Box>
  );
}
