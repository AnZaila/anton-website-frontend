import { useMemo, useState } from 'react';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CompareArrowsOutlinedIcon from '@mui/icons-material/CompareArrowsOutlined';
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
type ContrastTab = 'retroflex' | 'nasal' | 'nl' | 'aspiration';

const COMBINER_INITIALS = [
  '', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l',
  'g', 'k', 'h', 'j', 'q', 'x',
  'zh', 'ch', 'sh', 'r', 'z', 'c', 's',
];

const COMBINER_MEDIALS: { value: '' | 'i' | 'u' | 'ü'; zh: string; en: string }[] = [
  { value: '', zh: '无介母（两拼）', en: 'None (2-part)' },
  { value: 'i', zh: '介母 i', en: 'Medial i' },
  { value: 'u', zh: '介母 u', en: 'Medial u' },
  { value: 'ü', zh: '介母 ü', en: 'Medial ü' },
];

const COMBINER_FINALS = [
  'a', 'o', 'e', 'i', 'u', 'ü',
  'ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe',
  'an', 'en', 'in', 'un', 'ün',
  'ang', 'eng', 'ing', 'ong',
];

const LAB_PRESETS: {
  label: string;
  initial: string;
  medial: '' | 'i' | 'u' | 'ü';
  final: string;
  tone: 1 | 2 | 3 | 4;
}[] = [
  { label: 'q + ü → qù (去)', initial: 'q', medial: '', final: 'ü', tone: 4 },
  { label: 'j + i + a → jiā (家)', initial: 'j', medial: 'i', final: 'a', tone: 1 },
  { label: 'g + u + ang → guāng (光)', initial: 'g', medial: 'u', final: 'ang', tone: 1 },
  { label: 'sh + u + ang → shuāng (双)', initial: 'sh', medial: 'u', final: 'ang', tone: 1 },
  { label: 'q + ü + an → quán (全)', initial: 'q', medial: 'ü', final: 'an', tone: 2 },
  { label: 'l + ü → lǜ (绿)', initial: 'l', medial: '', final: 'ü', tone: 4 },
];

const CONTRAST_PAIRS: Record<
  ContrastTab,
  { left: { py: string; hz: string }; right: { py: string; hz: string }; noteZh: string; noteEn: string }[]
> = {
  retroflex: [
    { left: { py: 'sì', hz: '四' }, right: { py: 'shí', hz: '十' }, noteZh: '平舌 s vs 翘舌 sh', noteEn: 'flat s vs retroflex sh' },
    { left: { py: 'zǎo', hz: '早' }, right: { py: 'zhǎo', hz: '找' }, noteZh: '平舌 z vs 翘舌 zh', noteEn: 'flat z vs retroflex zh' },
    { left: { py: 'cí', hz: '词' }, right: { py: 'chī', hz: '吃' }, noteZh: '平舌 c vs 翘舌 ch', noteEn: 'flat c vs retroflex ch' },
    { left: { py: 'sān', hz: '三' }, right: { py: 'shān', hz: '山' }, noteZh: '数字三 vs 高山', noteEn: 'three vs mountain' },
    { left: { py: 'zì', hz: '字' }, right: { py: 'zhī', hz: '知' }, noteZh: '汉字 vs 知道', noteEn: 'char vs know' },
    { left: { py: 'cān', hz: '参' }, right: { py: 'chǎn', hz: '产' }, noteZh: '参加 vs 产品', noteEn: 'join vs produce' },
  ],
  nasal: [
    { left: { py: 'jīn', hz: '今' }, right: { py: 'jīng', hz: '京' }, noteZh: '今天 vs 北京', noteEn: 'today vs capital' },
    { left: { py: 'xīn', hz: '新' }, right: { py: 'xīng', hz: '星' }, noteZh: '新闻 vs 星期', noteEn: 'new vs star' },
    { left: { py: 'fēn', hz: '分' }, right: { py: 'fēng', hz: '风' }, noteZh: '分钟 vs 风景', noteEn: 'minute vs wind' },
    { left: { py: 'fàn', hz: '饭' }, right: { py: 'fàng', hz: '放' }, noteZh: '吃饭 vs 放假', noteEn: 'meal vs put' },
    { left: { py: 'bān', hz: '班' }, right: { py: 'bāng', hz: '帮' }, noteZh: '上班 vs 帮忙', noteEn: 'shift vs help' },
    { left: { py: 'zhēn', hz: '真' }, right: { py: 'zhèng', hz: '正' }, noteZh: '真实 vs 正常', noteEn: 'true vs upright' },
  ],
  nl: [
    { left: { py: 'nán', hz: '南' }, right: { py: 'lán', hz: '蓝' }, noteZh: '南方 vs 蓝色', noteEn: 'south vs blue' },
    { left: { py: 'nǐ', hz: '你' }, right: { py: 'lǐ', hz: '理' }, noteZh: '你好 vs 理解', noteEn: 'you vs reason' },
    { left: { py: 'niú', hz: '牛' }, right: { py: 'liú', hz: '留' }, noteZh: '牛肉 vs 留言', noteEn: 'cow vs stay' },
    { left: { py: 'nǚ', hz: '女' }, right: { py: 'lǚ', hz: '旅' }, noteZh: '女生 vs 旅游', noteEn: 'female vs travel' },
    { left: { py: 'nián', hz: '年' }, right: { py: 'lián', hz: '连' }, noteZh: '今年 vs 连接', noteEn: 'year vs connect' },
    { left: { py: 'nǎo', hz: '脑' }, right: { py: 'lǎo', hz: '老' }, noteZh: '电脑 vs 老师', noteEn: 'brain vs old' },
  ],
  aspiration: [
    { left: { py: 'bā', hz: '八' }, right: { py: 'pā', hz: '趴' }, noteZh: 'b 轻 · p 强送气', noteEn: 'b soft vs p puff' },
    { left: { py: 'dà', hz: '大' }, right: { py: 'tā', hz: '他' }, noteZh: 'd 轻 · t 强送气', noteEn: 'd soft vs t puff' },
    { left: { py: 'gē', hz: '哥' }, right: { py: 'kē', hz: '科' }, noteZh: 'g 轻 · k 强送气', noteEn: 'g soft vs k puff' },
    { left: { py: 'jī', hz: '机' }, right: { py: 'qī', hz: '七' }, noteZh: 'j 轻 · q 强送气', noteEn: 'j soft vs q puff' },
    { left: { py: 'zhī', hz: '知' }, right: { py: 'chī', hz: '吃' }, noteZh: 'zh 轻 · ch 强送气', noteEn: 'zh soft vs ch puff' },
    { left: { py: 'zǎo', hz: '早' }, right: { py: 'cǎo', hz: '草' }, noteZh: 'z 轻 · c 强送气', noteEn: 'z soft vs c puff' },
  ],
};

