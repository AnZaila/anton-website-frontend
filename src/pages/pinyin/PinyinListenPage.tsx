import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import SlowMotionVideoOutlinedIcon from '@mui/icons-material/SlowMotionVideoOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { useI18n } from '../../i18n';
import { usePinyinStore } from '../../store/pinyin';
import { useTitle } from '../../utils/format';
import { playFeedbackChime, preloadMandarin, speakMandarin } from '../../utils/pinyin/audio';
import {
  LISTEN_BANK,
  TONES,
  WORD_LISTEN_BANK,
  type ListenItem,
  type WordListenItem,
} from '../../utils/pinyin/data';
import {
  diagnoseListenAnswer,
  diagnoseWordListenAnswer,
  previewMultiPinyin,
} from '../../utils/pinyin/rules';

type FilterTag = 'all' | 'word' | 'tone' | 'retroflex' | 'nasal' | 'nl' | 'u_dots';

const FILTERS: { id: FilterTag; zh: string; en: string }[] = [
  { id: 'all', zh: '综合单字', en: 'Single Mix' },
  { id: 'word', zh: '双音节词（进阶）', en: '2-Char Words' },
  { id: 'tone', zh: '四声辨音', en: 'Tones' },
  { id: 'retroflex', zh: '平翘舌 z/zh', en: 'Retroflex' },
  { id: 'nasal', zh: '前后鼻音 -n/-ng', en: 'Nasals' },
  { id: 'nl', zh: '鼻边音 n/l', en: 'n / l' },
  { id: 'u_dots', zh: 'ü 与去点规则', en: 'ü Rules' },
];

type ActivePrompt =
  | { kind: 'single'; data: ListenItem }
  | { kind: 'word'; data: WordListenItem };

function pickNextPrompt(filter: FilterTag, excludeId?: string): ActivePrompt {
  if (filter === 'word') {
    const candidates = WORD_LISTEN_BANK.filter((w) => w.id !== excludeId);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? WORD_LISTEN_BANK[0];
    return { kind: 'word', data: chosen };
  }
  const pool =
    filter === 'all' ? LISTEN_BANK : LISTEN_BANK.filter((item) => item.tags.includes(filter));
  const candidates = pool.length > 1 ? pool.filter((item) => item.id !== excludeId) : pool;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? LISTEN_BANK[0];
  return { kind: 'single', data: chosen };
}

