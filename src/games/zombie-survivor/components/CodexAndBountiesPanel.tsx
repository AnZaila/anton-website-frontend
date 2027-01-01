import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import {
  EVOLUTION_SKILLS,
  RUN_SKILL_MAP,
  type DailyBountyItem,
} from '../data/config';
import { BRAWL_INK, BRAWL_TEXT_OUTLINE_SM, BRAWL_YELLOW, brawlBtnSx } from './BrawlEffects';
import { SkillSvgIcon } from './GameIcons';

export function DailyBountiesList({
  isEn,
  bounties,
  onClaimBounty,
}: {
  isEn: boolean;
  bounties: DailyBountyItem[];
  onClaimBounty: (id: string) => void;
}) {
  return (
    <Stack spacing={0.85}>
      <Typography sx={{ fontSize: '0.7rem', color: '#94A3B8' }}>
        {isEn ? 'Daily bounties refresh every midnight.' : '每日零点自动刷新 3 个悬赏任务，完成即可领取丰厚金币！'}
      </Typography>
      {bounties.map((b) => {
        const done = b.progress >= b.target;
        const pct = Math.min(100, Math.round((b.progress / Math.max(1, b.target)) * 100));
        return (
          <Box
            key={b.id}
            sx={{
              p: 1.1,
              borderRadius: 1.5,
              bgcolor: 'rgba(15, 23, 42, 0.72)',
              border: `2px solid ${done && !b.claimed ? BRAWL_YELLOW : BRAWL_INK}`,
            }}
          >
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 900, fontSize: '0.78rem', color: '#FFFFFF' }}>
                  {isEn ? b.titleEn : b.titleZh}
                </Typography>
                <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center', mt: 0.5 }}>
                  <Box
                    sx={{
                      flex: 1,
                      height: 7,
                      borderRadius: 99,
                      bgcolor: '#0F172A',
                      border: `1.5px solid ${BRAWL_INK}`,
                      overflow: 'hidden',
                    }}
                  >
                    <Box
                      sx={{
                        width: `${pct}%`,
                        height: '100%',
                        background: done
                          ? 'linear-gradient(90deg, #4ADE80, #22C55E)'
                          : 'linear-gradient(90deg, #38BDF8, #0284C7)',
                      }}
                    />
                  </Box>
                  <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', fontWeight: 800, color: '#BAE6FD' }}>
                    {Math.min(b.progress, b.target)}/{b.target}
                  </Typography>
                </Stack>
              </Box>
              <Button
                disabled={!done || b.claimed}
                onClick={() => onClaimBounty(b.id)}
                sx={{
                  ...(done && !b.claimed
                    ? brawlBtnSx('#4ADE80', '#16A34A', '#14532D', '#FFFFFF')
                    : brawlBtnSx('#334155', '#1E293B', '#0F172A', '#94A3B8')),
                  minWidth: 74,
                  height: 32,
                  fontSize: '0.7rem',
                  px: 1,
                }}
              >
                {b.claimed ? (isEn ? 'Done' : '已领') : `+${b.rewardGold}G`}
              </Button>
            </Stack>
          </Box>
        );
      })}
    </Stack>
  );
}

export function EvolutionRecipesList({ isEn }: { isEn: boolean }) {
  return (
    <Stack spacing={0.75}>
      <Typography sx={{ fontSize: '0.7rem', color: '#FDE68A' }}>
        {isEn
          ? 'Max a Gadget (Lv.5) + own its Paired Passive (Lv.1+) to unlock Evolution!'
          : '合成规则：将对应【副武器升至满级 Lv.5】+ 拥有【配套被动 Lv.1+】，下次升级必出超武进化！'}
      </Typography>
      {EVOLUTION_SKILLS.map((evo) => {
        if (!evo.requires) return null;
        const [gId, pId] = evo.requires;
        const gSpec = RUN_SKILL_MAP[gId];
        const pSpec = RUN_SKILL_MAP[pId];
        return (
          <Box
            key={evo.id}
            sx={{
              p: 1,
              borderRadius: 1.5,
              bgcolor: 'rgba(15, 23, 42, 0.78)',
              border: `2px solid ${evo.color}`,
            }}
          >
            <Stack direction="row" spacing={0.7} sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.45 }}>
              <Stack
                direction="row"
                spacing={0.45}
                sx={{ alignItems: 'center', px: 0.65, py: 0.25, borderRadius: 1, bgcolor: 'rgba(30,41,59,0.9)', border: `1.5px solid ${BRAWL_INK}` }}
              >
                <SkillSvgIcon id={gId} size={18} color={gSpec.color} />
                <Typography sx={{ fontSize: '0.68rem', fontWeight: 800, color: '#F1F5F9' }}>
                  {isEn ? gSpec.nameEn : gSpec.nameZh} Lv.5
                </Typography>
              </Stack>
              <Typography sx={{ fontWeight: 900, fontSize: '0.75rem', color: BRAWL_YELLOW }}>+</Typography>
              <Stack
                direction="row"
                spacing={0.45}
                sx={{ alignItems: 'center', px: 0.65, py: 0.25, borderRadius: 1, bgcolor: 'rgba(30,41,59,0.9)', border: `1.5px solid ${BRAWL_INK}` }}
              >
                <SkillSvgIcon id={pId} size={18} color={pSpec.color} />
                <Typography sx={{ fontSize: '0.68rem', fontWeight: 800, color: '#F1F5F9' }}>
                  {isEn ? pSpec.nameEn : pSpec.nameZh}
                </Typography>
              </Stack>
              <Typography sx={{ fontWeight: 900, fontSize: '0.75rem', color: BRAWL_YELLOW }}>=</Typography>
              <Stack
                direction="row"
                spacing={0.45}
                sx={{ alignItems: 'center', px: 0.75, py: 0.25, borderRadius: 1, bgcolor: 'rgba(250,204,21,0.16)', border: `1.5px solid ${evo.color}` }}
              >
                <SkillSvgIcon id={evo.id} size={20} color={evo.color} />
                <Typography sx={{ fontSize: '0.72rem', fontWeight: 900, color: BRAWL_YELLOW, textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                  {isEn ? evo.nameEn : evo.nameZh}
                </Typography>
              </Stack>
            </Stack>
            <Typography sx={{ fontSize: '0.68rem', color: '#CBD5E1', lineHeight: 1.35 }}>
              {isEn ? evo.descEn(1) : evo.descZh(1)}
            </Typography>
          </Box>
        );
      })}
    </Stack>
  );
}
