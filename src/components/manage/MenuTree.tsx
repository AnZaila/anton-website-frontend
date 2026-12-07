import { SimpleTreeView } from '@mui/x-tree-view/SimpleTreeView';
import { TreeItem } from '@mui/x-tree-view/TreeItem';

import type { MenuItem, MenuPlacement } from '../../api/types';

const groups = [
  { id: 'group-site', placement: 'site', label: '站点导航' },
  { id: 'group-manage', placement: 'manage', label: '管理分区' },
] as const;

function level(items: MenuItem[], placement: MenuPlacement, parentId: number | null) {
  return items
    .filter((item) => item.placement === placement && item.parentId === parentId)
    .sort((left, right) => left.sortOrder - right.sortOrder || left.id - right.id);
}

function Branches({
  items,
  placement,
  parentId,
}: {
  items: MenuItem[];
  placement: MenuPlacement;
  parentId: number | null;
}) {
  return level(items, placement, parentId).map((item) => {
    const nested = level(items, placement, item.id);
    return (
      <TreeItem key={item.id} itemId={String(item.id)} label={item.visible ? item.label : `${item.label}（隐藏）`}>
        {nested.length > 0 ? <Branches items={items} placement={placement} parentId={item.id} /> : null}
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
      selectedItems={selectedId}
      defaultExpandedItems={groups.map((group) => group.id)}
      onSelectedItemsChange={(_event, itemId) => {
        if (typeof itemId === 'string') onSelect(itemId);
      }}
    >
      {groups.map((group) => (
        <TreeItem key={group.id} itemId={group.id} label={group.label}>
          <Branches items={items} placement={group.placement} parentId={null} />
        </TreeItem>
      ))}
    </SimpleTreeView>
  );
}
