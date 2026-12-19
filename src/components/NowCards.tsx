import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';

import { useI18n } from '../i18n';
import { intlLocale, pad2, useNow } from '../utils/format';
import { handleSpotlightMove } from '../utils/spotlight';

export function DateNow({ now }: { now: Date }) {
  const { locale, t } = useI18n();
  const code = intlLocale(locale);
  const month =
    locale === 'zh'
      ? `${now.getMonth() + 1}月`
      : new Intl.DateTimeFormat(code, { month: 'long' }).format(now);
  return (
    <Card
      variant="outlined"
      className="interactive-card"
      onMouseMove={handleSpotlightMove}
      aria-label={t.dateLabel}
    >
      <CardContent sx={{ p: 1.75, '&:last-child': { pb: 1.75 } }}>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ fontSize: '0.7rem', letterSpacing: '0.04em', textTransform: 'uppercase', fontWeight: 600 }}
        >
          {t.dateLabel}
        </Typography>
        <Typography
          variant="h4"
          component="p"
          sx={{
            mt: 0.4,
            fontFamily: 'var(--font-mono)',
            fontWeight: 600,
            lineHeight: 1.1,
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '-0.04em',
          }}
        >
          {now.getDate()}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.4 }}>
          {month}
          {' · '}
          {new Intl.DateTimeFormat(code, { weekday: 'short' }).format(now)}
        </Typography>
      </CardContent>
    </Card>
  );
}

export function TimeNow({ now }: { now: Date }) {
  const { t } = useI18n();
  const hours = pad2(now.getHours());
  const minutes = pad2(now.getMinutes());
  const seconds = pad2(now.getSeconds());
  return (
    <Card
      variant="outlined"
      className="interactive-card"
      onMouseMove={handleSpotlightMove}
      aria-label={t.timeLabel}
    >
      <CardContent sx={{ p: 1.75, '&:last-child': { pb: 1.75 } }}>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ fontSize: '0.7rem', letterSpacing: '0.04em', textTransform: 'uppercase', fontWeight: 600 }}
        >
          {t.timeLabel}
        </Typography>
        <Typography
          variant="h4"
          component="p"
          sx={{
            mt: 0.4,
            fontFamily: 'var(--font-mono)',
            fontWeight: 600,
            lineHeight: 1.1,
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '-0.05em',
            overflow: 'hidden',
          }}
        >
          <span key={`h-${hours}`} className="digit-tick">
            {hours}
          </span>
          <span className="clock-colon">:</span>
          <span key={`m-${minutes}`} className="digit-tick">
            {minutes}
          </span>
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            display: 'block',
            mt: 0.4,
            fontFamily: 'var(--font-mono)',
            fontVariantNumeric: 'tabular-nums',
            overflow: 'hidden',
          }}
        >
          <span key={`s-${seconds}`} className="digit-tick">
            {seconds}
          </span>{' '}
          {t.seconds}
        </Typography>
      </CardContent>
    </Card>
  );
}

export function NowCards() {
  const now = useNow();
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
      <DateNow now={now} />
      <TimeNow now={now} />
    </Box>
  );
}
