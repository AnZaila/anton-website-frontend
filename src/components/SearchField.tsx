import { useEffect, useEffectEvent, useState } from 'react';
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
      label={label}
      value={text}
      onChange={(event) => setText(event.target.value)}
      sx={{ width: { xs: '100%', sm: 280 } }}
    />
  );
}
