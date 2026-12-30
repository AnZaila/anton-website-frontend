import type { ReactNode } from 'react';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import BrushRoundedIcon from '@mui/icons-material/BrushRounded';
import BuildRoundedIcon from '@mui/icons-material/BuildRounded';
import BubbleChartRoundedIcon from '@mui/icons-material/BubbleChartRounded';
import DirectionsCarFilledRoundedIcon from '@mui/icons-material/DirectionsCarFilledRounded';
import DoubleArrowRoundedIcon from '@mui/icons-material/DoubleArrowRounded';
import ExtensionRoundedIcon from '@mui/icons-material/ExtensionRounded';
import FlagRoundedIcon from '@mui/icons-material/FlagRounded';
import FlightRoundedIcon from '@mui/icons-material/FlightRounded';
import GpsFixedRoundedIcon from '@mui/icons-material/GpsFixedRounded';
import GridOnRoundedIcon from '@mui/icons-material/GridOnRounded';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import Inventory2RoundedIcon from '@mui/icons-material/Inventory2Rounded';
import NorthEastRoundedIcon from '@mui/icons-material/NorthEastRounded';
import RocketLaunchRoundedIcon from '@mui/icons-material/RocketLaunchRounded';
import RouteRoundedIcon from '@mui/icons-material/RouteRounded';
import StyleRoundedIcon from '@mui/icons-material/StyleRounded';
import ViewModuleRoundedIcon from '@mui/icons-material/ViewModuleRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { Link } from 'react-router';

import { PageHeader } from '../components/PageHeader';
import { SOKOBAN_LEVELS } from '../components/arcade/games/sokobanLevels';
import { useI18n } from '../i18n';
import { useArcadeStore, type ArcadeGameId } from '../store/arcade';
import { formatLapTime, readDawnBayBestLap } from '../utils/dawnBay';
import { useTitle } from '../utils/format';
import { handleSpotlightMove } from '../utils/spotlight';

type GameMeta = {
  id: ArcadeGameId;
  title: string;
  desc: string;
  genre: string;
  accent: string;
  icon: ReactNode;
  record: string | null;
};

