import { Navigate, createBrowserRouter, RouterProvider } from 'react-router';

import { SiteShell } from '../layouts/SiteShell';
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
import { ShelfPanel } from '../pages/manage/ShelfPanel';
import { SkillsPanel } from '../pages/manage/SkillsPanel';

function manageRoute() {
  return {
    path: 'manage',
    element: <ManageLayout />,
    children: [
      { index: true, element: <Navigate to="profile" replace /> },
      { path: 'menus', element: <MenusPanel /> },
      { path: 'profile', element: <ProfilePanel /> },
      { path: 'skills', element: <SkillsPanel /> },
      { path: 'posts', element: <PostsPanel /> },
      { path: 'projects', element: <ProjectsPanel /> },
      { path: 'games', element: <ShelfPanel kind="game" /> },
      { path: 'anime', element: <ShelfPanel kind="anime" /> },
      { path: 'places', element: <PlacesPanel /> },
      { path: 'marquee', element: <MarqueePanel /> },
      { path: 'resume', element: <ResumePanel /> },
    ],
  };
}

function publicPages() {
  return [
    { index: true, element: <HomePage /> },
    { path: 'posts', element: <PostsPage /> },
    { path: 'posts/:id', element: <PostPage /> },
    { path: 'projects', element: <ProjectsPage /> },
    { path: 'projects/:id', element: <ProjectPage /> },
    { path: 'games', element: <ShelfPage kind="game" /> },
    { path: 'games/:id', element: <ShelfDetailPage kind="game" /> },
    { path: 'anime', element: <ShelfPage kind="anime" /> },
    { path: 'anime/:id', element: <ShelfDetailPage kind="anime" /> },
    { path: 'places', element: <PlacesPage /> },
    { path: 'resume', element: <ResumePage /> },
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
