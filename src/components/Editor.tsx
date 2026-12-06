import { useState } from 'react';
import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';

import { Markdown } from './Markdown';

export function Editor({
  label,
  value,
  onChange,
  rows = 16,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  return (
    <Box>
      <Tabs
        value={tab}
        onChange={(_event, next: 'write' | 'preview') => setTab(next)}
        aria-label={label}
      >
        <Tab value="write" label="编写" />
        <Tab value="preview" label="预览" />
      </Tabs>
      {tab === 'write' ? (
        <TextField
          sx={{ mt: 2 }}
          value={value}
          multiline
          minRows={rows}
          fullWidth
          aria-label={label}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <Box sx={{ mt: 2 }}>
          <Markdown text={value || '还没有内容。'} />
        </Box>
      )}
    </Box>
  );
}
