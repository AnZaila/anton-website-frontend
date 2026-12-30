import { useMemo, useState } from 'react';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import BrushRoundedIcon from '@mui/icons-material/BrushRounded';
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import CloudDoneOutlinedIcon from '@mui/icons-material/CloudDoneOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import GridOnRoundedIcon from '@mui/icons-material/GridOnRounded';
import LaptopMacOutlinedIcon from '@mui/icons-material/LaptopMacOutlined';
import NorthEastRoundedIcon from '@mui/icons-material/NorthEastRounded';
import PeopleOutlineRoundedIcon from '@mui/icons-material/PeopleOutlineRounded';
import SportsEsportsOutlinedIcon from '@mui/icons-material/SportsEsportsOutlined';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';

import { api, errorText, getJson } from '../api/client';
import type {
  ArcadeMatchDetail,
  ArcadeMatchPlayer,
  ArcadeMatchSummary,
  Page,
} from '../api/types';
import { UserGeneratedAvatar } from '../components/ColorAvatar';
import { PageHeader } from '../components/PageHeader';
import { Pager } from '../components/Pager';
import { CardListSkeleton } from '../components/Skeletons';
import { EmptyBlock, ErrorBlock } from '../components/StateView';
import { ConfirmAction } from '../components/manage/Bits';
import { SOKOBAN_LEVELS } from '../components/arcade/games/sokobanLevels';
import { usePermission } from '../hooks/usePermission';
import { useI18n } from '../i18n';
import { useArcadeStore, type ArcadeGameId } from '../store/arcade';
import { showNotice } from '../store/notice';
import { formatLapTime, readDawnBayBestLap } from '../utils/dawnBay';
import { formatDate, useTitle } from '../utils/format';
import { deleteGuestMatch, loadGuestMatches } from '../utils/guestMatches';

type GameFilter = 'all' | 'draw-guess' | 'gomoku';

type DrawGuessRound = {
  turnIndex: number;
  drawerName: string;
  word: string;
  solvedNames: string[];
};

type GomokuMove = { r: number; c: number; stone: 1 | 2 };

function MatchPlayerAvatar({ player, size = 28 }: { player: ArcadeMatchPlayer; size?: number }) {
  if (player.username) {
    return (
      <UserGeneratedAvatar
        username={player.username}
        avatarConfig={player.avatarConfig}
        size={size}
        circle
      />
    );
  }
  return (
    <Avatar sx={{ width: size, height: size, fontSize: '0.72rem', fontWeight: 700, flexShrink: 0 }}>
      {player.name.slice(0, 1).toUpperCase()}
    </Avatar>
  );
}

function GomokuMiniBoard({ moves }: { moves: GomokuMove[] }) {
  const N = 15;
  const pad = 16;
  const step = 18;
  const size = pad * 2 + step * (N - 1);
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        p: 1.5,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'action.hover',
      }}
    >
      <svg
        viewBox={`0 0 ${size} ${size}`}
        style={{ width: 'min(300px, 100%)', height: 'auto', borderRadius: 8, background: '#e5c694' }}
      >
        {Array.from({ length: N }, (_, i) => (
          <g key={i}>
            <line
              x1={pad}
              y1={pad + i * step}
              x2={size - pad}
              y2={pad + i * step}
              stroke="#785a35"
              strokeWidth={0.8}
            />
            <line
              x1={pad + i * step}
              y1={pad}
              x2={pad + i * step}
              y2={size - pad}
              stroke="#785a35"
              strokeWidth={0.8}
            />
          </g>
        ))}
        {moves.map((m, idx) => {
          const cx = pad + m.c * step;
          const cy = pad + m.r * step;
          const isLast = idx === moves.length - 1;
          return (
            <g key={`${m.r}-${m.c}-${idx}`}>
              <circle
                cx={cx}
                cy={cy}
                r={7.2}
                fill={m.stone === 1 ? '#18181b' : '#fafafa'}
                stroke={m.stone === 1 ? '#000' : '#94a3b8'}
                strokeWidth={0.9}
              />
              {isLast ? (
                <circle cx={cx} cy={cy} r={2.3} fill="#ef4444" />
              ) : null}
            </g>
          );
        })}
      </svg>
    </Box>
  );
}

