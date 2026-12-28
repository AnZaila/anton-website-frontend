import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import HearingOutlinedIcon from '@mui/icons-material/HearingOutlined';
import KeyboardOutlinedIcon from '@mui/icons-material/KeyboardOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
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

const UNIT_COLOR_MAP = {
  coral: { main: 'var(--py-coral)', soft: 'var(--py-coral-soft)' },
  jade: { main: 'var(--py-jade)', soft: 'var(--py-jade-soft)' },
  amber: { main: 'var(--py-amber)', soft: 'var(--py-amber-soft)' },
  cobalt: { main: 'var(--py-cobalt)', soft: 'var(--py-cobalt-soft)' },
} as const;

export function PinyinHomePage() {
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  useTitle(isEn ? 'Pinyin Studio' : '成人拼音学习');

  const completedLessons = usePinyinStore((s) => s.completedLessons);
  const masteredSymbols = usePinyinStore((s) => s.masteredSymbols);
  const typingBestWpm = usePinyinStore((s) => s.typingBestWpm);
  const listenTotal = usePinyinStore((s) => s.listenTotal);
  const listenCorrect = usePinyinStore((s) => s.listenCorrect);
  const mistakes = usePinyinStore((s) => s.mistakes);

  const completedIds = completedLessons.map((l) => l.lessonId);
  const recordById = new Map(completedLessons.map((l) => [l.lessonId, l]));
  const nextLesson = getNextRecommendedLesson(completedIds);
  const overallRatio = Math.min(1, completedIds.length / PINYIN_LESSONS.length);
  const listenAcc = listenTotal > 0 ? Math.round((listenCorrect / listenTotal) * 100) : 0;

  return (
    <Stack spacing={3.5}>
      <section className="pinyin-hero-grid">
        <div className="pinyin-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 20 }}>
          <Stack spacing={1.25}>
            <Typography
              component="h1"
              sx={{
                fontWeight: 800,
                fontSize: 'clamp(1.65rem, 3.2vw, 2.25rem)',
                lineHeight: 1.2,
                letterSpacing: '-0.02em',
                color: 'var(--py-ink)',
              }}
            >
              {isEn
                ? 'Master Mandarin Pinyin from Scratch'
                : '从零听懂声调、拼读与顺畅打字'}
            </Typography>
            <Typography sx={{ color: 'var(--py-ink-muted)', fontSize: '0.96rem', lineHeight: 1.65 }}>
              {isEn
                ? 'Designed for adult beginners: skip childish drills and build practical listening, tone accuracy, and keyboard fluency in 8 focused micro-lessons.'
                : '专为零基础成人设计的四阶段系统课程：每课 5 分钟，配套真人普通话示范、声调曲线、听音写拼音与模拟中文输入法打字训练。'}
            </Typography>
          </Stack>

          <Stack spacing={1.5}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography sx={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--py-ink-muted)' }}>
                {isEn ? 'Course Progress' : '课程总进度'}
              </Typography>
              <Typography sx={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--py-coral)' }}>
                {completedIds.length} / {PINYIN_LESSONS.length} {isEn ? 'lessons' : '课已完成'}
              </Typography>
            </Stack>
            <div className="pinyin-progress-track">
              <div className="pinyin-progress-fill" style={{ transform: `scaleX(${Math.max(0.03, overallRatio)})` }} />
            </div>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, pt: 0.5 }}>
              <Link to={path(`/pinyin/lesson/${nextLesson.id}`)} className="pinyin-btn pinyin-btn-primary">
                <PlayArrowRoundedIcon fontSize="small" />
                <span>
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
                </span>
              </Link>
              <Link to={path('/pinyin/typing')} className="pinyin-btn pinyin-btn-outline">
                <KeyboardOutlinedIcon fontSize="small" />
                <span>{isEn ? 'Jump to Typing' : '直接练拼音打字'}</span>
              </Link>
            </Box>
          </Stack>
        </div>

        <div className="pinyin-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
          <Link to={path('/pinyin/chart')} className="pinyin-card-soft" style={{ textDecoration: 'none', color: 'inherit' }}>
            <GridViewOutlinedIcon sx={{ color: 'var(--py-cobalt)', mb: 1 }} />
            <Typography sx={{ fontWeight: 800, fontSize: '1.35rem', color: 'var(--py-ink)' }}>
              {masteredSymbols.length}/{ALL_SYMBOLS.length}
            </Typography>
            <Typography sx={{ fontSize: '0.82rem', color: 'var(--py-ink-muted)' }}>
              {isEn ? 'Symbols mastered' : '已掌握拼音字母'}
            </Typography>
          </Link>

          <Link to={path('/pinyin/listen')} className="pinyin-card-soft" style={{ textDecoration: 'none', color: 'inherit' }}>
            <HearingOutlinedIcon sx={{ color: 'var(--py-jade)', mb: 1 }} />
            <Typography sx={{ fontWeight: 800, fontSize: '1.35rem', color: 'var(--py-ink)' }}>
              {listenTotal > 0 ? `${listenAcc}%` : '--'}
            </Typography>
            <Typography sx={{ fontSize: '0.82rem', color: 'var(--py-ink-muted)' }}>
              {isEn ? `Listen accuracy (${listenTotal})` : `听音写拼音正确率（${listenTotal} 题）`}
            </Typography>
          </Link>

          <Link to={path('/pinyin/typing')} className="pinyin-card-soft" style={{ textDecoration: 'none', color: 'inherit' }}>
            <KeyboardOutlinedIcon sx={{ color: 'var(--py-coral)', mb: 1 }} />
            <Typography sx={{ fontWeight: 800, fontSize: '1.35rem', color: 'var(--py-ink)' }}>
              {typingBestWpm > 0 ? `${typingBestWpm}` : '--'}
            </Typography>
            <Typography sx={{ fontSize: '0.82rem', color: 'var(--py-ink-muted)' }}>
              {isEn ? 'Best typing (chars/min)' : '最佳打字速度（字/分）'}
            </Typography>
          </Link>

          <Link to={path('/pinyin/mistakes')} className="pinyin-card-soft" style={{ textDecoration: 'none', color: 'inherit' }}>
            <FactCheckOutlinedIcon sx={{ color: 'var(--py-amber)', mb: 1 }} />
            <Typography sx={{ fontWeight: 800, fontSize: '1.35rem', color: 'var(--py-ink)' }}>
              {mistakes.length}
            </Typography>
            <Typography sx={{ fontSize: '0.82rem', color: 'var(--py-ink-muted)' }}>
              {isEn ? 'Mistakes to clear' : '待消灭错题'}
            </Typography>
          </Link>
        </div>
      </section>

      <Stack spacing={3}>
        {PINYIN_UNITS.map((unit) => {
          const lessons = PINYIN_LESSONS.filter((l) => l.unitId === unit.id);
          const tone = UNIT_COLOR_MAP[unit.accent];
          return (
            <section key={unit.id}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                sx={{ alignItems: { xs: 'flex-start', sm: 'baseline' }, justifyContent: 'space-between', mb: 1.5 }}
              >
                <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                  <Box
                    sx={{
                      width: 10,
                      height: 24,
                      borderRadius: 999,
                      bgcolor: tone.main,
                      flexShrink: 0,
                    }}
                  />
                  <Typography component="h2" sx={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--py-ink)' }}>
                    {isEn ? unit.titleEn : unit.titleZh}
                  </Typography>
                </Stack>
                <Typography sx={{ fontSize: '0.85rem', color: 'var(--py-ink-muted)' }}>
                  {isEn ? unit.descEn : unit.descZh}
                </Typography>
              </Stack>

              <div className="pinyin-unit-grid">
                {lessons.map((lesson) => {
                  const rec = recordById.get(lesson.id);
                  const isRecommended = nextLesson.id === lesson.id;
                  return (
                    <Link
                      key={lesson.id}
                      to={path(`/pinyin/lesson/${lesson.id}`)}
                      className={`pinyin-lesson-card${rec ? ' done' : ''}`}
                    >
                      <Stack spacing={1}>
                        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                          <Box
                            component="span"
                            sx={{
                              px: 1.25,
                              py: 0.35,
                              borderRadius: 999,
                              fontSize: '0.76rem',
                              fontWeight: 800,
                              bgcolor: tone.soft,
                              color: tone.main,
                            }}
                          >
                            {isEn ? `Lesson ${lesson.order} · ${lesson.minutes} min` : `第 ${lesson.order} 课 · ${lesson.minutes} 分钟`}
                          </Box>

                          {rec ? (
                            <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', color: 'var(--py-amber)' }}>
                              {[1, 2, 3].map((n) => (
                                <StarRoundedIcon
                                  key={n}
                                  sx={{
                                    fontSize: 18,
                                    opacity: n <= rec.stars ? 1 : 0.22,
                                  }}
                                />
                              ))}
                              <CheckCircleOutlinedIcon sx={{ fontSize: 17, color: 'var(--py-jade)', ml: 0.5 }} />
                            </Stack>
                          ) : isRecommended ? (
                            <Box
                              component="span"
                              sx={{
                                px: 1.1,
                                py: 0.25,
                                borderRadius: 999,
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                bgcolor: 'var(--py-coral)',
                                color: '#fff',
                              }}
                            >
                              {isEn ? 'Next up' : '推荐学习'}
                            </Box>
                          ) : null}
                        </Stack>

                        <Typography sx={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--py-ink)' }}>
                          {isEn ? lesson.titleEn : lesson.titleZh}
                        </Typography>
                        <Typography sx={{ fontSize: '0.86rem', color: 'var(--py-ink-muted)', lineHeight: 1.55 }}>
                          {isEn ? lesson.subtitleEn : lesson.subtitleZh}
                        </Typography>
                      </Stack>

                      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', pt: 0.5 }}>
                        <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--py-ink-muted)' }}>
                          +{lesson.xpReward} XP · {lesson.steps.length} {isEn ? 'steps' : '个互动步骤'}
                        </Typography>
                        <Typography sx={{ fontSize: '0.84rem', fontWeight: 700, color: tone.main }}>
                          {rec ? (isEn ? 'Review' : '再学一遍') : isEn ? 'Start' : '进入学习'} →
                        </Typography>
                      </Stack>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </Stack>
    </Stack>
  );
}
