import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import type { DamageSourceId } from '../engine/GameEngine';
import { BRAWL_INK, BRAWL_YELLOW } from './BrawlEffects';

const SOURCE_META: Record<DamageSourceId, { zh: string; en: string; color: string }> = {
  primary: { zh: '主武器', en: 'Primary', color: '#FACC15' },
  ultimate: { zh: '超级技能', en: 'Ultimate', color: '#38BDF8' },
  sawblade: { zh: '旋转锯刃', en: 'Sawblade', color: '#EC4899' },
  drone: { zh: '攻击无人机', en: 'Drone', color: '#06B6D4' },
  molotov: { zh: '燃烧瓶', en: 'Molotov', color: '#FB923C' },
  tesla: { zh: '连锁闪电', en: 'Tesla Arc', color: '#A855F7' },
  turret: { zh: '哨戒炮台', en: 'Turret', color: '#22D3EE' },
  cryo: { zh: '液氮冰雷', en: 'Cryo', color: '#60A5FA' },
  orbital: { zh: '轨道光束', en: 'Orbital', color: '#38BDF8' },
  starpower: { zh: '星徽之力', en: 'Star Power', color: '#F472B6' },
  barrel: { zh: '油桶/自爆连锁', en: 'Chain Blast', color: '#EF4444' },
};

function fmtDmg(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 10_000) return `${(v / 1_000).toFixed(1)}K`;
  return `${Math.round(v)}`;
}

type Props = {
  isEn: boolean;
  breakdown: Partial<Record<DamageSourceId, number>>;
  perfectDodges: number;
  bestCombo: number;
  stageStarsEarned: number;
};

export function DebriefDpsPanel({ isEn, breakdown, perfectDodges, bestCombo, stageStarsEarned }: Props) {
  const entries = (Object.entries(breakdown) as [DamageSourceId, number][])
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const total = entries.reduce((sum, [, v]) => sum + v, 0);

  return (
    <Box
      sx={{
        p: 1.1,
        mb: 1.3,
        borderRadius: 1.5,
        bgcolor: 'rgba(11, 18, 33, 0.72)',
        border: `2px solid ${BRAWL_INK}`,
        textAlign: 'left',
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.7 }}>
        <Typography sx={{ fontWeight: 900, fontSize: '0.72rem', color: BRAWL_YELLOW }}>
          {isEn ? 'COMBAT DPS BREAKDOWN' : '⚔️ 本局伤害构成统计'}
        </Typography>
        <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center' }}>
          {stageStarsEarned > 0 ? (
            <Typography sx={{ fontSize: '0.72rem', fontWeight: 900, color: '#FACC15' }}>
              {'★'.repeat(stageStarsEarned)}
              {'☆'.repeat(Math.max(0, 3 - stageStarsEarned))}
            </Typography>
          ) : null}
          {bestCombo >= 10 ? (
            <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', fontWeight: 800, color: '#FB923C' }}>
              {bestCombo}连杀
            </Typography>
          ) : null}
          {perfectDodges > 0 ? (
            <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', fontWeight: 800, color: '#38BDF8' }}>
              ⚡{perfectDodges}闪避
            </Typography>
          ) : null}
        </Stack>
      </Stack>

      {entries.length === 0 ? (
        <Typography sx={{ fontSize: '0.68rem', color: '#94A3B8' }}>
          {isEn ? 'No damage recorded.' : '本局暂无伤害数据'}
        </Typography>
      ) : (
        <Stack spacing={0.55}>
          {entries.map(([src, val]) => {
            const meta = SOURCE_META[src] ?? { zh: src, en: src, color: '#94A3B8' };
            const pct = total > 0 ? Math.max(2, Math.round((val / total) * 100)) : 0;
            return (
              <Box key={src}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.2 }}>
                  <Typography sx={{ fontSize: '0.66rem', fontWeight: 800, color: '#E2E8F0' }}>
                    {isEn ? meta.en : meta.zh}
                  </Typography>
                  <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', fontWeight: 800, color: meta.color }}>
                    {fmtDmg(val)} ({pct}%)
                  </Typography>
                </Stack>
                <Box
                  sx={{
                    height: 6,
                    borderRadius: 99,
                    bgcolor: 'rgba(15, 23, 42, 0.9)',
                    border: `1px solid ${BRAWL_INK}`,
                    overflow: 'hidden',
                  }}
                >
                  <Box
                    sx={{
                      width: `${pct}%`,
                      height: '100%',
                      bgcolor: meta.color,
                      borderRadius: 99,
                    }}
                  />
                </Box>
              </Box>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
