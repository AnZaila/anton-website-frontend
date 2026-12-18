import { useEffect, useState } from 'react';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import Fab from '@mui/material/Fab';

import { useI18n } from '../i18n';

export function BackToTop() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => {
      const top = document.scrollingElement?.scrollTop ?? window.scrollY;
      setVisible(top > 400);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  if (!visible) return null;

  return (
    <Fab
      size="small"
      aria-label={t.backToTop}
      onClick={() => {
        const element = document.scrollingElement ?? document.documentElement;
        element.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      sx={{
        position: 'fixed',
        right: { xs: 16, sm: 24 },
        bottom: { xs: 16, sm: 24 },
        zIndex: 30,
        bgcolor: 'background.paper',
        color: 'text.primary',
        border: 1,
        borderColor: 'divider',
        boxShadow: 2,
        '&:hover': { bgcolor: 'background.paper' },
      }}
    >
      <KeyboardArrowUpIcon />
    </Fab>
  );
}
