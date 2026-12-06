import { useState } from 'react';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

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
      <ToggleButtonGroup
        exclusive
        size="small"
        value={tab}
        aria-label={label}
        onChange={(_event, next: 'write' | 'preview' | null) => {
          if (next) setTab(next);
        }}
      >
        <ToggleButton value="write">编写</ToggleButton>
        <ToggleButton value="preview">预览</ToggleButton>
      </ToggleButtonGroup>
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
