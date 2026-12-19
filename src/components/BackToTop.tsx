import { useEffect, useRef, useState } from 'react';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Portal from '@mui/material/Portal';

import { useI18n } from '../i18n';
import { isReducedMotion } from '../store/appearance';

function scrollingElement() {
  return document.scrollingElement ?? document.documentElement;
}

const SIZE = 46;
const STROKE = 2.25;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function BackToTop() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const cancelScroll = useRef<(() => void) | null>(null);

  useEffect(() => {
    const update = () => {
      const el = scrollingElement();
      const top = el.scrollTop;
      const max = Math.max(1, el.scrollHeight - el.clientHeight);
      setVisible(top > 360);
      setProgress(Math.min(1, Math.max(0, top / max)));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      cancelScroll.current?.();
    };
  }, []);

  function scrollToTop() {
    cancelScroll.current?.();
    const element = scrollingElement();
    const start = element.scrollTop;
    if (start <= 0) return;
    if (isReducedMotion()) {
      element.scrollTop = 0;
      return;
    }

    const duration = Math.min(800, Math.max(320, start * 0.4));
    const startedAt = performance.now();
    let frame = 0;
    let expected = start;
    let stopped = false;

    const stop = () => {
      if (stopped) return;
      stopped = true;
      window.cancelAnimationFrame(frame);
      if (cancelScroll.current === stop) cancelScroll.current = null;
    };
    cancelScroll.current = stop;

    const step = (now: number) => {
      if (stopped) return;
      if (Math.abs(element.scrollTop - expected) > 2) {
        stop();
        return;
      }
      const ratio = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - (1 - ratio) ** 3;
      element.scrollTop = ratio === 1 ? 0 : Math.round(start * (1 - eased));
      expected = element.scrollTop;
      if (ratio < 1 && expected > 0) frame = window.requestAnimationFrame(step);
      else stop();
    };
    frame = window.requestAnimationFrame(step);
  }

  return (
    <Portal>
      <Box
        className="mui-fixed"
        sx={{
          position: 'fixed',
          right: { xs: 16, sm: 28 },
          bottom: { xs: 24, sm: 44 },
          zIndex: 1100,
          width: SIZE,
          height: SIZE,
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0) scale(1)' : 'translateY(14px) scale(0.86)',
          pointerEvents: visible ? 'auto' : 'none',
          transition:
            'opacity 260ms ease, transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        }}
      >
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          transform: 'rotate(-90deg)',
          pointerEvents: 'none',
        }}
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--mui-palette-divider)"
          strokeWidth={STROKE}
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--mui-palette-primary-main)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
        />
      </svg>
      <IconButton
        aria-label={t.backToTop}
        tabIndex={visible ? 0 : -1}
        onClick={scrollToTop}
        sx={(theme) => ({
          width: SIZE,
          height: SIZE,
          color: 'text.primary',
          bgcolor: 'var(--surface-elevated)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          boxShadow: '0 8px 24px -8px rgba(24, 24, 27, 0.2)',
          '&:hover': {
            bgcolor: 'background.paper',
            color: 'primary.main',
            transform: 'translateY(-2px)',
          },
          ...theme.applyStyles('dark', {
            boxShadow: '0 10px 28px -8px rgba(0, 0, 0, 0.7)',
          }),
        })}
      >
        <KeyboardArrowUpIcon fontSize="small" />
      </IconButton>
      </Box>
    </Portal>
  );
}
