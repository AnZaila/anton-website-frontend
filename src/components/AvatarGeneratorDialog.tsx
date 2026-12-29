import { useEffect, useState } from 'react';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';

import { useI18n } from '../i18n';
import {
  Gender,
  getRandomAvatarOption,
  parseAvatarConfig,
  SETTINGS,
  SHAPE_LABELS,
  SHAPE_LIST_BY_TYPE,
  WidgetType,
  WrapperShape,
  type AvatarOption,
  type WidgetTypeValue,
} from '../vendor/color-avatar/config';
import { ColorAvatar } from './ColorAvatar';

const WIDGET_CONTROLS: { type: WidgetTypeValue; zh: string; en: string }[] = [
  { type: WidgetType.Tops, zh: '发型', en: 'Hair' },
  { type: WidgetType.Eyes, zh: '眼睛', en: 'Eyes' },
  { type: WidgetType.Eyebrows, zh: '眉毛', en: 'Brows' },
  { type: WidgetType.Nose, zh: '鼻子', en: 'Nose' },
  { type: WidgetType.Mouth, zh: '嘴巴', en: 'Mouth' },
  { type: WidgetType.Clothes, zh: '衣服', en: 'Clothes' },
  { type: WidgetType.Glasses, zh: '眼镜', en: 'Glasses' },
  { type: WidgetType.Earrings, zh: '耳饰', en: 'Earrings' },
  { type: WidgetType.Beard, zh: '胡须', en: 'Beard' },
  { type: WidgetType.Ear, zh: '耳朵', en: 'Ear' },
];

function cloneOption(opt: AvatarOption): AvatarOption {
  return JSON.parse(JSON.stringify(opt)) as AvatarOption;
}

