import { lazy, Suspense } from 'react';
import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import { Navigate, useParams } from 'react-router';

import { useI18n } from '../i18n';
import { useTitle } from '../utils/format';

const Game2048 = lazy(() => import('../components/arcade/games/Game2048'));
const SnakeGame = lazy(() => import('../components/arcade/games/SnakeGame'));
const MinesweeperGame = lazy(() => import('../components/arcade/games/MinesweeperGame'));
const SuikaGame = lazy(() => import('../components/arcade/games/SuikaGame'));
const TetrisGame = lazy(() => import('../components/arcade/games/TetrisGame'));
const BreakoutGame = lazy(() => import('../components/arcade/games/BreakoutGame'));
const MemoryGame = lazy(() => import('../components/arcade/games/MemoryGame'));
const ReactionGame = lazy(() => import('../components/arcade/games/ReactionGame'));
const GomokuGame = lazy(() => import('../components/arcade/games/GomokuGame'));
const FlappyGame = lazy(() => import('../components/arcade/games/FlappyGame'));
const SokobanGame = lazy(() => import('../components/arcade/games/SokobanGame'));
const InvadersGame = lazy(() => import('../components/arcade/games/InvadersGame'));
const DawnBayGame = lazy(() => import('../components/arcade/games/DawnBayGame'));
const DrawGuessGame = lazy(() => import('../components/arcade/games/DrawGuessGame'));
const ScrewJamGame = lazy(() => import('../components/arcade/games/ScrewJamGame'));
const ArrowClearGame = lazy(() => import('../components/arcade/games/ArrowClearGame'));
const ZombieSurvivorGame = lazy(() => import('../games/zombie-survivor'));

function ArcadeLoading() {
  return (
    <Stack spacing={2.5} sx={{ maxWidth: 820, mx: 'auto', width: '100%' }}>
      <Skeleton variant="rounded" width={140} height={36} />
      <Skeleton variant="rounded" height={520} />
    </Stack>
  );
}

export function ArcadeGamePage() {
  const { slug = '' } = useParams();
  const { t, path } = useI18n();

  const titles: Record<string, string | undefined> = {
    '2048': t.arcade2048Title,
    snake: t.arcadeSnakeTitle,
    minesweeper: t.arcadeMinesTitle,
    suika: t.arcadeSuikaTitle,
    tetris: t.arcadeTetrisTitle,
    breakout: t.arcadeBreakoutTitle,
    memory: t.arcadeMemoryTitle,
    reaction: t.arcadeReactionTitle,
    gomoku: t.arcadeGomokuTitle,
    flappy: t.arcadeFlappyTitle,
    sokoban: t.arcadeSokobanTitle,
    invaders: t.arcadeInvadersTitle,
    'dawn-bay': t.arcadeDawnBayTitle,
    'draw-guess': t.arcadeDrawGuessTitle,
    'screw-jam': t.arcadeScrewJamTitle,
    'arrow-clear': t.arcadeArrowClearTitle,
    'zombie-survivor': t.arcadeZombieTitle,
  };
  const pageTitle = titles[slug];
  useTitle(pageTitle ? `${pageTitle} · ${t.arcade}` : t.arcade);

  if (!pageTitle) return <Navigate to={path('/arcade')} replace />;

  return (
    <Box>
      <Suspense fallback={<ArcadeLoading />}>
        {slug === '2048' ? <Game2048 /> : null}
        {slug === 'snake' ? <SnakeGame /> : null}
        {slug === 'minesweeper' ? <MinesweeperGame /> : null}
        {slug === 'suika' ? <SuikaGame /> : null}
        {slug === 'tetris' ? <TetrisGame /> : null}
        {slug === 'breakout' ? <BreakoutGame /> : null}
        {slug === 'memory' ? <MemoryGame /> : null}
        {slug === 'reaction' ? <ReactionGame /> : null}
        {slug === 'gomoku' ? <GomokuGame /> : null}
        {slug === 'flappy' ? <FlappyGame /> : null}
        {slug === 'sokoban' ? <SokobanGame /> : null}
        {slug === 'invaders' ? <InvadersGame /> : null}
        {slug === 'dawn-bay' ? <DawnBayGame /> : null}
        {slug === 'draw-guess' ? <DrawGuessGame /> : null}
        {slug === 'screw-jam' ? <ScrewJamGame /> : null}
        {slug === 'arrow-clear' ? <ArrowClearGame /> : null}
        {slug === 'zombie-survivor' ? <ZombieSurvivorGame /> : null}
      </Suspense>
    </Box>
  );
}
