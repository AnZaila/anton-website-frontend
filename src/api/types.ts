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
  bio?: string;
  avatarConfig?: string;
  roleCode: string;
  zombieAutoAssist?: boolean;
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
  avatarConfig?: string;
  roleCode: string;
  active: boolean;
  zombieAutoAssist?: boolean;
  createdAt: string;
  pinyinXp: number;
  pinyinLessons: number;
  pinyinBestWpm: number;
};

export type CommentAuthor = {
  id: string;
  username: string;
  displayName: string;
  avatarConfig: string;
  roleCode: string;
};

export type CommentItem = {
  id: string;
  postId: string;
  parentId: string | null;
  content: string;
  deleted: boolean;
  createdAt: string;
  author: CommentAuthor;
  replyToUser: CommentAuthor | null;
  likeCount: number;
  liked: boolean;
  canDelete: boolean;
  replies: CommentItem[];
};

export type ManageCommentRow = {
  id: string;
  postId: string;
  postTitle: string;
  parentId: string | null;
  content: string;
  deleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  author: CommentAuthor;
  replyToUser: CommentAuthor | null;
  likeCount: number;
  replyCount: number;
};

export type NotificationType = 'post_like' | 'comment_like' | 'post_comment' | 'comment_reply';

export type NotificationItem = {
  id: string;
  type: NotificationType;
  excerpt: string;
  read: boolean;
  createdAt: string;
  commentId: string | null;
  actor: CommentAuthor;
  post: {
    id: string;
    title: string;
    coverUrl: string;
  } | null;
};

export type NotificationSummary = {
  unreadCount: number;
  unreadLikes: number;
  unreadComments: number;
  latest: NotificationItem | null;
};

export type NotificationFeed = Page<NotificationItem> & {
  unreadCount: number;
  unreadLikes: number;
  unreadComments: number;
};

export type ArcadeMatchPlayer = {
  id: string;
  name: string;
  username?: string;
  avatarConfig?: string;
  score?: number;
  rank?: number;
  slot?: number;
  stone?: 1 | 2;
  isWinner?: boolean;
};

export type ArcadeMatchChatEntry = {
  kind: 'chat' | 'system' | 'correct' | 'hint';
  author?: string;
  text: string;
  at?: string;
};

export type ArcadeMatchSummary = {
  id: string;
  game: 'draw-guess' | 'gomoku' | 'dawn-bay' | 'zombie-survivor';
  roomCode: string;
  winnerName: string;
  summary: string;
  players: ArcadeMatchPlayer[];
  chatCount: number;
  result: Record<string, unknown>;
  startedAt: string;
  endedAt: string;
  canDelete: boolean;
};

export type ArcadeMatchDetail = Omit<ArcadeMatchSummary, 'chatCount'> & {
  chatLogs: ArcadeMatchChatEntry[];
};

export type ManageArcadeRecordRow = {
  id: string;
  userId: string;
  user: CommentAuthor;
  totalPlays: number;
  records: {
    bestScores?: Record<string, number>;
    bestTimes?: Record<string, number>;
    bestMemoryMoves?: Record<string, number>;
    bestReactionMs?: number | null;
    gomokuWins?: number;
    drawGuessWins?: number;
    sokobanCleared?: number[];
    screwBestLevel?: number;
    arrowBestLevel?: number;
    zombieProgress?: {
      gold?: number;
      bestTimeSec?: number;
      bestKills?: number;
      bestWave?: number;
    };
    dawnBayBestLap?: number | null;
    playCounts?: Record<string, number>;
    recentPlays?: {
      id: string;
      game: string;
      metric: string;
      detail?: string;
      playedAt: string;
    }[];
    lastPlayed?: string | null;
  };
  updatedAt: string;
};

export type UserPublicProfile = {
  user: {
    id: string;
    username: string;
    displayName: string;
    bio: string;
    avatarConfig: string;
    roleCode: string;
    createdAt: string;
  };
  stats: {
    commentsCount: number;
    likesReceived: number;
    postLikesCount: number;
    pinyinXp: number;
    pinyinLessons: number;
    pinyinBestWpm: number;
  };
  recentComments: {
    id: string;
    postId: string;
    postTitle: string;
    content: string;
    likeCount: number;
    createdAt: string;
  }[];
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
  likeCount?: number;
  commentCount?: number;
  liked?: boolean;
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
