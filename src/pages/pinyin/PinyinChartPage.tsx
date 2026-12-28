import { useMemo, useState } from 'react';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import RadioButtonUncheckedOutlinedIcon from '@mui/icons-material/RadioButtonUncheckedOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import SlowMotionVideoOutlinedIcon from '@mui/icons-material/SlowMotionVideoOutlined';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import { useI18n } from '../../i18n';
import { usePinyinStore } from '../../store/pinyin';
import { useTitle } from '../../utils/format';
import { playToneContour, speakMandarin } from '../../utils/pinyin/audio';
import {
  FINALS,
  INITIALS,
  TONES,
  WHOLE_SYLLABLES,
  type PinyinSymbol,
} from '../../utils/pinyin/data';
import { applyTone, combineSyllable } from '../../utils/pinyin/rules';

type ChartTab = 'initials' | 'finals' | 'whole' | 'tones';

const COMBINER_INITIALS = [
  '', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l',
  'g', 'k', 'h', 'j', 'q', 'x',
  'zh', 'ch', 'sh', 'r', 'z', 'c', 's',
];

const COMBINER_FINALS = [
  'a', 'o', 'e', 'i', 'u', 'ü',
  'ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe',
  'an', 'en', 'in', 'un', 'ün',
  'ang', 'eng', 'ing', 'ong',
];

