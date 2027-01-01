import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import {
  OUTFIT_MAP,
  WEAPON_MAP,
  type LoadoutPreset,
} from '../data/config';
import { BRAWL_INK, BRAWL_YELLOW } from './BrawlEffects';

type Props = {
  isEn: boolean;
  presets: LoadoutPreset[];
  onSavePreset: (slotIdx: number) => void;
  onApplyPreset: (preset: LoadoutPreset) => void;
};

export function LoadoutPresetsBar({ isEn, presets, onSavePreset, onApplyPreset }: Props) {
  return (
    <Box
      sx={{
        p: 0.9,
        mb: 1,
        borderRadius: 1.4,
        bgcolor: 'rgba(11, 18, 33, 0.68)',
        border: `2px solid ${BRAWL_INK}`,
      }}
    >
      <Typography sx={{ fontSize: '0.66rem', fontWeight: 900, color: BRAWL_YELLOW, mb: 0.55 }}>
        {isEn ? '⚡ QUICK LOADOUT PRESETS (1-CLICK SWITCH)' : '⚡ 快捷流派方案（一键切换 主武+角色+星徽+光环+芯片）'}
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 0.6 }}>
        {[0, 1, 2].map((idx) => {
          const slotId = `slot_${idx + 1}`;
          const preset = presets.find((p) => p.id === slotId);
          return (
            <Box
              key={slotId}
              sx={{
                p: 0.65,
                borderRadius: 1,
                bgcolor: 'rgba(28, 49, 99, 0.62)',
                border: `1.5px solid ${preset ? '#38BDF8' : BRAWL_INK}`,
              }}
            >
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.35 }}>
                <Typography sx={{ fontSize: '0.64rem', fontWeight: 900, color: '#FFFFFF' }}>
                  {isEn ? `Set ${idx + 1}` : `方案 ${idx + 1}`}
                </Typography>
                <Button
                  size="small"
                  onClick={() => onSavePreset(idx)}
                  sx={{
                    minWidth: 0,
                    px: 0.55,
                    py: 0.1,
                    fontSize: '0.56rem',
                    fontWeight: 800,
                    color: BRAWL_YELLOW,
                    bgcolor: 'rgba(250,204,21,0.14)',
                    borderRadius: 0.6,
                  }}
                >
                  {isEn ? 'Save' : '保存当前'}
                </Button>
              </Stack>
              {preset ? (
                <Box
                  role="button"
                  tabIndex={0}
                  onClick={() => onApplyPreset(preset)}
                  sx={{
                    cursor: 'pointer',
                    px: 0.55,
                    py: 0.35,
                    borderRadius: 0.7,
                    bgcolor: 'rgba(15, 23, 42, 0.7)',
                    '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.2)' },
                  }}
                >
                  <Typography noWrap sx={{ fontSize: '0.6rem', fontWeight: 800, color: '#7DD3FC' }}>
                    {isEn ? WEAPON_MAP[preset.weapon]?.nameEn : WEAPON_MAP[preset.weapon]?.nameZh}
                  </Typography>
                  <Typography noWrap sx={{ fontSize: '0.56rem', color: '#CBD5E1' }}>
                    {isEn ? OUTFIT_MAP[preset.outfit]?.nameEn : OUTFIT_MAP[preset.outfit]?.nameZh} · {preset.chipIds.length}芯
                  </Typography>
                </Box>
              ) : (
                <Typography sx={{ fontSize: '0.58rem', color: '#64748B', py: 0.4, textAlign: 'center' }}>
                  {isEn ? 'Empty Slot' : '空方案槽'}
                </Typography>
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
