import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';

import { useI18n } from '../i18n';
import { intlLocale, pad2, useNow } from '../utils/format';

export function DateNow({ now }: { now: Date }) {
  const { locale, t } = useI18n();
  const code = intlLocale(locale);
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

export function TimeNow({ now }: { now: Date }) {
  const { t } = useI18n();
  return (
    <Card variant="outlined" aria-label={t.timeLabel}>
      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Typography variant="caption" color="text.secondary">
          {t.timeLabel}
        </Typography>
        <Typography variant="h4" component="p" sx={{ fontWeight: 600, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.04em' }}>
          {pad2(now.getHours())}:{pad2(now.getMinutes())}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {pad2(now.getSeconds())} {t.seconds}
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