export function PinyinChartPage() {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  useTitle(isEn ? 'Pinyin Chart' : '拼音表与拼读');

  const masteredSymbols = usePinyinStore((s) => s.masteredSymbols);
  const toggleMasteredSymbol = usePinyinStore((s) => s.toggleMasteredSymbol);

  const [tab, setTab] = useState<ChartTab>('initials');
  const [selected, setSelected] = useState<PinyinSymbol>(INITIALS[0]);

  const [labInitial, setLabInitial] = useState('q');
  const [labFinal, setLabFinal] = useState('ü');
  const [labTone, setLabTone] = useState<1 | 2 | 3 | 4>(4);

  const activeList = useMemo(() => {
    if (tab === 'initials') return INITIALS;
    if (tab === 'finals') return FINALS;
    if (tab === 'whole') return WHOLE_SYLLABLES;
    return [];
  }, [tab]);

  const combined = useMemo(
    () => combineSyllable(labInitial, labFinal, labTone),
    [labInitial, labFinal, labTone],
  );
  const toneInfo = TONES.find((t) => t.tone === labTone) ?? TONES[0];
  const isMastered = masteredSymbols.includes(selected.id);

  function pickSymbol(sym: PinyinSymbol) {
    setSelected(sym);
    speakMandarin(sym.speechChar, false);
  }

  return (
    <Stack spacing={3}>
      <Card variant="outlined" className="reveal-up">
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack spacing={2.5}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1.5}
              sx={{ alignItems: { xs: 'flex-start', md: 'center' }, justifyContent: 'space-between' }}
            >
              <div>
                <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
                  {isEn ? 'Interactive Pinyin Chart' : '有声标准拼音表'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {isEn
                    ? 'Click any symbol to hear standard Mandarin and inspect articulation notes.'
                    : '点击任意字母听普通话示范并查看口型要领，右上绿点表示已掌握。'}
                </Typography>
              </div>

              <Tabs
                value={tab}
                variant="scrollable"
                scrollButtons="auto"
                onChange={(_e, next: ChartTab) => {
                  setTab(next);
                  if (next === 'initials') setSelected(INITIALS[0]);
                  if (next === 'finals') setSelected(FINALS[0]);
                  if (next === 'whole') setSelected(WHOLE_SYLLABLES[0]);
                }}
                sx={{ borderBottom: 1, borderColor: 'divider' }}
              >
                <Tab value="initials" label={isEn ? 'Initials (23)' : '声母 (23)'} />
                <Tab value="finals" label={isEn ? 'Finals (24)' : '韵母 (24)'} />
                <Tab value="whole" label={isEn ? 'Whole (16)' : '整体认读 (16)'} />
                <Tab value="tones" label={isEn ? '4 Tones' : '声调曲线'} />
              </Tabs>
            </Stack>

            {tab === 'tones' ? (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: 'minmax(0, 1fr)',
                    sm: 'repeat(2, minmax(0, 1fr))',
                    lg: 'repeat(5, minmax(0, 1fr))',
                  },
                  gap: 1.5,
                }}
              >
                {TONES.map((t) => (
                  <Card key={t.tone} variant="outlined">
                    <CardActionArea
                      onClick={() => {
                        playToneContour(t.tone);
                        setTimeout(() => speakMandarin(t.sampleHanzi, false), 220);
                      }}
                      sx={{ height: '100%' }}
                    >
                      <CardContent sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                          <Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>
                            {isEn ? t.nameEn : t.nameZh}
                          </Typography>
                          <VolumeUpOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                        </Stack>

                        <Box sx={{ color: 'primary.main' }}>
                          <svg viewBox="0 0 120 56" width="100%" height="52" aria-hidden="true">
                            <line x1="10" y1="14" x2="110" y2="14" stroke="currentColor" strokeOpacity="0.18" strokeDasharray="3 3" />
                            <line x1="10" y1="46" x2="110" y2="46" stroke="currentColor" strokeOpacity="0.18" strokeDasharray="3 3" />
                            <path d={t.svgPath} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                          </svg>
                        </Box>

                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          {t.samplePinyin} · {t.sampleHanzi}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.5 }}>
                          {isEn ? t.tipEn : t.tipZh}
                        </Typography>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                ))}
              </Box>
            ) : (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.45fr) minmax(0, 1fr)' },
                  gap: 2.5,
                  alignItems: 'start',
                }}
              >
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))',
                    gap: 1,
                  }}
                >
                  {activeList.map((sym) => {
                    const active = selected.id === sym.id;
                    const mastered = masteredSymbols.includes(sym.id);
                    return (
                      <Box
                        key={sym.id}
                        component="button"
                        type="button"
                        onClick={() => pickSymbol(sym)}
                        sx={(theme) => ({
                          position: 'relative',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 0.25,
                          minHeight: 64,
                          p: 1,
                          borderRadius: 2.5,
                          border: '1px solid',
                          borderColor: active ? 'primary.main' : 'divider',
                          bgcolor: active
                            ? alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.16 : 0.08)
                            : 'background.paper',
                          color: active ? 'primary.main' : 'text.primary',
                          cursor: 'pointer',
                          transition: 'border-color 160ms ease, background-color 160ms ease',
                          '&:hover': {
                            borderColor: 'primary.main',
                            bgcolor: 'action.hover',
                          },
                        })}
                      >
                        {mastered ? (
                          <Box
                            sx={{
                              position: 'absolute',
                              top: 6,
                              right: 6,
                              width: 7,
                              height: 7,
                              borderRadius: 999,
                              bgcolor: 'success.main',
                            }}
                          />
                        ) : null}
                        <Typography sx={{ fontSize: '1.15rem', fontWeight: 700, lineHeight: 1.15 }}>
                          {sym.symbol}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.72rem' }}>
                          {sym.exampleHanzi}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>

                <Card variant="outlined" sx={{ bgcolor: 'action.hover' }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Stack spacing={2}>
                      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                        <div>
                          <Typography variant="h3" color="primary.main" sx={{ fontWeight: 800, lineHeight: 1.05 }}>
                            {selected.symbol}
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5 }}>
                            {selected.exampleHanzi} · {selected.examplePinyin} ({selected.exampleGloss})
                          </Typography>
                        </div>
                        <Stack direction="row" spacing={1}>
                          <Button
                            size="small"
                            variant="contained"
                            startIcon={<VolumeUpOutlinedIcon fontSize="small" />}
                            onClick={() => speakMandarin(selected.speechChar, false)}
                          >
                            {isEn ? 'Play' : '读音'}
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<SlowMotionVideoOutlinedIcon fontSize="small" />}
                            onClick={() => speakMandarin(selected.exampleHanzi, true)}
                          >
                            {isEn ? 'Slow' : '慢速'}
                          </Button>
                        </Stack>
                      </Stack>

                      <Divider />

                      <Stack spacing={0.5}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                          {isEn ? 'Articulation Guide' : '发音与口型要领'}
                        </Typography>
                        <Typography variant="body2" sx={{ lineHeight: 1.7 }}>
                          {isEn ? selected.tipEn : selected.tipZh}
                        </Typography>
                      </Stack>

                      {selected.confusableWith ? (
                        <Alert severity="info" sx={{ py: 0.5 }}>
                          {isEn
                            ? `Watch out for confusion with: ${selected.confusableWith}`
                            : `易混对比：注意区分 ${selected.confusableWith}`}
                        </Alert>
                      ) : null}

                      <Button
                        variant={isMastered ? 'contained' : 'outlined'}
                        color={isMastered ? 'success' : 'primary'}
                        startIcon={
                          isMastered ? (
                            <CheckCircleOutlinedIcon fontSize="small" />
                          ) : (
                            <RadioButtonUncheckedOutlinedIcon fontSize="small" />
                          )
                        }
                        onClick={() => toggleMasteredSymbol(selected.id)}
                      >
                        {isMastered
                          ? isEn
                            ? 'Marked as Mastered'
                            : '已掌握（点击取消）'
                          : isEn
                            ? 'Mark as Mastered (+2 XP)'
                            : '标记为已掌握 (+2 XP)'}
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              </Box>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack spacing={2.5}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <ScienceOutlinedIcon color="primary" />
              <div>
                <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
                  {isEn ? 'Syllable Combiner Lab' : '互动拼读实验室'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {isEn
                    ? 'Combine any initial, final, and tone to inspect Mandarin spelling rules live.'
                    : '自由组合声母、韵母与声调，实时查看拼写规则（如 j/q/x + ü 自动去两点）并试听。'}
                </Typography>
              </div>
            </Stack>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.35fr) minmax(0, 1fr)' },
                gap: 2.5,
                alignItems: 'start',
              }}
            >
              <Stack spacing={2}>
                <Stack spacing={1}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {isEn ? '1. Initial' : '1. 声母（可选零声母）'}
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                    {COMBINER_INITIALS.map((ini) => (
                      <Chip
                        key={ini || 'zero'}
                        size="small"
                        clickable
                        variant={labInitial === ini ? 'filled' : 'outlined'}
                        color={labInitial === ini ? 'primary' : 'default'}
                        label={ini || (isEn ? '∅' : '零')}
                        onClick={() => setLabInitial(ini)}
                        sx={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}
                      />
                    ))}
                  </Box>
                </Stack>

                <Stack spacing={1}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {isEn ? '2. Final' : '2. 韵母'}
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                    {COMBINER_FINALS.map((fin) => (
                      <Chip
                        key={fin}
                        size="small"
                        clickable
                        variant={labFinal === fin ? 'filled' : 'outlined'}
                        color={labFinal === fin ? 'primary' : 'default'}
                        label={fin}
                        onClick={() => setLabFinal(fin)}
                        sx={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}
                      />
                    ))}
                  </Box>
                </Stack>

                <Stack spacing={1}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {isEn ? '3. Tone' : '3. 声调（点击即试听该声调）'}
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {([1, 2, 3, 4] as const).map((t) => {
                      const toneChar = combined.valid ? combined.toneSamples[t - 1] : '';
                      const toneMarked = combined.valid ? applyTone(combined.base, t) : TONES[t - 1].mark;
                      return (
                        <Chip
                          key={t}
                          clickable
                          variant={labTone === t ? 'filled' : 'outlined'}
                          color={labTone === t ? 'primary' : 'default'}
                          label={
                            toneChar
                              ? `${t}声 · ${toneMarked} (${toneChar})`
                              : `${t}声 · ${toneMarked}`
                          }
                          onClick={() => {
                            setLabTone(t);
                            const nextRes = combineSyllable(labInitial, labFinal, t);
                            if (nextRes.valid && nextRes.sampleHanzi) {
                              speakMandarin(nextRes.sampleHanzi, false);
                            } else {
                              playToneContour(t);
                            }
                          }}
                        />
                      );
                    })}
                  </Box>
                </Stack>
              </Stack>

              <Card variant="outlined" sx={{ bgcolor: 'action.hover' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack spacing={1.75}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)' }}>
                      {labInitial || (isEn ? '∅' : '零声母')} + {labFinal} + {isEn ? `Tone ${labTone}` : `第 ${labTone} 声`}
                    </Typography>

                    {combined.valid ? (
                      <>
                        <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', gap: 2 }}>
                          <Typography variant="h3" color="primary.main" sx={{ fontWeight: 800, lineHeight: 1 }}>
                            {combined.marked}
                          </Typography>
                          {combined.sampleHanzi ? (
                            <Typography variant="h6" sx={{ fontWeight: 700 }}>
                              {isEn ? `e.g. ${combined.sampleHanzi}` : `例字：${combined.sampleHanzi}`}
                            </Typography>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              {isEn ? 'No common char for this tone' : '该声调无常用字'}
                            </Typography>
                          )}
                        </Stack>

                        <Box sx={{ color: 'primary.main' }}>
                          <svg viewBox="0 0 120 56" width="140" height="40" aria-hidden="true">
                            <path d={toneInfo.svgPath} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                          </svg>
                        </Box>

                        <Typography variant="body2" sx={{ lineHeight: 1.65 }}>
                          {isEn ? combined.ruleEn : combined.ruleZh}
                        </Typography>

                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)' }}>
                          {isEn ? `Keyboard: ${combined.base}` : `电脑打字按键：${combined.base}`}
                        </Typography>

                        <Button
                          variant="contained"
                          startIcon={<VolumeUpOutlinedIcon fontSize="small" />}
                          onClick={() => {
                            if (combined.sampleHanzi) {
                              speakMandarin(combined.sampleHanzi, false);
                            } else {
                              playToneContour(labTone);
                            }
                          }}
                        >
                          {combined.sampleHanzi
                            ? isEn
                              ? `Play "${combined.sampleHanzi}" (${combined.marked})`
                              : `试听第 ${labTone} 声：${combined.marked}（${combined.sampleHanzi}）`
                            : isEn
                              ? `Play Tone ${labTone} Pitch Contour`
                              : `试听第 ${labTone} 声音高曲线`}
                        </Button>
                      </>
                    ) : (
                      <Alert severity="warning">
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
                          {isEn ? 'Not a valid Mandarin syllable' : '普通话中不存在该组合'}
                        </Typography>
                        <Typography variant="body2">
                          {isEn ? combined.ruleEn : combined.ruleZh}
                        </Typography>
                      </Alert>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Box>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