export function AvatarGeneratorDialog({
  open,
  initialConfig,
  seed,
  saving = false,
  onClose,
  onConfirm,
}: {
  open: boolean;
  initialConfig?: string;
  seed: string;
  saving?: boolean;
  onClose: () => void;
  onConfirm: (avatarConfigJson: string) => void;
}) {
  const { locale, t } = useI18n();
  const isEn = locale === 'en';
  const [genderPref, setGenderPref] = useState<'any' | 'male' | 'female'>('any');
  const [option, setOption] = useState<AvatarOption>(() => parseAvatarConfig(initialConfig, seed));

  useEffect(() => {
    if (open) {
      setOption(parseAvatarConfig(initialConfig, seed));
    }
  }, [open, initialConfig, seed]);

  function randomize() {
    const next = getRandomAvatarOption(
      {
        wrapperShape: WrapperShape.Squircle,
        gender:
          genderPref === 'any'
            ? undefined
            : genderPref === 'male'
              ? Gender.Male
              : Gender.Female,
      },
      option,
    );
    setOption(next);
  }

  function cycleWidget(type: WidgetTypeValue, delta: number) {
    const list = SHAPE_LIST_BY_TYPE[type];
    if (!list || list.length === 0) return;
    const current = option.widgets[type]?.shape ?? list[0];
    const index = Math.max(0, list.indexOf(current));
    const nextShape = list[(index + delta + list.length) % list.length] ?? list[0];
    const draft = cloneOption(option);
    const prevLayer = draft.widgets[type] ?? { shape: nextShape };
    draft.widgets[type] = { ...prevLayer, shape: nextShape };
    setOption(draft);
  }

  function setWidgetColor(type: 'face' | 'tops' | 'clothes', color: string) {
    const draft = cloneOption(option);
    const prevLayer = draft.widgets[type] ?? { shape: type === 'face' ? 'base' : 'crew' };
    draft.widgets[type] = { ...prevLayer, fillColor: color };
    setOption(draft);
  }

  function setBackground(color: string) {
    const draft = cloneOption(option);
    draft.background.color = color;
    draft.background.borderColor = 'transparent';
    setOption(draft);
  }

  function shapeLabel(type: WidgetTypeValue): string {
    const shape = option.widgets[type]?.shape ?? 'none';
    const meta = SHAPE_LABELS[shape];
    if (!meta) return shape;
    return isEn ? meta.en : meta.zh;
  }

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>
        {isEn ? 'Generate Avatar' : '生成矢量头像'}
      </DialogTitle>
      <DialogContent dividers>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '236px minmax(0, 1fr)' },
            gap: 3,
            alignItems: 'start',
          }}
        >
          {/* Left Preview */}
          <Stack spacing={1.75} sx={{ alignItems: 'center' }}>
            <Box
              sx={{
                borderRadius: '20%',
                boxShadow: '0 12px 28px rgba(0, 0, 0, 0.16)',
                overflow: 'hidden',
              }}
            >
              <ColorAvatar option={option} size={220} />
            </Box>
            <Button
              variant="outlined"
              startIcon={<RefreshRoundedIcon />}
              disabled={saving}
              onClick={randomize}
            >
              {isEn ? 'Randomize' : '随机生成'}
            </Button>
            <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', lineHeight: 1.6 }}>
              {isEn
                ? 'Customize facial features and palette—saved directly as crisp vector avatar.'
                : '自由搭配五官与配色，直接保存为矢量头像，无需上传图片。'}
            </Typography>
          </Stack>

          {/* Right Controls */}
          <Stack spacing={1.75} sx={{ maxHeight: { md: '60vh' }, overflowY: 'auto', pr: 0.5 }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ width: 42, flexShrink: 0 }}>
                {isEn ? 'Style' : '形象'}
              </Typography>
              <ToggleButtonGroup
                exclusive
                size="small"
                value={genderPref}
                onChange={(_e, next: 'any' | 'male' | 'female' | null) => {
                  if (next) setGenderPref(next);
                }}
              >
                <ToggleButton value="any">{isEn ? 'Any' : '不限'}</ToggleButton>
                <ToggleButton value="male">{isEn ? 'Male' : '男性'}</ToggleButton>
                <ToggleButton value="female">{isEn ? 'Female' : '女性'}</ToggleButton>
              </ToggleButtonGroup>
            </Stack>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: '4px 16px',
              }}
            >
              {WIDGET_CONTROLS.map((item) => (
                <Stack key={item.type} direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                  <Typography variant="caption" color="text.secondary" sx={{ width: 42, flexShrink: 0 }}>
                    {isEn ? item.en : item.zh}
                  </Typography>
                  <IconButton size="small" onClick={() => cycleWidget(item.type, -1)}>
                    <ChevronLeftRoundedIcon fontSize="small" />
                  </IconButton>
                  <Typography variant="body2" sx={{ minWidth: 68, textAlign: 'center', fontWeight: 500 }}>
                    {shapeLabel(item.type)}
                  </Typography>
                  <IconButton size="small" onClick={() => cycleWidget(item.type, 1)}>
                    <ChevronRightRoundedIcon fontSize="small" />
                  </IconButton>
                </Stack>
              ))}
            </Box>

            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ width: 42, flexShrink: 0 }}>
                {isEn ? 'Skin' : '肤色'}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {SETTINGS.skinColors.map((color) => {
                  const active = option.widgets.face?.fillColor === color;
                  return (
                    <Box
                      key={color}
                      component="button"
                      type="button"
                      aria-label={color}
                      onClick={() => setWidgetColor('face', color)}
                      sx={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        background: color,
                        border: active ? '2.5px solid' : '1px solid',
                        borderColor: active ? 'primary.main' : 'divider',
                        cursor: 'pointer',
                      }}
                    />
                  );
                })}
              </Box>
            </Stack>

            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ width: 42, flexShrink: 0 }}>
                {isEn ? 'Hair' : '发色'}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {SETTINGS.commonColors.map((color) => {
                  const active = option.widgets.tops?.fillColor === color;
                  return (
                    <Box
                      key={`hair-${color}`}
                      component="button"
                      type="button"
                      aria-label={color}
                      onClick={() => setWidgetColor('tops', color)}
                      sx={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        background: color,
                        border: active ? '2.5px solid' : '1px solid',
                        borderColor: active ? 'primary.main' : 'divider',
                        cursor: 'pointer',
                      }}
                    />
                  );
                })}
              </Box>
            </Stack>

            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ width: 42, flexShrink: 0 }}>
                {isEn ? 'Outfit' : '衣服'}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {SETTINGS.commonColors.map((color) => {
                  const active = option.widgets.clothes?.fillColor === color;
                  return (
                    <Box
                      key={`clothes-${color}`}
                      component="button"
                      type="button"
                      aria-label={color}
                      onClick={() => setWidgetColor('clothes', color)}
                      sx={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        background: color,
                        border: active ? '2.5px solid' : '1px solid',
                        borderColor: active ? 'primary.main' : 'divider',
                        cursor: 'pointer',
                      }}
                    />
                  );
                })}
              </Box>
            </Stack>

            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ width: 42, flexShrink: 0 }}>
                {isEn ? 'Bg' : '背景'}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {SETTINGS.backgroundColor.map((color) => {
                  const active = option.background.color === color;
                  return (
                    <Box
                      key={color}
                      component="button"
                      type="button"
                      aria-label={color}
                      onClick={() => setBackground(color)}
                      sx={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        background: color,
                        border: active ? '2.5px solid' : '1px solid',
                        borderColor: active ? 'primary.main' : 'divider',
                        cursor: 'pointer',
                      }}
                    />
                  );
                })}
              </Box>
            </Stack>
          </Stack>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={saving}>
          {t.cancel}
        </Button>
        <Button
          variant="contained"
          disabled={saving}
          onClick={() => onConfirm(JSON.stringify(option))}
        >
          {isEn ? 'Use This Avatar' : '使用该头像'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
