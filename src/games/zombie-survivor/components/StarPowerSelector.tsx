import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import {
  STAR_POWERS,
  type OutfitId,
  type StarPowerId,
} from '../data/config';
import { BRAWL_GREEN_LIP, BRAWL_INK, BRAWL_YELLOW, BRAWL_YELLOW_LIP, brawlBtnSx } from './BrawlEffects';

type Props = {
  outfitId: OutfitId;
  isEn: boolean;
  gold: number;
  unlocked: StarPowerId[];
  selected: StarPowerId | undefined;
  onUnlockOrEquip: (spId: StarPowerId) => void;
};

export function StarPowerSelector({ outfitId, isEn, gold, unlocked, selected, onUnlockOrEquip }: Props) {
  const powers = STAR_POWERS.filter((s) => s.outfitId === outfitId);
  if (powers.length === 0) return null;

  return (
    <Box
      sx={{
        mt: 1.25,
        p: 1.15,
        borderRadius: 1.6,
        bgcolor: 'rgba(11, 18, 33, 0.62)',
        border: `2px solid ${BRAWL_INK}`,
      }}
    >
      <Typography sx={{ fontWeight: 900, fontSize: '0.76rem', color: BRAWL_YELLOW, mb: 0.75 }}>
        {isEn ? '★ HERO STAR POWERS (PICK 1 OF 2)' : '★ 角色专属星徽之力（二选一装配）'}
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 0.85 }}>
        {powers.map((sp) => {
          const owned = unlocked.includes(sp.id);
          const equipped = selected === sp.id;
          const canBuy = gold >= sp.cost;
          return (
            <Box
              key={sp.id}
              sx={{
                p: 0.95,
                borderRadius: 1.35,
                bgcolor: equipped ? 'rgba(250, 204, 21, 0.14)' : 'rgba(28, 49, 99, 0.65)',
                border: `2px solid ${equipped ? BRAWL_YELLOW : BRAWL_INK}`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 0.65,
              }}
            >
              <Box>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.25 }}>
                  <Typography sx={{ fontWeight: 900, fontSize: '0.76rem', color: sp.color }}>
                    ★ {isEn ? sp.nameEn : sp.nameZh}
                  </Typography>
                  {equipped ? (
                    <Typography sx={{ fontSize: '0.62rem', fontWeight: 900, color: '#4ADE80' }}>
                      {isEn ? 'ACTIVE' : '已装配'}
                    </Typography>
                  ) : null}
                </Stack>
                <Typography sx={{ fontSize: '0.67rem', color: '#CBD5E1', lineHeight: 1.35 }}>
                  {isEn ? sp.descEn : sp.descZh}
                </Typography>
              </Box>
              <Button
                fullWidth
                disabled={!owned && !canBuy}
                onClick={() => onUnlockOrEquip(sp.id)}
                sx={{
                  ...(equipped
                    ? brawlBtnSx('#4ADE80', '#16A34A', BRAWL_GREEN_LIP, '#FFFFFF')
                    : owned
                      ? brawlBtnSx('#38BDF8', '#0284C7', '#075985', '#FFFFFF')
                      : canBuy
                        ? brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK)
                        : brawlBtnSx('#334155', '#1E293B', '#0F172A', '#94A3B8')),
                  height: 30,
                  fontSize: '0.68rem',
                }}
              >
                {equipped
                  ? isEn ? 'Equipped' : '已生效'
                  : owned
                    ? isEn ? 'Equip' : '切换装配'
                    : `${sp.cost}G 解锁`}
              </Button>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