export function ArcadePage() {
  const { locale, t, path } = useI18n();
  const isEn = locale === 'en';
  useTitle(t.arcade);
  const bestScores = useArcadeStore((state) => state.bestScores);
  const bestTimes = useArcadeStore((state) => state.bestTimes);
  const bestMemoryMoves = useArcadeStore((state) => state.bestMemoryMoves);
  const bestReactionMs = useArcadeStore((state) => state.bestReactionMs);
  const gomokuWins = useArcadeStore((state) => state.gomokuWins);
  const drawGuessWins = useArcadeStore((state) => state.drawGuessWins);
  const sokobanCleared = useArcadeStore((state) => state.sokobanCleared);
  const screwBestLevel = useArcadeStore((state) => state.screwBestLevel);
  const arrowBestLevel = useArcadeStore((state) => state.arrowBestLevel);
  const zombieProgress = useArcadeStore((state) => state.zombieProgress);
  const storeDawnBayBest = useArcadeStore((state) => state.dawnBayBestLap);
  const playCounts = useArcadeStore((state) => state.playCounts);

  const fastestMine = [bestTimes.easy, bestTimes.medium, bestTimes.hard].find(
    (item): item is number => typeof item === 'number' && item > 0,
  );
  const fewestMoves = [bestMemoryMoves['4x4'], bestMemoryMoves['6x4']].find(
    (item): item is number => typeof item === 'number' && item > 0,
  );
  const localDawnBay = readDawnBayBestLap();
  const dawnBayBest =
    storeDawnBayBest != null && localDawnBay != null
      ? Math.min(storeDawnBayBest, localDawnBay)
      : storeDawnBayBest ?? localDawnBay;

  const games: GameMeta[] = [
    {
      id: 'dawn-bay',
      title: t.arcadeDawnBayTitle,
      desc: t.arcadeDawnBayDesc,
      genre: t.arcadeGenreRacing,
      accent: '#EA580C',
      icon: <DirectionsCarFilledRoundedIcon sx={{ fontSize: 26 }} />,
      record: dawnBayBest != null ? t.arcadeBestFastBadge(formatLapTime(dawnBayBest)) : null,
    },
    {
      id: 'zombie-survivor',
      title: t.arcadeZombieTitle,
      desc: t.arcadeZombieDesc,
      genre: t.arcadeGenreShooter,
      accent: '#EF4444',
      icon: <GpsFixedRoundedIcon sx={{ fontSize: 26 }} />,
      record:
        zombieProgress.bestKills > 0
          ? isEn
            ? `${zombieProgress.bestKills} kills · W${zombieProgress.bestWave}`
            : `最高 ${zombieProgress.bestKills} 杀 · W${zombieProgress.bestWave}`
          : null,
    },
    {
      id: 'draw-guess',
      title: t.arcadeDrawGuessTitle,
      desc: t.arcadeDrawGuessDesc,
      genre: t.arcadeGenreParty,
      accent: '#EC4899',
      icon: <BrushRoundedIcon sx={{ fontSize: 26 }} />,
      record: drawGuessWins > 0 ? t.arcadeGomokuWinsBadge(drawGuessWins) : null,
    },
    {
      id: 'screw-jam',
      title: t.arcadeScrewJamTitle,
      desc: t.arcadeScrewJamDesc,
      genre: t.arcadeGenrePuzzle,
      accent: '#F59E0B',
      icon: <BuildRoundedIcon sx={{ fontSize: 26 }} />,
      record: screwBestLevel > 0 ? t.arcadeScrewLevelBadge(screwBestLevel) : null,
    },
    {
      id: 'arrow-clear',
      title: t.arcadeArrowClearTitle,
      desc: t.arcadeArrowClearDesc,
      genre: t.arcadeGenreLogic,
      accent: '#F43F5E',
      icon: <DoubleArrowRoundedIcon sx={{ fontSize: 26 }} />,
      record: arrowBestLevel > 0 ? t.arcadeScrewLevelBadge(arrowBestLevel) : null,
    },
    {
      id: '2048',
      title: t.arcade2048Title,
      desc: t.arcade2048Desc,
      genre: t.arcadeGenrePuzzle,
      accent: '#2563EB',
      icon: <GridViewRoundedIcon sx={{ fontSize: 26 }} />,
      record: bestScores['2048'] > 0 ? t.arcadeBestBadge(bestScores['2048']) : null,
    },
    {
      id: 'snake',
      title: t.arcadeSnakeTitle,
      desc: t.arcadeSnakeDesc,
      genre: t.arcadeGenreArcade,
      accent: '#6366F1',
      icon: <RouteRoundedIcon sx={{ fontSize: 26 }} />,
      record: bestScores.snake > 0 ? t.arcadeBestBadge(bestScores.snake) : null,
    },
    {
      id: 'minesweeper',
      title: t.arcadeMinesTitle,
      desc: t.arcadeMinesDesc,
      genre: t.arcadeGenreLogic,
      accent: '#059669',
      icon: <FlagRoundedIcon sx={{ fontSize: 26 }} />,
      record: fastestMine != null ? t.arcadeBestFastBadge(`${fastestMine}s`) : null,
    },
    {
      id: 'suika',
      title: t.arcadeSuikaTitle,
      desc: t.arcadeSuikaDesc,
      genre: t.arcadeGenrePhysics,
      accent: '#D97706',
      icon: <BubbleChartRoundedIcon sx={{ fontSize: 26 }} />,
      record: bestScores.suika > 0 ? t.arcadeBestBadge(bestScores.suika) : null,
    },
    {
      id: 'tetris',
      title: t.arcadeTetrisTitle,
      desc: t.arcadeTetrisDesc,
      genre: t.arcadeGenreBlocks,
      accent: '#0891B2',
      icon: <ExtensionRoundedIcon sx={{ fontSize: 26 }} />,
      record: bestScores.tetris > 0 ? t.arcadeBestBadge(bestScores.tetris) : null,
    },
    {
      id: 'breakout',
      title: t.arcadeBreakoutTitle,
      desc: t.arcadeBreakoutDesc,
      genre: t.arcadeGenreBreakout,
      accent: '#7C3AED',
      icon: <ViewModuleRoundedIcon sx={{ fontSize: 26 }} />,
      record: bestScores.breakout > 0 ? t.arcadeBestBadge(bestScores.breakout) : null,
    },
    {
      id: 'memory',
      title: t.arcadeMemoryTitle,
      desc: t.arcadeMemoryDesc,
      genre: t.arcadeGenreMemory,
      accent: '#EC4899',
      icon: <StyleRoundedIcon sx={{ fontSize: 26 }} />,
      record: fewestMoves != null ? t.arcadeBestFastBadge(`${fewestMoves}`) : null,
    },
    {
      id: 'reaction',
      title: t.arcadeReactionTitle,
      desc: t.arcadeReactionDesc,
      genre: t.arcadeGenreReflex,
      accent: '#10B981',
      icon: <BoltRoundedIcon sx={{ fontSize: 26 }} />,
      record: bestReactionMs != null ? t.arcadeBestFastBadge(`${bestReactionMs}ms`) : null,
    },
    {
      id: 'gomoku',
      title: t.arcadeGomokuTitle,
      desc: t.arcadeGomokuDesc,
      genre: t.arcadeGenreBoard,
      accent: '#B45309',
      icon: <GridOnRoundedIcon sx={{ fontSize: 26 }} />,
      record: gomokuWins > 0 ? t.arcadeGomokuWinsBadge(gomokuWins) : null,
    },
    {
      id: 'flappy',
      title: t.arcadeFlappyTitle,
      desc: t.arcadeFlappyDesc,
      genre: t.arcadeGenreTap,
      accent: '#0EA5E9',
      icon: <FlightRoundedIcon sx={{ fontSize: 26, transform: 'rotate(45deg)' }} />,
      record: bestScores.flappy > 0 ? t.arcadeBestBadge(bestScores.flappy) : null,
    },
    {
      id: 'sokoban',
      title: t.arcadeSokobanTitle,
      desc: t.arcadeSokobanDesc,
      genre: t.arcadeGenreSokoban,
      accent: '#F97316',
      icon: <Inventory2RoundedIcon sx={{ fontSize: 26 }} />,
      record:
        sokobanCleared.length > 0
          ? t.arcadeSokobanClearedBadge(sokobanCleared.length, SOKOBAN_LEVELS.length)
          : null,
    },
    {
      id: 'invaders',
      title: t.arcadeInvadersTitle,
      desc: t.arcadeInvadersDesc,
      genre: t.arcadeGenreShooter,
      accent: '#4F46E5',
      icon: <RocketLaunchRoundedIcon sx={{ fontSize: 26 }} />,
      record: bestScores.invaders > 0 ? t.arcadeBestBadge(bestScores.invaders) : null,
    },
  ];

  return (
    <Stack spacing={3}>
      <PageHeader
        title={t.arcade}
        subtitle={t.arcadeTagline}
        count={games.length}
        action={
          <Button
            component={Link}
            to={path('/arcade/history')}
            size="small"
            variant="outlined"
            startIcon={<HistoryRoundedIcon fontSize="small" />}
          >
            {isEn ? 'Match & Play History' : '对局与游玩记录'}
          </Button>
        }
      />

      <Box
        className="reveal-up"
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gridAutoRows: '1fr',
          gap: 2.25,
        }}
      >
        {games.map((game) => (
          <Card
            key={game.id}
            variant="outlined"
            className="interactive-card"
            onMouseMove={handleSpotlightMove}
            sx={{ height: '100%' }}
          >
            <CardActionArea
              component={Link}
              to={path(`/arcade/${game.id}`)}
              sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
            >
              <CardContent sx={{ p: 2.5, flex: 1, display: 'flex', flexDirection: 'column', gap: 1.75 }}>
                <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box
                    sx={(theme) => ({
                      width: 48,
                      height: 48,
                      borderRadius: 2.5,
                      display: 'grid',
                      placeItems: 'center',
                      color: game.accent,
                      bgcolor: alpha(game.accent, theme.palette.mode === 'dark' ? 0.18 : 0.1),
                      border: '1px solid',
                      borderColor: alpha(game.accent, theme.palette.mode === 'dark' ? 0.3 : 0.2),
                      transition: 'transform 260ms var(--ease-out-expo)',
                      '.interactive-card:hover &': { transform: 'scale(1.07)' },
                    })}
                  >
                    {game.icon}
                  </Box>
                  <NorthEastRoundedIcon
                    className="hover-arrow"
                    sx={{ fontSize: 18, color: 'text.secondary' }}
                  />
                </Stack>

                <Stack spacing={0.65} sx={{ flex: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    {game.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
                    {game.desc}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', pt: 0.5 }}>
                  <Chip size="small" variant="outlined" label={game.genre} sx={{ height: 22, fontSize: '0.72rem' }} />
                  <Typography
                    variant="caption"
                    color={game.record ? 'primary.main' : 'text.disabled'}
                    sx={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}
                  >
                    {game.record ??
                      ((playCounts[game.id] ?? 0) > 0
                        ? isEn
                          ? `${playCounts[game.id]} plays`
                          : `玩过 ${playCounts[game.id]} 次`
                        : t.arcadeNoRecord)}
                  </Typography>
                </Stack>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Box>
    </Stack>
  );
}
