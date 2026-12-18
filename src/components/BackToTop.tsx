import { useEffect, useRef, useState } from 'react';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import IconButton from '@mui/material/IconButton';

import { useI18n } from '../i18n';

function scrollingElement() {
  return document.scrollingElement ?? document.documentElement;
}

export function BackToTop() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const cancelScroll = useRef<(() => void) | null>(null);

  useEffect(() => {
    const update = () => setVisible(scrollingElement().scrollTop > 400);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      cancelScroll.current?.();
    };
  }, []);

  function scrollToTop() {
    cancelScroll.current?.();
    const element = scrollingElement();
    const start = element.scrollTop;
    if (start <= 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - (1 - progress) ** 3;
      element.scrollTop = progress === 1 ? 0 : Math.round(start * (1 - eased));
      expected = element.scrollTop;
      if (progress < 1 && expected > 0) frame = window.requestAnimationFrame(step);
      else stop();
    };
    frame = window.requestAnimationFrame(step);
  }

  if (!visible) return null;

  return (
    <IconButton
      aria-label={t.backToTop}
      onClick={scrollToTop}
      sx={{
        position: 'fixed',
        right: { xs: 12, sm: 24 },
        bottom: { xs: 24, sm: 80 },
        zIndex: 30,
        width: 40,
        height: 40,
        color: 'text.secondary',
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        '&:hover': { bgcolor: 'background.paper' },
      }}
    >
      <KeyboardArrowUpIcon />
    </IconButton>
  );
}
