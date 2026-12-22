import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';

import { Can } from '../Can';

export function EntryList({
  createLabel,
  permission,
  activeId,
  items,
  onCreate,
  onSelect,
}: {
  createLabel: string;
  permission: string;
  activeId: string | null;
  items: { id: string; label: string }[];
  onCreate: () => void;
  onSelect: (id: string) => void;
}) {
  return (
    <List
      dense
      aria-label={createLabel}
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 3,
        bgcolor: 'background.paper',
        overflow: 'hidden',
        py: 0,
      }}
    >
      <Can permission={permission}>
        <ListItemButton
          divider={items.length > 0}
          selected={activeId === null}
          onClick={onCreate}
          sx={{ py: 1, px: 1.75 }}
        >
          <ListItemText
            primary={createLabel}
            slotProps={{ primary: { sx: { fontWeight: 600, color: 'primary.main' } } }}
          />
        </ListItemButton>
      </Can>
      {items.map((item, index) => (
        <ListItemButton
          key={item.id}
          divider={index < items.length - 1}
          selected={activeId === item.id}
          onClick={() => onSelect(item.id)}
          sx={{ py: 1, px: 1.75 }}
        >
          <ListItemText primary={item.label} />
        </ListItemButton>
      ))}
    </List>
  );
}
