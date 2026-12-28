import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import HearingOutlinedIcon from '@mui/icons-material/HearingOutlined';
import KeyboardOutlinedIcon from '@mui/icons-material/KeyboardOutlined';
import NorthEastRoundedIcon from '@mui/icons-material/NorthEastRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { Link } from 'react-router';

import { useI18n } from '../../i18n';
import { usePinyinStore } from '../../store/pinyin';
import { useTitle } from '../../utils/format';
import {
  getNextRecommendedLesson,
  PINYIN_LESSONS,
  PINYIN_UNITS,
} from '../../utils/pinyin/curriculum';
import { ALL_SYMBOLS } from '../../utils/pinyin/data';
import { handleSpotlightMove } from '../../utils/spotlight';

const UNIT_ACCENT: Record<string, string> = {
  coral: '#2563EB',
  jade: '#059669',
  amber: '#D97706',
  cobalt: '#6366F1',
};

export function PinyinHomePage() {
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  useTitle(isEn ? 'Pinyin' : '拼音');

  const completedLessons = usePinyinStore((s) => s.completedLessons);
  const masteredSymbols = usePinyinStore((s) => s.masteredSymbols);
  const typingBestWpm = usePinyinStore((s) => s.typingBestWpm);
  const listenTotal = usePinyinStore((s) => s.listenTotal);
  const listenCorrect = usePinyinStore((s) => s.listenCorrect);
  const mistakes = usePinyinStore((s) => s.mistakes);

  const completedIds = completedLessons.map((l) => l.lessonId);
  const recordById = new Map(completedLessons.map((l) => [l.lessonId, l]));
  const nextLesson = getNextRecommendedLesson(completedIds);
  const percent = Math.round((completedIds.length / PINYIN_LESSONS.length) * 100);
  const listenAcc = listenTotal > 0 ? Math.round((listenCorrect / listenTotal) * 100) : 0;

  const statCards = [
    {
      to: '/pinyin/chart',
      icon: <GridViewOutlinedIcon fontSize="small" />,
      accent: '#2563EB',
      value: `${masteredSymbols.length}/${ALL_SYMBOLS.length}`,
      label: isEn ? 'Symbols mastered' : '已掌握字母',
    },
    {
      to: '/pinyin/listen',
      icon: <HearingOutlinedIcon fontSize="small" />,
      accent: '#059669',
      value: listenTotal > 0 ? `${listenAcc}%` : '--',
      label: isEn ? `Dictation (${listenTotal})` : `听写正确率（${listenTotal} 题）`,
    },
    {
      to: '/pinyin/typing',
      icon: <KeyboardOutlinedIcon fontSize="small" />,
      accent: '#6366F1',
      value: typingBestWpm > 0 ? `${typingBestWpm}` : '--',
      label: isEn ? 'Best typing (cpm)' : '最佳打字（字/分）',
    },
    {
      to: '/pinyin/mistakes',
      icon: <FactCheckOutlinedIcon fontSize="small" />,
      accent: '#D97706',
      value: `${mistakes.length}`,
      label: isEn ? 'Mistakes left' : '待消灭错题',
    },
  ];

  return (
    <Stack spacing={4}>
      <Box
        className="reveal-up"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.35fr) minmax(0, 1fr)' },
          gap: 2.25,
          alignItems: 'stretch',
        }}
      >
        <Card variant="outlined" sx={{ display: 'flex', flexDirection: 'column' }}>
          <CardContent
            sx={{
              p: { xs: 2.5, sm: 3 },
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 2.5,
            }}
          >
            <Stack spacing={1}>
              <Typography variant="h5" component="h2">
                {isEn ? '12 Micro-Lessons + Neural Voice Pack' : '12 节系统微课，打通拼读、听写与盲打'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                {isEn
                  ? 'Learn tones, initials, finals, 3-part medials, ü rules, tone sandhi, and simulated Chinese IME typing with studio Mandarin audio.'
                  : '完整覆盖四声、声韵母、三拼音节、平翘舌、前后鼻音、零声母隔音与实战变调；配套神经普通话女/男声语音包、双音节听写与盲打训练。'}
              </Typography>
            </Stack>

            <Stack spacing={1.5}>
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  {isEn ? 'Overall Progress' : '总体进度'}
                </Typography>
                <Typography
                  variant="caption"
                  color="primary.main"
                  sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                >
                  {completedIds.length} / {PINYIN_LESSONS.length} ({percent}%)
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={percent}
                sx={{ height: 7, borderRadius: 999 }}
              />
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, pt: 0.5 }}>
                <Button
                  component={Link}
                  to={path(`/pinyin/lesson/${nextLesson.id}`)}
                  variant="contained"
                  startIcon={<PlayArrowRoundedIcon />}
                >
                  {completedIds.length === 0
                    ? isEn
                      ? 'Start Lesson 1'
                      : '开始第 1 课'
                    : completedIds.length >= PINYIN_LESSONS.length
                      ? isEn
                        ? 'Review Lesson 1'
                        : '重温课程'
                      : isEn
                        ? `Continue: ${nextLesson.titleEn}`
                        : `继续学习：${nextLesson.titleZh}`}
                </Button>
                <Button
                  component={Link}
                  to={path('/pinyin/typing')}
                  variant="outlined"
                  startIcon={<KeyboardOutlinedIcon />}
                >
                  {isEn ? 'Typing Practice' : '直接练打字'}
                </Button>
                <Button
                  component={Link}
                  to={path('/pinyin/listen')}
                  variant="outlined"
                  startIcon={<HearingOutlinedIcon />}
                >
                  {isEn ? 'Dictation' : '听音写词'}
                </Button>
              </Box>
            </Stack>
          </CardContent>
        </Card>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 1.5,
          }}
        >
          {statCards.map((s) => (
            <Card
              key={s.to}
              variant="outlined"
              className="interactive-card"
              onMouseMove={handleSpotlightMove}
              sx={{ height: '100%' }}
            >
              <CardActionArea component={Link} to={path(s.to)} sx={{ height: '100%' }}>
                <CardContent sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 1.5 }}>
                  <Box
                    sx={(theme) => ({
                      width: 36,
                      height: 36,
                      borderRadius: 2,
                      display: 'grid',
                      placeItems: 'center',
                      color: s.accent,
                      bgcolor: alpha(s.accent, theme.palette.mode === 'dark' ? 0.18 : 0.1),
                    })}
                  >
                    {s.icon}
                  </Box>
                  <div>
                    <Typography variant="h5" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      {s.value}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {s.label}
                    </Typography>
                  </div>
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
        </Box>
      </Box>

      <Stack spacing={3.5}>
        {PINYIN_UNITS.map((unit) => {
          const lessons = PINYIN_LESSONS.filter((l) => l.unitId === unit.id);
          const accent = UNIT_ACCENT[unit.accent] ?? '#2563EB';
          return (
            <Box key={unit.id} component="section">
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                sx={{ alignItems: { xs: 'flex-start', sm: 'baseline' }, justifyContent: 'space-between', mb: 1.75 }}
              >
                <Stack direction="row" spacing={1.25} sx={{ alignItems: 'baseline' }}>
                  <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
                    {isEn ? unit.titleEn : unit.titleZh}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.disabled"
                    sx={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}
                  >
                    {String(lessons.length).padStart(2, '0')}
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  {isEn ? unit.descEn : unit.descZh}
                </Typography>
              </Stack>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
                  gap: 2,
                }}
              >
                {lessons.map((lesson) => {
                  const rec = recordById.get(lesson.id);
                  const isRecommended = nextLesson.id === lesson.id;
                  return (
                    <Card
                      key={lesson.id}
                      variant="outlined"
                      className="interactive-card"
                      onMouseMove={handleSpotlightMove}
                      sx={{
                        height: '100%',
                        borderColor: rec ? 'success.main' : undefined,
                      }}
                    >
                      <CardActionArea
                        component={Link}
                        to={path(`/pinyin/lesson/${lesson.id}`)}
                        sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
                      >
                        <CardContent
                          sx={{
                            p: 2.5,
                            flex: 1,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: 1.5,
                          }}
                        >
                          <Stack spacing={1}>
                            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                              <Chip
                                size="small"
                                label={
                                  isEn
                                    ? `Lesson ${lesson.order} · ${lesson.minutes} min`
                                    : `第 ${lesson.order} 课 · ${lesson.minutes} 分钟`
                                }
                                sx={(theme) => ({
                                  height: 24,
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  color: accent,
                                  bgcolor: alpha(accent, theme.palette.mode === 'dark' ? 0.18 : 0.1),
                                })}
                              />

                              {rec ? (
                                <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', color: 'warning.main' }}>
                                  {[1, 2, 3].map((n) => (
                                    <StarRoundedIcon
                                      key={n}
                                      sx={{ fontSize: 17, opacity: n <= rec.stars ? 1 : 0.22 }}
                                    />
                                  ))}
                                  <CheckCircleOutlinedIcon sx={{ fontSize: 16, color: 'success.main', ml: 0.5 }} />
                                </Stack>
                              ) : isRecommended ? (
                                <Chip size="small" color="primary" label={isEn ? 'Next' : '推荐'} sx={{ height: 22 }} />
                              ) : (
                                <NorthEastRoundedIcon sx={{ fontSize: 17, color: 'text.secondary' }} />
                              )}
                            </Stack>

                            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                              {isEn ? lesson.titleEn : lesson.titleZh}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                              {isEn ? lesson.subtitleEn : lesson.subtitleZh}
                            </Typography>
                          </Stack>

                          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', pt: 0.5 }}>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ fontFamily: 'var(--font-mono)' }}
                            >
                              +{lesson.xpReward} XP · {lesson.steps.length} {isEn ? 'steps' : '步'}
                            </Typography>
                            <Typography variant="caption" color="primary.main" sx={{ fontWeight: 600 }}>
                              {rec ? (isEn ? 'Review' : '再学一遍') : isEn ? 'Start' : '进入学习'} →
                            </Typography>
                          </Stack>
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  );
                })}
              </Box>
            </Box>
          );
        })}
      </Stack>
    </Stack>
  );
}
