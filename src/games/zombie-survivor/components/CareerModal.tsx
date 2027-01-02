import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

import {
  MAP_SPEC_MAP,
  OUTFIT_MAP,
  SEASON_PASS_MAX_LEVEL,
  SEASON_PASS_REWARDS,
  WEAPONS,
  WEAPON_MAP,
  WEAPON_SKIN_MAP,
  getSeasonLevelFromXp,
  type MapId,
  type WeaponId,
  type ZombieMetaProgress,
} from '../data/config';
import {
  BRAWL_GREEN_LIP,
  BRAWL_INK,
  BRAWL_PANEL_BG,
  BRAWL_TEXT_OUTLINE,
  BRAWL_TEXT_OUTLINE_SM,
  BRAWL_YELLOW,
  BRAWL_YELLOW_LIP,
  brawlBtnSx,
} from './BrawlEffects';
import { WeaponSvgIcon } from './GameIcons';

type Props = {
  open: boolean;
  isEn: boolean;
  progress: ZombieMetaProgress;
  onClaimPassLevel: (level: number) => void;
  onEquipTitle: (title: string) => void;
  onClose: () => void;
};

type CareerTab = 'pass' | 'career' | 'history';

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function fmtMode(mode: string, isEn: boolean): string {
  if (mode === 'stage') return isEn ? 'Campaign' : '闯关';
  if (mode === 'boss_rush') return 'Boss Rush';
  if (mode === 'daily') return isEn ? 'Daily' : '每日挑战';
  if (mode === 'defense') return isEn ? 'Defense' : '据点守卫';
  if (mode === 'training') return isEn ? 'Training' : '靶场';
  return isEn ? 'Endless' : '无尽';
}

