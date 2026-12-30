import { useMemo, useState } from 'react';
import BrushRoundedIcon from '@mui/icons-material/BrushRounded';
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import GridOnRoundedIcon from '@mui/icons-material/GridOnRounded';
import PeopleOutlineRoundedIcon from '@mui/icons-material/PeopleOutlineRounded';
import SportsEsportsOutlinedIcon from '@mui/icons-material/SportsEsportsOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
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

import { api, errorText, getJson } from '../../api/client';
import type {
  ArcadeMatchDetail,
  ArcadeMatchPlayer,
  ArcadeMatchSummary,
  ManageArcadeRecordRow,
  Page,
} from '../../api/types';
import { UserGeneratedAvatar } from '../../components/ColorAvatar';
import { Pager } from '../../components/Pager';
import { SearchField } from '../../components/SearchField';
import { CardListSkeleton } from '../../components/Skeletons';
import { EmptyBlock, ErrorBlock } from '../../components/StateView';
import { ConfirmAction } from '../../components/manage/Bits';
import { usePermission } from '../../hooks/usePermission';
import { useI18n } from '../../i18n';
import type { ArcadeGameId } from '../../store/arcade';
import { showNotice } from '../../store/notice';
import { formatLapTime } from '../../utils/dawnBay';
import { formatDate } from '../../utils/format';

type GameFilter = 'all' | 'draw-guess' | 'gomoku';
type DrawGuessRound = { turnIndex: number; drawerName: string; word: string; solvedNames: string[] };
type GomokuMove = { r: number; c: number; stone: 1 | 2 };

