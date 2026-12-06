import type { ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { errorText } from '../api/client';

export function LoadingBlock() {
  return (
    <Stack direction="row" spacing={1.5} sx={{ py: 3 }} aria-busy="true" aria-live="polite">
      <CircularProgress size={22} />
      <Typography color="text.secondary">正在加载</Typography>
    </Stack>
  );
}

export function ErrorBlock({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <Alert
      severity="error"
      action={
        onRetry ? (
          <Button color="inherit" size="small" onClick={onRetry}>
            再试一次
          </Button>
        ) : undefined
      }
    >
      {errorText(error)}
    </Alert>
  );
}

export function EmptyBlock({ children }: { children: ReactNode }) {
  return (
    <Typography color="text.secondary" sx={{ py: 2 }}>
      {children}
    </Typography>
  );
}
