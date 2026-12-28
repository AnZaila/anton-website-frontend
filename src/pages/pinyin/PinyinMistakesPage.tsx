import { useMemo, useState } from 'react';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';

import { useI18n } from '../../i18n';
import { usePinyinStore, type MistakeRecord } from '../../store/pinyin';
import { useTitle } from '../../utils/format';
import { playFeedbackChime, speakMandarin } from '../../utils/pinyin/audio';
import { LISTEN_BANK, TONES, WORD_LISTEN_BANK } from '../../utils/pinyin/data';
import {
  diagnoseListenAnswer,
  diagnoseWordListenAnswer,
  parsePinyinInput,
  splitPinyinTokens,
} from '../../utils/pinyin/rules';

const CATEGORY_LABELS: Record<string, { zh: string; en: string }> = {
  tone: { zh: '声调辨别', en: 'Tones' },
  retroflex: { zh: '平翘舌 (z/zh)', en: 'Retroflex' },
  nasal: { zh: '前后鼻音 (-n/-ng)', en: 'Nasals' },
  nl: { zh: '鼻边音 (n/l)', en: 'n / l' },
  u_dots: { zh: 'ü 与去点规则', en: 'ü Rules' },
  spelling: { zh: '字母拼写', en: 'Spelling' },
};

function diagnoseMistake(rawInput: string, m: MistakeRecord) {
  const fromWord = WORD_LISTEN_BANK.find((item) => item.canonical === m.key);
  if (fromWord) {
    return diagnoseWordListenAnswer(rawInput, fromWord.syllables);
  }
  const tokens = splitPinyinTokens(m.key);
  if (tokens.length > 1) {
    const syllables = tokens.map((tok) => {
      const p = parsePinyinInput(tok);
      return {
        base: p.base,
        tone: (p.tone && p.tone <= 4 ? p.tone : 1) as 1 | 2 | 3 | 4,
        marked: p.marked,
      };
    });
    return diagnoseWordListenAnswer(rawInput, syllables);
  }
  const fromBank = LISTEN_BANK.find((item) => item.canonical === m.key);
  if (fromBank) {
    return diagnoseListenAnswer(rawInput, fromBank);
  }
  const parsed = parsePinyinInput(m.key);
  return diagnoseListenAnswer(rawInput, {
    base: parsed.base,
    tone: (parsed.tone && parsed.tone <= 4 ? parsed.tone : 1) as 1 | 2 | 3 | 4,
    marked: m.expected,
  });
}

