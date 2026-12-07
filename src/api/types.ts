export type Role = {
  id: number;
  code: string;
  name: string;
};

export type MenuPlacement = 'site' | 'manage';

export type MenuItem = {
  id: number;
  label: string;
  path: string;
  icon: string;
  placement: MenuPlacement;
  parentId: number | null;
  sortOrder: number;
  visible: boolean;
  roles: Role[];
};

export type Profile = {
  id: number;
  name: string;
  title: string;
  bio: string;
  location: string;
  email: string;
  github: string;
  avatarUrl: string;
  updatedAt: string;
};

export type Skill = {
  id: number;
  name: string;
  category: string;
  level: number;
  iconUrl: string;
  sortOrder: number;
};

export type Post = {
  id: number;
  title: string;
  slug: string;
  summary: string;
  content?: string;
  coverUrl: string;
  published: boolean;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type Project = {
  id: number;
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
  id: number;
  title: string;
  coverUrl: string;
  description: string;
  status: string;
  platform: string;
  rating: number | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type Anime = {
  id: number;
  title: string;
  coverUrl: string;
  description: string;
  status: string;
  episodes: number | null;
  rating: number | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type Resume = {
  id: number;
  content: string;
  pdfUrl: string;
  pdfName: string;
  updatedAt: string;
};

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};

export type HomePayload = {
  profile: Profile;
  skills: Skill[];
  projects: Project[];
  posts: Post[];
  playing: Game | null;
  watching: Anime | null;
};