export function PinyinChartPage() {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  useTitle(isEn ? 'Pinyin Chart' : '拼音表与拼读');

  const masteredSymbols = usePinyinStore((s) => s.masteredSymbols);
  const toggleMasteredSymbol = usePinyinStore((s) => s.toggleMasteredSymbol);

  const [tab, setTab] = useState<ChartTab>('initials');
  const [selected, setSelected] = useState<PinyinSymbol>(INITIALS[0]);

  const [labInitial, setLabInitial] = useState('q');
  const [labMedial, setLabMedial] = useState<'' | 'i' | 'u' | 'ü'>('');
  const [labFinal, setLabFinal] = useState('ü');
  const [labTone, setLabTone] = useState<1 | 2 | 3 | 4>(4);

  const [contrastTab, setContrastTab] = useState<ContrastTab>('retroflex');

  const activeList = useMemo(() => {
    if (tab === 'initials') return INITIALS;
    if (tab === 'finals') return FINALS;
    if (tab === 'whole') return WHOLE_SYLLABLES;
    return [];
  }, [tab]);

  const combined = useMemo(
    () => combineSyllable(labInitial, labFinal, labTone, labMedial),
    [labInitial, labFinal, labTone, labMedial],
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
                    ? 'Click any symbol to hear Neural Mandarin voice pack and inspect articulation notes.'
                    : '点击任意字母听广播级普通话语音包示范并查看口型要领，右上绿点表示已掌握。'}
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
                      onClick={() => speakMandarin(t.sampleHanzi, false)}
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

      {/* Syllable Combiner Lab with full 3-part medial support */}
      <Card variant="outlined">
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack spacing={2.5}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1.5}
              sx={{ alignItems: { xs: 'flex-start', md: 'center' }, justifyContent: 'space-between' }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <ScienceOutlinedIcon color="primary" />
                <div>
                  <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
                    {isEn ? 'Syllable Combiner Lab (2-Part & 3-Part)' : '互动拼读实验室（支持两拼与三拼音节）'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {isEn
                      ? 'Combine initial + optional medial (i/u/ü) + final + tone to hear exact 4-tone Mandarin.'
                      : '支持声母 + 介母（i/u/ü）+ 韵母 + 四声自由组合，点击不同声调精准朗读对应声调标准音。'}
                  </Typography>
                </div>
              </Stack>
            </Stack>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, mr: 0.5 }}>
                {isEn ? 'Quick presets:' : '经典组合直达：'}
              </Typography>
              {LAB_PRESETS.map((p) => (
                <Chip
                  key={p.label}
                  size="small"
                  clickable
                  variant="outlined"
                  label={p.label}
                  onClick={() => {
                    setLabInitial(p.initial);
                    setLabMedial(p.medial);
                    setLabFinal(p.final);
                    setLabTone(p.tone);
                    const next = combineSyllable(p.initial, p.final, p.tone, p.medial);
                    if (next.valid && next.sampleHanzi) speakMandarin(next.sampleHanzi, false);
                  }}
                />
              ))}
            </Box>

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
                    {isEn ? '2. Medial (for 3-part syllables)' : '2. 介母（三拼音节可选 i / u / ü）'}
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                    {COMBINER_MEDIALS.map((m) => (
                      <Chip
                        key={m.value || 'none'}
                        size="small"
                        clickable
                        variant={labMedial === m.value ? 'filled' : 'outlined'}
                        color={labMedial === m.value ? 'primary' : 'default'}
                        label={isEn ? m.en : m.zh}
                        onClick={() => setLabMedial(m.value)}
                      />
                    ))}
                  </Box>
                </Stack>

                <Stack spacing={1}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {isEn ? '3. Final' : '3. 韵母'}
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
                    {isEn ? '4. Tone (tap to hear)' : '4. 声调（点击即试听该声调）'}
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
                            const nextRes = combineSyllable(labInitial, labFinal, t, labMedial);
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
                      {[labInitial || (isEn ? '∅' : '零声母'), labMedial, labFinal].filter(Boolean).join(' + ')} +{' '}
                      {isEn ? `Tone ${labTone}` : `第 ${labTone} 声`}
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

      {/* Confusable Minimal-Pair Contrast Trainer */}
      <Card variant="outlined">
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack spacing={2.25}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1.5}
              sx={{ alignItems: { xs: 'flex-start', md: 'center' }, justifyContent: 'space-between' }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <CompareArrowsOutlinedIcon color="primary" />
                <div>
                  <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
                    {isEn ? 'Confusable Sound Contrast Pairs' : '成人高频易混音两两对照'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {isEn
                      ? 'Tap either side individually or hit "Compare" to hear the exact minimal pair back-to-back.'
                      : '单点听单个字，或点击「连听对比」连续听两个易混字，快速拉开听感差距。'}
                  </Typography>
                </div>
              </Stack>

              <Tabs
                value={contrastTab}
                variant="scrollable"
                scrollButtons="auto"
                onChange={(_e, next: ContrastTab) => setContrastTab(next)}
                sx={{ borderBottom: 1, borderColor: 'divider' }}
              >
                <Tab value="retroflex" label={isEn ? 'z/zh · c/ch · s/sh' : '平翘舌'} />
                <Tab value="nasal" label={isEn ? '-n vs -ng' : '前后鼻音'} />
                <Tab value="nl" label={isEn ? 'n vs l' : '鼻边音 n/l'} />
                <Tab value="aspiration" label={isEn ? 'b/p · d/t · g/k' : '送气对比'} />
              </Tabs>
            </Stack>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' },
                gap: 1.5,
              }}
            >
              {CONTRAST_PAIRS[contrastTab].map((pair) => (
                <Card key={pair.left.hz + pair.right.hz} variant="outlined">
                  <CardContent sx={{ p: 2 }}>
                    <Stack spacing={1.25}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Button
                          fullWidth
                          size="small"
                          variant="outlined"
                          onClick={() => speakMandarin(pair.left.hz, false)}
                        >
                          {pair.left.hz} · {pair.left.py}
                        </Button>
                        <Typography variant="caption" color="text.disabled">
                          vs
                        </Typography>
                        <Button
                          fullWidth
                          size="small"
                          variant="outlined"
                          onClick={() => speakMandarin(pair.right.hz, false)}
                        >
                          {pair.right.hz} · {pair.right.py}
                        </Button>
                      </Stack>
                      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography variant="caption" color="text.secondary">
                          {isEn ? pair.noteEn : pair.noteZh}
                        </Typography>
                        <Button
                          size="small"
                          startIcon={<VolumeUpOutlinedIcon fontSize="small" />}
                          onClick={() => speakMandarin(`${pair.left.hz}，${pair.right.hz}`, false)}
                        >
                          {isEn ? 'Compare' : '连听对比'}
                        </Button>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Box>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
