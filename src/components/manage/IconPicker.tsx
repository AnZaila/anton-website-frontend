import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Pagination from '@mui/material/Pagination';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';

import { useI18n } from '../../i18n';
import { MenuGlyph } from '../MenuGlyph';
import { menuIconName } from '../../utils/menuIconName';
import { materialIconNames } from '../../utils/materialIconNames';

const pageSize = 48;

export function IconPicker({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const { t } = useI18n();
  const selected = menuIconName(value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return materialIconNames;
    return materialIconNames.filter((name) => name.includes(keyword));
  }, [query]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);

  function openPicker() {
    const index = materialIconNames.indexOf(selected);
    setQuery('');
    setPage(index >= 0 ? Math.floor(index / pageSize) + 1 : 1);
    setOpen(true);
  }

  return (
    <>
      <Button variant="outlined" aria-label={t.pickIcon} onClick={openPicker} sx={{ width: 56, height: 56, minWidth: 56 }}>
        <MenuGlyph name={selected} />
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{t.pickIcon}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label={t.searchIcons}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            sx={{ mt: 1, mb: 2 }}
          />
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(2.5rem, 1fr))',
              gap: 0.5,
            }}
          >
            {visible.map((name) => (
              <Tooltip key={name} title={name}>
                <IconButton
                  aria-label={name}
                  color={name === selected ? 'primary' : 'default'}
                  onClick={() => {
                    onChange(name);
                    setOpen(false);
                  }}
                  sx={{ border: 1, borderColor: name === selected ? 'primary.main' : 'transparent' }}
                >
                  <MenuGlyph name={name} />
                </IconButton>
              </Tooltip>
            ))}
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
            <Pagination count={pageCount} page={current} onChange={(_event, next) => setPage(next)} />
          </Box>
        </DialogContent>
      </Dialog>
    </>
  );
}
