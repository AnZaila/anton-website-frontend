import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';

import { menuIcons } from '../utils/menuIcons';

export function MenuGlyph({ name }: { name: string }) {
  const Icon = menuIcons[name] ?? LinkOutlinedIcon;
  return <Icon />;
}
