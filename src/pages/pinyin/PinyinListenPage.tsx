import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import HearingOutlinedIcon from '@mui/icons-material/HearingOutlined';
import SlowMotionVideoOutlinedIcon from '@mui/icons-material/SlowMotionVideoOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { useI18n } from '../../i18n';
import { usePinyinStore } from '../../store/pinyin';
import { useTitle } from '../../utils/format';
import { playFeedbackChime, speakMandarin } from '../../utils/pinyin/audio';
import { LISTEN_BANK, TONES, type ListenItem } from '../../utils/pinyin/data';
import { diagnoseListenAnswer, parsePinyinInput } from '../../utils/pinyin/rules';

type FilterTag = 'all' | 'tone' | 'retroflex' | 'nasal' | 'nl' | 'u_dots';

const FILTERS: { id: FilterTag; zh: string; en: string }[] = [
  { id: 'all', zh: '综合随机', en: 'All Mix' },
  { id: 'tone', zh: '四声辨音', en: 'Tones' },
  { id: 'retroflex', zh: '平翘舌 z/zh', en: 'Retroflex' },
  { id: 'nasal', zh: '前后鼻音 -n/-ng', en: 'Nasals' },
  { id: 'nl', zh: '鼻边音 n/l', en: 'n / l' },
  { id: 'u_dots', zh: 'ü 与去点规则', en: 'ü Rules' },
];

function pickNext(pool: ListenItem[], excludeId?: string): ListenItem {
  if (pool.length <= 1) return pool[0] ?? LISTEN_BANK[0];
  const candidates = pool.filter((item) => item.id !== excludeId);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];
}

