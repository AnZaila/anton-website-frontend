import '../../styles/pinyin.css';

import CloudDoneOutlinedIcon from '@mui/icons-material/CloudDoneOutlined';
import CloudOffOutlinedIcon from '@mui/icons-material/CloudOffOutlined';
import CloudSyncOutlinedIcon from '@mui/icons-material/CloudSyncOutlined';
import LocalFireDepartmentOutlinedIcon from '@mui/icons-material/LocalFireDepartmentOutlined';
import StarOutlineOutlinedIcon from '@mui/icons-material/StarOutlineOutlined';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link, Outlet, useLocation } from 'react-router';

import { getJson } from '../../api/client';
import type { MenuItem } from '../../api/types';
import { MenuGlyph } from '../../components/MenuGlyph';
import { useSession } from '../../hooks/usePermission';
import { barePath, menuLabel, useI18n } from '../../i18n';
import { usePinyinStore } from '../../store/pinyin';
import { navMenus } from '../../utils/menus';

const FALLBACK_NAV = [
  { id: 'fb-home', label: '学习路径', path: '/pinyin', icon: 'route' },
  { id: 'fb-chart', label: '拼音表与拼读', path: '/pinyin/chart', icon: 'grid_view' },
  { id: 'fb-listen', label: '听音写拼音', path: '/pinyin/listen', icon: 'hearing' },
  { id: 'fb-typing', label: '拼音打字', path: '/pinyin/typing', icon: 'keyboard' },
  { id: 'fb-mistakes', label: '错题复习', path: '/pinyin/mistakes', icon: 'fact_check' },
];

export function PinyinLayout() {
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  const location = useLocation();
  const session = useSession();
  const xp = usePinyinStore((s) => s.xp);
  const streakDays = usePinyinStore((s) => s.streakDays);
  const mistakeCount = usePinyinStore((s) => s.mistakes.length);
  const syncStatus = usePinyinStore((s) => s.syncStatus);

  // Pull manageable Pinyin menus from backend /menus so admin changes take effect immediately
  const menus = useQuery({
    queryKey: ['menus'],
    queryFn: () => getJson<{ items: MenuItem[] }>('/menus'),
  });

  const visibleMenus = navMenus(menus.data?.items ?? []);
  const pinyinDir = visibleMenus.find((m) => m.kind === 'directory' && m.path === '/pinyin');
  const dynamicChildren = pinyinDir
    ? visibleMenus
        .filter((m) => m.parentId === pinyinDir.id)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id))
    : [];

  const subItems =
    dynamicChildren.length > 0
      ? dynamicChildren.map((m) => ({
          id: m.id,
          label: menuLabel(locale, m),
          path: m.path,
          icon: m.icon,
        }))
      : FALLBACK_NAV.map((m) => ({
          ...m,
          label: menuLabel(locale, m),
        }));

  const currentBare = barePath(location.pathname);
  const signedIn = Boolean(session.data?.user);

  function isActive(target: string) {
    if (target === '/pinyin') {
      return currentBare === '/pinyin' || currentBare.startsWith('/pinyin/lesson/');
    }
    return currentBare === target || currentBare.startsWith(`${target}/`);
  }

  return (
    <Box className="pinyin-studio">
      <header className="pinyin-topbar">
        <Link to={path('/pinyin')} className="pinyin-brand">
          <span className="pinyin-brand-badge" aria-hidden="true">
            āá
          </span>
          <div>
            <Typography
              component="div"
              sx={{ fontWeight: 800, fontSize: '1.08rem', lineHeight: 1.15, color: 'var(--py-ink)' }}
            >
              {isEn ? 'Pinyin Studio' : '成人拼音工坊'}
            </Typography>
            <Typography component="div" sx={{ fontSize: '0.78rem', color: 'var(--py-ink-muted)' }}>
              {isEn ? 'Zero-to-Fluent Listening & Typing' : '零基础系统拼读 · 听写 · 打字'}
            </Typography>
          </div>
        </Link>

        <nav className="pinyin-subnav" aria-label={isEn ? 'Pinyin sections' : '拼音学习导航'}>
          {subItems.map((item) => (
            <Link
              key={item.id}
              to={path(item.path)}
              className={`pinyin-nav-pill${isActive(item.path) ? ' active' : ''}`}
            >
              <MenuGlyph name={item.icon} />
              <span>{item.label}</span>
              {item.path === '/pinyin/mistakes' && mistakeCount > 0 ? (
                <Box
                  component="span"
                  sx={{
                    ml: 0.25,
                    px: 0.75,
                    py: 0.1,
                    borderRadius: 999,
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    bgcolor: 'var(--py-coral)',
                    color: '#fff',
                  }}
                >
                  {mistakeCount}
                </Box>
              ) : null}
            </Link>
          ))}
        </nav>

        <div className="pinyin-hud">
          <span className="pinyin-stat-pill" title={isEn ? 'Experience points' : '累计学习经验'}>
            <StarOutlineOutlinedIcon sx={{ fontSize: 17, color: 'var(--py-amber)' }} />
            <span>{xp} XP</span>
          </span>
          <span className="pinyin-stat-pill" title={isEn ? 'Study streak' : '连续学习天数'}>
            <LocalFireDepartmentOutlinedIcon sx={{ fontSize: 17, color: 'var(--py-coral)' }} />
            <span>{isEn ? `${streakDays}d` : `${streakDays} 天`}</span>
          </span>

          {signedIn ? (
            <span
              className={`pinyin-stat-pill ${syncStatus === 'error' ? 'sync-guest' : 'sync-ok'}`}
              title={isEn ? 'Cloud progress sync status' : '云端进度同步状态'}
            >
              {syncStatus === 'syncing' ? (
                <CloudSyncOutlinedIcon sx={{ fontSize: 16 }} />
              ) : syncStatus === 'error' ? (
                <CloudOffOutlinedIcon sx={{ fontSize: 16 }} />
              ) : (
                <CloudDoneOutlinedIcon sx={{ fontSize: 16 }} />
              )}
              <span>
                {syncStatus === 'syncing'
                  ? isEn
                    ? 'Syncing'
                    : '同步中'
                  : syncStatus === 'error'
                    ? isEn
                      ? 'Offline'
                      : '本地暂存'
                    : isEn
                      ? 'Synced'
                      : '云端已同步'}
              </span>
            </span>
          ) : (
            <Link
              to={`${path('/login')}?next=${encodeURIComponent(location.pathname)}`}
              className="pinyin-stat-pill sync-guest"
            >
              <CloudOffOutlinedIcon sx={{ fontSize: 16 }} />
              <span>{isEn ? 'Sign in to sync' : '登录同步云端'}</span>
            </Link>
          )}
        </div>
      </header>

      <Outlet />
    </Box>
  );
}
