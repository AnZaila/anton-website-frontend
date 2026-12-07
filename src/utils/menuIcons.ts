import type { SvgIconComponent } from '@mui/icons-material';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';
import MenuOutlinedIcon from '@mui/icons-material/MenuOutlined';
import MovieOutlinedIcon from '@mui/icons-material/MovieOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import SportsEsportsOutlinedIcon from '@mui/icons-material/SportsEsportsOutlined';
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined';

export const menuIconOptions = [
  { value: 'home', label: '主页', icon: HomeOutlinedIcon },
  { value: 'article', label: '文章', icon: ArticleOutlinedIcon },
  { value: 'work', label: '项目', icon: WorkOutlineOutlinedIcon },
  { value: 'game', label: '游戏', icon: SportsEsportsOutlinedIcon },
  { value: 'movie', label: '番剧', icon: MovieOutlinedIcon },
  { value: 'resume', label: '简历', icon: DescriptionOutlinedIcon },
  { value: 'manage', label: '管理', icon: AdminPanelSettingsOutlinedIcon },
  { value: 'menu', label: '菜单', icon: MenuOutlinedIcon },
  { value: 'person', label: '人物', icon: PersonOutlinedIcon },
  { value: 'code', label: '代码', icon: CodeOutlinedIcon },
  { value: 'link', label: '链接', icon: LinkOutlinedIcon },
] as const;

export const menuIcons: Record<string, SvgIconComponent> = Object.fromEntries(
  menuIconOptions.map((item) => [item.value, item.icon]),
);
