import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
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
import { AccountMenu } from '../components/AccountMenu';
import { AppearancePopover } from '../components/AppearancePopover';
import { BackgroundStage } from '../components/background/BackgroundStage';
import { ImageLightbox } from '../components/ImageLightbox';
import { MenuGlyph } from '../components/MenuGlyph';
import { NavigationProgress } from '../components/NavigationProgress';
import { NotificationCenter } from '../components/NotificationCenter';
import { PageAccess } from '../components/PageAccess';
import { NavSkeleton } from '../components/Skeletons';
import { NoticeBar } from '../components/manage/Bits';
import { useSession } from '../hooks/usePermission';
import { useWeather } from '../hooks/useWeather';
import { barePath, localizedPath, menuLabel, switchedPath, useI18n, type Locale } from '../i18n';
import { isReducedMotion, useAppearanceStore } from '../store/appearance';
import { enterGuestMode, loadPinyinForUser } from '../store/pinyin';
import { childMenus, currentItem, navMenus, sameBranch } from '../utils/menus';
import { cacheSunTimes, isSolarDaytime } from '../utils/weather';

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
        sx={{
          width: compact ? 22 : 30,
          height: compact ? 22 : 30,
          objectFit: 'contain',
          flexShrink: 0,
          borderRadius: 1,
          transition: 'transform 260ms var(--ease-out-expo)',
          'a:hover &': { transform: 'scale(1.06) rotate(-3deg)' },
        }}
      />
      <Typography
        variant={compact ? 'body2' : 'h6'}
        color={compact ? 'text.secondary' : 'inherit'}
        sx={{ fontWeight: compact ? 500 : 700, letterSpacing: '-0.02em' }}
      >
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

