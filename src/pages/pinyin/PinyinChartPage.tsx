import { useMemo, useState } from 'react';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import RadioButtonUncheckedOutlinedIcon from '@mui/icons-material/RadioButtonUncheckedOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import SlowMotionVideoOutlinedIcon from '@mui/icons-material/SlowMotionVideoOutlined';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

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
import { combineSyllable } from '../../utils/pinyin/rules';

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
  useTitle(isEn ? 'Pinyin Chart & Combiner' : '拼音表与拼读实验室');

  const masteredSymbols = usePinyinStore((s) => s.masteredSymbols);
  const toggleMasteredSymbol = usePinyinStore((s) => s.toggleMasteredSymbol);

  const [tab, setTab] = useState<ChartTab>('initials');
  const [selected, setSelected] = useState<PinyinSymbol>(INITIALS[0]);

  // Syllable Combiner Lab state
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
      <section className="pinyin-card">
        <Stack spacing={2.5}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { xs: 'flex-start', md: 'center' }, justifyContent: 'space-between' }}
          >
            <div>
              <Typography component="h1" sx={{ fontWeight: 800, fontSize: '1.35rem', color: 'var(--py-ink)' }}>
                {isEn ? 'Interactive Pinyin Sound Chart' : '有声标准拼音表'}
              </Typography>
              <Typography sx={{ fontSize: '0.88rem', color: 'var(--py-ink-muted)' }}>
                {isEn
                  ? 'Tap any symbol to hear standard Mandarin articulation and inspect adult pronunciation tips.'
                  : '点击任意字母立即听普通话标准发音，右侧查看成人口型要领，绿点表示已掌握。'}
              </Typography>
            </div>

            <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap' }}>
              {(
                [
                  { id: 'initials', zh: '声母 (23)', en: 'Initials (23)' },
                  { id: 'finals', zh: '韵母 (24)', en: 'Finals (24)' },
                  { id: 'whole', zh: '整体认读 (16)', en: 'Whole (16)' },
                  { id: 'tones', zh: '声调曲线', en: '4 Tones' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`pinyin-tone-chip${tab === item.id ? ' active' : ''}`}
                  onClick={() => {
                    setTab(item.id);
                    if (item.id === 'initials') setSelected(INITIALS[0]);
                    if (item.id === 'finals') setSelected(FINALS[0]);
                    if (item.id === 'whole') setSelected(WHOLE_SYLLABLES[0]);
                  }}
                >
                  {isEn ? item.en : item.zh}
                </button>
              ))}
            </Stack>
          </Stack>

          {tab === 'tones' ? (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(5, minmax(0, 1fr))' },
                gap: 1.5,
              }}
            >
              {TONES.map((t) => (
                <button
                  key={t.tone}
                  type="button"
                  onClick={() => {
                    playToneContour(t.tone);
                    setTimeout(() => speakMandarin(t.sampleHanzi, false), 220);
                  }}
                  className="pinyin-card-soft"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography sx={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--py-coral)' }}>
                      {isEn ? t.nameEn : t.nameZh}
                    </Typography>
                    <VolumeUpOutlinedIcon sx={{ fontSize: 18, color: 'var(--py-ink-muted)' }} />
                  </Stack>

                  <svg viewBox="0 0 120 56" width="100%" height="56" aria-hidden="true">
                    <line x1="10" y1="14" x2="110" y2="14" stroke="var(--py-border-strong)" strokeDasharray="3 3" />
                    <line x1="10" y1="46" x2="110" y2="46" stroke="var(--py-border-strong)" strokeDasharray="3 3" />
                    <path
                      d={t.svgPath}
                      fill="none"
                      stroke="var(--py-coral)"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                  </svg>

                  <Typography sx={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--py-ink)' }}>
                    {t.samplePinyin} · {t.sampleHanzi}
                  </Typography>
                  <Typography sx={{ fontSize: '0.8rem', color: 'var(--py-ink-muted)', lineHeight: 1.5 }}>
                    {isEn ? t.tipEn : t.tipZh}
                  </Typography>
                </button>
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
              <div className="pinyin-chart-grid">
                {activeList.map((sym) => (
                  <button
                    key={sym.id}
                    type="button"
                    className={`pinyin-tile${selected.id === sym.id ? ' selected' : ''}${
                      masteredSymbols.includes(sym.id) ? ' mastered' : ''
                    }`}
                    onClick={() => pickSymbol(sym)}
                  >
                    <span className="pinyin-tile-main">{sym.symbol}</span>
                    <span className="pinyin-tile-sub">{sym.exampleHanzi}</span>
                  </button>
                ))}
              </div>

              <div className="pinyin-card-soft" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                  <div>
                    <Typography sx={{ fontSize: '2.4rem', fontWeight: 800, lineHeight: 1.05, color: 'var(--py-coral)' }}>
                      {selected.symbol}
                    </Typography>
                    <Typography sx={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--py-ink)' }}>
                      {selected.exampleHanzi} · {selected.examplePinyin} ({selected.exampleGloss})
                    </Typography>
                  </div>
                  <Stack direction="row" spacing={1}>
                    <button
                      type="button"
                      className="pinyin-btn pinyin-btn-primary"
                      style={{ padding: '8px 14px' }}
                      onClick={() => speakMandarin(selected.speechChar, false)}
                    >
                      <VolumeUpOutlinedIcon fontSize="small" />
                      <span>{isEn ? 'Normal' : '常速'}</span>
                    </button>
                    <button
                      type="button"
                      className="pinyin-btn pinyin-btn-outline"
                      style={{ padding: '8px 12px' }}
                      onClick={() => speakMandarin(selected.exampleHanzi, true)}
                    >
                      <SlowMotionVideoOutlinedIcon fontSize="small" />
                      <span>{isEn ? 'Slow' : '慢速例字'}</span>
                    </button>
                  </Stack>
                </Stack>

                <Box sx={{ p: 1.5, borderRadius: 2.5, bgcolor: 'var(--py-surface)', border: '1px solid var(--py-border)' }}>
                  <Typography sx={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--py-jade)', mb: 0.5 }}>
                    {isEn ? 'Articulation Guide' : '成人口型与发音要领'}
                  </Typography>
                  <Typography sx={{ fontSize: '0.9rem', color: 'var(--py-ink)', lineHeight: 1.65 }}>
                    {isEn ? selected.tipEn : selected.tipZh}
                  </Typography>
                </Box>

                {selected.confusableWith ? (
                  <Box sx={{ p: 1.25, borderRadius: 2.5, bgcolor: 'var(--py-amber-soft)' }}>
                    <Typography sx={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--py-amber)' }}>
                      {isEn
                        ? `Watch out for confusion with: ${selected.confusableWith}`
                        : `易混对比提醒：注意区分 ${selected.confusableWith}`}
                    </Typography>
                  </Box>
                ) : null}

                <button
                  type="button"
                  className={`pinyin-btn ${isMastered ? 'pinyin-btn-jade' : 'pinyin-btn-outline'}`}
                  onClick={() => toggleMasteredSymbol(selected.id)}
                >
                  {isMastered ? <CheckCircleOutlinedIcon fontSize="small" /> : <RadioButtonUncheckedOutlinedIcon fontSize="small" />}
                  <span>
                    {isMastered
                      ? isEn
                        ? 'Marked as Mastered'
                        : '已掌握（点击取消）'
                      : isEn
                        ? 'Mark as Mastered (+2 XP)'
                        : '标记为已掌握 (+2 XP)'}
                  </span>
                </button>
              </div>
            </Box>
          )}
        </Stack>
      </section>

      <section className="pinyin-card">
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <ScienceOutlinedIcon sx={{ color: 'var(--py-jade)' }} />
            <div>
              <Typography component="h2" sx={{ fontWeight: 800, fontSize: '1.22rem', color: 'var(--py-ink)' }}>
                {isEn ? 'Syllable Combiner Lab' : '互动拼读实验室'}
              </Typography>
              <Typography sx={{ fontSize: '0.86rem', color: 'var(--py-ink-muted)' }}>
                {isEn
                  ? 'Pick an initial, a final, and a tone to test valid Mandarin combinations and live spelling rules.'
                  : '自由组合「声母 + 韵母 + 声调」，实时演示拼写规则（如 j/q/x + ü 自动去两点）并听组合读音。'}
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
              <div>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--py-ink-muted)', mb: 1 }}>
                  {isEn ? '1. Initial (or zero initial)' : '1. 选择声母（可选“零声母”）'}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                  {COMBINER_INITIALS.map((ini) => (
                    <button
                      key={ini || 'zero'}
                      type="button"
                      className={`pinyin-tone-chip${labInitial === ini ? ' active' : ''}`}
                      style={{ padding: '6px 11px', fontSize: '0.86rem' }}
                      onClick={() => setLabInitial(ini)}
                    >
                      {ini || (isEn ? '∅' : '零')}
                    </button>
                  ))}
                </Box>
              </div>

              <div>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--py-ink-muted)', mb: 1 }}>
                  {isEn ? '2. Final' : '2. 选择韵母'}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                  {COMBINER_FINALS.map((fin) => (
                    <button
                      key={fin}
                      type="button"
                      className={`pinyin-tone-chip${labFinal === fin ? ' active' : ''}`}
                      style={{ padding: '6px 11px', fontSize: '0.86rem' }}
                      onClick={() => setLabFinal(fin)}
                    >
                      {fin}
                    </button>
                  ))}
                </Box>
              </div>

              <div>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--py-ink-muted)', mb: 1 }}>
                  {isEn ? '3. Tone' : '3. 选择声调'}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {([1, 2, 3, 4] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`pinyin-tone-chip${labTone === t ? ' active' : ''}`}
                      onClick={() => {
                        setLabTone(t);
                        playToneContour(t);
                      }}
                    >
                      {t} · {TONES[t - 1].mark}
                    </button>
                  ))}
                </Box>
              </div>
            </Stack>

            <div className="pinyin-card-soft" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--py-ink-muted)' }}>
                {labInitial || (isEn ? '∅' : '零声母')} + {labFinal} + {isEn ? `Tone ${labTone}` : `第 ${labTone} 声`}
              </Typography>

              {combined.valid ? (
                <>
                  <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', gap: 2 }}>
                    <Typography sx={{ fontSize: '2.8rem', fontWeight: 800, color: 'var(--py-coral)', lineHeight: 1 }}>
                      {combined.marked}
                    </Typography>
                    {combined.sampleHanzi ? (
                      <Typography sx={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--py-ink)' }}>
                        例字：{combined.sampleHanzi}
                      </Typography>
                    ) : null}
                  </Stack>

                  <svg viewBox="0 0 120 56" width="160" height="44" aria-hidden="true">
                    <path
                      d={toneInfo.svgPath}
                      fill="none"
                      stroke="var(--py-jade)"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                  </svg>

                  <Typography sx={{ fontSize: '0.88rem', color: 'var(--py-ink)', lineHeight: 1.6 }}>
                    {isEn ? combined.ruleEn : combined.ruleZh}
                  </Typography>

                  <Typography sx={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', color: 'var(--py-ink-muted)' }}>
                    {isEn ? `Keyboard input: ${combined.base}` : `电脑打字按键：${combined.base}`}
                  </Typography>

                  <button
                    type="button"
                    className="pinyin-btn pinyin-btn-jade"
                    onClick={() => {
                      playToneContour(labTone);
                      if (combined.sampleHanzi) {
                        setTimeout(() => speakMandarin(combined.sampleHanzi, false), 180);
                      }
                    }}
                  >
                    <VolumeUpOutlinedIcon fontSize="small" />
                    <span>{isEn ? 'Play Pronunciation' : '试听组合读音'}</span>
                  </button>
                </>
              ) : (
                <Box sx={{ py: 2 }}>
                  <Typography sx={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--py-amber)', mb: 1 }}>
                    {isEn ? 'Not a valid Mandarin syllable' : '普通话中不存在这个组合'}
                  </Typography>
                  <Typography sx={{ fontSize: '0.88rem', color: 'var(--py-ink-muted)', lineHeight: 1.6 }}>
                    {isEn ? combined.ruleEn : combined.ruleZh}
                  </Typography>
                </Box>
              )}
            </div>
          </Box>
        </Stack>
      </section>
    </Stack>
  );
}