function PlayerAvatar({ player, size = 24 }: { player: ArcadeMatchPlayer; size?: number }) {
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
    <Avatar sx={{ width: size, height: size, fontSize: '0.7rem', fontWeight: 700, flexShrink: 0 }}>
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
        style={{ width: 'min(280px, 100%)', height: 'auto', borderRadius: 8, background: '#e5c694' }}
      >
        {Array.from({ length: N }, (_, i) => (
          <g key={i}>
            <line x1={pad} y1={pad + i * step} x2={size - pad} y2={pad + i * step} stroke="#785a35" strokeWidth={0.8} />
            <line x1={pad + i * step} y1={pad} x2={pad + i * step} y2={size - pad} stroke="#785a35" strokeWidth={0.8} />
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
              {isLast ? <circle cx={cx} cy={cy} r={2.3} fill="#ef4444" /> : null}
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

export function ArcadePanel() {
  const { locale, t, path } = useI18n();
  const isEn = locale === 'en';
  const client = useQueryClient();
  const session = usePermission();
  const canWrite = session.has('arcade:write') || Boolean(session.data?.roles.includes('admin'));

  const [tab, setTab] = useState<'matches' | 'records'>('matches');
  const [gameFilter, setGameFilter] = useState<GameFilter>('all');
  const [matchQ, setMatchQ] = useState('');
  const [matchPage, setMatchPage] = useState(1);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [deleteMatchTarget, setDeleteMatchTarget] = useState<ArcadeMatchSummary | null>(null);

  const [recQ, setRecQ] = useState('');
  const [recPage, setRecPage] = useState(1);
  const [selectedRecordRow, setSelectedRecordRow] = useState<ManageArcadeRecordRow | null>(null);
  const [resetRecordTarget, setResetRecordTarget] = useState<ManageArcadeRecordRow | null>(null);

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

  const matchesQuery = useQuery({
    queryKey: ['manage-arcade-matches', gameFilter, matchQ, matchPage],
    queryFn: () => {
      const params = new URLSearchParams({
        scope: 'all',
        page: String(matchPage),
        pageSize: '12',
        game: gameFilter,
      });
      if (matchQ.trim()) params.set('q', matchQ.trim());
      return getJson<Page<ArcadeMatchSummary>>(`/arcade/matches?${params}`);
    },
    enabled: tab === 'matches',
  });

  const detailQuery = useQuery({
    queryKey: ['arcade-match-detail', selectedMatchId],
    queryFn: () => getJson<ArcadeMatchDetail>(`/arcade/matches/${selectedMatchId}`),
    enabled: Boolean(selectedMatchId),
  });

  const recordsQuery = useQuery({
    queryKey: ['manage-arcade-records', recQ, recPage],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(recPage),
        pageSize: '12',
      });
      if (recQ.trim()) params.set('q', recQ.trim());
      return getJson<Page<ManageArcadeRecordRow>>(`/arcade/manage/records?${params}`);
    },
    enabled: tab === 'records',
  });

  const deleteMatch = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/arcade/matches/${id}`);
    },
    onSuccess: () => {
      setDeleteMatchTarget(null);
      void client.invalidateQueries({ queryKey: ['manage-arcade-matches'] });
      void client.invalidateQueries({ queryKey: ['arcade-matches'] });
      showNotice(isEn ? 'Match deleted' : '对局记录已删除');
    },
    onError: (err) => {
      setDeleteMatchTarget(null);
      showNotice(errorText(err));
    },
  });

  const resetRecord = useMutation({
    mutationFn: async (userId: string) => {
      await api.delete(`/arcade/manage/records/${userId}`);
    },
    onSuccess: () => {
      setResetRecordTarget(null);
      void client.invalidateQueries({ queryKey: ['manage-arcade-records'] });
      showNotice(isEn ? 'User records cleared' : '该用户的云端游玩记录已清空');
    },
    onError: (err) => {
      setResetRecordTarget(null);
      showNotice(errorText(err));
    },
  });

  const detail = detailQuery.data;
  const detailRounds: DrawGuessRound[] = Array.isArray(detail?.result?.rounds)
    ? (detail.result.rounds as DrawGuessRound[])
    : [];
  const detailMoves: GomokuMove[] = Array.isArray(detail?.result?.moves)
    ? (detail.result.moves as GomokuMove[])
    : [];

  return (
    <Stack spacing={2.5}>
      <Tabs
        value={tab}
        onChange={(_e, next: 'matches' | 'records') => setTab(next)}
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab
          value="matches"
          icon={<PeopleOutlineRoundedIcon fontSize="small" />}
          iconPosition="start"
          label={isEn ? 'Online Matches' : '联机对局管理'}
        />
        <Tab
          value="records"
          icon={<SportsEsportsOutlinedIcon fontSize="small" />}
          iconPosition="start"
          label={isEn ? 'User Play Records' : '用户游玩记录管理'}
        />
      </Tabs>

      {tab === 'matches' ? (
        <Stack spacing={2}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
          >
            <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap' }}>
              {(
                [
                  { id: 'all', label: isEn ? 'All' : '全部联机' },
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
                    setMatchPage(1);
                  }}
                />
              ))}
            </Stack>
            <SearchField
              label={isEn ? 'Search room, player, chat...' : '搜索房间号、玩家、聊天内容'}
              value={matchQ}
              onChange={(val) => {
                setMatchQ(val);
                setMatchPage(1);
              }}
            />
          </Stack>

          {matchesQuery.isPending ? <CardListSkeleton /> : null}
          {matchesQuery.isError ? (
            <ErrorBlock error={matchesQuery.error} onRetry={() => void matchesQuery.refetch()} />
          ) : null}
          {matchesQuery.data && matchesQuery.data.items.length === 0 ? (
            <EmptyBlock>{isEn ? 'No online matches found.' : '暂无符合条件的联机对局记录。'}</EmptyBlock>
          ) : null}

          <Stack spacing={1.5}>
            {matchesQuery.data?.items.map((match) => (
              <Card key={match.id} variant="outlined">
                <CardContent sx={{ p: 2.25, '&:last-child': { pb: 2.25 } }}>
                  <Stack spacing={1.25}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1}
                      sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
                    >
                      <Stack direction="row" spacing={0.85} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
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

                      <Stack direction="row" spacing={1}>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<VisibilityOutlinedIcon fontSize="small" />}
                          onClick={() => setSelectedMatchId(match.id)}
                        >
                          {match.chatCount > 0
                            ? isEn
                              ? `Chat (${match.chatCount})`
                              : `详情与聊天 (${match.chatCount})`
                            : isEn
                              ? 'Details'
                              : '查看详情'}
                        </Button>
                        {canWrite ? (
                          <Button
                            size="small"
                            color="error"
                            variant="outlined"
                            startIcon={<DeleteOutlineOutlinedIcon fontSize="small" />}
                            onClick={() => setDeleteMatchTarget(match)}
                          >
                            {isEn ? 'Delete' : '删除'}
                          </Button>
                        ) : null}
                      </Stack>
                    </Stack>

                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {match.summary}
                    </Typography>

                    <Stack direction="row" spacing={0.85} useFlexGap sx={{ flexWrap: 'wrap' }}>
                      {match.players.map((pl, idx) => (
                        <Stack
                          key={`${match.id}-${pl.id || idx}`}
                          direction="row"
                          spacing={0.65}
                          sx={(theme) => ({
                            alignItems: 'center',
                            px: 1.1,
                            py: 0.4,
                            borderRadius: 999,
                            border: '1px solid',
                            borderColor: pl.isWinner ? 'warning.main' : 'divider',
                            bgcolor: pl.isWinner
                              ? alpha(theme.palette.warning.main, theme.palette.mode === 'dark' ? 0.14 : 0.08)
                              : 'transparent',
                          })}
                        >
                          <PlayerAvatar player={pl} size={20} />
                          <Typography variant="caption" sx={{ fontWeight: pl.isWinner ? 700 : 500 }}>
                            {pl.name}
                          </Typography>
                          {pl.score != null ? (
                            <Typography variant="caption" color="primary.main" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                              {pl.score}
                            </Typography>
                          ) : null}
                          {pl.isWinner ? <EmojiEventsOutlinedIcon sx={{ fontSize: 13, color: 'warning.main' }} /> : null}
                        </Stack>
                      ))}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>

          {matchesQuery.data ? (
            <Pager
              page={matchesQuery.data.page}
              pageSize={matchesQuery.data.pageSize}
              total={matchesQuery.data.total}
              onChange={setMatchPage}
            />
          ) : null}
        </Stack>
      ) : (
        <Stack spacing={2}>
          <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
            <SearchField
              label={isEn ? 'Search username or nickname...' : '搜索用户名或昵称'}
              value={recQ}
              onChange={(val) => {
                setRecQ(val);
                setRecPage(1);
              }}
            />
          </Stack>

          {recordsQuery.isPending ? <CardListSkeleton /> : null}
          {recordsQuery.isError ? (
            <ErrorBlock error={recordsQuery.error} onRetry={() => void recordsQuery.refetch()} />
          ) : null}
          {recordsQuery.data && recordsQuery.data.items.length === 0 ? (
            <EmptyBlock>{isEn ? 'No user play records synced yet.' : '暂无用户云端游玩记录。'}</EmptyBlock>
          ) : null}

          <Stack spacing={1.5}>
            {recordsQuery.data?.items.map((row) => {
              const r = row.records;
              const highlights: string[] = [];
              if (r.dawnBayBestLap) highlights.push(`破晓海湾 ${formatLapTime(r.dawnBayBestLap)}`);
              if ((r.drawGuessWins ?? 0) > 0) highlights.push(`你画我猜 ${r.drawGuessWins} 胜`);
              if ((r.screwBestLevel ?? 0) > 0) highlights.push(`打个螺丝 第 ${r.screwBestLevel} 关`);
              if ((r.arrowBestLevel ?? 0) > 0) highlights.push(`箭头乐消除 第 ${r.arrowBestLevel} 关`);
              if ((r.zombieProgress?.bestKills ?? 0) > 0) highlights.push(`丧尸围城 ${r.zombieProgress?.bestKills} 杀`);
              if ((r.gomokuWins ?? 0) > 0) highlights.push(`五子棋 ${r.gomokuWins} 胜`);
              if ((r.bestScores?.['2048'] ?? 0) > 0) highlights.push(`2048 ${r.bestScores?.['2048']}`);
              if ((r.bestScores?.snake ?? 0) > 0) highlights.push(`贪吃蛇 ${r.bestScores?.snake}`);
              if (r.bestReactionMs) highlights.push(`反应 ${r.bestReactionMs}ms`);

              return (
                <Card key={row.id} variant="outlined">
                  <CardContent sx={{ p: 2.25, '&:last-child': { pb: 2.25 } }}>
                    <Stack spacing={1.25}>
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        spacing={1.5}
                        sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
                      >
                        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                          <Box
                            component={Link}
                            to={path(`/u/${encodeURIComponent(row.user.username)}`)}
                            sx={{ textDecoration: 'none' }}
                          >
                            <UserGeneratedAvatar
                              username={row.user.username}
                              avatarConfig={row.user.avatarConfig}
                              size={36}
                              circle
                            />
                          </Box>
                          <Stack spacing={0.2}>
                            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                              <Typography
                                component={Link}
                                to={path(`/u/${encodeURIComponent(row.user.username)}`)}
                                variant="subtitle2"
                                sx={{ fontWeight: 700, color: 'text.primary', textDecoration: 'none', '&:hover': { color: 'primary.main' } }}
                              >
                                {row.user.displayName}
                              </Typography>
                              <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'var(--font-mono)' }}>
                                @{row.user.username}
                              </Typography>
                              <Chip
                                size="small"
                                variant="outlined"
                                label={isEn ? `${row.totalPlays} plays` : `累计 ${row.totalPlays} 次`}
                                sx={{ height: 20, fontSize: '0.7rem', fontFamily: 'var(--font-mono)' }}
                              />
                            </Stack>
                            <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'var(--font-mono)' }}>
                              {isEn ? 'Updated:' : '最后游玩:'} {formatDateTime(row.updatedAt, locale)}
                            </Typography>
                          </Stack>
                        </Stack>

                        <Stack direction="row" spacing={1}>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<VisibilityOutlinedIcon fontSize="small" />}
                            onClick={() => setSelectedRecordRow(row)}
                          >
                            {isEn ? 'Inspect' : '查看全部记录'}
                          </Button>
                          {canWrite ? (
                            <Button
                              size="small"
                              color="error"
                              variant="outlined"
                              startIcon={<DeleteOutlineOutlinedIcon fontSize="small" />}
                              onClick={() => setResetRecordTarget(row)}
                            >
                              {isEn ? 'Reset' : '清空记录'}
                            </Button>
                          ) : null}
                        </Stack>
                      </Stack>

                      {highlights.length > 0 ? (
                        <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', pl: { sm: 6 } }}>
                          {highlights.map((h) => (
                            <Chip
                              key={h}
                              size="small"
                              variant="outlined"
                              label={h}
                              sx={{ height: 22, fontSize: '0.74rem', fontFamily: 'var(--font-mono)' }}
                            />
                          ))}
                        </Stack>
                      ) : null}
                    </Stack>
                  </CardContent>
                </Card>
              );
            })}
          </Stack>

          {recordsQuery.data ? (
            <Pager
              page={recordsQuery.data.page}
              pageSize={recordsQuery.data.pageSize}
              total={recordsQuery.data.total}
              onChange={setRecPage}
            />
          ) : null}
        </Stack>
      )}

      {/* Online Match Detail Dialog */}
      <Dialog
        open={Boolean(selectedMatchId)}
        onClose={() => setSelectedMatchId(null)}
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
          {detailQuery.isPending ? (
            <Stack spacing={1.5}>
              <Skeleton variant="rounded" height={60} />
              <Skeleton variant="rounded" height={160} />
            </Stack>
          ) : detail ? (
            <Stack spacing={2}>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {detail.summary}
              </Typography>

              <Stack spacing={0.75}>
                {detail.players.map((pl, idx) => (
                  <Stack
                    key={idx}
                    direction="row"
                    sx={{
                      px: 1.5,
                      py: 0.85,
                      borderRadius: 1.5,
                      border: '1px solid',
                      borderColor: pl.isWinner ? 'warning.main' : 'divider',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <PlayerAvatar player={pl} size={24} />
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {pl.name}
                      </Typography>
                      {pl.username ? (
                        <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'var(--font-mono)' }}>
                          @{pl.username}
                        </Typography>
                      ) : null}
                      {pl.isWinner ? <EmojiEventsOutlinedIcon sx={{ fontSize: 15, color: 'warning.main' }} /> : null}
                    </Stack>
                    {pl.score != null ? (
                      <Typography variant="body2" color="primary.main" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                        {pl.score} pts
                      </Typography>
                    ) : null}
                  </Stack>
                ))}
              </Stack>

              {detail.game === 'draw-guess' && detailRounds.length > 0 ? (
                <Stack spacing={0.75}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                    {isEn ? 'Rounds & Words' : '每轮题目回顾'}
                  </Typography>
                  {detailRounds.map((r, i) => (
                    <Stack
                      key={i}
                      direction="row"
                      sx={{ px: 1.5, py: 0.75, borderRadius: 1.5, bgcolor: 'action.hover', justifyContent: 'space-between' }}
                    >
                      <Typography variant="body2">
                        R{r.turnIndex + 1} · {r.drawerName}：「{r.word}」
                      </Typography>
                      <Typography variant="caption" color="success.main">
                        {r.solvedNames.length > 0 ? r.solvedNames.join('、') : isEn ? 'None' : '无人猜中'}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              ) : null}

              {detail.game === 'gomoku' && detailMoves.length > 0 ? (
                <GomokuMiniBoard moves={detailMoves} />
              ) : null}

              {detail.chatLogs.length > 0 ? (
                <Stack spacing={0.75}>
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                    <ChatBubbleOutlineOutlinedIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                      {isEn ? `Chat Logs (${detail.chatLogs.length})` : `聊天与抢答记录 (${detail.chatLogs.length})`}
                    </Typography>
                  </Stack>
                  <Box
                    sx={{
                      maxHeight: 240,
                      overflowY: 'auto',
                      p: 1.5,
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor: 'divider',
                      bgcolor: 'action.hover',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.65,
                    }}
                  >
                    {detail.chatLogs.map((c, idx) => (
                      <Typography
                        key={idx}
                        variant="body2"
                        sx={{
                          fontSize: '0.82rem',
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
                        {c.author ? <strong>{c.author}: </strong> : null}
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
          <Button onClick={() => setSelectedMatchId(null)}>{isEn ? 'Close' : '关闭'}</Button>
        </DialogActions>
      </Dialog>

      {/* User Play Records Detail Dialog */}
      <Dialog
        open={Boolean(selectedRecordRow)}
        onClose={() => setSelectedRecordRow(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {selectedRecordRow
            ? `${selectedRecordRow.user.displayName} (@${selectedRecordRow.user.username})`
            : ''}
        </DialogTitle>
        <DialogContent dividers>
          {selectedRecordRow ? (
            <Stack spacing={2}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                {isEn ? 'Play Counts by Game' : '各游戏游玩次数'}
              </Typography>
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {Object.entries(selectedRecordRow.records.playCounts ?? {}).map(([gid, cnt]) => (
                  <Chip
                    key={gid}
                    size="small"
                    variant="outlined"
                    label={`${gameTitles[gid as ArcadeGameId] ?? gid}: ${cnt}`}
                  />
                ))}
              </Stack>

              <Divider />

              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                {isEn ? 'Recent Play Log' : '最近游玩明细'}
              </Typography>
              {(selectedRecordRow.records.recentPlays ?? []).length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  {isEn ? 'No recent play entries.' : '暂无明细记录。'}
                </Typography>
              ) : (
                <Stack divider={<Divider flexItem />}>
                  {(selectedRecordRow.records.recentPlays ?? []).map((entry) => (
                    <Stack
                      key={entry.id}
                      direction="row"
                      sx={{ py: 1, alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
                    >
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Chip size="small" variant="outlined" label={gameTitles[entry.game as ArcadeGameId] ?? entry.game} />
                        <Typography variant="body2" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                          {entry.metric}
                        </Typography>
                        {entry.detail ? (
                          <Typography variant="caption" color="primary.main">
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
              )}
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedRecordRow(null)}>{isEn ? 'Close' : '关闭'}</Button>
        </DialogActions>
      </Dialog>

      <ConfirmAction
        open={Boolean(deleteMatchTarget)}
        pending={deleteMatch.isPending}
        title={isEn ? 'Delete this match record?' : '删除这条联机对局记录？'}
        body={isEn ? 'The match results and chat transcript will be permanently removed.' : '删除后将永久移除该局战绩与聊天记录。'}
        confirmLabel={isEn ? 'Delete' : '确认删除'}
        onClose={() => setDeleteMatchTarget(null)}
        onConfirm={() => {
          if (deleteMatchTarget) deleteMatch.mutate(deleteMatchTarget.id);
        }}
      />

      <ConfirmAction
        open={Boolean(resetRecordTarget)}
        pending={resetRecord.isPending}
        title={isEn ? "Reset this user's play records?" : '清空该用户的云端游玩记录？'}
        body={
          resetRecordTarget
            ? isEn
              ? `All cloud-synced arcade records for @${resetRecordTarget.user.username} will be cleared.`
              : `将清空 @${resetRecordTarget.user.username} 的全部云端游乐场最佳成绩与游玩记录。`
            : ''
        }
        confirmLabel={isEn ? 'Clear' : '确认清空'}
        onClose={() => setResetRecordTarget(null)}
        onConfirm={() => {
          if (resetRecordTarget) resetRecord.mutate(resetRecordTarget.userId);
        }}
      />
    </Stack>
  );
}
