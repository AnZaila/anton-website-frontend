import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';

import { mediaSrc } from '../../api/client';
import { Can } from '../Can';
import { EmptyBlock } from '../StateView';
import { lineClamp } from '../../utils/lineClamp';
import { Pager } from '../Pager';

export function RecordList({
  createLabel,
  empty,
  search,
  filters,
  items,
  page,
  pageSize,
  total,
  permission,
  onPage,
  onCreate,
  onOpen,
}: {
  createLabel: string;
  permission: string;
  empty: string;
  search?: ReactNode;
  filters?: ReactNode;
  items: { id: string; label: string; hint?: string; image?: string; ratio?: string }[];
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onCreate: () => void;
  onOpen: (id: string) => void;
}) {
  return (
    <Stack spacing={2}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
      >
        <Can permission={permission}>
          <Button variant="contained" onClick={onCreate} sx={{ alignSelf: 'flex-start', flexShrink: 0 }}>
            {createLabel}
          </Button>
        </Can>
        {search}
      </Stack>
      {filters}
      {items.length === 0 ? (
        <EmptyBlock>{empty}</EmptyBlock>
      ) : (
        <List
          sx={{
            border: 1,
            borderColor: 'divider',
            borderRadius: 3,
            bgcolor: 'background.paper',
            overflow: 'hidden',
            py: 0,
          }}
        >
          {items.map((item, index) => (
            <ListItemButton
              key={item.id}
              divider={index < items.length - 1}
              onClick={() => onOpen(item.id)}
              sx={{ gap: 1.5, py: 1.25, px: 2, alignItems: 'center' }}
            >
              {item.image ? (
                <Box
                  component="img"
                  src={mediaSrc(item.image)}
                  alt=""
                  sx={{
                    width: item.ratio === '3 / 4' ? 48 : 84,
                    aspectRatio: item.ratio ?? '4 / 3',
                    objectFit: 'cover',
                    borderRadius: 1.5,
                    flexShrink: 0,
                  }}
                />
              ) : null}
              <ListItemText
                primary={item.label}
                secondary={item.hint}
                slotProps={{
                  primary: { sx: lineClamp(1) },
                  secondary: { sx: lineClamp(2) },
                }}
              />
            </ListItemButton>
          ))}
        </List>
      )}
      <Pager page={page} pageSize={pageSize} total={total} onChange={onPage} />
    </Stack>
  );
}
