import { useCallback, useEffect, useMemo, useState } from 'react';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import confetti from 'canvas-confetti';

import { useI18n } from '../../i18n';
import { usePinyinStore } from '../../store/pinyin';
import { useTitle } from '../../utils/format';
import { playFeedbackChime, speakMandarin } from '../../utils/pinyin/audio';
import {
  FINGER_HINTS,
  KEYBOARD_ROWS,
  lookupCandidates,
  TYPING_SETS,
  type TypingMode,
} from '../../utils/pinyin/typingDict';

const MODE_TABS: { id: TypingMode; zh: string; en: string }[] = [
  { id: 'keys', zh: '键位与 ü→v 专项', en: 'Keys & ü→v' },
  { id: 'words', zh: '高频职场生活词', en: 'Daily Words' },
  { id: 'sentences', zh: '实用短句实战', en: 'Sentences' },
];

export function PinyinTypingPage() {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  useTitle(isEn ? 'Pinyin Typing' : '拼音打字');

  const recordTypingSession = usePinyinStore((s) => s.recordTypingSession);
  const bestWpm = usePinyinStore((s) => s.typingBestWpm);
  const bestAcc = usePinyinStore((s) => s.typingBestAcc);

  const [mode, setMode] = useState<TypingMode>('words');
  const [index, setIndex] = useState(0);
  const [buffer, setBuffer] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [totalKeys, setTotalKeys] = useState(0);
  const [errorKeys, setErrorKeys] = useState(0);
  const [committedChars, setCommittedChars] = useState(0);
  const [finished, setFinished] = useState(false);
  const [lastResult, setLastResult] = useState<{ wpm: number; acc: number } | null>(null);
  const [shakeError, setShakeError] = useState(false);

  const items = TYPING_SETS[mode];
  const target = items[index] ?? items[0];
  const candidates = useMemo(() => lookupCandidates(buffer, target), [buffer, target]);
  const bufferMatchesExact = buffer === target.pinyin;

  const resetSession = useCallback((nextMode: TypingMode) => {
    setMode(nextMode);
    setIndex(0);
    setBuffer('');
    setStartedAt(null);
    setTotalKeys(0);
    setErrorKeys(0);
    setCommittedChars(0);
    setFinished(false);
    setLastResult(null);
    setShakeError(false);
  }, []);

  const commitCandidate = useCallback(
    (chosen: string) => {
      if (finished) return;
      if (chosen !== target.hanzi) {
        setErrorKeys((e) => e + 1);
        setShakeError(true);
        playFeedbackChime('wrong');
        window.setTimeout(() => setShakeError(false), 260);
        return;
      }

      playFeedbackChime('ok');
      const nextCommitted = committedChars + target.hanzi.length;
      setCommittedChars(nextCommitted);
      setBuffer('');

      if (index + 1 >= items.length) {
        const elapsedMin = Math.max(0.05, (Date.now() - (startedAt ?? Date.now())) / 60_000);
        const wpm = Math.round(nextCommitted / elapsedMin);
        const acc = totalKeys > 0 ? Math.max(0, Math.round(((totalKeys - errorKeys) / totalKeys) * 100)) : 100;
        setLastResult({ wpm, acc });
        setFinished(true);
        recordTypingSession(wpm, acc, mode === 'sentences' ? 40 : 25);
        playFeedbackChime('complete');
        try {
          void confetti({ particleCount: 65, spread: 64, origin: { y: 0.65 } });
        } catch {
          // ignore
        }
      } else {
        setIndex((i) => i + 1);
      }
    },
    [finished, target, committedChars, index, items.length, startedAt, totalKeys, errorKeys, recordTypingSession, mode],
  );

  const handleVirtualKey = useCallback(
    (key: string) => {
      if (finished) return;
      if (key === 'Backspace') {
        setBuffer((b) => b.slice(0, -1));
        return;
      }
      if (key === ' ') {
        if (candidates.length > 0) commitCandidate(candidates[0]);
        return;
      }
      if (/^[1-5]$/.test(key)) {
        const picked = candidates[Number(key) - 1];
        if (picked) commitCandidate(picked);
        return;
      }
      if (/^[a-z]$/.test(key)) {
        if (!startedAt) setStartedAt(Date.now());
        setTotalKeys((t) => t + 1);
        const nextBuf = buffer + key;
        if (!target.pinyin.startsWith(nextBuf)) {
          setErrorKeys((e) => e + 1);
          setShakeError(true);
          window.setTimeout(() => setShakeError(false), 220);
        }
        setBuffer(nextBuf.slice(0, target.pinyin.length + 4));
      }
    },
    [finished, candidates, commitCandidate, startedAt, buffer, target.pinyin],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      const k = event.key;
      if (k === 'Backspace' || k === ' ' || /^[a-zA-Z1-5]$/.test(k)) {
        event.preventDefault();
        handleVirtualKey(k.length === 1 ? k.toLowerCase() : k);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleVirtualKey]);

  const nextKey = useMemo(() => {
    if (finished) return '';
    if (bufferMatchesExact) return ' ';
    if (target.pinyin.startsWith(buffer)) return target.pinyin[buffer.length] ?? '';
    return 'Backspace';
  }, [finished, bufferMatchesExact, target.pinyin, buffer]);

  const fingerHint = nextKey && FINGER_HINTS[nextKey] ? FINGER_HINTS[nextKey] : null;
  const liveAcc = totalKeys > 0 ? Math.max(0, Math.round(((totalKeys - errorKeys) / totalKeys) * 100)) : 100;
  const percent = Math.round(((index + (finished ? 1 : 0)) / items.length) * 100);

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 840, mx: 'auto', width: '100%' }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
      >
        <Tabs
          value={mode}
          variant="scrollable"
          scrollButtons="auto"
          onChange={(_e, next: TypingMode) => resetSession(next)}
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          {MODE_TABS.map((m) => (
            <Tab key={m.id} value={m.id} label={isEn ? m.en : m.zh} />
          ))}
        </Tabs>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
          <Chip size="small" variant="outlined" label={isEn ? `Best ${bestWpm} cpm` : `最高 ${bestWpm} 字/分`} sx={{ fontFamily: 'var(--font-mono)' }} />
          <Chip size="small" variant="outlined" label={isEn ? `Acc ${bestAcc}%` : `最佳 ${bestAcc}%`} sx={{ fontFamily: 'var(--font-mono)' }} />
          <Button size="small" variant="outlined" startIcon={<ReplayRoundedIcon fontSize="small" />} onClick={() => resetSession(mode)}>
            {isEn ? 'Reset' : '重开'}
          </Button>
        </Stack>
      </Stack>

      {finished && lastResult ? (
        <Card variant="outlined">
          <CardContent sx={{ p: 4, textAlign: 'center' }}>
            <Stack spacing={2.5} sx={{ alignItems: 'center' }}>
              <CheckCircleRoundedIcon sx={{ fontSize: 52, color: 'success.main' }} />
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {isEn ? 'Typing Session Complete' : '本轮打字训练完成'}
              </Typography>
              <Stack direction="row" spacing={1.5}>
                <Chip color="primary" variant="outlined" label={`${lastResult.wpm} ${isEn ? 'chars/min' : '字/分'}`} sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }} />
                <Chip color="success" variant="outlined" label={`${isEn ? 'Accuracy' : '准确率'} ${lastResult.acc}%`} sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }} />
              </Stack>
              <Stack direction="row" spacing={1.25}>
                <Button variant="contained" startIcon={<ReplayRoundedIcon />} onClick={() => resetSession(mode)}>
                  {isEn ? 'Practice Again' : '再来一轮'}
                </Button>
                {mode !== 'sentences' ? (
                  <Button variant="outlined" onClick={() => resetSession(mode === 'keys' ? 'words' : 'sentences')}>
                    {isEn ? 'Next Difficulty' : '下一难度'} →
                  </Button>
                ) : null}
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      ) : (
        <Card variant="outlined" className="reveal-up">
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack spacing={2.5}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <Box sx={{ flex: 1 }}>
                  <LinearProgress variant="determinate" value={percent} sx={{ height: 6, borderRadius: 999 }} />
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                  {index + 1}/{items.length} · {isEn ? `Acc ${liveAcc}%` : `准度 ${liveAcc}%`}
                </Typography>
              </Stack>

              <Box
                sx={(theme) => ({
                  p: { xs: 2, sm: 3 },
                  borderRadius: 2.5,
                  bgcolor: 'action.hover',
                  border: '1px solid',
                  borderColor: shakeError ? 'error.main' : 'divider',
                  textAlign: 'center',
                  transition: 'border-color 180ms ease',
                  ...theme.applyStyles('dark', {
                    bgcolor: 'rgba(255, 255, 255, 0.03)',
                  }),
                })}
              >
                <Stack spacing={1} sx={{ alignItems: 'center' }}>
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                    <Typography variant="h3" sx={{ fontSize: { xs: '2rem', sm: '2.5rem' }, fontWeight: 800, letterSpacing: '0.04em' }}>
                      {target.hanzi}
                    </Typography>
                    <IconButton
                      size="small"
                      aria-label={isEn ? 'Play pronunciation' : '听读音'}
                      onClick={() => speakMandarin(target.hanzi, false)}
                    >
                      <VolumeUpOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Stack>

                  <Typography variant="body2" color="text.secondary">
                    {target.displayPinyin} · {isEn ? target.glossEn : target.glossZh}
                  </Typography>

                  <Box
                    sx={{
                      display: 'inline-flex',
                      flexWrap: 'wrap',
                      justifyContent: 'center',
                      gap: 0.4,
                      pt: 0.5,
                      fontFamily: 'var(--font-mono)',
                      fontSize: '1.35rem',
                      fontWeight: 700,
                    }}
                  >
                    {target.pinyin.split('').map((ch, idx) => {
                      const typed = buffer[idx];
                      const isCurrent = idx === buffer.length;
                      return (
                        <Box
                          key={`${idx}-${ch}`}
                          component="span"
                          sx={(theme) => ({
                            px: 0.65,
                            py: 0.15,
                            borderRadius: 1,
                            color:
                              typed !== undefined
                                ? typed === ch
                                  ? 'success.main'
                                  : 'error.main'
                                : isCurrent
                                  ? 'primary.main'
                                  : 'text.disabled',
                            bgcolor: isCurrent
                              ? alpha(theme.palette.primary.main, 0.12)
                              : 'transparent',
                            borderBottom: '2px solid',
                            borderColor: isCurrent ? 'primary.main' : 'transparent',
                          })}
                        >
                          {ch}
                        </Box>
                      );
                    })}
                  </Box>

                  {(target.tipZh || target.tipEn) ? (
                    <Chip size="small" color="warning" variant="outlined" label={isEn ? target.tipEn : target.tipZh} />
                  ) : null}
                </Stack>
              </Box>

              {/* Simulated IME candidate bar */}
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 1,
                  px: 1.75,
                  py: 1.25,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: 'background.paper',
                  minHeight: 48,
                }}
              >
                <Typography
                  sx={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    color: 'primary.main',
                    minWidth: 68,
                  }}
                >
                  {buffer || (isEn ? 'Type...' : '敲拼音...')}
                </Typography>
                <Divider orientation="vertical" flexItem />
                {candidates.length > 0 ? (
                  candidates.map((cand, idx) => (
                    <Chip
                      key={`${cand}-${idx}`}
                      clickable
                      size="small"
                      variant={idx === 0 ? 'filled' : 'outlined'}
                      color={idx === 0 ? 'primary' : 'default'}
                      label={`${idx + 1}. ${cand}`}
                      onClick={() => commitCandidate(cand)}
                      sx={{ fontSize: '0.9rem', fontWeight: 600 }}
                    />
                  ))
                ) : (
                  <Typography variant="caption" color="text.secondary">
                    {buffer
                      ? isEn
                        ? 'Check spelling or press Backspace'
                        : '拼写有误，按退格键修改'
                      : isEn
                        ? 'Use English keyboard directly; press Space or 1–5 to commit.'
                        : '直接用英文键盘敲字母，按空格或 1–5 上屏候选字（内置模拟输入法）。'}
                  </Typography>
                )}
              </Box>

              {/* Minimalist Virtual Keyboard */}
              <Stack spacing={1.25} sx={{ alignItems: 'center' }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)' }}>
                  {nextKey === 'Backspace'
                    ? isEn
                      ? 'Press Backspace to fix'
                      : '拼写有误，请按 Backspace 退格'
                    : fingerHint
                      ? isEn
                        ? `Next: [${nextKey === ' ' ? 'SPACE' : nextKey.toUpperCase()}] · ${fingerHint.en}`
                        : `下一个键：[${nextKey === ' ' ? '空格上屏' : nextKey.toUpperCase()}] · ${fingerHint.zh}`
                      : ''}
                </Typography>

                <Stack spacing={0.75} sx={{ width: '100%', maxWidth: 640, userSelect: 'none' }}>
                  {KEYBOARD_ROWS.map((row, rIdx) => (
                    <Stack key={rIdx} direction="row" spacing={0.65} sx={{ justifyContent: 'center' }}>
                      {row.map((k) => {
                        const isNext = nextKey === k;
                        return (
                          <Box
                            key={k}
                            component="button"
                            type="button"
                            onClick={() => handleVirtualKey(k)}
                            sx={(theme) => ({
                              position: 'relative',
                              minWidth: { xs: 28, sm: 48 },
                              height: { xs: 36, sm: 44 },
                              borderRadius: 1.75,
                              border: '1px solid',
                              borderColor: isNext ? 'primary.main' : 'divider',
                              bgcolor: isNext ? 'primary.main' : 'background.paper',
                              color: isNext ? 'primary.contrastText' : 'text.primary',
                              fontFamily: 'var(--font-mono)',
                              fontWeight: 700,
                              fontSize: { xs: '0.8rem', sm: '0.92rem' },
                              display: 'grid',
                              placeItems: 'center',
                              cursor: 'pointer',
                              transition: 'background-color 120ms ease, border-color 120ms ease, transform 80ms ease',
                              '&:hover': {
                                borderColor: 'primary.main',
                                bgcolor: isNext ? 'primary.dark' : theme.palette.action.hover,
                              },
                              '&:active': { transform: 'scale(0.95)' },
                            })}
                          >
                            {k}
                            {k === 'v' ? (
                              <Box
                                component="span"
                                sx={{
                                  position: 'absolute',
                                  top: 1,
                                  right: 4,
                                  fontSize: '0.6rem',
                                  opacity: 0.78,
                                }}
                              >
                                ü
                              </Box>
                            ) : null}
                          </Box>
                        );
                      })}
                      {rIdx === 2 ? (
                        <Box
                          component="button"
                          type="button"
                          onClick={() => handleVirtualKey('Backspace')}
                          sx={{
                            minWidth: { xs: 44, sm: 54 },
                            height: { xs: 36, sm: 44 },
                            borderRadius: 1.75,
                            border: '1px solid',
                            borderColor: nextKey === 'Backspace' ? 'error.main' : 'divider',
                            bgcolor: nextKey === 'Backspace' ? 'error.main' : 'background.paper',
                            color: nextKey === 'Backspace' ? 'error.contrastText' : 'text.primary',
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                          }}
                        >
                          ⌫
                        </Box>
                      ) : null}
                    </Stack>
                  ))}

                  <Stack direction="row" sx={{ justifyContent: 'center' }}>
                    <Box
                      component="button"
                      type="button"
                      onClick={() => handleVirtualKey(' ')}
                      sx={{
                        minWidth: { xs: 160, sm: 240 },
                        height: { xs: 36, sm: 40 },
                        borderRadius: 1.75,
                        border: '1px solid',
                        borderColor: nextKey === ' ' ? 'primary.main' : 'divider',
                        bgcolor: nextKey === ' ' ? 'primary.main' : 'background.paper',
                        color: nextKey === ' ' ? 'primary.contrastText' : 'text.secondary',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {isEn ? 'Space · Commit #1' : '空格键 · 上屏第 1 项'}
                    </Box>
                  </Stack>
                </Stack>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      )}
    </Stack>
  );
}
