import { useCallback, useEffect, useMemo, useState } from 'react';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import KeyboardOutlinedIcon from '@mui/icons-material/KeyboardOutlined';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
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
  useTitle(isEn ? 'Pinyin Typing Dojo' : '拼音打字工坊');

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
        if (candidates.length > 0) {
          commitCandidate(candidates[0]);
        }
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

  // Determine the next expected key to highlight on the virtual keyboard
  const nextKey = useMemo(() => {
    if (finished) return '';
    if (bufferMatchesExact) return ' ';
    if (target.pinyin.startsWith(buffer)) {
      return target.pinyin[buffer.length] ?? '';
    }
    return 'Backspace';
  }, [finished, bufferMatchesExact, target.pinyin, buffer]);

  const fingerHint = nextKey && FINGER_HINTS[nextKey] ? FINGER_HINTS[nextKey] : null;
  const liveAcc = totalKeys > 0 ? Math.max(0, Math.round(((totalKeys - errorKeys) / totalKeys) * 100)) : 100;
  const progress = (index + (finished ? 1 : 0)) / items.length;

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 860, mx: 'auto' }}>
      <div className="pinyin-card">
        <Stack spacing={2}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <KeyboardOutlinedIcon sx={{ color: 'var(--py-coral)', fontSize: 28 }} />
              <div>
                <Typography component="h1" sx={{ fontWeight: 800, fontSize: '1.32rem', color: 'var(--py-ink)' }}>
                  {isEn ? 'Pinyin Typing Dojo' : '模拟输入法 · 拼音打字工坊'}
                </Typography>
                <Typography sx={{ fontSize: '0.85rem', color: 'var(--py-ink-muted)' }}>
                  {isEn
                    ? 'Switch to English keyboard and type directly—built-in IME candidate bar lets you press Space or 1–5 to commit.'
                    : '直接用英文键盘敲字母，内置中文候选词栏（空格 / 数字 1–5 上屏），彻底告别系统输入法冲突。'}
                </Typography>
              </div>
            </Stack>

            <Stack direction="row" spacing={1}>
              <span className="pinyin-stat-pill">
                {isEn ? `Best ${bestWpm} cpm` : `最高 ${bestWpm} 字/分`}
              </span>
              <span className="pinyin-stat-pill">
                {isEn ? `Best ${bestAcc}%` : `最佳准度 ${bestAcc}%`}
              </span>
            </Stack>
          </Stack>

          <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
            <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap' }}>
              {MODE_TABS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`pinyin-tone-chip${mode === m.id ? ' active' : ''}`}
                  style={{ padding: '7px 14px', fontSize: '0.86rem' }}
                  onClick={() => resetSession(m.id)}
                >
                  {isEn ? m.en : m.zh}
                </button>
              ))}
            </Stack>

            <button
              type="button"
              className="pinyin-btn pinyin-btn-outline"
              style={{ padding: '6px 14px', fontSize: '0.84rem' }}
              onClick={() => resetSession(mode)}
            >
              <ReplayRoundedIcon fontSize="small" />
              <span>{isEn ? 'Restart' : '重新开始'}</span>
            </button>
          </Stack>
        </Stack>
      </div>

      {finished && lastResult ? (
        <div className="pinyin-card" style={{ textAlign: 'center', padding: 32 }}>
          <Stack spacing={2.5} sx={{ alignItems: 'center' }}>
            <CheckCircleRoundedIcon sx={{ fontSize: 54, color: 'var(--py-jade)' }} />
            <Typography component="h2" sx={{ fontWeight: 800, fontSize: '1.5rem', color: 'var(--py-ink)' }}>
              {isEn ? 'Typing Session Complete!' : '本轮打字训练完成！'}
            </Typography>
            <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', justifyContent: 'center' }}>
              <div className="pinyin-card-soft" style={{ minWidth: 130 }}>
                <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--py-coral)' }}>
                  {lastResult.wpm}
                </Typography>
                <Typography sx={{ fontSize: '0.8rem', color: 'var(--py-ink-muted)' }}>
                  {isEn ? 'Chars / min' : '汉字 / 分钟'}
                </Typography>
              </div>
              <div className="pinyin-card-soft" style={{ minWidth: 130 }}>
                <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--py-jade)' }}>
                  {lastResult.acc}%
                </Typography>
                <Typography sx={{ fontSize: '0.8rem', color: 'var(--py-ink-muted)' }}>
                  {isEn ? 'Key Accuracy' : '按键准确率'}
                </Typography>
              </div>
            </Stack>
            <Stack direction="row" spacing={1.25}>
              <button type="button" className="pinyin-btn pinyin-btn-primary" onClick={() => resetSession(mode)}>
                <ReplayRoundedIcon fontSize="small" />
                <span>{isEn ? 'Practice Again' : '再来一轮'}</span>
              </button>
              {mode !== 'sentences' ? (
                <button
                  type="button"
                  className="pinyin-btn pinyin-btn-jade"
                  onClick={() => resetSession(mode === 'keys' ? 'words' : 'sentences')}
                >
                  {isEn ? 'Next Difficulty' : '挑战下一难度'} →
                </button>
              ) : null}
            </Stack>
          </Stack>
        </div>
      ) : (
        <div className="pinyin-card">
          <Stack spacing={2.5}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Box sx={{ flex: 1 }}>
                <div className="pinyin-progress-track">
                  <div className="pinyin-progress-fill" style={{ transform: `scaleX(${Math.max(0.04, progress)})` }} />
                </div>
              </Box>
              <Typography sx={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--py-ink-muted)' }}>
                {index + 1} / {items.length} · {isEn ? `Acc ${liveAcc}%` : `准度 ${liveAcc}%`}
              </Typography>
            </Stack>

            <Box
              sx={{
                p: { xs: 2, sm: 3 },
                borderRadius: 4,
                bgcolor: 'var(--py-surface-soft)',
                border: shakeError ? '2px solid var(--py-danger)' : '1px solid var(--py-border)',
                textAlign: 'center',
              }}
            >
              <Stack spacing={1} sx={{ alignItems: 'center' }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography
                    sx={{
                      fontSize: { xs: '2rem', sm: '2.6rem' },
                      fontWeight: 800,
                      letterSpacing: '0.04em',
                      color: 'var(--py-ink)',
                    }}
                  >
                    {target.hanzi}
                  </Typography>
                  <button
                    type="button"
                    className="pinyin-btn pinyin-btn-outline"
                    style={{ padding: '6px 10px' }}
                    aria-label={isEn ? 'Play pronunciation' : '听读音'}
                    onClick={() => speakMandarin(target.hanzi, false)}
                  >
                    <VolumeUpOutlinedIcon fontSize="small" />
                  </button>
                </Stack>

                <Typography sx={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--py-ink-muted)' }}>
                  {target.displayPinyin} · {isEn ? target.glossEn : target.glossZh}
                </Typography>

                {/* Live character-by-character keystroke feedback */}
                <Box
                  sx={{
                    display: 'inline-flex',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    gap: 0.4,
                    mt: 1,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '1.35rem',
                    fontWeight: 800,
                  }}
                >
                  {target.pinyin.split('').map((ch, idx) => {
                    const typed = buffer[idx];
                    const isCurrent = idx === buffer.length;
                    let color = 'var(--py-ink-muted)';
                    let bg = 'transparent';
                    if (typed !== undefined) {
                      color = typed === ch ? 'var(--py-jade)' : 'var(--py-danger)';
                    } else if (isCurrent) {
                      color = 'var(--py-coral)';
                      bg = 'var(--py-coral-soft)';
                    }
                    return (
                      <Box
                        key={`${idx}-${ch}`}
                        component="span"
                        sx={{
                          px: 0.65,
                          py: 0.2,
                          borderRadius: 1.5,
                          color,
                          bgcolor: bg,
                          borderBottom: isCurrent ? '2px solid var(--py-coral)' : '2px solid transparent',
                        }}
                      >
                        {ch}
                      </Box>
                    );
                  })}
                </Box>

                {(target.tipZh || target.tipEn) ? (
                  <Typography
                    sx={{
                      mt: 0.5,
                      px: 1.5,
                      py: 0.4,
                      borderRadius: 999,
                      bgcolor: 'var(--py-amber-soft)',
                      color: 'var(--py-amber)',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                    }}
                  >
                    {isEn ? target.tipEn : target.tipZh}
                  </Typography>
                ) : null}
              </Stack>
            </Box>

            {/* Simulated IME Candidate Bar */}
            <div className="pinyin-ime-bar">
              <Typography
                sx={{
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 800,
                  fontSize: '1rem',
                  color: 'var(--py-coral)',
                  minWidth: 70,
                }}
              >
                {buffer || (isEn ? 'Type...' : '请敲拼音...')}
              </Typography>
              <Box sx={{ width: '1px', height: 22, bgcolor: 'var(--py-border-strong)' }} />
              {candidates.length > 0 ? (
                candidates.map((cand, idx) => (
                  <button
                    key={`${cand}-${idx}`}
                    type="button"
                    className={`pinyin-ime-cand${idx === 0 ? ' first' : ''}`}
                    onClick={() => commitCandidate(cand)}
                  >
                    <span style={{ fontSize: '0.76rem', opacity: 0.7 }}>{idx + 1}.</span>
                    <span>{cand}</span>
                  </button>
                ))
              ) : (
                <Typography sx={{ fontSize: '0.85rem', color: 'var(--py-ink-muted)' }}>
                  {buffer
                    ? isEn
                      ? 'Check spelling or press Backspace'
                      : '拼写有误，按退格键修改'
                    : isEn
                      ? 'Candidates appear here as you type; press Space to commit #1'
                      : '输入后此处显示候选汉字，按空格键即可快速上屏第 1 项'}
                </Typography>
              )}
            </div>

            {/* Virtual Keyboard with next-key & finger guidance */}
            <Stack spacing={1.25}>
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--py-ink-muted)' }}>
                  {nextKey === 'Backspace'
                    ? isEn
                      ? 'Hint: Press Backspace to fix typo'
                      : '提示：拼写有误，请按 Backspace 退格修改'
                    : fingerHint
                      ? isEn
                        ? `Next key: [${nextKey === ' ' ? 'SPACE' : nextKey.toUpperCase()}] · ${fingerHint.en}`
                        : `下一个按键：[${nextKey === ' ' ? '空格上屏' : nextKey.toUpperCase()}] · ${fingerHint.zh}`
                      : ''}
                </Typography>
              </Stack>

              <div className="pinyin-kbd" role="group" aria-label={isEn ? 'Virtual Pinyin keyboard' : '拼音引导键盘'}>
                {KEYBOARD_ROWS.map((row, rIdx) => (
                  <div key={rIdx} className="pinyin-kbd-row">
                    {row.map((k) => (
                      <button
                        key={k}
                        type="button"
                        className={`pinyin-key${k === 'v' ? ' v-special' : ''}${
                          nextKey === k ? ' next-target' : ''
                        }`}
                        onClick={() => handleVirtualKey(k)}
                      >
                        {k}
                      </button>
                    ))}
                    {rIdx === 2 ? (
                      <button
                        type="button"
                        className={`pinyin-key${nextKey === 'Backspace' ? ' next-target' : ''}`}
                        style={{ minWidth: 56, fontSize: '0.78rem' }}
                        onClick={() => handleVirtualKey('Backspace')}
                      >
                        ⌫
                      </button>
                    ) : null}
                  </div>
                ))}
                <div className="pinyin-kbd-row">
                  <button
                    type="button"
                    className={`pinyin-key pinyin-key-space${nextKey === ' ' ? ' next-target' : ''}`}
                    onClick={() => handleVirtualKey(' ')}
                  >
                    {isEn ? 'Space · Commit #1' : '空格键 · 选第 1 项上屏'}
                  </button>
                </div>
              </div>
            </Stack>
          </Stack>
        </div>
      )}
    </Stack>
  );
}