export function PinyinListenPage() {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  useTitle(isEn ? 'Listen & Write Pinyin' : '听音写拼音训练');

  const recordListenResult = usePinyinStore((s) => s.recordListenResult);
  const listenTotal = usePinyinStore((s) => s.listenTotal);
  const listenCorrect = usePinyinStore((s) => s.listenCorrect);

  const [filter, setFilter] = useState<FilterTag>('all');
  const pool = useMemo(
    () => (filter === 'all' ? LISTEN_BANK : LISTEN_BANK.filter((item) => item.tags.includes(filter))),
    [filter],
  );

  const [item, setItem] = useState<ListenItem>(() => pickNext(LISTEN_BANK));
  const [input, setInput] = useState('');
  const [showHanziHint, setShowHanziHint] = useState(false);
  const [result, setResult] = useState<{ correct: boolean; message: string } | null>(null);
  const [combo, setCombo] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadNext = useCallback(
    (nextPool: ListenItem[], prevId?: string) => {
      const next = pickNext(nextPool, prevId);
      setItem(next);
      setInput('');
      setResult(null);
      setShowHanziHint(false);
      window.setTimeout(() => {
        speakMandarin(next.hanzi, false);
        inputRef.current?.focus();
      }, 150);
    },
    [],
  );

  useEffect(() => {
    loadNext(pool);
  }, [pool, loadNext]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (result) {
      loadNext(pool, item.id);
      return;
    }
    if (!input.trim()) return;
    const diag = diagnoseListenAnswer(input, item);
    recordListenResult({
      key: item.canonical,
      expected: item.marked,
      hanzi: item.hanzi,
      input: input.trim(),
      correct: diag.correct,
      category: diag.category,
    });
    setCombo((c) => (diag.correct ? c + 1 : 0));
    playFeedbackChime(diag.correct ? 'ok' : 'wrong');
    setResult({
      correct: diag.correct,
      message: isEn ? diag.feedbackEn : diag.feedbackZh,
    });
  }

  const parsed = input ? parsePinyinInput(input) : null;
  const accuracy = listenTotal > 0 ? Math.round((listenCorrect / listenTotal) * 100) : 0;

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 780, mx: 'auto' }}>
      <div className="pinyin-card">
        <Stack spacing={2}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <HearingOutlinedIcon sx={{ color: 'var(--py-jade)', fontSize: 28 }} />
              <div>
                <Typography component="h1" sx={{ fontWeight: 800, fontSize: '1.32rem', color: 'var(--py-ink)' }}>
                  {isEn ? 'Listen & Write Pinyin' : '听音写拼音'}
                </Typography>
                <Typography sx={{ fontSize: '0.85rem', color: 'var(--py-ink-muted)' }}>
                  {isEn
                    ? 'Hear a Mandarin syllable, type letters + tone (1-4), and get instant error diagnosis.'
                    : '听普通话读音拼出完整拼音与声调（如 ma3、lv4），答错自动诊断易混原因并记入错题本。'}
                </Typography>
              </div>
            </Stack>

            <Stack direction="row" spacing={1}>
              <span className="pinyin-stat-pill">
                {isEn ? `Streak ${combo}` : `当前连对 ${combo}`}
              </span>
              <span className="pinyin-stat-pill">
                {isEn ? `Acc ${accuracy}%` : `总正确率 ${accuracy}%`}
              </span>
            </Stack>
          </Stack>

          <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap' }}>
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`pinyin-tone-chip${filter === f.id ? ' active' : ''}`}
                style={{ padding: '6px 12px', fontSize: '0.84rem' }}
                onClick={() => setFilter(f.id)}
              >
                {isEn ? f.en : f.zh}
              </button>
            ))}
          </Stack>
        </Stack>
      </div>

      <div className="pinyin-card">
        <Stack component="form" spacing={2.5} onSubmit={handleSubmit}>
          <Box
            sx={{
              p: 3,
              borderRadius: 4,
              bgcolor: 'var(--py-surface-soft)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2,
              textAlign: 'center',
            }}
          >
            <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="pinyin-btn pinyin-btn-primary"
                style={{ padding: '12px 26px', fontSize: '1rem' }}
                onClick={() => speakMandarin(item.hanzi, false)}
              >
                <VolumeUpOutlinedIcon />
                <span>{isEn ? 'Play Audio' : '播放读音'}</span>
              </button>
              <button
                type="button"
                className="pinyin-btn pinyin-btn-outline"
                onClick={() => speakMandarin(item.hanzi, true)}
              >
                <SlowMotionVideoOutlinedIcon fontSize="small" />
                <span>{isEn ? 'Slow Speed' : '0.68x 慢速'}</span>
              </button>
              <button
                type="button"
                className="pinyin-btn pinyin-btn-outline"
                onClick={() => setShowHanziHint((v) => !v)}
              >
                <VisibilityOutlinedIcon fontSize="small" />
                <span>{showHanziHint ? `${item.hanzi} (${item.gloss})` : isEn ? 'Hint' : '看汉字提示'}</span>
              </button>
            </Stack>

            {result ? (
              <Typography sx={{ fontSize: '2rem', fontWeight: 800, color: 'var(--py-ink)' }}>
                {item.hanzi} · <span style={{ color: 'var(--py-coral)' }}>{item.marked}</span>
              </Typography>
            ) : (
              <Typography sx={{ fontSize: '0.86rem', color: 'var(--py-ink-muted)' }}>
                {isEn
                  ? 'Tip: Type letters followed by tone 1–4 (use v for ü, e.g. lv4). Press Enter to check.'
                  : '小贴士：键盘直接敲字母+声调数字（ü 用 v 代替，如 lv4），按回车键提交。'}
              </Typography>
            )}
          </Box>

          <Stack spacing={1.25}>
            <Box sx={{ display: 'flex', gap: 1.25, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                ref={inputRef}
                type="text"
                value={input}
                readOnly={Boolean(result)}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isEn ? 'e.g. zhao3 / jing1 / lv4' : '例如 zhao3 / jing1 / lv4'}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                style={{
                  flex: '1 1 240px',
                  padding: '14px 18px',
                  borderRadius: 14,
                  border: '2px solid var(--py-border-strong)',
                  background: 'var(--py-surface)',
                  color: 'var(--py-ink)',
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  fontFamily: 'var(--font-mono)',
                }}
              />
              <Box
                sx={{
                  minWidth: 96,
                  px: 2,
                  py: 1.2,
                  borderRadius: 3,
                  bgcolor: 'var(--py-coral-soft)',
                  color: 'var(--py-coral)',
                  fontSize: '1.35rem',
                  fontWeight: 800,
                  textAlign: 'center',
                }}
              >
                {parsed?.marked || '—'}
              </Box>
            </Box>

            <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap' }}>
              {([1, 2, 3, 4] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={Boolean(result)}
                  className="pinyin-tone-chip"
                  onClick={() => {
                    setInput((prev) => `${prev.replace(/[1-5]$/, '')}${t}`);
                    inputRef.current?.focus();
                  }}
                >
                  {t} · {TONES[t - 1].mark}
                </button>
              ))}
              <button
                type="button"
                disabled={Boolean(result)}
                className="pinyin-tone-chip"
                onClick={() => {
                  setInput((prev) => `${prev}v`);
                  inputRef.current?.focus();
                }}
              >
                ü (v)
              </button>
            </Stack>
          </Stack>

          {result ? (
            <Box
              sx={{
                p: 2,
                borderRadius: 3,
                bgcolor: result.correct ? 'var(--py-jade-soft)' : 'var(--py-danger-soft)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5,
              }}
            >
              <Typography sx={{ fontWeight: 700, color: 'var(--py-ink)', flex: '1 1 280px', lineHeight: 1.6 }}>
                {result.message}
              </Typography>
              <button type="submit" className="pinyin-btn pinyin-btn-primary">
                <span>{isEn ? 'Next Question' : '下一题 (Enter)'}</span>
                <ArrowForwardRoundedIcon fontSize="small" />
              </button>
            </Box>
          ) : (
            <Stack direction="row" spacing={1.25} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className="pinyin-btn pinyin-btn-outline"
                onClick={() => loadNext(pool, item.id)}
              >
                {isEn ? 'Skip' : '换一题'}
              </button>
              <button
                type="submit"
                className="pinyin-btn pinyin-btn-primary"
                disabled={!input.trim()}
              >
                {isEn ? 'Submit Answer' : '提交检查'}
              </button>
            </Stack>
          )}
        </Stack>
      </div>
    </Stack>
  );
}
