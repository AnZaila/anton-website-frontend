import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';

import { getJson } from '../../../api/client';
import {
  CHIP_PERK_META,
  CHIP_RARITY_META,
  CHIP_STAT_META,
  OUTFIT_MAP,
  RUN_SKILL_MAP,
  WEAPON_MAP,
  formatStageCode,
  getSeasonLevelFromXp,
  getTodayDailyChallenge,
  stageIndexToCoord,
  type OutfitId,
  type RunSkillId,
  type WeaponId,
  type ZombieBuildSnapshot,
} from '../data/config';
import { BRAWL_GREEN_LIP, BRAWL_INK, BRAWL_TEXT_OUTLINE_SM, BRAWL_YELLOW, BRAWL_YELLOW_LIP, brawlBtnSx } from './BrawlEffects';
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
  secondaryWeapon?: string | null;
  selectedOutfit: string;
  equippedTitle?: string;
  seasonXp?: number;
  bestBuildSnapshot?: ZombieBuildSnapshot | null;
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
  onCopyBuild?: (snap: ZombieBuildSnapshot) => void;
};

export function LeaderboardPanel({ isEn, currentUsername, onCopyBuild }: Props) {
  const [sort, setSort] = useState<SortTab>('time');
  const [items, setItems] = useState<LeaderboardEntry[]>([]);
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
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
            const snap = row.bestBuildSnapshot ?? null;
            const expanded = Boolean(snap && expandedUserId === row.userId);
            const sLv = getSeasonLevelFromXp(row.seasonXp ?? 0).level;
            return (
              <Box
                key={row.userId}
                sx={{
                  borderRadius: 1.35,
                  bgcolor: isMe ? 'rgba(250, 204, 21, 0.16)' : 'rgba(15, 23, 42, 0.75)',
                  border: `2px solid ${isMe ? BRAWL_YELLOW : rank <= 3 ? medalCol : BRAWL_INK}`,
                  overflow: 'hidden',
                }}
              >
                <Stack
                  direction="row"
                  onClick={() => {
                    if (snap) setExpandedUserId((prev) => (prev === row.userId ? null : row.userId));
                  }}
                  sx={{
                    px: 1.05,
                    py: 0.72,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1,
                    cursor: snap ? 'pointer' : 'default',
                    '&:hover': snap ? { bgcolor: 'rgba(255,255,255,0.04)' } : undefined,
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
                      <Stack direction="row" spacing={0.45} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                        <Typography sx={{ fontWeight: 900, fontSize: '0.76rem', color: isMe ? BRAWL_YELLOW : '#FFFFFF' }} noWrap>
                          {row.displayName} {isMe ? (isEn ? '(YOU)' : '(我)') : ''}
                        </Typography>
                        {row.equippedTitle ? (
                          <Box
                            sx={{
                              px: 0.5,
                              py: 0.05,
                              borderRadius: 0.6,
                              bgcolor: 'rgba(168, 85, 247, 0.28)',
                              border: '1px solid #C084FC',
                              fontSize: '0.54rem',
                              fontWeight: 900,
                              color: '#E9D5FF',
                            }}
                          >
                            {row.equippedTitle}
                          </Box>
                        ) : null}
                        {sLv > 1 ? (
                          <Box
                            sx={{
                              px: 0.45,
                              py: 0.05,
                              borderRadius: 0.6,
                              bgcolor: 'rgba(250, 204, 21, 0.16)',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.54rem',
                              fontWeight: 900,
                              color: BRAWL_YELLOW,
                            }}
                          >
                            S1·Lv{sLv}
                          </Box>
                        ) : null}
                      </Stack>
                      <Typography sx={{ fontSize: '0.6rem', color: '#94A3B8' }} noWrap>
                        {isEn ? oSpec.nameEn : oSpec.nameZh} · {isEn ? wSpec.nameEn : wSpec.nameZh} · W{row.bestWave}
                        {snap ? (isEn ? ' · Tap for Build ▾' : ' · 点击查看构筑 ▾') : ''}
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

                {expanded && snap ? (
                  <Box
                    sx={{
                      px: 1.1,
                      py: 0.85,
                      borderTop: `1.5px solid ${BRAWL_INK}`,
                      bgcolor: 'rgba(9, 15, 32, 0.82)',
                    }}
                  >
                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.65, gap: 1, flexWrap: 'wrap' }}>
                      <Typography sx={{ fontSize: '0.66rem', fontWeight: 900, color: '#BAE6FD' }}>
                        📋 {isEn ? 'Peak Run Loadout' : '大佬巅峰构筑'}：
                        {isEn ? OUTFIT_MAP[snap.outfit]?.nameEn : OUTFIT_MAP[snap.outfit]?.nameZh} +{' '}
                        {isEn ? WEAPON_MAP[snap.weapon]?.nameEn : WEAPON_MAP[snap.weapon]?.nameZh}
                        {snap.secondaryWeapon && WEAPON_MAP[snap.secondaryWeapon]
                          ? ` / ${isEn ? WEAPON_MAP[snap.secondaryWeapon].nameEn : WEAPON_MAP[snap.secondaryWeapon].nameZh}`
                          : ''}
                      </Typography>
                      {onCopyBuild ? (
                        <Button
                          size="small"
                          onClick={() => onCopyBuild(snap)}
                          sx={{
                            ...brawlBtnSx('#4ADE80', '#16A34A', BRAWL_GREEN_LIP, '#FFFFFF'),
                            height: 24,
                            px: 0.85,
                            fontSize: '0.6rem',
                          }}
                        >
                          {isEn ? '📋 Copy Loadout' : '📋 一键抄作业'}
                        </Button>
                      ) : null}
                    </Stack>

                    {snap.chips && snap.chips.length > 0 ? (
                      <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', rowGap: 0.4, mb: 0.6 }}>
                        {snap.chips.map((c, ci) => {
                          const rMeta = CHIP_RARITY_META[c.rarity];
                          const sMeta = CHIP_STAT_META[c.stat];
                          const pMeta = c.perk ? CHIP_PERK_META[c.perk] : null;
                          return (
                            <Box
                              key={ci}
                              sx={{
                                px: 0.6,
                                py: 0.15,
                                borderRadius: 0.7,
                                bgcolor: 'rgba(15, 23, 42, 0.9)',
                                border: `1px solid ${rMeta?.color ?? '#94A3B8'}`,
                                fontSize: '0.58rem',
                                fontWeight: 800,
                                color: rMeta?.color ?? '#E2E8F0',
                              }}
                            >
                              {isEn ? sMeta?.nameEn : sMeta?.nameZh} +{c.value}
                              {sMeta?.unit ?? '%'}
                              {pMeta ? ` · ★${isEn ? pMeta.nameEn : pMeta.nameZh}` : ''}
                            </Box>
                          );
                        })}
                      </Stack>
                    ) : null}

                    {snap.skills && Object.keys(snap.skills).length > 0 ? (
                      <Stack direction="row" spacing={0.45} sx={{ flexWrap: 'wrap', rowGap: 0.4 }}>
                        {(Object.entries(snap.skills) as [RunSkillId, number][]).slice(0, 12).map(([sid, lv]) => {
                          const sk = RUN_SKILL_MAP[sid];
                          if (!sk) return null;
                          return (
                            <Box
                              key={sid}
                              sx={{
                                px: 0.55,
                                py: 0.12,
                                borderRadius: 0.65,
                                bgcolor: 'rgba(30, 41, 59, 0.88)',
                                border: `1px solid ${sk.color}`,
                                fontSize: '0.56rem',
                                fontWeight: 800,
                                color: '#E2E8F0',
                              }}
                            >
                              {isEn ? sk.nameEn : sk.nameZh} Lv.{lv}
                            </Box>
                          );
                        })}
                      </Stack>
                    ) : null}
                  </Box>
                ) : null}
              </Box>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