const navButtonSx = {
  borderRadius: 999,
  px: 1.5,
  py: 0.75,
  minHeight: 36,
  position: 'relative',
  zIndex: 1,
  fontWeight: 500,
  '&[aria-current="page"]': {
    fontWeight: 600,
  },
  '&:hover': {
    bgcolor: 'action.hover',
  },
} as const;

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
        sx={navButtonSx}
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
        endIcon={
          <ArrowDropDownOutlinedIcon
            sx={{
              transition: 'transform 220ms var(--ease-out-expo)',
              transform: anchor ? 'rotate(180deg)' : 'none',
            }}
          />
        }
        aria-haspopup="true"
        aria-expanded={anchor ? true : undefined}
        aria-current={selected ? 'page' : undefined}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={navButtonSx}
      >
        {label}
      </Button>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} disableScrollLock>
        {item.path && !children.some((child) => child.path === item.path) ? (
          <NavMenuItem {...linkProps(item.path, locale)} onClick={() => setAnchor(null)} sx={{ borderRadius: 1.5, mx: 0.5 }}>
            {label}
          </NavMenuItem>
        ) : null}
        {children.map((child) => (
          <NavMenuItem
            key={child.id}
            {...linkProps(child.path, locale)}
            selected={child.id === current?.id}
            onClick={() => setAnchor(null)}
            sx={{ borderRadius: 1.5, mx: 0.5 }}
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
          sx={{ pl: 2 + depth * 2, mx: 1, my: 0.25, borderRadius: 2 }}
          onClick={onClose}
        >
          <ListItemIcon sx={{ minWidth: 36 }}>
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
  const autoDayNight = useAppearanceStore((state) => state.autoDayNight);
  const setAutoDayNight = useAppearanceStore((state) => state.setAutoDayNight);
  const { query: weatherQuery } = useWeather();
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const profile = useQuery({
    queryKey: ['profile'],
    queryFn: () => getJson<Profile>('/profile'),
    staleTime: 10 * 60 * 1000,
  });
  const menus = useQuery({
    queryKey: ['menus'],
    queryFn: () => getJson<{ items: MenuItem[] }>('/menus'),
    staleTime: 5 * 60 * 1000,
  });
  const session = useSession();
  const syncedUserRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (session.isPending) return;
    const uid = session.data?.user?.id ?? null;
    if (syncedUserRef.current === uid) return;
    syncedUserRef.current = uid;
    if (uid) {
      void loadPinyinForUser(uid);
    } else {
      enterGuestMode();
    }
  }, [session.isPending, session.data?.user?.id]);
  const name = profile.data?.name || t.siteName;
  const logo = siteLogo(profile.data);
  const items = navMenus(menus.data?.items ?? []);
  const bare = barePath(location.pathname);
  const current = currentItem(bare, items);
  const dark = mode === 'dark';
  const mapFill = bare === '/places';
  const [raised, setRaised] = useState(false);
  const lifted = raised || mapFill;

  const measureIndicator = useCallback(() => {
    const nav = navRef.current;
    if (!nav) return;
    const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
    if (!active || active.offsetWidth === 0) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    setIndicator({
      left: active.offsetLeft,
      width: active.offsetWidth,
      ready: true,
    });
  }, []);

  useLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator, current?.id, locale, items.length, menus.isPending]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const observer = new ResizeObserver(measureIndicator);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [measureIndicator]);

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

  // Cache real sunrise/sunset times & auto-sync light/dark theme with day/night when enabled
  useEffect(() => {
    const sunrise = weatherQuery.data?.sunrise;
    const sunset = weatherQuery.data?.sunset;
    if (sunrise && sunset) cacheSunTimes(sunrise, sunset);
    if (!autoDayNight) return;

    const sync = () => {
      const desired = isSolarDaytime(new Date(), sunrise, sunset) ? 'light' : 'dark';
      if (mode !== desired) setMode(desired);
    };
    sync();
    const timer = window.setInterval(sync, 60_000);
    return () => window.clearInterval(timer);
  }, [autoDayNight, mode, setMode, weatherQuery.data?.sunrise, weatherQuery.data?.sunset]);

  function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
    const next = dark ? 'light' : 'dark';
    if (autoDayNight) setAutoDayNight(false);
    const reduced = isReducedMotion();
    const doc = document as Document & {
      startViewTransition?: (callback: () => void) => { ready: Promise<void> };
    };
    if (!doc.startViewTransition || reduced) {
      setMode(next);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX || rect.left + rect.width / 2;
    const y = event.clientY || rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        setMode(next);
      });
    });
    void transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 600,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    });
  }

  return (
    <Box
      sx={
        mapFill
          ? { height: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }
          : { minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }
      }
    >
      {mapFill ? null : (
        <>
          <Box className="site-ambient" aria-hidden="true" />
          <BackgroundStage />
        </>
      )}
      <NavigationProgress />
      <ImageLightbox />
      <NoticeBar />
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
            px: lifted ? { xs: 1.25, sm: 1.75 } : { xs: 2, md: 3 },
            borderRadius: 999,
            border: '1px solid',
            borderColor: lifted ? 'divider' : 'transparent',
            bgcolor: lifted ? 'var(--surface-elevated)' : 'transparent',
            backdropFilter: lifted ? 'blur(18px) saturate(180%)' : 'blur(0px)',
            WebkitBackdropFilter: lifted ? 'blur(18px) saturate(180%)' : 'blur(0px)',
            boxShadow: lifted
              ? '0 1px 2px rgba(24, 24, 27, 0.04), 0 12px 32px -12px rgba(24, 24, 27, 0.16)'
              : '0 1px 2px rgba(24, 24, 27, 0), 0 12px 32px -12px rgba(24, 24, 27, 0)',
            transition:
              'margin-top 500ms cubic-bezier(0.22, 1, 0.36, 1), height 500ms cubic-bezier(0.22, 1, 0.36, 1), width 500ms cubic-bezier(0.22, 1, 0.36, 1), padding 500ms cubic-bezier(0.22, 1, 0.36, 1), background-color 500ms cubic-bezier(0.22, 1, 0.36, 1), border-color 500ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 500ms cubic-bezier(0.22, 1, 0.36, 1), backdrop-filter 500ms cubic-bezier(0.22, 1, 0.36, 1)',
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
            ...theme.applyStyles('dark', {
              borderColor: lifted ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
              boxShadow: lifted
                ? 'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 12px 32px -10px rgba(0, 0, 0, 0.65)'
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
              ref={navRef}
              component="nav"
              direction="row"
              spacing={0.5}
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
              <Box
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: 0,
                  borderRadius: 999,
                  bgcolor: 'action.selected',
                  pointerEvents: 'none',
                  zIndex: 0,
                  opacity: indicator.ready ? 1 : 0,
                  width: indicator.width,
                  transform: `translateX(${indicator.left}px)`,
                  transition:
                    'transform 360ms cubic-bezier(0.22, 1, 0.36, 1), width 360ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
                  '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
                }}
              />
              {menus.isPending ? <NavSkeleton /> : null}
              {items
                .filter((item) => item.parentId == null)
                .map((item) => (
                  <NavBranch key={item.id} item={item} items={items} current={current} locale={locale} />
                ))}
            </Stack>
            <Box sx={{ flex: 1 }} />
            <AppearancePopover />
            <IconButton
              color="inherit"
              aria-label={dark ? t.themeToLight : t.themeToDark}
              onClick={toggleTheme}
              sx={{
                '& svg': {
                  transition: 'transform 380ms var(--ease-spring)',
                },
                '&:hover svg': {
                  transform: 'rotate(20deg) scale(1.08)',
                },
              }}
            >
              {dark ? <LightModeOutlinedIcon fontSize="small" /> : <DarkModeOutlinedIcon fontSize="small" />}
            </IconButton>
            <Button
              color="inherit"
              aria-label={t.switchLang}
              onClick={() => navigate(switchedPath(location.pathname, location.search, location.hash))}
              sx={{
                minWidth: 38,
                px: 1,
                borderRadius: 999,
                fontWeight: 700,
                fontFamily: 'var(--font-mono)',
                fontSize: '0.8rem',
              }}
            >
              {t.switchMark}
            </Button>
            {profile.isPending ? <Skeleton variant="circular" width={36} height={36} /> : null}
            {profile.data?.github ? (
              <IconButton
                component="a"
                href={profile.data.github}
                target="_blank"
                rel="noreferrer"
                color="inherit"
                aria-label="GitHub"
              >
                <GitHubIcon fontSize="small" />
              </IconButton>
            ) : null}
            <NotificationCenter />
            <AccountMenu />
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
            slotProps={{
              paper: {
                sx: {
                  width: 'min(20rem, 100%)',
                  backgroundImage: 'none',
                  borderLeft: 1,
                  borderColor: 'divider',
                },
              },
            }}
          >
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.5 }}>
              {profile.isPending ? <Skeleton width={120} height={32} /> : <SiteMark name={name} logo={logo} />}
              <IconButton aria-label={t.closeMenu} onClick={() => setMenuOpen(false)}>
                <CloseIcon />
              </IconButton>
            </Stack>
            <List aria-label={t.nav} sx={{ pt: 0.5 }}>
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
            ? { flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden', p: 0, position: 'relative', zIndex: 1 }
            : { flex: 1, pt: { xs: 13, sm: 15 }, pb: 8, position: 'relative', zIndex: 1 }
        }
      >
        <PageAccess />
      </Container>
      {mapFill ? null : (
        <Box component="footer" sx={{ borderTop: 1, borderColor: 'divider', py: 3.5, position: 'relative', zIndex: 1 }}>
          <Container maxWidth="lg">
            <Stack spacing={1.5}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
              >
                {profile.isPending ? (
                  <Skeleton width={72} />
                ) : (
                  <SiteMark name={profile.data?.name ?? ''} logo={logo} compact />
                )}
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  {profile.data?.github ? (
                    <IconButton
                      component="a"
                      href={profile.data.github}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="GitHub"
                      size="small"
                      sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary' } }}
                    >
                      <GitHubIcon fontSize="small" />
                    </IconButton>
                  ) : null}
                  {profile.data?.email ? (
                    <Typography
                      component="a"
                      href={`mailto:${profile.data.email}`}
                      variant="body2"
                      color="text.secondary"
                      sx={{
                        textDecoration: 'none',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.82rem',
                        transition: 'color 180ms ease',
                        '&:hover': { color: 'primary.main' },
                      }}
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
                variant="caption"
                color="text.disabled"
                sx={{
                  alignSelf: 'center',
                  textDecoration: 'none',
                  transition: 'color 180ms ease',
                  '&:hover': { color: 'text.secondary' },
                }}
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
