import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import Box from '@mui/material/Box';
import { SimpleTreeView } from '@mui/x-tree-view/SimpleTreeView';
import { TreeItem } from '@mui/x-tree-view/TreeItem';

import type { MenuItem } from '../../api/types';
import { MenuGlyph } from '../MenuGlyph';

function level(items: MenuItem[], parentId: string | null) {
  return items
    .filter((item) => item.parentId === parentId)
    .sort((left, right) => left.sortOrder - right.sortOrder || left.id.localeCompare(right.id));
}

function labelOf(item: MenuItem) {
  const name = item.visible ? item.label : `${item.label}（隐藏）`;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      {item.kind === 'directory' ? <FolderOutlinedIcon fontSize="small" /> : <MenuGlyph name={item.icon} />}
      {name}
    </Box>
  );
}

function Branches({ items, parentId }: { items: MenuItem[]; parentId: string | null }) {
  return level(items, parentId).map((item) => {
    const nested = level(items, item.id);
    return (
      <TreeItem key={item.id} itemId={String(item.id)} label={labelOf(item)}>
        {nested.length > 0 ? <Branches items={items} parentId={item.id} /> : null}
      </TreeItem>
    );
  });
}

export function MenuTree({
  items,
  selectedId,
  onSelect,
}: {
  items: MenuItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <SimpleTreeView
      aria-label="菜单"
      expansionTrigger="iconContainer"
      selectedItems={selectedId}
      defaultExpandedItems={items.filter((item) => item.kind === 'directory').map((item) => String(item.id))}
      onSelectedItemsChange={(_event, itemId) => {
        if (typeof itemId === 'string') onSelect(itemId);
      }}
    >
      <Branches items={items} parentId={null} />
    </SimpleTreeView>
  );
}
