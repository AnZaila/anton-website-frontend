import type { ReactElement } from 'react';
import { Navigate, createBrowserRouter, RouterProvider } from 'react-router';

import { SiteShell } from '../layouts/SiteShell';
import { ArcadeGamePage } from '../pages/ArcadeGamePage';
import { ArcadeHistoryPage } from '../pages/ArcadeHistoryPage';
import { ArcadePage } from '../pages/ArcadePage';
import { AuthPage } from '../pages/AuthPage';
import { ForbiddenPage } from '../pages/ForbiddenPage';
import { HomePage } from '../pages/HomePage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { NotificationsPage } from '../pages/NotificationsPage';
import { PlacesPage } from '../pages/PlacesPage';
import { PostPage } from '../pages/PostPage';
import { PostsPage } from '../pages/PostsPage';
import { ProjectPage } from '../pages/ProjectPage';
import { ProjectsPage } from '../pages/ProjectsPage';
import { ResumePage } from '../pages/ResumePage';
import { ShelfDetailPage } from '../pages/ShelfDetailPage';
import { ShelfPage } from '../pages/ShelfPage';
import { UserProfilePage } from '../pages/UserProfilePage';
import { ArcadePanel } from '../pages/manage/ArcadePanel';
import { CommentsPanel } from '../pages/manage/CommentsPanel';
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
import { UsersPanel } from '../pages/manage/UsersPanel';
import { PinyinChartPage } from '../pages/pinyin/PinyinChartPage';
import { PinyinHomePage } from '../pages/pinyin/PinyinHomePage';
import { PinyinLayout } from '../pages/pinyin/PinyinLayout';
import { PinyinLessonPage } from '../pages/pinyin/PinyinLessonPage';
import { PinyinListenPage } from '../pages/pinyin/PinyinListenPage';
import { PinyinMistakesPage } from '../pages/pinyin/PinyinMistakesPage';
import { PinyinTypingPage } from '../pages/pinyin/PinyinTypingPage';

function page(path: string, element: ReactElement, permission: string | string[]) {
  return { path, element, handle: { permission } };
}

function manageRoute() {
  return {
    path: 'manage',
    element: <ManageLayout />,
    children: [
      { index: true, element: <Navigate to="profile" replace /> },
      page('users', <UsersPanel />, ['users:view', 'users:write']),
      page('roles', <RolesPanel />, 'roles:view'),
      page('menus', <MenusPanel />, 'menus:view'),
      page('profile', <ProfilePanel />, 'profile:view'),
      page('skills', <SkillsPanel />, 'skills:view'),
      page('posts', <PostsPanel />, 'posts:view'),
      page('comments', <CommentsPanel />, ['comments:view', 'comments:write']),
      page('projects', <ProjectsPanel />, 'projects:view'),
      page('games', <ShelfPanel kind="game" />, 'games:view'),
      page('anime', <ShelfPanel kind="anime" />, 'anime:view'),
      page('places', <PlacesPanel />, 'places:view'),
      page('marquee', <MarqueePanel />, 'marquee:view'),
      page('arcade', <ArcadePanel />, ['arcade:view', 'arcade:write']),
      page('resume', <ResumePanel />, 'resume:view'),
    ],
  };
}

function pinyinRoute() {
  return {
    path: 'pinyin',
    element: <PinyinLayout />,
    handle: { permission: ['pinyin:view'] },
    children: [
      { index: true, element: <PinyinHomePage /> },
      { path: 'chart', element: <PinyinChartPage /> },
      { path: 'lesson/:lessonId', element: <PinyinLessonPage /> },
      { path: 'listen', element: <PinyinListenPage /> },
      { path: 'typing', element: <PinyinTypingPage /> },
      { path: 'mistakes', element: <PinyinMistakesPage /> },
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
    pinyinRoute(),
    { path: 'login', element: <AuthPage defaultMode="login" /> },
    { path: 'register', element: <AuthPage defaultMode="register" /> },
    { path: 'account', element: <UserProfilePage selfOnly /> },
    { path: 'u/:username', element: <UserProfilePage /> },
    { path: 'notifications', element: <NotificationsPage /> },
    { path: 'arcade', element: <ArcadePage /> },
    { path: 'arcade/history', element: <ArcadeHistoryPage /> },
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