function formatDateTime(iso: string, locale: 'zh' | 'en') {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return formatDate(iso, locale);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${formatDate(iso, locale)} ${hh}:${mm}`;
}

export function ArcadeHistoryPage() {
  const { locale, t, path } = useI18n();
  const isEn = locale === 'en';
  const client = useQueryClient();
  const session = usePermission();
  const user = session.data?.user ?? null;
  const canAdminManage =
    Boolean(session.data?.roles.includes('admin')) || session.has(['arcade:view', 'arcade:write']);

  useTitle(isEn ? 'Arcade History' : '对局与游玩记录');

  const [tab, setTab] = useState<'online' | 'solo'>('online');
  const [gameFilter, setGameFilter] = useState<GameFilter>('all');
  const [page, setPage] = useState(1);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [guestDetail, setGuestDetail] = useState<ArcadeMatchDetail | null>(null);
  const [guestMatches, setGuestMatches] = useState<ArcadeMatchDetail[]>(() => loadGuestMatches());
  const [deleteTarget, setDeleteTarget] = useState<ArcadeMatchSummary | null>(null);

  const bestScores = useArcadeStore((s) => s.bestScores);
  const bestTimes = useArcadeStore((s) => s.bestTimes);
  const bestMemoryMoves = useArcadeStore((s) => s.bestMemoryMoves);
  const bestReactionMs = useArcadeStore((s) => s.bestReactionMs);
  const gomokuWins = useArcadeStore((s) => s.gomokuWins);
  const drawGuessWins = useArcadeStore((s) => s.drawGuessWins);
  const sokobanCleared = useArcadeStore((s) => s.sokobanCleared);
  const screwBestLevel = useArcadeStore((s) => s.screwBestLevel);
  const arrowBestLevel = useArcadeStore((s) => s.arrowBestLevel);
  const zombieProgress = useArcadeStore((s) => s.zombieProgress);
  const storeDawnBayBest = useArcadeStore((s) => s.dawnBayBestLap);
  const playCounts = useArcadeStore((s) => s.playCounts);
  const recentPlays = useArcadeStore((s) => s.recentPlays);
  const cloudSynced = useArcadeStore((s) => s.cloudSynced);

  // Cloud online matches: only fetched for signed-in users (strictly own matches)
  const matchesQuery = useQuery({
    queryKey: ['arcade-matches', 'mine', gameFilter, page, user?.id ?? 'guest'],
    queryFn: () => {
      const params = new URLSearchParams({
        scope: 'mine',
        page: String(page),
        pageSize: '10',
        game: gameFilter,
      });
      return getJson<Page<ArcadeMatchSummary>>(`/arcade/matches?${params}`);
    },
    enabled: tab === 'online' && Boolean(user),
  });

  const detailQuery = useQuery({
    queryKey: ['arcade-match-detail', selectedMatchId],
    queryFn: () => getJson<ArcadeMatchDetail>(`/arcade/matches/${selectedMatchId}`),
    enabled: Boolean(selectedMatchId) && Boolean(user),
  });

  const deleteMatch = useMutation({
    mutationFn: async (id: string) => {
      if (!user) {
        const next = deleteGuestMatch(id);
        setGuestMatches(next);
        return;
      }
      await api.delete(`/arcade/matches/${id}`);
    },
    onSuccess: () => {
      const deletedId = deleteTarget?.id;
      setDeleteTarget(null);
      if (selectedMatchId === deletedId) setSelectedMatchId(null);
      if (guestDetail?.id === deletedId) setGuestDetail(null);
      if (user) void client.invalidateQueries({ queryKey: ['arcade-matches'] });
      showNotice(isEn ? 'Match deleted' : '对局记录已删除');
    },
    onError: (err) => {
      setDeleteTarget(null);
      showNotice(errorText(err));
    },
  });

  const filteredGuestMatches: ArcadeMatchSummary[] = useMemo(
    () =>
      guestMatches
        .filter((m) => gameFilter === 'all' || m.game === gameFilter)
        .map((m) => ({
          id: m.id,
          game: m.game,
          roomCode: m.roomCode,
          winnerName: m.winnerName,
          summary: m.summary,
          players: m.players,
          chatCount: m.chatLogs.length,
          result: m.result,
          startedAt: m.startedAt,
          endedAt: m.endedAt,
          canDelete: true,
        })),
    [gameFilter, guestMatches],
  );

  const visibleMatches = user ? (matchesQuery.data?.items ?? []) : filteredGuestMatches;

  const gameTitles: Record<ArcadeGameId, string> = useMemo(
    () => ({
      'dawn-bay': t.arcadeDawnBayTitle,
      'draw-guess': t.arcadeDrawGuessTitle,
      'screw-jam': t.arcadeScrewJamTitle,
      'arrow-clear': t.arcadeArrowClearTitle,
      'zombie-survivor': t.arcadeZombieTitle,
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
    }),
    [t],
  );

  const localDawnBay = readDawnBayBestLap();
  const dawnBayBest =
    storeDawnBayBest != null && localDawnBay != null
      ? Math.min(storeDawnBayBest, localDawnBay)
      : storeDawnBayBest ?? localDawnBay;
  const fastestMine = [bestTimes.easy, bestTimes.medium, bestTimes.hard].find(
    (item): item is number => typeof item === 'number' && item > 0,
  );
  const fewestMoves = [bestMemoryMoves['4x4'], bestMemoryMoves['6x4']].find(
    (item): item is number => typeof item === 'number' && item > 0,
  );

  const allGameRecords: { id: ArcadeGameId; title: string; record: string | null; plays: number }[] = [
    { id: 'dawn-bay', title: gameTitles['dawn-bay'], record: dawnBayBest != null ? formatLapTime(dawnBayBest) : null, plays: playCounts['dawn-bay'] ?? 0 },
    { id: 'draw-guess', title: gameTitles['draw-guess'], record: drawGuessWins > 0 ? t.arcadeGomokuWinsBadge(drawGuessWins) : null, plays: playCounts['draw-guess'] ?? 0 },
    { id: 'screw-jam', title: gameTitles['screw-jam'], record: screwBestLevel > 0 ? t.arcadeScrewLevelBadge(screwBestLevel) : null, plays: playCounts['screw-jam'] ?? 0 },
    { id: 'arrow-clear', title: gameTitles['arrow-clear'], record: arrowBestLevel > 0 ? t.arcadeScrewLevelBadge(arrowBestLevel) : null, plays: playCounts['arrow-clear'] ?? 0 },
    {
      id: 'zombie-survivor',
      title: gameTitles['zombie-survivor'],
      record:
        zombieProgress.bestKills > 0
          ? isEn
            ? `${zombieProgress.bestKills} kills · W${zombieProgress.bestWave}`
            : `${zombieProgress.bestKills} 杀 · W${zombieProgress.bestWave}`
          : null,
      plays: playCounts['zombie-survivor'] ?? 0,
    },
    { id: 'gomoku', title: gameTitles.gomoku, record: gomokuWins > 0 ? t.arcadeGomokuWinsBadge(gomokuWins) : null, plays: playCounts.gomoku ?? 0 },
    { id: '2048', title: gameTitles['2048'], record: bestScores['2048'] > 0 ? t.arcadeBestBadge(bestScores['2048']) : null, plays: playCounts['2048'] ?? 0 },
    { id: 'snake', title: gameTitles.snake, record: bestScores.snake > 0 ? t.arcadeBestBadge(bestScores.snake) : null, plays: playCounts.snake ?? 0 },
    { id: 'minesweeper', title: gameTitles.minesweeper, record: fastestMine != null ? `${fastestMine}s` : null, plays: playCounts.minesweeper ?? 0 },
    { id: 'suika', title: gameTitles.suika, record: bestScores.suika > 0 ? t.arcadeBestBadge(bestScores.suika) : null, plays: playCounts.suika ?? 0 },
    { id: 'tetris', title: gameTitles.tetris, record: bestScores.tetris > 0 ? t.arcadeBestBadge(bestScores.tetris) : null, plays: playCounts.tetris ?? 0 },
    { id: 'breakout', title: gameTitles.breakout, record: bestScores.breakout > 0 ? t.arcadeBestBadge(bestScores.breakout) : null, plays: playCounts.breakout ?? 0 },
    { id: 'memory', title: gameTitles.memory, record: fewestMoves != null ? `${fewestMoves} ${isEn ? 'moves' : '步'}` : null, plays: playCounts.memory ?? 0 },
    { id: 'reaction', title: gameTitles.reaction, record: bestReactionMs != null ? `${bestReactionMs}ms` : null, plays: playCounts.reaction ?? 0 },
    { id: 'flappy', title: gameTitles.flappy, record: bestScores.flappy > 0 ? t.arcadeBestBadge(bestScores.flappy) : null, plays: playCounts.flappy ?? 0 },
    { id: 'sokoban', title: gameTitles.sokoban, record: sokobanCleared.length > 0 ? t.arcadeSokobanClearedBadge(sokobanCleared.length, SOKOBAN_LEVELS.length) : null, plays: playCounts.sokoban ?? 0 },
    { id: 'invaders', title: gameTitles.invaders, record: bestScores.invaders > 0 ? t.arcadeBestBadge(bestScores.invaders) : null, plays: playCounts.invaders ?? 0 },
  ];

  const detail = user ? detailQuery.data : guestDetail;
  const detailDialogOpen = user ? Boolean(selectedMatchId) : Boolean(guestDetail);
  const detailRounds: DrawGuessRound[] = Array.isArray(detail?.result?.rounds)
    ? (detail.result.rounds as DrawGuessRound[])
    : [];
  const detailMoves: GomokuMove[] = Array.isArray(detail?.result?.moves)
    ? (detail.result.moves as GomokuMove[])
    : [];

  return (
    <Stack spacing={2.5}>
      <Button
        component={Link}
        to={path('/arcade')}
        startIcon={<ArrowBackIcon />}
        color="inherit"
        sx={{ alignSelf: 'flex-start', color: 'text.secondary', '&:hover': { color: 'text.primary' } }}
      >
        {t.backTo(t.arcade)}
      </Button>

      <PageHeader
        title={isEn ? 'Match & Play History' : '对局与游玩记录'}
        subtitle={
          isEn
            ? 'Review saved online matches, chat transcripts, and your personal records across all arcade games.'
            : '查看保存的联机对局战绩与聊天记录，以及全部单机游戏与破晓海湾的游玩成绩。'
        }
        action={
          user ? (
            <Chip
              size="small"
              color={cloudSynced ? 'success' : 'default'}
              variant="outlined"
              icon={<CloudDoneOutlinedIcon fontSize="small" />}
              label={isEn ? 'Cloud synced' : '记录已云端同步'}
            />
          ) : (
            <Chip
              size="small"
              variant="outlined"
              icon={<LaptopMacOutlinedIcon fontSize="small" />}
              label={isEn ? 'Local records' : '本地记录（登录可同步）'}
            />
          )
        }
      />

      <Tabs
        value={tab}
        onChange={(_e, next: 'online' | 'solo') => setTab(next)}
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab
          value="online"
          icon={<PeopleOutlineRoundedIcon fontSize="small" />}
          iconPosition="start"
          label={isEn ? 'Online Matches' : '联机对局记录'}
        />
        <Tab
          value="solo"
          icon={<SportsEsportsOutlinedIcon fontSize="small" />}
          iconPosition="start"
          label={isEn ? 'Personal Records' : '游玩成绩与记录'}
        />
      </Tabs>

      {tab === 'online' ? (
        <Stack spacing={2}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
          >
            <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap' }}>
              {(
                [
                  { id: 'all', label: isEn ? 'All Games' : '全部联机' },
                  { id: 'draw-guess', label: t.arcadeDrawGuessTitle },
                  { id: 'gomoku', label: t.arcadeGomokuTitle },
                ] as { id: GameFilter; label: string }[]
              ).map((item) => (
                <Chip
                  key={item.id}
                  size="small"
                  label={item.label}
                  color={gameFilter === item.id ? 'primary' : 'default'}
                  variant={gameFilter === item.id ? 'filled' : 'outlined'}
                  onClick={() => {
                    setGameFilter(item.id);
                    setPage(1);
                  }}
                />
              ))}
            </Stack>
            {canAdminManage ? (
              <Button
                component={Link}
                to={path('/manage/arcade')}
                size="small"
                variant="outlined"
                startIcon={<AdminPanelSettingsOutlinedIcon fontSize="small" />}
              >
                {isEn ? 'Admin: All Matches' : '管理全部记录'}
              </Button>
            ) : null}
          </Stack>

          {!user ? (
            <Alert severity="info">
              {isEn
                ? 'Guest mode: your online match & play records are stored strictly in this browser and are not visible on other devices. Sign in to sync records to your account.'
                : '当前为游客模式：你的联机对局与游玩记录仅保存在当前浏览器本地，其他设备不可见；登录后将自动同步到个人账号，仅本人与管理员可见。'}
            </Alert>
          ) : null}

          {user && matchesQuery.isPending ? <CardListSkeleton /> : null}
          {user && matchesQuery.isError ? (
            <ErrorBlock error={matchesQuery.error} onRetry={() => void matchesQuery.refetch()} />
          ) : null}
          {(!user || matchesQuery.data) && visibleMatches.length === 0 ? (
            <EmptyBlock>
              {isEn
                ? 'No online matches recorded yet. Finish a Draw & Guess or Gomoku match to save it here!'
                : '还没有你的联机对局记录，完成一局「你画我猜」或「五子棋」联机后会自动保存在这里！'}
            </EmptyBlock>
          ) : null}

          <Stack spacing={1.5}>
            {visibleMatches.map((match) => (
              <Card key={match.id} variant="outlined">
                <CardContent sx={{ p: 2.25, '&:last-child': { pb: 2.25 } }}>
                  <Stack spacing={1.5}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1}
                      sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
                    >
                      <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                        <Chip
                          size="small"
                          color={match.game === 'draw-guess' ? 'secondary' : 'primary'}
                          variant="outlined"
                          icon={
                            match.game === 'draw-guess' ? (
                              <BrushRoundedIcon sx={{ fontSize: '15px !important' }} />
                            ) : (
                              <GridOnRoundedIcon sx={{ fontSize: '15px !important' }} />
                            )
                          }
                          label={gameTitles[match.game as ArcadeGameId] ?? match.game}
                        />
                        {match.roomCode ? (
                          <Chip
                            size="small"
                            variant="outlined"
                            label={`#${match.roomCode}`}
                            sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}
                          />
                        ) : null}
                        <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'var(--font-mono)' }}>
                          {formatDateTime(match.endedAt, locale)}
                        </Typography>
                      </Stack>

                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => {
                            if (user) {
                              setSelectedMatchId(match.id);
                            } else {
                              setGuestDetail(guestMatches.find((m) => m.id === match.id) ?? null);
                            }
                          }}
                        >
                          {match.chatCount > 0
                            ? isEn
                              ? `Details & Chat (${match.chatCount})`
                              : `详情与聊天 (${match.chatCount})`
                            : isEn
                              ? 'View Details'
                              : '查看详情'}
                        </Button>
                        {match.canDelete ? (
                          <Button
                            size="small"
                            color="error"
                            variant="text"
                            startIcon={<DeleteOutlineOutlinedIcon fontSize="small" />}
                            onClick={() => setDeleteTarget(match)}
                          >
                            {isEn ? 'Delete' : '删除'}
                          </Button>
                        ) : null}
                      </Stack>
                    </Stack>

                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {match.summary || (match.winnerName ? `${isEn ? 'Winner' : '胜者'}：${match.winnerName}` : '')}
                    </Typography>

                    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                      {match.players.map((pl, idx) => (
                        <Stack
                          key={`${match.id}-${pl.id || idx}`}
                          direction="row"
                          spacing={0.75}
                          sx={(theme) => ({
                            alignItems: 'center',
                            px: 1.15,
                            py: 0.45,
                            borderRadius: 999,
                            border: '1px solid',
                            borderColor: pl.isWinner ? 'warning.main' : 'divider',
                            bgcolor: pl.isWinner
                              ? alpha(theme.palette.warning.main, theme.palette.mode === 'dark' ? 0.14 : 0.08)
                              : 'transparent',
                          })}
                        >
                          <MatchPlayerAvatar player={pl} size={22} />
                          <Typography variant="caption" sx={{ fontWeight: pl.isWinner ? 700 : 500 }}>
                            {pl.name}
                          </Typography>
                          {pl.score != null ? (
                            <Typography variant="caption" color="primary.main" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                              {pl.score}
                            </Typography>
                          ) : null}
                          {pl.isWinner ? (
                            <EmojiEventsOutlinedIcon sx={{ fontSize: 14, color: 'warning.main' }} />
                          ) : null}
                        </Stack>
                      ))}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>

          {user && matchesQuery.data ? (
            <Pager
              page={matchesQuery.data.page}
              pageSize={matchesQuery.data.pageSize}
              total={matchesQuery.data.total}
              onChange={setPage}
            />
          ) : null}
        </Stack>
      ) : (
        <Stack spacing={3}>
          {/* All 14 Games Best Records & Play Counts */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
              gap: 1.5,
            }}
          >
            {allGameRecords.map((g) => (
              <Card key={g.id} variant="outlined">
                <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                  <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      {g.title}
                    </Typography>
                    <Button
                      component={Link}
                      to={path(`/arcade/${g.id}`)}
                      size="small"
                      endIcon={<NorthEastRoundedIcon sx={{ fontSize: '14px !important' }} />}
                      sx={{ minWidth: 0, px: 0.75, fontSize: '0.75rem' }}
                    >
                      {isEn ? 'Play' : '去玩'}
                    </Button>
                  </Stack>
                  <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
                    <Typography
                      variant="body2"
                      color={g.record ? 'primary.main' : 'text.disabled'}
                      sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                    >
                      {g.record ?? t.arcadeNoRecord}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)' }}>
                      {isEn ? `${g.plays} plays` : `游玩 ${g.plays} 次`}
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Box>

          {/* Recent Plays Timeline */}
          <Stack spacing={1.5}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {isEn ? 'Recent Play Log' : '最近游玩记录'}
            </Typography>
            {recentPlays.length === 0 ? (
              <EmptyBlock>
                {isEn ? 'No completed play logs recorded yet.' : '暂时还没有游玩记录，去游乐场玩一局吧！'}
              </EmptyBlock>
            ) : (
              <Card variant="outlined">
                <Stack divider={<Divider flexItem />}>
                  {recentPlays.map((entry) => (
                    <Stack
                      key={entry.id}
                      direction="row"
                      spacing={1.5}
                      sx={{
                        px: 2.25,
                        py: 1.4,
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                      }}
                    >
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                        <Chip
                          size="small"
                          variant="outlined"
                          label={gameTitles[entry.game] ?? entry.game}
                        />
                        <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                          {entry.metric}
                        </Typography>
                        {entry.detail ? (
                          <Typography variant="caption" color="primary.main" sx={{ fontWeight: 600 }}>
                            {entry.detail}
                          </Typography>
                        ) : null}
                      </Stack>
                      <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'var(--font-mono)' }}>
                        {formatDateTime(entry.playedAt, locale)}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Card>
            )}
          </Stack>
        </Stack>
      )}

      {/* Online Match Detail Dialog */}
      <Dialog
        open={detailDialogOpen}
        onClose={() => {
          setSelectedMatchId(null);
          setGuestDetail(null);
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {detail
            ? `${gameTitles[detail.game as ArcadeGameId] ?? detail.game} · #${detail.roomCode}`
            : isEn
              ? 'Match Details'
              : '对局详情'}
        </DialogTitle>
        <DialogContent dividers>
          {user && detailQuery.isPending ? (
            <Stack spacing={1.5}>
              <Skeleton variant="rounded" height={60} />
              <Skeleton variant="rounded" height={160} />
            </Stack>
          ) : detail ? (
            <Stack spacing={2.5}>
              <Stack spacing={0.5}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {detail.summary}
                </Typography>
                <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'var(--font-mono)' }}>
                  {formatDateTime(detail.startedAt, locale)} → {formatDateTime(detail.endedAt, locale)}
                </Typography>
              </Stack>

              {/* Players / Standings */}
              <Stack spacing={1}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                  {isEn ? 'Players & Results' : '玩家与战绩'}
                </Typography>
                <Stack spacing={0.75}>
                  {detail.players.map((pl, idx) => (
                    <Stack
                      key={`${detail.id}-p-${idx}`}
                      direction="row"
                      sx={{
                        px: 1.5,
                        py: 0.9,
                        borderRadius: 1.75,
                        border: '1px solid',
                        borderColor: pl.isWinner ? 'warning.main' : 'divider',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        {pl.rank != null ? (
                          <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700, minWidth: 22 }}>
                            #{pl.rank}
                          </Typography>
                        ) : null}
                        <MatchPlayerAvatar player={pl} size={26} />
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {pl.name}
                        </Typography>
                        {pl.stone != null ? (
                          <Chip
                            size="small"
                            variant="outlined"
                            label={pl.stone === 1 ? (isEn ? 'Black' : '黑棋') : isEn ? 'White' : '白棋'}
                            sx={{ height: 20, fontSize: '0.7rem' }}
                          />
                        ) : null}
                        {pl.isWinner ? <EmojiEventsOutlinedIcon sx={{ fontSize: 16, color: 'warning.main' }} /> : null}
                      </Stack>
                      {pl.score != null ? (
                        <Typography variant="body2" color="primary.main" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                          {pl.score} pts
                        </Typography>
                      ) : null}
                    </Stack>
                  ))}
                </Stack>
              </Stack>

              {/* Draw & Guess Rounds */}
              {detail.game === 'draw-guess' && detailRounds.length > 0 ? (
                <Stack spacing={1}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                    {isEn ? 'Rounds & Words' : '每轮题目回顾'}
                  </Typography>
                  <Stack spacing={0.75}>
                    {detailRounds.map((r, i) => (
                      <Stack
                        key={i}
                        direction="row"
                        spacing={1}
                        sx={{
                          px: 1.5,
                          py: 0.85,
                          borderRadius: 1.5,
                          bgcolor: 'action.hover',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                        }}
                      >
                        <Typography variant="body2">
                          <Box component="span" sx={{ fontFamily: 'var(--font-mono)', color: 'text.secondary', mr: 1 }}>
                            R{r.turnIndex + 1}
                          </Box>
                          {r.drawerName}：{isEn ? `"${r.word}"` : `「${r.word}」`}
                        </Typography>
                        <Typography variant="caption" color="success.main">
                          {r.solvedNames.length > 0
                            ? `${isEn ? 'Guessed:' : '猜中：'}${r.solvedNames.join('、')}`
                            : isEn
                              ? 'No one guessed'
                              : '无人猜中'}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Stack>
              ) : null}

              {/* Gomoku Final Board Replay */}
              {detail.game === 'gomoku' && detailMoves.length > 0 ? (
                <Stack spacing={1}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                    {isEn ? `Final Board (${detailMoves.length} moves)` : `终局棋盘（共 ${detailMoves.length} 手）`}
                  </Typography>
                  <GomokuMiniBoard moves={detailMoves} />
                </Stack>
              ) : null}

              {/* Chat Transcript */}
              {detail.chatLogs.length > 0 ? (
                <Stack spacing={1}>
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                    <ChatBubbleOutlineOutlinedIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                      {isEn ? `Chat Transcript (${detail.chatLogs.length})` : `聊天与抢答记录 (${detail.chatLogs.length})`}
                    </Typography>
                  </Stack>
                  <Box
                    sx={{
                      maxHeight: 260,
                      overflowY: 'auto',
                      p: 1.5,
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor: 'divider',
                      bgcolor: 'action.hover',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.75,
                    }}
                  >
                    {detail.chatLogs.map((c, idx) => (
                      <Typography
                        key={idx}
                        variant="body2"
                        sx={{
                          fontSize: '0.84rem',
                          lineHeight: 1.5,
                          color:
                            c.kind === 'correct'
                              ? 'success.main'
                              : c.kind === 'hint'
                                ? 'warning.main'
                                : c.kind === 'system'
                                  ? 'text.secondary'
                                  : 'text.primary',
                          fontWeight: c.kind === 'correct' || c.kind === 'hint' ? 700 : 400,
                        }}
                      >
                        {c.author ? (
                          <Box component="span" sx={{ fontWeight: 700, mr: 0.75 }}>
                            {c.author}:
                          </Box>
                        ) : null}
                        {c.text}
                      </Typography>
                    ))}
                  </Box>
                </Stack>
              ) : null}
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setSelectedMatchId(null);
              setGuestDetail(null);
            }}
          >
            {isEn ? 'Close' : '关闭'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmAction
        open={Boolean(deleteTarget)}
        pending={deleteMatch.isPending}
        title={isEn ? 'Delete match record?' : '删除这条对局记录？'}
        body={isEn ? 'This action cannot be undone.' : '删除后无法恢复该局战绩与聊天记录。'}
        confirmLabel={isEn ? 'Delete' : '确认删除'}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMatch.mutate(deleteTarget.id);
        }}
      />
    </Stack>
  );
}
