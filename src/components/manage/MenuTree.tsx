import AdsClickOutlinedIcon from '@mui/icons-material/AdsClickOutlined';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import Box from '@mui/material/Box';
import { SimpleTreeView } from '@mui/x-tree-view/SimpleTreeView';
import { TreeItem } from '@mui/x-tree-view/TreeItem';

import type { MenuItem } from '../../api/types';
import { useI18n } from '../../i18n';
import { sortedChildren } from '../../utils/menus';
import { MenuGlyph } from '../MenuGlyph';

function labelOf(item: MenuItem, hidden: (label: string) => string) {
  const name = item.visible ? item.label : hidden(item.label);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, padding: 0.5 }}>
      {item.kind === 'directory' ? (
        <FolderOutlinedIcon fontSize="small" />
      ) : item.kind === 'button' ? (
        <AdsClickOutlinedIcon fontSize="small" />
      ) : (
        <MenuGlyph name={item.icon} />
      )}
      {name}
    </Box>
  );
}

function Branches({
  items,
  parentId,
  hidden,
}: {
  items: MenuItem[];
  parentId: string | null;
  hidden: (label: string) => string;
}) {
  return sortedChildren(items, parentId).map((item) => {
    const nested = sortedChildren(items, item.id);
    return (
      <TreeItem key={item.id} itemId={String(item.id)} label={labelOf(item, hidden)}>
        {nested.length > 0 ? <Branches items={items} parentId={item.id} hidden={hidden} /> : null}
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
  const { t } = useI18n();
  return (
    <SimpleTreeView
      aria-label={t.menuTree}
      expansionTrigger="iconContainer"
      selectedItems={selectedId}
      defaultExpandedItems={items.filter((item) => item.kind === 'directory').map((item) => String(item.id))}
      onSelectedItemsChange={(_event, itemId) => {
        if (typeof itemId === 'string') onSelect(itemId);
      }}
    >
      <Branches items={items} parentId={null} hidden={t.hiddenMark} />
    </SimpleTreeView>
  );
}
