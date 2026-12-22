import { useEffect, useEffectEvent, useState } from 'react';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';

export function SearchField({
  value,
  label,
  onChange,
}: {
  value: string;
  label: string;
  onChange: (value: string) => void;
}) {
  const [text, setText] = useState(value);
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (text.trim() !== value) setText(value);
  }

  const emit = useEffectEvent((next: string) => onChange(next));

  useEffect(() => {
    const next = text.trim();
    if (next === value) return;
    const handle = window.setTimeout(() => emit(next), 300);
    return () => window.clearTimeout(handle);
  }, [text, value]);

  return (
    <TextField
      size="small"
      placeholder={label}
      value={text}
      onChange={(event) => setText(event.target.value)}
      slotProps={{
        htmlInput: { 'aria-label': label },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchRoundedIcon sx={{ fontSize: 18, color: 'text.disabled' }} />
            </InputAdornment>
          ),
          endAdornment: text ? (
            <InputAdornment position="end">
              <IconButton
                size="small"
                edge="end"
                aria-label="Clear"
                onClick={() => {
                  setText('');
                  if (value !== '') onChange('');
                }}
              >
                <CloseRoundedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </InputAdornment>
          ) : null,
        },
      }}
      sx={{
        width: { xs: '100%', sm: 256 },
        flexShrink: 0,
        '& .MuiOutlinedInput-root': {
          bgcolor: 'background.paper',
          transition: 'border-color 180ms ease, box-shadow 180ms ease',
        },
      }}
    />
  );
}