export function PinyinListenPage() {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  useTitle(isEn ? 'Listen & Write' : '听音写拼音');

  const recordListenResult = usePinyinStore((s) => s.recordListenResult);
  const listenTotal = usePinyinStore((s) => s.listenTotal);
  const listenCorrect = usePinyinStore((s) => s.listenCorrect);

  const [filter, setFilter] = useState<FilterTag>('all');
  const [prompt, setPrompt] = useState<ActivePrompt>(() => pickNextPrompt('all'));
  const [input, setInput] = useState('');
  const [showHanziHint, setShowHanziHint] = useState(false);
  const [result, setResult] = useState<{ correct: boolean; message: string } | null>(null);
  const [combo, setCombo] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadNext = useCallback((nextFilter: FilterTag, prevId?: string) => {
    const next = pickNextPrompt(nextFilter, prevId);
    setPrompt(next);
    setInput('');
    setResult(null);
    setShowHanziHint(false);
    window.setTimeout(() => {
      speakMandarin(next.data.hanzi, false);
      inputRef.current?.focus();
    }, 120);
  }, []);

  useEffect(() => {
    loadNext(filter);
    // Warm up a handful of clips in this category
    const sampleTexts =
      filter === 'word'
        ? WORD_LISTEN_BANK.slice(0, 5).map((w) => w.hanzi)
        : (filter === 'all'
            ? LISTEN_BANK
            : LISTEN_BANK.filter((i) => i.tags.includes(filter))
          )
            .slice(0, 5)
            .map((i) => i.hanzi);
    preloadMandarin(sampleTexts);
  }, [filter, loadNext]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (result) {
      loadNext(filter, prompt.data.id);
      return;
    }
    if (!input.trim()) return;

    const diag =
      prompt.kind === 'word'
        ? diagnoseWordListenAnswer(input, prompt.data.syllables)
        : diagnoseListenAnswer(input, prompt.data);

    recordListenResult({
      key: prompt.data.canonical,
      expected: prompt.data.marked,
      hanzi: prompt.data.hanzi,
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

  const previewText = useMemo(() => previewMultiPinyin(input), [input]);
  const accuracy = listenTotal > 0 ? Math.round((listenCorrect / listenTotal) * 100) : 0;
  const isWordMode = prompt.kind === 'word';

  return (
    <Stack spacing={2.5} sx={{ width: '100%' }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
      >
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
          {FILTERS.map((f) => (
            <Chip
              key={f.id}
              clickable
              variant={filter === f.id ? 'filled' : 'outlined'}
              color={filter === f.id ? 'primary' : 'default'}
              label={isEn ? f.en : f.zh}
              onClick={() => setFilter(f.id)}
            />
          ))}
        </Box>
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
          <Chip size="small" variant="outlined" label={isEn ? `Streak ${combo}` : `连对 ${combo}`} sx={{ fontFamily: 'var(--font-mono)' }} />
          <Chip size="small" variant="outlined" label={isEn ? `Acc ${accuracy}%` : `正确率 ${accuracy}%`} sx={{ fontFamily: 'var(--font-mono)' }} />
        </Stack>
      </Stack>

      <Card variant="outlined" className="reveal-up">
        <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
          <Stack component="form" spacing={2.5} onSubmit={handleSubmit}>
            <Box
              sx={{
                p: 3,
                borderRadius: 2.5,
                bgcolor: 'action.hover',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
                textAlign: 'center',
              }}
            >
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, justifyContent: 'center' }}>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<VolumeUpOutlinedIcon />}
                  onClick={() => speakMandarin(prompt.data.hanzi, false)}
                >
                  {isEn ? 'Play Audio' : '播放读音'}
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<SlowMotionVideoOutlinedIcon />}
                  onClick={() => speakMandarin(prompt.data.hanzi, true)}
                >
                  {isEn ? 'Slow Voice' : '慢速跟读'}
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<VisibilityOutlinedIcon />}
                  onClick={() => setShowHanziHint((v) => !v)}
                >
                  {showHanziHint
                    ? `${prompt.data.hanzi} (${prompt.data.gloss})`
                    : isEn
                      ? 'Hint'
                      : '看汉字提示'}
                </Button>
              </Box>

              {result ? (
                <Typography variant="h4" sx={{ fontWeight: 800 }}>
                  {prompt.data.hanzi} ·{' '}
                  <Box component="span" sx={{ color: 'primary.main' }}>
                    {prompt.data.marked}
                  </Box>
                </Typography>
              ) : (
                <Typography variant="caption" color="text.secondary">
                  {isWordMode
                    ? isEn
                      ? '2-character word: separate syllables with space or tone numbers (e.g. lv3 you2 or lv3you2).'
                      : '双音节词：用空格或声调数字隔开两个字（如 lv3 you2 或 lv3you2，ü 用 v 代替），按 Enter 提交。'
                    : isEn
                      ? 'Type letters + tone number 1–4 (use v for ü, e.g. lv4), then press Enter.'
                      : '输入字母 + 声调数字（ü 用 v 代替，如 lv4），按 Enter 提交检查。'}
                </Typography>
              )}
            </Box>

            <Stack spacing={1.25}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <TextField
                  inputRef={inputRef}
                  fullWidth
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    isWordMode
                      ? isEn
                        ? 'e.g. lv3 you2 / bei3 jing1'
                        : '例如 lv3 you2 或 bei3 jing1'
                      : isEn
                        ? 'e.g. zhao3 / jing1 / lv4'
                        : '例如 zhao3 / jing1 / lv4'
                  }
                  slotProps={{
                    htmlInput: {
                      readOnly: Boolean(result),
                      autoComplete: 'off',
                      autoCorrect: 'off',
                      spellCheck: false,
                      style: { fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1.15rem' },
                    },
                  }}
                />
                <Chip
                  color="primary"
                  variant="outlined"
                  label={previewText || '—'}
                  sx={{ minWidth: isWordMode ? 120 : 84, height: 44, fontSize: '1.15rem', fontWeight: 700 }}
                />
              </Stack>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                {([1, 2, 3, 4] as const).map((t) => (
                  <Chip
                    key={t}
                    clickable
                    disabled={Boolean(result)}
                    variant="outlined"
                    label={`${t} · ${TONES[t - 1].mark}`}
                    onClick={() => {
                      setInput((prev) => `${prev}${t}${isWordMode ? ' ' : ''}`);
                      inputRef.current?.focus();
                    }}
                  />
                ))}
                <Chip
                  clickable
                  disabled={Boolean(result)}
                  variant="outlined"
                  label="ü (v)"
                  onClick={() => {
                    setInput((prev) => `${prev}v`);
                    inputRef.current?.focus();
                  }}
                />
              </Box>
            </Stack>

            {result ? (
              <Alert
                severity={result.correct ? 'success' : 'error'}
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
                {result.message}
              </Alert>
            ) : (
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Button variant="text" color="inherit" onClick={() => loadNext(filter, prompt.data.id)}>
                  {isEn ? 'Skip' : '换一题'}
                </Button>
                <Button type="submit" variant="contained" disabled={!input.trim()}>
                  {isEn ? 'Submit' : '提交检查'}
                </Button>
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
