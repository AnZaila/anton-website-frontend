import type { ReactNode } from 'react';
import BubbleChartRoundedIcon from '@mui/icons-material/BubbleChartRounded';
import FlagRoundedIcon from '@mui/icons-material/FlagRounded';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import NorthEastRoundedIcon from '@mui/icons-material/NorthEastRounded';
import RouteRoundedIcon from '@mui/icons-material/RouteRounded';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { Link } from 'react-router';

import { PageHeader } from '../components/PageHeader';
import { useI18n } from '../i18n';
import { useArcadeStore, type ArcadeGameId } from '../store/arcade';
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
  const { t, path } = useI18n();
  useTitle(t.arcade);
  const bestScores = useArcadeStore((state) => state.bestScores);
  const bestTimes = useArcadeStore((state) => state.bestTimes);

  const fastestMine = [bestTimes.easy, bestTimes.medium, bestTimes.hard].find(
    (item): item is number => typeof item === 'number' && item > 0,
  );

  const games: GameMeta[] = [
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
      record: fastestMine != null ? t.arcadeBestBadge(`${fastestMine}s`) : null,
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
  ];

  return (
    <Stack spacing={3}>
      <Box>
        <PageHeader title={t.arcade} />
        <Typography color="text.secondary" className="reveal-up">
          {t.arcadeTagline}
        </Typography>
      </Box>

      <Box
        className="reveal-up"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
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
                    {game.record ?? t.arcadeNoRecord}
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
