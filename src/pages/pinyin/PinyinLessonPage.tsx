import { useEffect, useState } from 'react';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import SlowMotionVideoOutlinedIcon from '@mui/icons-material/SlowMotionVideoOutlined';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import confetti from 'canvas-confetti';
import { Link, useNavigate, useParams } from 'react-router';

import { useI18n } from '../../i18n';
import { usePinyinStore } from '../../store/pinyin';
import { useTitle } from '../../utils/format';
import { playFeedbackChime, playToneContour, speakMandarin } from '../../utils/pinyin/audio';
import { getLessonById, PINYIN_LESSONS } from '../../utils/pinyin/curriculum';
import { TONES } from '../../utils/pinyin/data';
import { diagnoseListenAnswer, parsePinyinInput } from '../../utils/pinyin/rules';

export function PinyinLessonPage() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  const lesson = getLessonById(lessonId);

  const completeLesson = usePinyinStore((s) => s.completeLesson);
  const recordListenResult = usePinyinStore((s) => s.recordListenResult);

  useTitle(lesson ? (isEn ? lesson.titleEn : lesson.titleZh) : isEn ? 'Lesson' : '拼音课程');

  const [stepIndex, setStepIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [checked, setChecked] = useState<{ correct: boolean; message: string } | null>(null);
  const [quizCount, setQuizCount] = useState(0);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setStepIndex(0);
    setSelectedChoice(null);
    setTypedInput('');
    setChecked(null);
    setQuizCount(0);
    setQuizCorrect(0);
    setFinished(false);
  }, [lessonId]);

  const currentStep = lesson?.steps[stepIndex];

  useEffect(() => {
    if (!currentStep || finished) return;
    if (currentStep.kind === 'choice' || currentStep.kind === 'type') {
      const timer = window.setTimeout(() => {
        speakMandarin(currentStep.speechText, false);
      }, 250);
      return () => window.clearTimeout(timer);
    }
  }, [currentStep, finished]);

  if (!lesson) {
    return (
      <div className="pinyin-card" style={{ textAlign: 'center', padding: 40 }}>
        <Typography sx={{ fontWeight: 800, fontSize: '1.2rem', mb: 2 }}>
          {isEn ? 'Lesson not found' : '未找到该课程'}
        </Typography>
        <Link to={path('/pinyin')} className="pinyin-btn pinyin-btn-primary">
          {isEn ? 'Back to Learning Path' : '返回学习路径'}
        </Link>
      </div>
    );
  }

  const nextLesson = PINYIN_LESSONS.find((l) => l.order === lesson.order + 1);

  function goNextStep() {
    if (!lesson) return;
    if (stepIndex + 1 < lesson.steps.length) {
      setStepIndex((i) => i + 1);
      setSelectedChoice(null);
      setTypedInput('');
      setChecked(null);
      return;
    }
    const finalScore = quizCount > 0 ? Math.round((quizCorrect / quizCount) * 100) : 100;
    completeLesson(lesson.id, finalScore, lesson.xpReward, lesson.symbolIds);
    setFinished(true);
    playFeedbackChime('complete');
    try {
      void confetti({ particleCount: 70, spread: 68, origin: { y: 0.65 } });
    } catch {
      // ignore in headless envs
    }
  }

  function submitChoice(val: string) {
    if (!currentStep || currentStep.kind !== 'choice' || checked) return;
    setSelectedChoice(val);
    const ok = val === currentStep.answer;
    setQuizCount((c) => c + 1);
    if (ok) setQuizCorrect((c) => c + 1);
    playFeedbackChime(ok ? 'ok' : 'wrong');
    setChecked({
      correct: ok,
      message: isEn ? currentStep.explainEn : currentStep.explainZh,
    });
  }

  function submitTyped(event?: React.FormEvent) {
    event?.preventDefault();
    if (!currentStep || currentStep.kind !== 'type') return;
    if (checked) {
      goNextStep();
      return;
    }
    if (!typedInput.trim()) return;
    const diag = diagnoseListenAnswer(typedInput, {
      base: currentStep.answerBase,
      tone: currentStep.answerTone,
      marked: currentStep.answerMarked,
    });
    setQuizCount((c) => c + 1);
    if (diag.correct) setQuizCorrect((c) => c + 1);
    recordListenResult({
      key: currentStep.answerCanonical,
      expected: currentStep.answerMarked,
      hanzi: currentStep.hanzi,
      input: typedInput.trim(),
      correct: diag.correct,
      category: diag.category,
    });
    playFeedbackChime(diag.correct ? 'ok' : 'wrong');
    setChecked({
      correct: diag.correct,
      message: isEn ? diag.feedbackEn : diag.feedbackZh,
    });
  }

  if (finished) {
    const score = quizCount > 0 ? Math.round((quizCorrect / quizCount) * 100) : 100;
    const stars = score >= 95 ? 3 : score >= 75 ? 2 : 1;
    return (
      <div className="pinyin-card" style={{ maxWidth: 560, margin: '12px auto', textAlign: 'center' }}>
        <Stack spacing={2.5} sx={{ alignItems: 'center', py: 2 }}>
          <CheckCircleRoundedIcon sx={{ fontSize: 56, color: 'var(--py-jade)' }} />
          <div>
            <Typography component="h1" sx={{ fontWeight: 800, fontSize: '1.6rem', color: 'var(--py-ink)' }}>
              {isEn ? 'Lesson Complete!' : '本课学习完成！'}
            </Typography>
            <Typography sx={{ color: 'var(--py-ink-muted)', mt: 0.5 }}>
              {isEn ? lesson.titleEn : lesson.titleZh}
            </Typography>
          </div>

          <Stack direction="row" spacing={0.75} sx={{ color: 'var(--py-amber)' }}>
            {[1, 2, 3].map((n) => (
              <StarRoundedIcon key={n} sx={{ fontSize: 38, opacity: n <= stars ? 1 : 0.2 }} />
            ))}
          </Stack>

          <Stack direction="row" spacing={2} sx={{ justifyContent: 'center', flexWrap: 'wrap' }}>
            <div className="pinyin-card-soft" style={{ minWidth: 120 }}>
              <Typography sx={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--py-coral)' }}>
                +{lesson.xpReward} XP
              </Typography>
              <Typography sx={{ fontSize: '0.78rem', color: 'var(--py-ink-muted)' }}>
                {isEn ? 'Earned' : '经验奖励'}
              </Typography>
            </div>
            <div className="pinyin-card-soft" style={{ minWidth: 120 }}>
              <Typography sx={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--py-jade)' }}>
                {score}%
              </Typography>
              <Typography sx={{ fontSize: '0.78rem', color: 'var(--py-ink-muted)' }}>
                {isEn ? 'Quiz Accuracy' : '练习正确率'}
              </Typography>
            </div>
          </Stack>

          <Stack direction="row" spacing={1.25} sx={{ flexWrap: 'wrap', justifyContent: 'center', pt: 1 }}>
            {nextLesson ? (
              <button
                type="button"
                className="pinyin-btn pinyin-btn-primary"
                onClick={() => navigate(path(`/pinyin/lesson/${nextLesson.id}`))}
              >
                <span>{isEn ? `Next: ${nextLesson.titleEn}` : `下一课：${nextLesson.titleZh}`}</span>
                <ArrowForwardRoundedIcon fontSize="small" />
              </button>
            ) : (
              <Link to={path('/pinyin/typing')} className="pinyin-btn pinyin-btn-primary">
                <span>{isEn ? 'Go to Pinyin Typing' : '前往拼音打字实战'}</span>
                <ArrowForwardRoundedIcon fontSize="small" />
              </Link>
            )}
            <Link to={path('/pinyin')} className="pinyin-btn pinyin-btn-outline">
              {isEn ? 'Back to Path' : '返回课程路径'}
            </Link>
          </Stack>
        </Stack>
      </div>
    );
  }

  const ratio = (stepIndex + 1) / lesson.steps.length;
  const parsedPreview = typedInput ? parsePinyinInput(typedInput) : null;

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 760, mx: 'auto' }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Link to={path('/pinyin')} className="pinyin-btn pinyin-btn-outline" style={{ padding: '6px 14px' }}>
          <ArrowBackRoundedIcon fontSize="small" />
          <span>{isEn ? 'Path' : '课程列表'}</span>
        </Link>
        <Box sx={{ flex: 1 }}>
          <div className="pinyin-progress-track">
            <div className="pinyin-progress-fill" style={{ transform: `scaleX(${ratio})` }} />
          </div>
        </Box>
        <Typography sx={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--py-ink-muted)', whiteSpace: 'nowrap' }}>
          {stepIndex + 1} / {lesson.steps.length}
        </Typography>
      </Stack>

      {currentStep?.kind === 'teach' ? (
        <div className="pinyin-card">
          <Stack spacing={2.5}>
            <div>
              <Typography component="h1" sx={{ fontWeight: 800, fontSize: '1.35rem', color: 'var(--py-ink)' }}>
                {isEn ? currentStep.titleEn : currentStep.titleZh}
              </Typography>
              <Typography sx={{ color: 'var(--py-ink-muted)', mt: 0.75, lineHeight: 1.65 }}>
                {isEn ? currentStep.bodyEn : currentStep.bodyZh}
              </Typography>
            </div>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
                gap: 1.5,
              }}
            >
              {currentStep.cards.map((c) => {
                const toneObj = c.tone ? TONES.find((t) => t.tone === c.tone) : null;
                return (
                  <button
                    key={c.pinyin + c.hanzi}
                    type="button"
                    className="pinyin-card-soft"
                    style={{
                      textAlign: 'left',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                    onClick={() => {
                      if (c.tone) playToneContour(c.tone);
                      speakMandarin(c.speechText || c.hanzi, false);
                    }}
                  >
                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography sx={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--py-coral)' }}>
                        {c.pinyin}
                      </Typography>
                      <VolumeUpOutlinedIcon sx={{ color: 'var(--py-jade)' }} />
                    </Stack>
                    <Typography sx={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--py-ink)' }}>
                      {c.hanzi} · <span style={{ color: 'var(--py-ink-muted)', fontWeight: 500 }}>{isEn ? c.glossEn : c.glossZh}</span>
                    </Typography>
                    {toneObj ? (
                      <svg viewBox="0 0 120 56" width="110" height="32" aria-hidden="true">
                        <path
                          d={toneObj.svgPath}
                          fill="none"
                          stroke="var(--py-coral)"
                          strokeWidth="4.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    ) : null}
                    {(c.noteZh || c.noteEn) ? (
                      <Typography sx={{ fontSize: '0.8rem', color: 'var(--py-ink-muted)' }}>
                        {isEn ? c.noteEn : c.noteZh}
                      </Typography>
                    ) : null}
                  </button>
                );
              })}
            </Box>

            {currentStep.ruleBoxZh ? (
              <Box
                sx={{
                  p: 1.75,
                  borderRadius: 3,
                  bgcolor: 'var(--py-jade-soft)',
                  border: '1px solid rgba(13, 148, 136, 0.25)',
                }}
              >
                <Typography sx={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--py-ink)', lineHeight: 1.6 }}>
                  {isEn ? currentStep.ruleBoxEn : currentStep.ruleBoxZh}
                </Typography>
              </Box>
            ) : null}

            <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
              <button type="button" className="pinyin-btn pinyin-btn-primary" onClick={goNextStep}>
                <span>{isEn ? 'Got it, continue' : '明白了，继续'}</span>
                <ArrowForwardRoundedIcon fontSize="small" />
              </button>
            </Stack>
          </Stack>
        </div>
      ) : null}

      {currentStep?.kind === 'choice' ? (
        <div className="pinyin-card">
          <Stack spacing={2.5}>
            <Typography component="h1" sx={{ fontWeight: 800, fontSize: '1.22rem', color: 'var(--py-ink)' }}>
              {isEn ? currentStep.promptEn : currentStep.promptZh}
            </Typography>

            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="pinyin-btn pinyin-btn-jade"
                onClick={() => speakMandarin(currentStep.speechText, false)}
              >
                <VolumeUpOutlinedIcon fontSize="small" />
                <span>{isEn ? 'Play Audio' : '播放标准音'}</span>
              </button>
              <button
                type="button"
                className="pinyin-btn pinyin-btn-outline"
                onClick={() => speakMandarin(currentStep.speechText, true)}
              >
                <SlowMotionVideoOutlinedIcon fontSize="small" />
                <span>{isEn ? 'Slow' : '慢速重听'}</span>
              </button>
              {currentStep.hanziHint ? (
                <Typography sx={{ fontWeight: 700, color: 'var(--py-ink-muted)', ml: 1 }}>
                  {currentStep.hanziHint}
                </Typography>
              ) : null}
            </Stack>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
                gap: 1.5,
              }}
            >
              {currentStep.options.map((opt) => {
                const isSelected = selectedChoice === opt.value;
                const isRight = opt.value === currentStep.answer;
                let borderColor = 'var(--py-border)';
                let bg = 'var(--py-surface-soft)';
                if (checked) {
                  if (isRight) {
                    borderColor = 'var(--py-jade)';
                    bg = 'var(--py-jade-soft)';
                  } else if (isSelected && !isRight) {
                    borderColor = 'var(--py-danger)';
                    bg = 'var(--py-danger-soft)';
                  }
                }
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={Boolean(checked)}
                    onClick={() => submitChoice(opt.value)}
                    style={{
                      padding: '16px 18px',
                      borderRadius: 14,
                      border: `2px solid ${borderColor}`,
                      background: bg,
                      textAlign: 'left',
                      cursor: checked ? 'default' : 'pointer',
                      color: 'var(--py-ink)',
                    }}
                  >
                    <Typography sx={{ fontSize: '1.3rem', fontWeight: 800 }}>{opt.label}</Typography>
                    {opt.sub ? (
                      <Typography sx={{ fontSize: '0.82rem', color: 'var(--py-ink-muted)' }}>{opt.sub}</Typography>
                    ) : null}
                  </button>
                );
              })}
            </Box>

            {checked ? (
              <Box
                sx={{
                  p: 1.75,
                  borderRadius: 3,
                  bgcolor: checked.correct ? 'var(--py-jade-soft)' : 'var(--py-danger-soft)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.5,
                }}
              >
                <Typography sx={{ fontWeight: 700, color: 'var(--py-ink)', flex: '1 1 260px' }}>
                  {checked.correct ? (isEn ? 'Spot on! ' : '回答正确！') : isEn ? 'Review: ' : '解析：'}
                  {checked.message}
                </Typography>
                <button type="button" className="pinyin-btn pinyin-btn-primary" onClick={goNextStep}>
                  <span>{isEn ? 'Continue' : '下一步'}</span>
                  <ArrowForwardRoundedIcon fontSize="small" />
                </button>
              </Box>
            ) : null}
          </Stack>
        </div>
      ) : null}

      {currentStep?.kind === 'type' ? (
        <div className="pinyin-card">
          <Stack component="form" spacing={2.5} onSubmit={submitTyped}>
            <Typography component="h1" sx={{ fontWeight: 800, fontSize: '1.22rem', color: 'var(--py-ink)' }}>
              {isEn ? currentStep.promptEn : currentStep.promptZh}
            </Typography>

            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="pinyin-btn pinyin-btn-jade"
                onClick={() => speakMandarin(currentStep.speechText, false)}
              >
                <VolumeUpOutlinedIcon fontSize="small" />
                <span>{isEn ? 'Play Audio' : '听发音'}</span>
              </button>
              <button
                type="button"
                className="pinyin-btn pinyin-btn-outline"
                onClick={() => speakMandarin(currentStep.speechText, true)}
              >
                <ReplayRoundedIcon fontSize="small" />
                <span>{isEn ? 'Slow' : '慢速'}</span>
              </button>
              <Typography sx={{ fontWeight: 700, color: 'var(--py-ink-muted)', ml: 1 }}>
                {isEn ? `Meaning: ${currentStep.glossEn}` : `词义提示：${currentStep.glossZh}`}
              </Typography>
            </Stack>

            <Stack spacing={1.25}>
              <Box sx={{ display: 'flex', gap: 1.25, alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  autoFocus
                  value={typedInput}
                  disabled={Boolean(checked)}
                  onChange={(e) => setTypedInput(e.target.value)}
                  placeholder={isEn ? 'Type e.g. ma1 or lv4' : '输入拼音+声调数字，如 ma1、lv4'}
                  style={{
                    flex: '1 1 220px',
                    padding: '13px 16px',
                    borderRadius: 14,
                    border: '2px solid var(--py-border-strong)',
                    background: 'var(--py-surface-soft)',
                    color: 'var(--py-ink)',
                    fontSize: '1.2rem',
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                  }}
                />
                {parsedPreview?.marked ? (
                  <Box
                    sx={{
                      px: 2,
                      py: 1,
                      borderRadius: 3,
                      bgcolor: 'var(--py-coral-soft)',
                      color: 'var(--py-coral)',
                      fontSize: '1.35rem',
                      fontWeight: 800,
                      minWidth: 74,
                      textAlign: 'center',
                    }}
                  >
                    {parsedPreview.marked}
                  </Box>
                ) : null}
              </Box>

              <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap' }}>
                {(['1', '2', '3', '4'] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={Boolean(checked)}
                    className="pinyin-tone-chip"
                    onClick={() => setTypedInput((prev) => prev.replace(/[1-5]$/, '') + n)}
                  >
                    {n}声 ({TONES[Number(n) - 1].mark})
                  </button>
                ))}
                <button
                  type="button"
                  disabled={Boolean(checked)}
                  className="pinyin-tone-chip"
                  onClick={() => setTypedInput((prev) => `${prev}v`)}
                >
                  ü (v)
                </button>
              </Stack>
            </Stack>

            {checked ? (
              <Box
                sx={{
                  p: 1.75,
                  borderRadius: 3,
                  bgcolor: checked.correct ? 'var(--py-jade-soft)' : 'var(--py-danger-soft)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.5,
                }}
              >
                <Typography sx={{ fontWeight: 700, color: 'var(--py-ink)', flex: '1 1 260px' }}>
                  {checked.message}
                </Typography>
                <button type="submit" className="pinyin-btn pinyin-btn-primary">
                  <span>{isEn ? 'Continue' : '下一步'}</span>
                  <ArrowForwardRoundedIcon fontSize="small" />
                </button>
              </Box>
            ) : (
              <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  className="pinyin-btn pinyin-btn-primary"
                  disabled={!typedInput.trim()}
                >
                  {isEn ? 'Check Answer' : '检查答案'}
                </button>
              </Stack>
            )}
          </Stack>
        </div>
      ) : null}
    </Stack>
  );
}
