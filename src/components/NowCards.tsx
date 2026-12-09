import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';

import { useI18n } from '../i18n';

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

function tag(locale: 'zh' | 'en') {
  return locale === 'en' ? 'en-US' : 'zh-CN';
}

export function DateNow({ now }: { now: Date }) {
  const { locale, t } = useI18n();
  const code = tag(locale);
  const month =
    locale === 'zh'
      ? `${now.getMonth() + 1}月`
      : new Intl.DateTimeFormat(code, { month: 'long' }).format(now);
  return (
    <Card variant="outlined" aria-label={t.dateLabel}>
      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Typography variant="caption" color="text.secondary">
          {t.dateLabel}
        </Typography>
        <Typography variant="h4" component="p" sx={{ fontWeight: 600, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
          {now.getDate()}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
          {month}
          {' · '}
          {new Intl.DateTimeFormat(code, { weekday: 'long' }).format(now)}
        </Typography>
      </CardContent>
    </Card>
  );
}

function pad(value: number) {
  return String(value).padStart(2, '0');
}

export function TimeNow({ now }: { now: Date }) {
  const { t } = useI18n();
  return (
    <Card variant="outlined" aria-label={t.timeLabel}>
      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Typography variant="caption" color="text.secondary">
          {t.timeLabel}
        </Typography>
        <Typography variant="h4" component="p" sx={{ fontWeight: 600, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.04em' }}>
          {pad(now.getHours())}:{pad(now.getMinutes())}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {pad(now.getSeconds())} {t.seconds}
        </Typography>
      </CardContent>
    </Card>
  );
}

export function NowCards() {
  const now = useNow();
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
      <DateNow now={now} />
      <TimeNow now={now} />
    </Box>
  );
}
