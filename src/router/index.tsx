import type { ReactElement } from 'react';
import { Navigate, createBrowserRouter, RouterProvider } from 'react-router';

import { SiteShell } from '../layouts/SiteShell';
import { ArcadeGamePage } from '../pages/ArcadeGamePage';
import { ArcadePage } from '../pages/ArcadePage';
import { ForbiddenPage } from '../pages/ForbiddenPage';
import { HomePage } from '../pages/HomePage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { PlacesPage } from '../pages/PlacesPage';
import { PostPage } from '../pages/PostPage';
import { PostsPage } from '../pages/PostsPage';
import { ProjectPage } from '../pages/ProjectPage';
import { ProjectsPage } from '../pages/ProjectsPage';
import { ResumePage } from '../pages/ResumePage';
import { ShelfDetailPage } from '../pages/ShelfDetailPage';
import { ShelfPage } from '../pages/ShelfPage';
import { ManageLayout } from '../pages/manage/ManageLayout';
import { MarqueePanel } from '../pages/manage/MarqueePanel';
import { MenusPanel } from '../pages/manage/MenusPanel';
import { PlacesPanel } from '../pages/manage/PlacesPanel';
import { PostsPanel } from '../pages/manage/PostsPanel';
import { ProfilePanel } from '../pages/manage/ProfilePanel';
import { ProjectsPanel } from '../pages/manage/ProjectsPanel';
import { ResumePanel } from '../pages/manage/ResumePanel';
import { RolesPanel } from '../pages/manage/RolesPanel';
import { ShelfPanel } from '../pages/manage/ShelfPanel';
import { SkillsPanel } from '../pages/manage/SkillsPanel';

function page(path: string, element: ReactElement, permission: string | string[]) {
  return { path, element, handle: { permission } };
}

function manageRoute() {
  return {
    path: 'manage',
    element: <ManageLayout />,
    children: [
      { index: true, element: <Navigate to="profile" replace /> },
      page('roles', <RolesPanel />, 'roles:view'),
      page('menus', <MenusPanel />, 'menus:view'),
      page('profile', <ProfilePanel />, 'profile:view'),
      page('skills', <SkillsPanel />, 'skills:view'),
      page('posts', <PostsPanel />, 'posts:view'),
      page('projects', <ProjectsPanel />, 'projects:view'),
      page('games', <ShelfPanel kind="game" />, 'games:view'),
      page('anime', <ShelfPanel kind="anime" />, 'anime:view'),
      page('places', <PlacesPanel />, 'places:view'),
      page('marquee', <MarqueePanel />, 'marquee:view'),
      page('resume', <ResumePanel />, 'resume:view'),
    ],
  };
}

function publicPages() {
  return [
    { index: true, element: <HomePage />, handle: { permission: ['home:view'] } },
    page('posts', <PostsPage />, ['posts:view', 'posts:write']),
    page('posts/:id', <PostPage />, ['posts:view', 'posts:write']),
    page('projects', <ProjectsPage />, ['projects:view', 'projects:write']),
    page('projects/:id', <ProjectPage />, ['projects:view', 'projects:write']),
    page('games', <ShelfPage kind="game" />, ['games:view', 'games:write']),
    page('games/:id', <ShelfDetailPage kind="game" />, ['games:view', 'games:write']),
    page('anime', <ShelfPage kind="anime" />, ['anime:view', 'anime:write']),
    page('anime/:id', <ShelfDetailPage kind="anime" />, ['anime:view', 'anime:write']),
    page('places', <PlacesPage />, ['places:view', 'places:write']),
    page('resume', <ResumePage />, ['resume:view', 'resume:write']),
    { path: 'arcade', element: <ArcadePage /> },
    { path: 'arcade/:slug', element: <ArcadeGamePage /> },
    { path: '403', element: <ForbiddenPage /> },
  ];
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <SiteShell />,
    children: [
      ...publicPages(),
      manageRoute(),
      {
        path: 'en',
        children: [...publicPages(), manageRoute(), { path: '*', element: <NotFoundPage /> }],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
