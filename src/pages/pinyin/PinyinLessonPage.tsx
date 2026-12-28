import { useEffect, useState } from 'react';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import SlowMotionVideoOutlinedIcon from '@mui/icons-material/SlowMotionVideoOutlined';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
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
      <Card variant="outlined" sx={{ maxWidth: 520, mx: 'auto' }}>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          <Stack spacing={2} sx={{ alignItems: 'center' }}>
            <Typography variant="h6">{isEn ? 'Lesson not found' : '未找到该课程'}</Typography>
            <Button component={Link} to={path('/pinyin')} variant="contained">
              {isEn ? 'Back to Learning Path' : '返回学习路径'}
            </Button>
          </Stack>
        </CardContent>
      </Card>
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
      // ignore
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
      <Card variant="outlined" sx={{ maxWidth: 560, mx: 'auto' }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 }, textAlign: 'center' }}>
          <Stack spacing={2.5} sx={{ alignItems: 'center' }}>
            <CheckCircleRoundedIcon sx={{ fontSize: 52, color: 'success.main' }} />
            <div>
              <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
                {isEn ? 'Lesson Complete' : '本课学习完成'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {isEn ? lesson.titleEn : lesson.titleZh}
              </Typography>
            </div>

            <Stack direction="row" spacing={0.5} sx={{ color: 'warning.main' }}>
              {[1, 2, 3].map((n) => (
                <StarRoundedIcon key={n} sx={{ fontSize: 34, opacity: n <= stars ? 1 : 0.2 }} />
              ))}
            </Stack>

            <Stack direction="row" spacing={1.5}>
              <Chip label={`+${lesson.xpReward} XP`} color="primary" variant="outlined" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }} />
              <Chip label={`${isEn ? 'Accuracy' : '正确率'} ${score}%`} color="success" variant="outlined" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }} />
            </Stack>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, justifyContent: 'center', pt: 1 }}>
              {nextLesson ? (
                <Button
                  variant="contained"
                  endIcon={<ArrowForwardRoundedIcon />}
                  onClick={() => navigate(path(`/pinyin/lesson/${nextLesson.id}`))}
                >
                  {isEn ? `Next: ${nextLesson.titleEn}` : `下一课：${nextLesson.titleZh}`}
                </Button>
              ) : (
                <Button
                  component={Link}
                  to={path('/pinyin/typing')}
                  variant="contained"
                  endIcon={<ArrowForwardRoundedIcon />}
                >
                  {isEn ? 'Go to Pinyin Typing' : '前往拼音打字'}
                </Button>
              )}
              <Button component={Link} to={path('/pinyin')} variant="outlined">
                {isEn ? 'Back to Path' : '返回课程路径'}
              </Button>
            </Box>
          </Stack>
        </CardContent>
      </Card>
    );
  }

  const percent = Math.round(((stepIndex + 1) / lesson.steps.length) * 100);
  const parsedPreview = typedInput ? parsePinyinInput(typedInput) : null;

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 760, mx: 'auto', width: '100%' }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Button
          component={Link}
          to={path('/pinyin')}
          size="small"
          variant="outlined"
          startIcon={<ArrowBackRoundedIcon fontSize="small" />}
        >
          {isEn ? 'Path' : '返回'}
        </Button>
        <Box sx={{ flex: 1 }}>
          <LinearProgress variant="determinate" value={percent} sx={{ height: 6, borderRadius: 999 }} />
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
          {stepIndex + 1} / {lesson.steps.length}
        </Typography>
      </Stack>

      {currentStep?.kind === 'teach' ? (
        <Card variant="outlined">
          <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
            <Stack spacing={2.5}>
              <div>
                <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
                  {isEn ? currentStep.titleEn : currentStep.titleZh}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, lineHeight: 1.7 }}>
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
                    <Card key={c.pinyin + c.hanzi} variant="outlined">
                      <CardActionArea
                        onClick={() => {
                          if (c.tone) playToneContour(c.tone);
                          speakMandarin(c.speechText || c.hanzi, false);
                        }}
                        sx={{ height: '100%' }}
                      >
                        <CardContent sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                            <Typography variant="h5" color="primary.main" sx={{ fontWeight: 800 }}>
                              {c.pinyin}
                            </Typography>
                            <VolumeUpOutlinedIcon fontSize="small" color="action" />
                          </Stack>
                          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                            {c.hanzi}{' '}
                            <Typography component="span" variant="body2" color="text.secondary">
                              · {isEn ? c.glossEn : c.glossZh}
                            </Typography>
                          </Typography>
                          {toneObj ? (
                            <Box sx={{ color: 'primary.main' }}>
                              <svg viewBox="0 0 120 56" width="100" height="30" aria-hidden="true">
                                <path d={toneObj.svgPath} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                              </svg>
                            </Box>
                          ) : null}
                          {(c.noteZh || c.noteEn) ? (
                            <Typography variant="caption" color="text.secondary">
                              {isEn ? c.noteEn : c.noteZh}
                            </Typography>
                          ) : null}
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  );
                })}
              </Box>

              {currentStep.ruleBoxZh ? (
                <Alert severity="info">
                  {isEn ? currentStep.ruleBoxEn : currentStep.ruleBoxZh}
                </Alert>
              ) : null}

              <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
                <Button variant="contained" endIcon={<ArrowForwardRoundedIcon />} onClick={goNextStep}>
                  {isEn ? 'Continue' : '明白了，继续'}
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      ) : null}

      {currentStep?.kind === 'choice' ? (
        <Card variant="outlined">
          <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
            <Stack spacing={2.5}>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
                {isEn ? currentStep.promptEn : currentStep.promptZh}
              </Typography>

              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  startIcon={<VolumeUpOutlinedIcon />}
                  onClick={() => speakMandarin(currentStep.speechText, false)}
                >
                  {isEn ? 'Play Audio' : '播放读音'}
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<SlowMotionVideoOutlinedIcon />}
                  onClick={() => speakMandarin(currentStep.speechText, true)}
                >
                  {isEn ? 'Slow' : '慢速'}
                </Button>
                {currentStep.hanziHint ? (
                  <Chip size="small" variant="outlined" label={currentStep.hanziHint} />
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
                  return (
                    <Box
                      key={opt.value}
                      component="button"
                      type="button"
                      disabled={Boolean(checked)}
                      onClick={() => submitChoice(opt.value)}
                      sx={(theme) => {
                        let borderColor: string = theme.palette.divider;
                        let bgcolor: string = theme.palette.background.paper;
                        if (checked) {
                          if (isRight) {
                            borderColor = theme.palette.success.main;
                            bgcolor = alpha(theme.palette.success.main, 0.1);
                          } else if (isSelected && !isRight) {
                            borderColor = theme.palette.error.main;
                            bgcolor = alpha(theme.palette.error.main, 0.1);
                          }
                        }
                        return {
                          p: 2,
                          borderRadius: 2.5,
                          border: '1.5px solid',
                          borderColor,
                          bgcolor,
                          textAlign: 'left',
                          cursor: checked ? 'default' : 'pointer',
                          color: 'text.primary',
                          transition: 'border-color 160ms ease, background-color 160ms ease',
                          '&:hover:not(:disabled)': {
                            borderColor: theme.palette.primary.main,
                            bgcolor: theme.palette.action.hover,
                          },
                        };
                      }}
                    >
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        {opt.label}
                      </Typography>
                      {opt.sub ? (
                        <Typography variant="caption" color="text.secondary">
                          {opt.sub}
                        </Typography>
                      ) : null}
                    </Box>
                  );
                })}
              </Box>

              {checked ? (
                <Alert
                  severity={checked.correct ? 'success' : 'error'}
                  action={
                    <Button color="inherit" size="small" variant="outlined" onClick={goNextStep}>
                      {isEn ? 'Next' : '下一步'}
                    </Button>
                  }
                >
                  {checked.message}
                </Alert>
              ) : null}
            </Stack>
          </CardContent>
        </Card>
      ) : null}

      {currentStep?.kind === 'type' ? (
        <Card variant="outlined">
          <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
            <Stack component="form" spacing={2.5} onSubmit={submitTyped}>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
                {isEn ? currentStep.promptEn : currentStep.promptZh}
              </Typography>

              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  startIcon={<VolumeUpOutlinedIcon />}
                  onClick={() => speakMandarin(currentStep.speechText, false)}
                >
                  {isEn ? 'Play Audio' : '听发音'}
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<ReplayRoundedIcon />}
                  onClick={() => speakMandarin(currentStep.speechText, true)}
                >
                  {isEn ? 'Slow' : '慢速'}
                </Button>
                <Typography variant="body2" color="text.secondary">
                  {isEn ? `Meaning: ${currentStep.glossEn}` : `词义提示：${currentStep.glossZh}`}
                </Typography>
              </Stack>

              <Stack spacing={1.25}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  <TextField
                    fullWidth
                    autoFocus
                    value={typedInput}
                    disabled={Boolean(checked)}
                    onChange={(e) => setTypedInput(e.target.value)}
                    placeholder={isEn ? 'e.g. ma1 or lv4' : '输入拼音+声调数字，如 ma1、lv4'}
                    slotProps={{
                      htmlInput: {
                        style: { fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1.1rem' },
                      },
                    }}
                  />
                  <Chip
                    color="primary"
                    variant="outlined"
                    label={parsedPreview?.marked || '—'}
                    sx={{ minWidth: 74, height: 42, fontSize: '1.15rem', fontWeight: 700 }}
                  />
                </Stack>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                  {(['1', '2', '3', '4'] as const).map((n) => (
                    <Chip
                      key={n}
                      clickable
                      disabled={Boolean(checked)}
                      variant="outlined"
                      label={`${n}声 (${TONES[Number(n) - 1].mark})`}
                      onClick={() => setTypedInput((prev) => prev.replace(/[1-5]$/, '') + n)}
                    />
                  ))}
                  <Chip
                    clickable
                    disabled={Boolean(checked)}
                    variant="outlined"
                    label="ü (v)"
                    onClick={() => setTypedInput((prev) => `${prev}v`)}
                  />
                </Box>
              </Stack>

              {checked ? (
                <Alert
                  severity={checked.correct ? 'success' : 'error'}
                  action={
                    <Button type="submit" color="inherit" size="small" variant="outlined">
                      {isEn ? 'Next' : '下一步'}
                    </Button>
                  }
                >
                  {checked.message}
                </Alert>
              ) : (
                <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
                  <Button type="submit" variant="contained" disabled={!typedInput.trim()}>
                    {isEn ? 'Check Answer' : '检查答案'}
                  </Button>
                </Stack>
              )}
            </Stack>
          </CardContent>
        </Card>
      ) : null}
    </Stack>
  );
}