export function PinyinMistakesPage() {
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  useTitle(isEn ? 'Mistake Review' : '错题复习');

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
    const diag = diagnoseMistake(input, activeMistake);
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
      <Card variant="outlined" sx={{ width: '100%' }}>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          <Stack spacing={2} sx={{ alignItems: 'center' }}>
            <CheckCircleOutlinedIcon sx={{ fontSize: 48, color: 'success.main' }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {isEn ? 'Your Mistake Notebook Is Clear' : '错题本已清空'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 400, lineHeight: 1.7 }}>
              {isEn
                ? 'Mistakes from lessons or Listen & Write are automatically collected here by category. Answer right twice in a row to clear.'
                : '在课程或「听音写拼音」中写错的音节会自动按类型收录到这里，连续答对 2 次即可自动消灭。'}
            </Typography>
            <Button component={Link} to={path('/pinyin/listen')} variant="contained">
              {isEn ? 'Go to Listen & Write' : '去练听音写拼音'}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    );
  }

  return (
    <Stack spacing={2.5}>
      <Card variant="outlined" className="reveal-up">
        <CardContent sx={{ p: 2.5 }}>
          <Stack spacing={2}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
            >
              <div>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {isEn ? `Weak-Area Breakdown (${mistakes.length})` : `薄弱项诊断（共 ${mistakes.length} 题）`}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {isEn
                    ? 'Answer any item right twice in a row to graduate it out.'
                    : '同一音节连续答对 2 次将自动移出错题本。'}
                </Typography>
              </div>
              <Button
                variant={reviewing ? 'outlined' : 'contained'}
                startIcon={<PlayArrowRoundedIcon />}
                onClick={() => (reviewing ? setReviewing(false) : startReview())}
              >
                {reviewing
                  ? isEn
                    ? 'Back to List'
                    : '返回列表'
                  : isEn
                    ? 'Start Review'
                    : '开始消灭错题'}
              </Button>
            </Stack>

            {categoryCounts.length > 0 ? (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {categoryCounts.map(([cat, count]) => {
                  const label = CATEGORY_LABELS[cat] ?? { zh: cat, en: cat };
                  return (
                    <Chip
                      key={cat}
                      size="small"
                      variant="outlined"
                      label={`${isEn ? label.en : label.zh} · ${count}`}
                    />
                  );
                })}
              </Box>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      {reviewing && activeMistake ? (
        <Card variant="outlined" sx={{ width: '100%' }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
            <Stack component="form" spacing={2.5} onSubmit={handleReviewSubmit}>
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                  {isEn ? 'Targeted Review' : '专项错题重练'}
                </Typography>
                <Chip
                  size="small"
                  color="success"
                  variant="outlined"
                  label={isEn ? `Streak ${activeMistake.correctStreak}/2` : `消灭进度 ${activeMistake.correctStreak}/2`}
                />
              </Stack>

              <Box
                sx={{
                  p: 3,
                  borderRadius: 2.5,
                  bgcolor: 'action.hover',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 1.5,
                }}
              >
                <Button
                  variant="contained"
                  startIcon={<VolumeUpOutlinedIcon />}
                  onClick={() => speakMandarin(activeMistake.hanzi || activeMistake.expected, false)}
                >
                  {isEn ? 'Play Audio' : '播放读音'}
                </Button>
                <Typography variant="caption" color="text.secondary">
                  {isEn
                    ? `Previous wrong input: ${activeMistake.lastInput || '—'}`
                    : `上次写错为：${activeMistake.lastInput || '—'}`}
                </Typography>
              </Box>

              <Stack spacing={1.25}>
                <TextField
                  fullWidth
                  autoFocus
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={isEn ? 'Type pinyin + tone (e.g. lv4)' : '输入正确拼音 + 声调（如 lv4）'}
                  slotProps={{
                    htmlInput: {
                      readOnly: Boolean(feedback),
                      style: { fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1.1rem' },
                    },
                  }}
                />
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                  {([1, 2, 3, 4] as const).map((t) => (
                    <Chip
                      key={t}
                      clickable
                      disabled={Boolean(feedback)}
                      variant="outlined"
                      label={`${t} · ${TONES[t - 1].mark}`}
                      onClick={() => setInput((prev) => `${prev.replace(/[1-5]$/, '')}${t}`)}
                    />
                  ))}
                  <Chip
                    clickable
                    disabled={Boolean(feedback)}
                    variant="outlined"
                    label="ü (v)"
                    onClick={() => setInput((prev) => `${prev}v`)}
                  />
                </Box>
              </Stack>

              {feedback ? (
                <Alert
                  severity={feedback.correct ? 'success' : 'error'}
                  action={
                    <Button
                      type="submit"
                      color="inherit"
                      size="small"
                      variant="outlined"
                      endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
                    >
                      {isEn ? 'Next' : '下一题'}
                    </Button>
                  }
                >
                  {feedback.message}
                </Alert>
              ) : (
                <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
                  <Button type="submit" variant="contained" disabled={!input.trim()}>
                    {isEn ? 'Check' : '提交检查'}
                  </Button>
                </Stack>
              )}
            </Stack>
          </CardContent>
        </Card>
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
              <Card key={m.key} variant="outlined">
                <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                  <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
                    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                      <IconButton
                        size="small"
                        aria-label={isEn ? 'Play audio' : '播放发音'}
                        onClick={() => speakMandarin(m.hanzi || m.expected, false)}
                      >
                        <VolumeUpOutlinedIcon fontSize="small" />
                      </IconButton>
                      <div>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                          {m.hanzi ? `${m.hanzi} · ` : ''}
                          <Box component="span" sx={{ color: 'primary.main' }}>
                            {m.expected}
                          </Box>
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {isEn ? cat.en : cat.zh} · {isEn ? `Missed ${m.wrongCount}x` : `错 ${m.wrongCount} 次`} ·{' '}
                          {isEn ? `Streak ${m.correctStreak}/2` : `连对 ${m.correctStreak}/2`}
                        </Typography>
                      </div>
                    </Stack>

                    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                      <Button size="small" variant="outlined" onClick={() => startReview(m)}>
                        {isEn ? 'Drill' : '重练'}
                      </Button>
                      <IconButton
                        size="small"
                        color="error"
                        aria-label={isEn ? 'Remove mistake' : '移出错题本'}
                        onClick={() => removeMistake(m.key)}
                      >
                        <DeleteOutlineOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      )}
    </Stack>
  );
}
