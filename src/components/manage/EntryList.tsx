import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';

export function EntryList({
  createLabel,
  activeId,
  items,
  onCreate,
  onSelect,
}: {
  createLabel: string;
  activeId: number | null;
  items: { id: number; label: string }[];
  onCreate: () => void;
  onSelect: (id: number) => void;
}) {
  return (
    <List dense aria-label={createLabel} sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}>
      <ListItemButton selected={activeId === null} onClick={onCreate}>
        <ListItemText primary={createLabel} />
      </ListItemButton>
      {items.map((item) => (
        <ListItemButton key={item.id} selected={activeId === item.id} onClick={() => onSelect(item.id)}>
          <ListItemText primary={item.label} />
        </ListItemButton>
      ))}
    </List>
  );
}