export function CareerModal({ open, isEn, progress, onClaimPassLevel, onEquipTitle, onClose }: Props) {
  const [tab, setTab] = useState<CareerTab>('pass');

  if (!open) return null;

  const season = getSeasonLevelFromXp(progress.seasonXp ?? 0);
  const claimedSet = new Set(progress.claimedPassLevels ?? []);
  const unlockedTitles = SEASON_PASS_REWARDS.filter(
    (r) => r.kind === 'title' && claimedSet.has(r.level) && r.titleZh,
  ).map((r) => ({ zh: r.titleZh!, en: r.titleEn ?? r.titleZh! }));

  const claimableCount = SEASON_PASS_REWARDS.filter(
    (r) => r.level <= season.level && !claimedSet.has(r.level),
  ).length;

  const weaponStats = WEAPONS.map((w) => ({
    spec: w,
    kills: progress.weaponKills?.[w.id] ?? 0,
  })).sort((a, b) => b.kills - a.kills);
  const topWeaponKills = Math.max(1, weaponStats[0]?.kills ?? 1);

  const history = progress.runHistory ?? [];

  return (
    <Box
      onClick={onClose}
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 34,
        bgcolor: 'rgba(6, 10, 22, 0.76)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 1, sm: 2 },
      }}
    >
      <Box
        onClick={(e) => e.stopPropagation()}
        sx={{
          width: '100%',
          maxWidth: 780,
          height: { xs: '90%', sm: 580 },
          maxHeight: '94%',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 2.4,
          background: BRAWL_PANEL_BG,
          border: `3px solid ${BRAWL_INK}`,
          boxShadow: `inset 0 3px 0 rgba(255,255,255,0.22), 0 8px 0 ${BRAWL_INK}, 0 20px 44px rgba(0,0,0,0.78)`,
          overflow: 'hidden',
        }}
      >
        {/* Top Bar with Season Badge, Tabs & Close */}
        <Stack
          direction="row"
          spacing={0.8}
          sx={{
            px: { xs: 1.1, sm: 1.6 },
            py: 1.0,
            borderBottom: `2.5px solid ${BRAWL_INK}`,
            bgcolor: 'rgba(9, 15, 32, 0.85)',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            rowGap: 0.7,
          }}
        >
          <Stack direction="row" spacing={0.65} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
            <Box
              sx={{
                px: 0.85,
                py: 0.25,
                borderRadius: 1,
                background: 'linear-gradient(180deg, #FFE14D 0%, #F59E0B 100%)',
                border: `2px solid ${BRAWL_INK}`,
                fontFamily: 'var(--font-mono)',
                fontWeight: 900,
                fontSize: '0.72rem',
                color: BRAWL_INK,
              }}
            >
              S1 · Lv.{season.level}/{SEASON_PASS_MAX_LEVEL}
            </Box>
            {(
              [
                { id: 'pass' as const, zh: `🎖 赛季通行证${claimableCount > 0 ? ` (${claimableCount})` : ''}`, en: `Pass${claimableCount > 0 ? ` (${claimableCount})` : ''}` },
                { id: 'career' as const, zh: '📊 生涯 & 枪械榜', en: 'Career & StatTrak' },
                { id: 'history' as const, zh: `🕒 近20局战绩 (${history.length})`, en: `History (${history.length})` },
              ] as const
            ).map((t) => (
              <Button
                key={t.id}
                size="small"
                onClick={() => setTab(t.id)}
                sx={{
                  ...(tab === t.id
                    ? brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK)
                    : brawlBtnSx('#334155', '#1E293B', '#0F172A', '#CBD5E1')),
                  height: 30,
                  px: 1.0,
                  fontSize: '0.68rem',
                }}
              >
                {isEn ? t.en : t.zh}
              </Button>
            ))}
          </Stack>

          <IconButton
            size="small"
            onClick={onClose}
            aria-label={isEn ? 'Close' : '关闭'}
            sx={{
              width: 30,
              height: 30,
              color: '#FFFFFF',
              bgcolor: 'rgba(15, 23, 42, 0.85)',
              border: `2px solid ${BRAWL_INK}`,
              '&:hover': { bgcolor: '#EF4444' },
            }}
          >
            <CloseRoundedIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Stack>

        {/* Scrollable Content */}
        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: { xs: 1.1, sm: 1.5 } }}>
          {tab === 'pass' ? (
            <Stack spacing={1.15}>
              {/* Season XP Progress Banner */}
              <Box
                sx={{
                  p: 1.2,
                  borderRadius: 1.6,
                  background: 'linear-gradient(135deg, rgba(30,58,138,0.82) 0%, rgba(15,23,42,0.92) 100%)',
                  border: `2px solid ${BRAWL_YELLOW}`,
                  boxShadow: `0 4px 0 ${BRAWL_INK}`,
                }}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.6 }}>
                  <Typography sx={{ fontWeight: 900, fontSize: '0.88rem', color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE }}>
                    {isEn ? `Season Pass Level ${season.level}` : `第一赛季 · 幸存者免费通行证 Lv.${season.level}`}
                  </Typography>
                  <Typography sx={{ fontFamily: 'var(--font-mono)', fontWeight: 900, fontSize: '0.72rem', color: BRAWL_YELLOW }}>
                    {season.level >= SEASON_PASS_MAX_LEVEL
                      ? 'MAX LEVEL'
                      : `${season.curXp} / ${season.nextXp} XP (${season.pct}%)`}
                  </Typography>
                </Stack>
                <Box
                  sx={{
                    height: 10,
                    borderRadius: 99,
                    bgcolor: '#0F172A',
                    border: `2px solid ${BRAWL_INK}`,
                    overflow: 'hidden',
                  }}
                >
                  <Box
                    sx={{
                      width: `${season.pct}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #F59E0B 0%, #FFE14D 100%)',
                    }}
                  />
                </Box>
                <Typography sx={{ mt: 0.55, fontSize: '0.64rem', color: '#BAE6FD' }}>
                  {isEn
                    ? 'Earn Season XP from every run to unlock Gold, 4 3D Weapon Skins, Guaranteed Legendary Chips & Titles!'
                    : '每局战斗结算自动积累赛季经验，免费解锁海量金币、4 款 3D 武器涂装、传说芯片保底盲盒与专属荣耀称号！'}
                </Typography>
              </Box>

              {/* Title Selector Strip */}
              <Box
                sx={{
                  p: 1.0,
                  borderRadius: 1.4,
                  bgcolor: 'rgba(11, 18, 33, 0.8)',
                  border: `2px solid ${BRAWL_INK}`,
                }}
              >
                <Typography sx={{ fontSize: '0.68rem', fontWeight: 900, color: '#94A3B8', mb: 0.6 }}>
                  {isEn ? 'EQUIPPED TITLE (Shown in Lobby & Global Leaderboard)' : '佩戴荣耀称号（大厅头像 & 全服排行榜展示）'}
                </Typography>
                <Stack direction="row" spacing={0.55} sx={{ flexWrap: 'wrap', rowGap: 0.55 }}>
                  <Button
                    size="small"
                    onClick={() => onEquipTitle('')}
                    sx={{
                      ...(!progress.equippedTitle
                        ? brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK)
                        : brawlBtnSx('#334155', '#1E293B', '#0F172A', '#CBD5E1')),
                      height: 26,
                      px: 0.85,
                      fontSize: '0.64rem',
                    }}
                  >
                    {isEn ? 'None' : '不佩戴'}
                  </Button>
                  {unlockedTitles.map((t) => {
                    const active = progress.equippedTitle === t.zh;
                    return (
                      <Button
                        key={t.zh}
                        size="small"
                        onClick={() => onEquipTitle(t.zh)}
                        sx={{
                          ...(active
                            ? brawlBtnSx('#C084FC', '#9333EA', '#581C87', '#FFFFFF')
                            : brawlBtnSx('#334155', '#1E293B', '#0F172A', '#E2E8F0')),
                          height: 26,
                          px: 0.9,
                          fontSize: '0.64rem',
                        }}
                      >
                        🏷 {isEn ? t.en : t.zh}
                      </Button>
                    );
                  })}
                  {unlockedTitles.length === 0 ? (
                    <Typography sx={{ fontSize: '0.64rem', color: '#64748B', alignSelf: 'center', ml: 0.5 }}>
                      {isEn ? 'Reach Pass Lv.3 / 15 / 30 to unlock titles' : '通行证达 Lv.3 / Lv.15 / Lv.30 解锁专属称号'}
                    </Typography>
                  ) : null}
                </Stack>
              </Box>

              {/* 30-Level Reward Track */}
              <Stack spacing={0.55}>
                {SEASON_PASS_REWARDS.map((r) => {
                  const unlocked = r.level <= season.level;
                  const claimed = claimedSet.has(r.level);
                  const canClaim = unlocked && !claimed;
                  const isMilestone = r.kind !== 'gold';
                  const skinSpec = r.skinId ? WEAPON_SKIN_MAP[r.skinId] : null;
                  const accent =
                    r.kind === 'legendary_chip'
                      ? '#FACC15'
                      : r.kind === 'skin'
                        ? skinSpec?.color ?? '#38BDF8'
                        : r.kind === 'title'
                          ? '#C084FC'
                          : '#4ADE80';
                  return (
                    <Stack
                      key={r.level}
                      direction="row"
                      sx={{
                        px: 1.05,
                        py: 0.72,
                        borderRadius: 1.35,
                        bgcolor: isMilestone ? 'rgba(30, 41, 59, 0.9)' : 'rgba(15, 23, 42, 0.72)',
                        border: `2px solid ${canClaim ? BRAWL_YELLOW : isMilestone ? accent : BRAWL_INK}`,
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
                        opacity: unlocked ? 1 : 0.65,
                      }}
                    >
                      <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center', minWidth: 0 }}>
                        <Box
                          sx={{
                            width: 44,
                            py: 0.2,
                            textAlign: 'center',
                            borderRadius: 0.85,
                            bgcolor: unlocked ? accent : '#1E293B',
                            border: `1.5px solid ${BRAWL_INK}`,
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 900,
                            fontSize: '0.66rem',
                            color: unlocked ? BRAWL_INK : '#94A3B8',
                            flexShrink: 0,
                          }}
                        >
                          Lv.{r.level}
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 900, fontSize: '0.76rem', color: isMilestone ? '#FFFFFF' : '#E2E8F0' }} noWrap>
                            {r.kind === 'legendary_chip' ? '💎 ' : r.kind === 'skin' ? '🎨 ' : r.kind === 'title' ? '👑 ' : '💰 '}
                            {isEn ? r.labelEn : r.labelZh}
                          </Typography>
                        </Box>
                      </Stack>

                      <Button
                        size="small"
                        disabled={!canClaim}
                        onClick={() => onClaimPassLevel(r.level)}
                        sx={{
                          ...(canClaim
                            ? brawlBtnSx('#4ADE80', '#16A34A', BRAWL_GREEN_LIP, '#FFFFFF')
                            : brawlBtnSx('#334155', '#1E293B', '#0F172A', claimed ? '#4ADE80' : '#94A3B8')),
                          height: 28,
                          minWidth: 68,
                          px: 0.9,
                          fontSize: '0.66rem',
                          flexShrink: 0,
                        }}
                      >
                        {claimed ? (isEn ? '✓ Claimed' : '✓ 已领') : canClaim ? (isEn ? 'Claim' : '领取') : (isEn ? 'Locked' : '未达成')}
                      </Button>
                    </Stack>
                  );
                })}
              </Stack>
            </Stack>
          ) : tab === 'career' ? (
            <Stack spacing={1.2}>
              {/* Career KPI Grid */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
                  gap: 0.8,
                }}
              >
                {[
                  { label: isEn ? 'Total Kills' : '生涯总击杀', val: progress.stats.totalKills.toLocaleString(), col: '#FB923C' },
                  { label: isEn ? 'Bosses Slain' : '斩杀领主', val: `${progress.stats.bossesKilled}`, col: '#F43F5E' },
                  { label: isEn ? 'Best Survival' : '最长存活', val: fmtTime(progress.bestTimeSec), col: '#38BDF8' },
                  { label: isEn ? 'Defense Clears' : '据点守卫通关', val: `${progress.defenseClears ?? 0}`, col: '#22D3EE' },
                  { label: isEn ? 'Campaign Wins' : '闯关制霸', val: `${progress.stats.campaignsWon}`, col: '#FACC15' },
                  { label: isEn ? 'Boss Rush Best' : 'Boss速通纪录', val: progress.bossRushBestSec > 0 ? fmtTime(progress.bossRushBestSec) : '—', col: '#C084FC' },
                  { label: isEn ? 'Best Combo' : '最高连杀', val: `${progress.stats.bestCombo}`, col: '#F97316' },
                  { label: isEn ? 'Perfect Dodges' : '极限闪避', val: `${progress.stats.perfectDodges}`, col: '#4ADE80' },
                ].map((kpi) => (
                  <Box
                    key={kpi.label}
                    sx={{
                      p: 0.95,
                      borderRadius: 1.4,
                      bgcolor: 'rgba(11, 18, 33, 0.82)',
                      border: `2px solid ${BRAWL_INK}`,
                    }}
                  >
                    <Typography sx={{ fontSize: '0.6rem', fontWeight: 800, color: '#94A3B8' }}>{kpi.label}</Typography>
                    <Typography
                      sx={{
                        mt: 0.2,
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 900,
                        fontSize: '1.0rem',
                        color: kpi.col,
                        textShadow: BRAWL_TEXT_OUTLINE_SM,
                      }}
                    >
                      {kpi.val}
                    </Typography>
                  </Box>
                ))}
              </Box>

              {/* StatTrak Weapon Kill Rankings */}
              <Box
                sx={{
                  p: 1.15,
                  borderRadius: 1.5,
                  bgcolor: 'rgba(11, 18, 33, 0.82)',
                  border: `2px solid ${BRAWL_INK}`,
                }}
              >
                <Typography sx={{ fontWeight: 900, fontSize: '0.8rem', color: BRAWL_YELLOW, mb: 0.85, textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                  🔫 {isEn ? 'StatTrak™ Weapon Kill Leaderboard' : 'StatTrak™ 枪械击杀计数器排行'}
                </Typography>
                <Stack spacing={0.65}>
                  {weaponStats.map(({ spec, kills }) => {
                    const pct = Math.min(100, Math.round((kills / topWeaponKills) * 100));
                    return (
                      <Stack key={spec.id} spacing={0.3}>
                        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                          <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
                            <WeaponSvgIcon id={spec.id} size={18} color={spec.color} />
                            <Typography sx={{ fontSize: '0.72rem', fontWeight: 900, color: '#F8FAFC' }}>
                              {isEn ? spec.nameEn : spec.nameZh}
                            </Typography>
                          </Stack>
                          <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 900, color: kills > 0 ? spec.color : '#64748B' }}>
                            ☠ {kills.toLocaleString()} {isEn ? 'kills' : '杀'}
                          </Typography>
                        </Stack>
                        <Box sx={{ height: 6, borderRadius: 99, bgcolor: '#0F172A', border: `1px solid ${BRAWL_INK}`, overflow: 'hidden' }}>
                          <Box sx={{ width: `${kills > 0 ? Math.max(4, pct) : 0}%`, height: '100%', bgcolor: spec.color }} />
                        </Box>
                      </Stack>
                    );
                  })}
                </Stack>
              </Box>
            </Stack>
          ) : (
            <Stack spacing={0.65}>
              {history.length === 0 ? (
                <Typography sx={{ fontSize: '0.76rem', color: '#94A3B8', textAlign: 'center', py: 5 }}>
                  {isEn ? 'No match history yet. Complete a run to record your battle log!' : '暂无近期战绩，完成任意一局战斗后将自动记录最近 20 局详情！'}
                </Typography>
              ) : (
                history.map((item, idx) => {
                  const wSpec = WEAPON_MAP[item.weapon as WeaponId] ?? WEAPONS[0];
                  const oSpec = OUTFIT_MAP[item.outfit];
                  const mSpec = item.mapId ? MAP_SPEC_MAP[item.mapId as MapId] : null;
                  const dtStr = new Date(item.at).toLocaleString(isEn ? 'en-US' : 'zh-CN', {
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  return (
                    <Stack
                      key={`${item.at}-${idx}`}
                      direction="row"
                      sx={{
                        px: 1.05,
                        py: 0.78,
                        borderRadius: 1.35,
                        bgcolor: item.victory ? 'rgba(20, 83, 45, 0.35)' : 'rgba(15, 23, 42, 0.78)',
                        border: `2px solid ${item.victory ? '#4ADE80' : BRAWL_INK}`,
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
                      }}
                    >
                      <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center', minWidth: 0, flex: 1 }}>
                        <Box
                          sx={{
                            px: 0.65,
                            py: 0.25,
                            borderRadius: 0.8,
                            bgcolor: item.victory ? '#22C55E' : '#475569',
                            border: `1.5px solid ${BRAWL_INK}`,
                            fontWeight: 900,
                            fontSize: '0.6rem',
                            color: item.victory ? BRAWL_INK : '#E2E8F0',
                            flexShrink: 0,
                          }}
                        >
                          {item.victory ? (isEn ? 'WIN' : '胜利') : (isEn ? 'END' : '结算')}
                        </Box>
                        <WeaponSvgIcon id={wSpec.id} size={20} color={wSpec.color} />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 900, fontSize: '0.73rem', color: '#FFFFFF' }} noWrap>
                            {fmtMode(item.mode, isEn)}
                            {mSpec ? ` · ${mSpec.icon}${isEn ? mSpec.nameEn : mSpec.nameZh}` : ''}
                            {' · '}
                            {isEn ? oSpec.nameEn : oSpec.nameZh}
                          </Typography>
                          <Typography sx={{ fontSize: '0.6rem', color: '#94A3B8' }} noWrap>
                            {isEn ? wSpec.nameEn : wSpec.nameZh} · W{item.wave} · ⏱ {fmtTime(item.timeSec)}
                            {item.peakDps ? ` · ⚡${item.peakDps} DPS` : ''} · {dtStr}
                          </Typography>
                        </Box>
                      </Stack>
                      <Stack sx={{ alignItems: 'flex-end', flexShrink: 0 }}>
                        <Typography sx={{ fontFamily: 'var(--font-mono)', fontWeight: 900, fontSize: '0.76rem', color: '#FB923C' }}>
                          ☠ {item.kills}
                        </Typography>
                        <Typography sx={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '0.62rem', color: BRAWL_YELLOW }}>
                          +{item.gold}G
                        </Typography>
                      </Stack>
                    </Stack>
                  );
                })
              )}
            </Stack>
          )}
        </Box>
      </Box>
    </Box>
  );
}
