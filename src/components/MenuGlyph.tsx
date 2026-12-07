import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';

import { menuIconName } from '../utils/menuIconName';

export function MenuGlyph({ name }: { name: string }) {
  const icon = menuIconName(name);
  if (!icon) return <LinkOutlinedIcon />;
  return (
    <span className="material-icons-outlined" aria-hidden="true">
      {icon}
    </span>
  );
}
