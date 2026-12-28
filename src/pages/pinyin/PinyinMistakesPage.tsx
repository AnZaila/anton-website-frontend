import { useMemo, useState } from 'react';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';

import { useI18n } from '../../i18n';
import { usePinyinStore, type MistakeRecord } from '../../store/pinyin';
import { useTitle } from '../../utils/format';
import { playFeedbackChime, speakMandarin } from '../../utils/pinyin/audio';
import { LISTEN_BANK, TONES, type ListenItem } from '../../utils/pinyin/data';
import { diagnoseListenAnswer, parsePinyinInput } from '../../utils/pinyin/rules';

const CATEGORY_LABELS: Record<string, { zh: string; en: string }> = {
  tone: { zh: '声调辨别', en: 'Tones' },
  retroflex: { zh: '平翘舌 (z/zh)', en: 'Retroflex' },
  nasal: { zh: '前后鼻音 (-n/-ng)', en: 'Nasals' },
  nl: { zh: '鼻边音 (n/l)', en: 'n / l' },
  u_dots: { zh: 'ü 与去点规则', en: 'ü Rules' },
  spelling: { zh: '字母拼写', en: 'Spelling' },
};

function toListenItem(m: MistakeRecord): ListenItem {
  const fromBank = LISTEN_BANK.find((item) => item.canonical === m.key);
  if (fromBank) return fromBank;
  const parsed = parsePinyinInput(m.key);
  return {
    id: m.key,
    hanzi: m.hanzi || m.expected,
    marked: m.expected,
    canonical: m.key,
    base: parsed.base,
    tone: (parsed.tone && parsed.tone <= 4 ? parsed.tone : 1) as 1 | 2 | 3 | 4,
    gloss: '',
    tags: ['basic'],
  };
}

