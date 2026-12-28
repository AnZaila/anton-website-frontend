export type Role = {
  id: string;
  code: string;
  name: string;
  builtin: boolean;
  menuIds: string[];
  permissions: string[];
};

export type MenuKind = 'directory' | 'menu' | 'button';

export type AuthUser = {
  id: string;
  username: string;
  displayName: string;
  email: string;
  roleCode: string;
};

export type Session = {
  user: AuthUser | null;
  roles: string[];
  permissions: string[];
  registrationEnabled: boolean;
};

export type AuthResponse = Session & {
  token: string;
};

export type AdminUserRow = {
  id: string;
  username: string;
  displayName: string;
  email: string;
  roleCode: string;
  active: boolean;
  createdAt: string;
  pinyinXp: number;
  pinyinLessons: number;
  pinyinBestWpm: number;
};

export type MenuItem = {
  id: string;
  label: string;
  path: string;
  icon: string;
  kind: MenuKind;
  permissionCode: string;
  parentId: string | null;
  sortOrder: number;
  visible: boolean;
};

export type Profile = {
  id: string;
  name: string;
  title: string;
  bio: string;
  location: string;
  email: string;
  github: string;
  avatarUrl: string;
  logoUrl: string;
  updatedAt: string;
};

export type Skill = {
  id: string;
  name: string;
  category: string;
  level: number;
  iconUrl: string;
  url: string;
  sortOrder: number;
};

export type Post = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content?: string;
  coverUrl: string;
  tags: string[];
  published: boolean;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type Project = {
  id: string;
  name: string;
  summary: string;
  description: string;
  url: string;
  repoUrl: string;
  tags: string[];
  coverUrl: string;
  featured: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type Game = {
  id: string;
  title: string;
  coverUrl: string;
  url: string;
  description: string;
  status: string;
  platform: string;
  rating: number | null;
  price: string;
  releasedAt: string | null;
  playedAt: string | null;
  developer: string;
  publisher: string;
  tags: string[];
  images: string[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type Anime = {
  id: string;
  title: string;
  coverUrl: string;
  url: string;
  description: string;
  status: string;
  episodes: number | null;
  rating: number | null;
  releasedAt: string | null;
  tags: string[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type Resume = {
  id: string;
  content: string;
  pdfUrl: string;
  pdfName: string;
  updatedAt: string;
};

export type Place = {
  id: string;
  name: string;
  note: string;
  latitude: number;
  longitude: number;
  visitedAt: string | null;
  images: string[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};

export type MarqueeItem = {
  id: string;
  name: string;
  imageUrl: string;
  url: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type HomePayload = {
  profile: Profile;
  skills: Skill[];
  projects: Project[];
  posts: Post[];
  playing: Game | null;
  watching: Anime | null;
  place: Place | null;
  marquees: MarqueeItem[];
};
