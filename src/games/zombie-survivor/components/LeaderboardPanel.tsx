import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';

import { getJson } from '../../../api/client';
import {
  OUTFIT_MAP,
  WEAPON_MAP,
  formatStageCode,
  getTodayDailyChallenge,
  stageIndexToCoord,
  type OutfitId,
  type WeaponId,
} from '../data/config';
import { BRAWL_INK, BRAWL_TEXT_OUTLINE_SM, BRAWL_YELLOW, BRAWL_YELLOW_LIP, brawlBtnSx } from './BrawlEffects';
import { WeaponSvgIcon } from './GameIcons';

type LeaderboardEntry = {
  userId: string;
  username: string;
  displayName: string;
  avatarConfig: string;
  bestTimeSec: number;
  bestKills: number;
  bestWave: number;
  bestStage: number;
  bossRushBestSec?: number;
  bossRushClears?: number;
  dailyScore?: number;
  dailyCleared?: boolean;
  selectedWeapon: string;
  selectedOutfit: string;
  campaignsWon: number;
};

type SortTab = 'time' | 'kills' | 'stage' | 'boss_rush' | 'daily';

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

type Props = {
  isEn: boolean;
  currentUsername?: string;
};

export function LeaderboardPanel({ isEn, currentUsername }: Props) {
  const [sort, setSort] = useState<SortTab>('time');
  const [items, setItems] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const todayKey = getTodayDailyChallenge().dateKey;

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(false);
    const qs = sort === 'daily' ? `sort=daily&date=${encodeURIComponent(todayKey)}` : `sort=${sort}`;
    void getJson<{ items: LeaderboardEntry[] }>(`/arcade/leaderboard/zombie?${qs}`)
      .then((res) => {
        if (!alive) return;
        setItems(Array.isArray(res.items) ? res.items : []);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setError(true);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [sort, todayKey]);

  return (
    <Stack spacing={1.05}>
      <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
        {(
          [
            { id: 'time' as const, zh: '⏱ 无尽存活', en: 'Survival' },
            { id: 'kills' as const, zh: '💀 最高击杀', en: 'Kills' },
            { id: 'stage' as const, zh: '🏰 闯关制霸', en: 'Stage' },
            { id: 'boss_rush' as const, zh: '⚡ Boss速通', en: 'Boss Rush' },
            { id: 'daily' as const, zh: '📅 每日挑战', en: 'Daily' },
          ] as const
        ).map((tab) => (
          <Button
            key={tab.id}
            onClick={() => setSort(tab.id)}
            sx={{
              ...(sort === tab.id
                ? brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK)
                : brawlBtnSx('#334155', '#1E293B', '#0F172A', '#CBD5E1')),
              flex: '1 1 82px',
              height: 30,
              px: 0.65,
              fontSize: '0.66rem',
            }}
          >
            {isEn ? tab.en : tab.zh}
          </Button>
        ))}
      </Stack>

      {loading ? (
        <Typography sx={{ fontSize: '0.74rem', color: '#94A3B8', textAlign: 'center', py: 3 }}>
          {isEn ? 'Loading global rankings...' : '正在同步全服幸存者排名...'}
        </Typography>
      ) : error ? (
        <Typography sx={{ fontSize: '0.74rem', color: '#FCA5A5', textAlign: 'center', py: 3 }}>
          {isEn ? 'Failed to load leaderboard.' : '排行榜加载失败，请确认后端服务已启动'}
        </Typography>
      ) : items.length === 0 ? (
        <Typography sx={{ fontSize: '0.74rem', color: '#94A3B8', textAlign: 'center', py: 3 }}>
          {isEn ? 'No cloud records yet — be the #1 Survivor!' : '暂无上榜记录，登录打一局即可成为全服第 1 名！'}
        </Typography>
      ) : (
        <Stack spacing={0.6}>
          {items.map((row, idx) => {
            const rank = idx + 1;
            const isMe = Boolean(currentUsername && row.username.toLowerCase() === currentUsername.toLowerCase());
            const wId = (row.selectedWeapon in WEAPON_MAP ? row.selectedWeapon : 'rifle') as WeaponId;
            const oId = (row.selectedOutfit in OUTFIT_MAP ? row.selectedOutfit : 'agent') as OutfitId;
            const wSpec = WEAPON_MAP[wId];
            const oSpec = OUTFIT_MAP[oId];
            const stageCoord = stageIndexToCoord(Math.max(1, row.bestStage));
            const metric =
              sort === 'kills'
                ? `${row.bestKills} 杀`
                : sort === 'stage'
                  ? row.bestStage > 0
                    ? `${formatStageCode(stageCoord.chapter, stageCoord.floor)}${row.campaignsWon > 0 ? ' ★' : ''}`
                    : '—'
                  : sort === 'boss_rush'
                    ? row.bossRushBestSec && row.bossRushBestSec > 0
                      ? `${fmtTime(row.bossRushBestSec)} · ${row.bossRushClears ?? 1}次`
                      : '—'
                    : sort === 'daily'
                      ? `${row.dailyScore ?? 0}分${row.dailyCleared ? ' ★' : ''}`
                      : fmtTime(row.bestTimeSec);
            const medalCol = rank === 1 ? '#FACC15' : rank === 2 ? '#E2E8F0' : rank === 3 ? '#FB923C' : '#94A3B8';
            return (
              <Stack
                key={row.userId}
                direction="row"
                sx={{
                  px: 1.05,
                  py: 0.72,
                  borderRadius: 1.35,
                  bgcolor: isMe ? 'rgba(250, 204, 21, 0.16)' : 'rgba(15, 23, 42, 0.75)',
                  border: `2px solid ${isMe ? BRAWL_YELLOW : rank <= 3 ? medalCol : BRAWL_INK}`,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1,
                }}
              >
                <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center', minWidth: 0, flex: 1 }}>
                  <Typography
                    sx={{
                      width: 24,
                      textAlign: 'center',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 900,
                      fontSize: rank <= 3 ? '0.88rem' : '0.74rem',
                      color: medalCol,
                      textShadow: rank <= 3 ? BRAWL_TEXT_OUTLINE_SM : 'none',
                      flexShrink: 0,
                    }}
                  >
                    {rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`}
                  </Typography>
                  <WeaponSvgIcon id={wId} size={20} color={wSpec.color} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 900, fontSize: '0.76rem', color: isMe ? BRAWL_YELLOW : '#FFFFFF' }} noWrap>
                      {row.displayName} {isMe ? (isEn ? '(YOU)' : '(我)') : ''}
                    </Typography>
                    <Typography sx={{ fontSize: '0.6rem', color: '#94A3B8' }} noWrap>
                      {isEn ? oSpec.nameEn : oSpec.nameZh} · {isEn ? wSpec.nameEn : wSpec.nameZh} · W{row.bestWave}
                    </Typography>
                  </Box>
                </Stack>
                <Typography
                  sx={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 900,
                    fontSize: '0.82rem',
                    color: medalCol,
                    textShadow: BRAWL_TEXT_OUTLINE_SM,
                    flexShrink: 0,
                  }}
                >
                  {metric}
                </Typography>
              </Stack>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