export function PinyinMistakesPage() {
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  useTitle(isEn ? 'Mistake Review' : '错题复习与薄弱诊断');

  const mistakes = usePinyinStore((s) => s.mistakes);
  const recordListenResult = usePinyinStore((s) => s.recordListenResult);
  const removeMistake = usePinyinStore((s) => s.removeMistake);

  const [reviewing, setReviewing] = useState(false);
  const [reviewKey, setReviewKey] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of mistakes) {
      map[m.category] = (map[m.category] ?? 0) + 1;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [mistakes]);

  const activeMistake = useMemo(
    () => mistakes.find((m) => m.key === reviewKey) ?? mistakes[0] ?? null,
    [mistakes, reviewKey],
  );

  function startReview(target?: MistakeRecord) {
    const picked = target ?? mistakes[0];
    if (!picked) return;
    setReviewing(true);
    setReviewKey(picked.key);
    setInput('');
    setFeedback(null);
    window.setTimeout(() => speakMandarin(picked.hanzi || picked.expected, false), 150);
  }

  function handleReviewSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!activeMistake) {
      setReviewing(false);
      return;
    }
    if (feedback) {
      const next = mistakes.find((m) => m.key !== activeMistake.key) ?? mistakes[0];
      if (!next) {
        setReviewing(false);
        setFeedback(null);
        return;
      }
      setReviewKey(next.key);
      setInput('');
      setFeedback(null);
      window.setTimeout(() => speakMandarin(next.hanzi || next.expected, false), 150);
      return;
    }
    if (!input.trim()) return;
    const targetItem = toListenItem(activeMistake);
    const diag = diagnoseListenAnswer(input, targetItem);
    recordListenResult({
      key: activeMistake.key,
      expected: activeMistake.expected,
      hanzi: activeMistake.hanzi,
      input: input.trim(),
      correct: diag.correct,
      category: diag.category,
    });
    playFeedbackChime(diag.correct ? 'ok' : 'wrong');
    setFeedback({
      correct: diag.correct,
      message: isEn ? diag.feedbackEn : diag.feedbackZh,
    });
  }

  if (mistakes.length === 0) {
    return (
      <div className="pinyin-card" style={{ textAlign: 'center', padding: '44px 24px', maxWidth: 620, margin: '0 auto' }}>
        <Stack spacing={2} sx={{ alignItems: 'center' }}>
          <CheckCircleOutlinedIcon sx={{ fontSize: 54, color: 'var(--py-jade)' }} />
          <Typography component="h1" sx={{ fontWeight: 800, fontSize: '1.4rem', color: 'var(--py-ink)' }}>
            {isEn ? 'Your Mistake Notebook Is Clear!' : '错题本已清空！'}
          </Typography>
          <Typography sx={{ color: 'var(--py-ink-muted)', maxWidth: 420, lineHeight: 1.65 }}>
            {isEn
              ? 'Any mistakes from lessons or Listen & Write will show up here automatically, grouped by error type.'
              : '你在课程测验或「听音写拼音」中写错的音节会自动收录到这里，按易混类型分类，连续答对 2 次即可自动消灭。'}
          </Typography>
          <Link to={path('/pinyin/listen')} className="pinyin-btn pinyin-btn-primary">
            {isEn ? 'Go to Listen & Write' : '去练听音写拼音'}
          </Link>
        </Stack>
      </div>
    );
  }

  return (
    <Stack spacing={2.5}>
      <div className="pinyin-card">
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
        >
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
            <FactCheckOutlinedIcon sx={{ color: 'var(--py-amber)', fontSize: 28 }} />
            <div>
              <Typography component="h1" sx={{ fontWeight: 800, fontSize: '1.32rem', color: 'var(--py-ink)' }}>
                {isEn ? `Mistake Review (${mistakes.length})` : `错题本与薄弱项诊断（${mistakes.length} 题）`}
              </Typography>
              <Typography sx={{ fontSize: '0.85rem', color: 'var(--py-ink-muted)' }}>
                {isEn
                  ? 'Answer any item correctly twice in a row to graduate it out of your mistake list.'
                  : '同一题连续答对 2 次将自动移出错题本，优先攻克你的薄弱发音类型。'}
              </Typography>
            </div>
          </Stack>

          <button
            type="button"
            className="pinyin-btn pinyin-btn-primary"
            onClick={() => (reviewing ? setReviewing(false) : startReview())}
          >
            <PlayArrowRoundedIcon fontSize="small" />
            <span>
              {reviewing
                ? isEn
                  ? 'Back to List'
                  : '返回错题列表'
                : isEn
                  ? 'Start Targeted Review'
                  : '开始消灭错题'}
            </span>
          </button>
        </Stack>

        {categoryCounts.length > 0 ? (
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mt: 2 }}>
            {categoryCounts.map(([cat, count]) => {
              const label = CATEGORY_LABELS[cat] ?? { zh: cat, en: cat };
              return (
                <span key={cat} className="pinyin-stat-pill">
                  <span>{isEn ? label.en : label.zh}</span>
                  <Box component="span" sx={{ color: 'var(--py-coral)' }}>
                    {count}
                  </Box>
                </span>
              );
            })}
          </Stack>
        ) : null}
      </div>

      {reviewing && activeMistake ? (
        <div className="pinyin-card" style={{ maxWidth: 680, width: '100%', margin: '0 auto' }}>
          <Stack component="form" spacing={2.5} onSubmit={handleReviewSubmit}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography sx={{ fontWeight: 800, color: 'var(--py-ink)' }}>
                {isEn ? 'Targeted Elimination Quiz' : '专项错题重练'}
              </Typography>
              <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--py-jade)' }}>
                {isEn
                  ? `Clear progress: ${activeMistake.correctStreak}/2`
                  : `消灭进度：${activeMistake.correctStreak}/2 次连对`}
              </Typography>
            </Stack>

            <Box
              sx={{
                p: 3,
                borderRadius: 4,
                bgcolor: 'var(--py-surface-soft)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 1.5,
              }}
            >
              <button
                type="button"
                className="pinyin-btn pinyin-btn-jade"
                onClick={() => speakMandarin(activeMistake.hanzi || activeMistake.expected, false)}
              >
                <VolumeUpOutlinedIcon />
                <span>{isEn ? 'Play Audio' : '播放读音'}</span>
              </button>
              <Typography sx={{ fontSize: '0.84rem', color: 'var(--py-ink-muted)' }}>
                {isEn
                  ? `Previous mistake: "${activeMistake.lastInput || '—'}"`
                  : `上次写错为：${activeMistake.lastInput || '—'}`}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', gap: 1.25, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="text"
                autoFocus
                value={input}
                readOnly={Boolean(feedback)}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isEn ? 'Type pinyin + tone (e.g. lv4)' : '输入正确拼音+声调（如 lv4）'}
                style={{
                  flex: '1 1 220px',
                  padding: '13px 16px',
                  borderRadius: 14,
                  border: '2px solid var(--py-border-strong)',
                  background: 'var(--py-surface)',
                  color: 'var(--py-ink)',
                  fontSize: '1.2rem',
                  fontWeight: 700,
                  fontFamily: 'var(--font-mono)',
                }}
              />
              <Stack direction="row" spacing={0.5}>
                {([1, 2, 3, 4] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    disabled={Boolean(feedback)}
                    className="pinyin-tone-chip"
                    onClick={() => setInput((prev) => `${prev.replace(/[1-5]$/, '')}${t}`)}
                  >
                    {TONES[t - 1].mark}
                  </button>
                ))}
              </Stack>
            </Box>

            {feedback ? (
              <Box
                sx={{
                  p: 1.75,
                  borderRadius: 3,
                  bgcolor: feedback.correct ? 'var(--py-jade-soft)' : 'var(--py-danger-soft)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.5,
                }}
              >
                <Typography sx={{ fontWeight: 700, color: 'var(--py-ink)', flex: '1 1 240px' }}>
                  {feedback.message}
                </Typography>
                <button type="submit" className="pinyin-btn pinyin-btn-primary">
                  <span>{isEn ? 'Next' : '下一题'}</span>
                  <ArrowForwardRoundedIcon fontSize="small" />
                </button>
              </Box>
            ) : (
              <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
                <button type="submit" className="pinyin-btn pinyin-btn-primary" disabled={!input.trim()}>
                  {isEn ? 'Check' : '提交检查'}
                </button>
              </Stack>
            )}
          </Stack>
        </div>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
            gap: 1.5,
          }}
        >
          {mistakes.map((m) => {
            const cat = CATEGORY_LABELS[m.category] ?? { zh: m.category, en: m.category };
            return (
              <div key={m.key} className="pinyin-card" style={{ padding: 18 }}>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <button
                      type="button"
                      className="pinyin-btn pinyin-btn-outline"
                      style={{ padding: '8px 10px' }}
                      aria-label={isEn ? 'Play audio' : '播放发音'}
                      onClick={() => speakMandarin(m.hanzi || m.expected, false)}
                    >
                      <VolumeUpOutlinedIcon fontSize="small" />
                    </button>
                    <div>
                      <Typography sx={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--py-ink)' }}>
                        {m.hanzi ? `${m.hanzi} · ` : ''}
                        <span style={{ color: 'var(--py-coral)' }}>{m.expected}</span>
                      </Typography>
                      <Typography sx={{ fontSize: '0.8rem', color: 'var(--py-ink-muted)' }}>
                        {isEn ? cat.en : cat.zh} · {isEn ? `Missed ${m.wrongCount}x` : `错 ${m.wrongCount} 次`} ·{' '}
                        {isEn ? `Streak ${m.correctStreak}/2` : `连对 ${m.correctStreak}/2`}
                      </Typography>
                    </div>
                  </Stack>

                  <Stack direction="row" spacing={0.75}>
                    <button
                      type="button"
                      className="pinyin-btn pinyin-btn-outline"
                      style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                      onClick={() => startReview(m)}
                    >
                      {isEn ? 'Drill' : '重练'}
                    </button>
                    <button
                      type="button"
                      className="pinyin-btn pinyin-btn-outline"
                      style={{ padding: '6px 9px' }}
                      aria-label={isEn ? 'Remove mistake' : '移出错题本'}
                      onClick={() => removeMistake(m.key)}
                    >
                      <DeleteOutlineOutlinedIcon fontSize="small" />
                    </button>
                  </Stack>
                </Stack>
              </div>
            );
          })}
        </Box>
      )}
    </Stack>
  );
}
