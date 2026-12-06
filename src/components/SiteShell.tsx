import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { Profile } from '../api/types';

const links = [
  ['/', '主页'],
  ['/posts', '帖子'],
  ['/projects', '项目'],
  ['/games', '游戏'],
  ['/anime', '番剧'],
  ['/resume', '简历'],
  ['/manage', '管理'],
] as const;

export function SiteShell() {
  const location = useLocation();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === location.pathname;
  const profile = useQuery({
    queryKey: ['profile'],
    queryFn: () => getJson<Profile>('/profile'),
  });
  const name = profile.data?.name || '主页';

  return (
    <>
      <a className="skip-link" href="#content">
        跳到内容
      </a>
      <header className="site-nav">
        <div className="wrap nav-bar">
          <Link className="wordmark" to="/">
            {name}
          </Link>
          <button
            className="menu-button"
            type="button"
            aria-expanded={open}
            onClick={() => setOpenPath(open ? null : location.pathname)}
          >
            菜单
          </button>
          <nav className={open ? 'nav-links is-open' : 'nav-links'} aria-label="主导航">
            {links.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => (isActive ? 'nav-link is-current' : 'nav-link')}
                onClick={() => setOpenPath(null)}
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="site-main" id="content">
        <Outlet />
      </main>
      <footer className="site-foot">
        <div className="wrap foot-row">
          <p>{profile.data?.name ?? ''}</p>
          <div className="foot-links">
            {profile.data?.github ? (
              <a href={profile.data.github} target="_blank" rel="noreferrer">
                GitHub
              </a>
            ) : null}
            {profile.data?.email ? (
              <a href={`mailto:${profile.data.email}`}>{profile.data.email}</a>
            ) : null}
          </div>
        </div>
      </footer>
    </>
  );
}
