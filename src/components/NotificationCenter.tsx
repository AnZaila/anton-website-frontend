import { useEffect, useRef, useState } from 'react';
import ChatBubbleRoundedIcon from '@mui/icons-material/ChatBubbleRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Popover from '@mui/material/Popover';
import Skeleton from '@mui/material/Skeleton';
import Slide from '@mui/material/Slide';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';

import { api, errorText, getJson, mediaSrc } from '../api/client';
import type { NotificationFeed, NotificationItem, NotificationSummary, NotificationType } from '../api/types';
import { usePermission } from '../hooks/usePermission';
import { useI18n } from '../i18n';
import { showNotice } from '../store/notice';
import { formatDate } from '../utils/format';
import { lineClamp } from '../utils/lineClamp';
import { UserGeneratedAvatar } from './ColorAvatar';

export type NotificationCategory = 'all' | 'likes' | 'comments';

const DOUYIN_RED = '#fe2c55';

export function formatRelativeTime(iso: string, locale: 'zh' | 'en') {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return formatDate(iso, locale);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec >= 0 && diffSec < 60) return locale === 'en' ? 'Just now' : '刚刚';
  if (diffSec >= 60 && diffSec < 3600) {
    const mins = Math.floor(diffSec / 60);
    return locale === 'en' ? `${mins}m ago` : `${mins}分钟前`;
  }
  if (diffSec >= 3600 && diffSec < 86400) {
    const hrs = Math.floor(diffSec / 3600);
    return locale === 'en' ? `${hrs}h ago` : `${hrs}小时前`;
  }
  if (diffSec >= 86400 && diffSec < 86400 * 7) {
    const days = Math.floor(diffSec / 86400);
    return locale === 'en' ? `${days}d ago` : `${days}天前`;
  }
  return formatDate(iso, locale);
}

export function notificationActionText(type: NotificationType, isEn: boolean) {
  switch (type) {
    case 'post_like':
      return isEn ? 'liked your post' : '赞了你的文章';
    case 'comment_like':
      return isEn ? 'liked your comment' : '赞了你的评论';
    case 'post_comment':
      return isEn ? 'commented on your post' : '评论了你的文章';
    case 'comment_reply':
      return isEn ? 'replied to your comment' : '回复了你的评论';
    default:
      return isEn ? 'interacted with you' : '与你互动了';
  }
}

export function isLikeType(type: NotificationType) {
  return type === 'post_like' || type === 'comment_like';
}

export function notificationTargetHref(item: NotificationItem, pathFn: (p: string) => string) {
  if (!item.post) return pathFn('/notifications');
  const base = pathFn(`/posts/${item.post.id}`);
  if (item.commentId) {
    return `${base}?comment=${encodeURIComponent(item.commentId)}#comments`;
  }
  return item.type === 'post_like' ? base : `${base}#comments`;
}

export function AvatarWithTypeBadge({
  item,
  size = 42,
}: {
  item: NotificationItem;
  size?: number;
}) {
  const like = isLikeType(item.type);
  const badgeSize = Math.max(16, Math.round(size * 0.42));
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <UserGeneratedAvatar
        username={item.actor.username}
        avatarConfig={item.actor.avatarConfig}
        size={size}
        circle
      />
      <Box
        sx={{
          position: 'absolute',
          right: -2,
          bottom: -2,
          width: badgeSize,
          height: badgeSize,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          bgcolor: like ? DOUYIN_RED : 'primary.main',
          color: '#fff',
          border: '2px solid',
          borderColor: 'background.paper',
          boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
        }}
      >
        {like ? (
          <FavoriteRoundedIcon sx={{ fontSize: Math.round(badgeSize * 0.6) }} />
        ) : (
          <ChatBubbleRoundedIcon sx={{ fontSize: Math.round(badgeSize * 0.54) }} />
        )}
      </Box>
    </Box>
  );
}

export function NotificationRow({
  item,
  compact = false,
  onOpen,
  onDismiss,
}: {
  item: NotificationItem;
  compact?: boolean;
  onOpen: (item: NotificationItem) => void;
  onDismiss?: (id: string) => void;
}) {
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  const like = isLikeType(item.type);

  return (
    <Box
      role="button"
      tabIndex={0}
      onClick={() => onOpen(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(item);
        }
      }}
      sx={(theme) => ({
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: compact ? 2 : 2.5,
        py: compact ? 1.35 : 1.75,
        cursor: 'pointer',
        textAlign: 'left',
        transition: 'background-color 160ms ease',
        bgcolor: item.read
          ? 'transparent'
          : alpha(
              like ? DOUYIN_RED : theme.palette.primary.main,
              theme.palette.mode === 'dark' ? 0.08 : 0.045,
            ),
        '&:hover': {
          bgcolor: alpha(theme.palette.text.primary, theme.palette.mode === 'dark' ? 0.06 : 0.04),
          '& .notif-dismiss-btn': { opacity: 1 },
        },
      })}
    >
      {/* Left: Douyin-style avatar with floating heart/chat corner badge */}
      <Box
        component={Link}
        to={path(`/u/${encodeURIComponent(item.actor.username)}`)}
        onClick={(e) => e.stopPropagation()}
        sx={{ textDecoration: 'none', flexShrink: 0 }}
      >
        <AvatarWithTypeBadge item={item} size={compact ? 42 : 46} />
      </Box>

      {/* Center: Actor + action + excerpt + relative time */}
      <Stack spacing={0.35} sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center', minWidth: 0 }}>
          {!item.read ? (
            <Box
              component="span"
              sx={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                bgcolor: DOUYIN_RED,
                flexShrink: 0,
              }}
            />
          ) : null}
          <Typography
            variant="body2"
            sx={{
              fontWeight: 700,
              color: 'text.primary',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {item.actor.displayName}
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            {notificationActionText(item.type, isEn)}
          </Typography>
        </Stack>

        {item.excerpt ? (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              ...lineClamp(2),
              fontSize: '0.82rem',
              lineHeight: 1.45,
              pl: item.type === 'comment_like' ? 0.9 : 0,
              borderLeft: item.type === 'comment_like' ? '2px solid' : 'none',
              borderColor: 'divider',
            }}
          >
            {item.excerpt}
          </Typography>
        ) : item.post ? (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ ...lineClamp(1), fontSize: '0.78rem' }}
          >
            《{item.post.title}》
          </Typography>
        ) : null}

        <Typography
          variant="caption"
          sx={{ color: 'text.disabled', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}
        >
          {formatRelativeTime(item.createdAt, locale)}
        </Typography>
      </Stack>

      {/* Right: Douyin-style post cover thumbnail or text-card preview */}
      {item.post ? (
        item.post.coverUrl ? (
          <Box
            component="img"
            src={mediaSrc(item.post.coverUrl)}
            alt={item.post.title}
            sx={{
              width: compact ? 48 : 54,
              height: compact ? 48 : 54,
              borderRadius: 1.75,
              objectFit: 'cover',
              flexShrink: 0,
              border: '1px solid',
              borderColor: 'divider',
            }}
          />
        ) : (
          <Box
            sx={(theme) => ({
              width: compact ? 52 : 60,
              height: compact ? 48 : 54,
              borderRadius: 1.75,
              p: 0.75,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: alpha(theme.palette.text.primary, theme.palette.mode === 'dark' ? 0.05 : 0.035),
            })}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                ...lineClamp(3),
                fontSize: '0.66rem',
                lineHeight: 1.25,
                textAlign: 'center',
                wordBreak: 'break-all',
              }}
            >
              {item.post.title}
            </Typography>
          </Box>
        )
      ) : null}

      {onDismiss ? (
        <IconButton
          className="notif-dismiss-btn"
          size="small"
          aria-label={isEn ? 'Dismiss' : '移除通知'}
          onClick={(e) => {
            e.stopPropagation();
            onDismiss(item.id);
          }}
          sx={{
            position: 'absolute',
            top: 4,
            right: 4,
            p: 0.35,
            opacity: 0,
            transition: 'opacity 140ms ease',
            bgcolor: 'background.paper',
            boxShadow: 1,
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          <CloseRoundedIcon sx={{ fontSize: 13 }} />
        </IconButton>
      ) : null}
    </Box>
  );
}

export function NotificationCenter() {
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  const navigate = useNavigate();
  const client = useQueryClient();
  const session = usePermission();
  const user = session.data?.user ?? null;

  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [category, setCategory] = useState<NotificationCategory>('all');
  const [toastItem, setToastItem] = useState<NotificationItem | null>(null);
  const seenLatestIdRef = useRef<string | null | undefined>(undefined);
  const toastTimerRef = useRef<number | null>(null);

  const open = Boolean(anchor);

  const summaryQuery = useQuery({
    queryKey: ['notifications', 'summary', user?.id ?? 'guest'],
    queryFn: () => getJson<NotificationSummary>('/notifications/summary'),
    enabled: Boolean(user),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const listQuery = useQuery({
    queryKey: ['notifications', 'feed', user?.id ?? 'guest', category],
    queryFn: () =>
      getJson<NotificationFeed>(`/notifications?category=${category}&page=1&pageSize=15`),
    enabled: Boolean(user) && open,
  });

  // Reset seen tracker on account change
  useEffect(() => {
    seenLatestIdRef.current = undefined;
    setToastItem(null);
  }, [user?.id]);

  // Douyin-style live floating toast when a brand-new unread notification arrives
  useEffect(() => {
    if (!summaryQuery.data) return;
    const latest = summaryQuery.data.latest;
    const latestId = latest?.id ?? null;

    if (seenLatestIdRef.current === undefined) {
      seenLatestIdRef.current = latestId;
      return;
    }
    if (latest && latestId !== seenLatestIdRef.current) {
      seenLatestIdRef.current = latestId;
      if (!open) {
        setToastItem(latest);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => {
          setToastItem(null);
        }, 5000);
      }
      void client.invalidateQueries({ queryKey: ['notifications', 'feed'] });
    }
  }, [summaryQuery.data, open, client]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: async (cat: NotificationCategory) => {
      await api.post('/notifications/read-all', { category: cat });
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['notifications'] });
      showNotice(isEn ? 'Marked as read' : '已全部标为已读');
    },
    onError: (err) => showNotice(errorText(err)),
  });

  const dismissMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/notifications/${id}`);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => showNotice(errorText(err)),
  });

  if (!user) return null;

  const unreadCount = summaryQuery.data?.unreadCount ?? 0;
  const unreadLikes = summaryQuery.data?.unreadLikes ?? 0;
  const unreadComments = summaryQuery.data?.unreadComments ?? 0;

  const handleOpenNotification = (item: NotificationItem) => {
    if (!item.read) {
      markReadMutation.mutate(item.id);
    }
    setAnchor(null);
    setToastItem(null);
    navigate(notificationTargetHref(item, path));
  };

  const tabs: { key: NotificationCategory; label: string; count: number; icon?: 'heart' | 'chat' }[] = [
    { key: 'all', label: isEn ? 'All' : '全部消息', count: unreadCount },
    { key: 'likes', label: isEn ? 'Likes' : '赞', count: unreadLikes, icon: 'heart' },
    { key: 'comments', label: isEn ? 'Comments' : '评论', count: unreadComments, icon: 'chat' },
  ];

  return (
    <>
      <Tooltip title={isEn ? 'Notifications' : '互动通知'}>
        <IconButton
          color="inherit"
          aria-label={isEn ? 'Notifications' : '互动通知'}
          onClick={(e) => {
            setAnchor(e.currentTarget);
            setToastItem(null);
          }}
          sx={{
            position: 'relative',
            '& svg': { transition: 'transform 220ms ease' },
            '&:hover svg': { transform: 'scale(1.08)' },
          }}
        >
          <Badge
            badgeContent={unreadCount}
            max={99}
            sx={{
              '& .MuiBadge-badge': {
                bgcolor: DOUYIN_RED,
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.68rem',
                minWidth: 17,
                height: 17,
                padding: '0 4px',
              },
            }}
          >
            {unreadCount > 0 ? (
              <NotificationsOutlinedIcon fontSize="small" />
            ) : (
              <NotificationsNoneOutlinedIcon fontSize="small" />
            )}
          </Badge>
        </IconButton>
      </Tooltip>

      {/* Douyin-style notification popover */}
      <Popover
        open={open}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        disableScrollLock
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              mt: 1.25,
              width: { xs: 'calc(100vw - 24px)', sm: 416 },
              maxWidth: 'calc(100vw - 24px)',
              borderRadius: 3,
              overflow: 'hidden',
              border: '1px solid',
              borderColor: 'divider',
              backgroundImage: 'none',
            },
          },
        }}
      >
        {/* Header */}
        <Stack
          direction="row"
          sx={{
            px: 2,
            pt: 1.75,
            pb: 1.25,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {isEn ? 'Notifications' : '互动消息'}
            </Typography>
            {unreadCount > 0 ? (
              <Chip
                size="small"
                label={isEn ? `${unreadCount} new` : `${unreadCount} 条未读`}
                sx={{
                  height: 20,
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  bgcolor: alpha(DOUYIN_RED, 0.14),
                  color: DOUYIN_RED,
                }}
              />
            ) : null}
          </Stack>
          <Button
            size="small"
            color="inherit"
            startIcon={<DoneAllRoundedIcon sx={{ fontSize: '15px !important' }} />}
            disabled={unreadCount === 0 || markAllMutation.isPending}
            onClick={() => markAllMutation.mutate(category)}
            sx={{ fontSize: '0.76rem', color: 'text.secondary', minWidth: 0, px: 1 }}
          >
            {isEn ? 'Read all' : '全部已读'}
          </Button>
        </Stack>

        {/* Douyin-style category pill tabs */}
        <Stack direction="row" spacing={0.75} sx={{ px: 2, pb: 1.35 }}>
          {tabs.map((tab) => {
            const active = category === tab.key;
            return (
              <Button
                key={tab.key}
                size="small"
                onClick={() => setCategory(tab.key)}
                sx={(theme) => ({
                  borderRadius: 999,
                  px: 1.4,
                  py: 0.45,
                  minHeight: 30,
                  fontSize: '0.8rem',
                  fontWeight: active ? 700 : 500,
                  gap: 0.55,
                  color: active ? 'text.primary' : 'text.secondary',
                  bgcolor: active
                    ? alpha(theme.palette.text.primary, theme.palette.mode === 'dark' ? 0.14 : 0.09)
                    : 'transparent',
                  '&:hover': {
                    bgcolor: alpha(theme.palette.text.primary, theme.palette.mode === 'dark' ? 0.1 : 0.06),
                  },
                })}
              >
                {tab.icon === 'heart' ? (
                  <FavoriteRoundedIcon sx={{ fontSize: 14, color: DOUYIN_RED }} />
                ) : tab.icon === 'chat' ? (
                  <ChatBubbleRoundedIcon sx={{ fontSize: 13, color: 'primary.main' }} />
                ) : null}
                <span>{tab.label}</span>
                {tab.count > 0 ? (
                  <Box
                    component="span"
                    sx={{
                      px: 0.65,
                      minWidth: 16,
                      height: 16,
                      borderRadius: 999,
                      bgcolor: DOUYIN_RED,
                      color: '#fff',
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {tab.count > 99 ? '99+' : tab.count}
                  </Box>
                ) : null}
              </Button>
            );
          })}
        </Stack>

        <Divider />

        {/* Notification feed */}
        <Box sx={{ maxHeight: 420, overflowY: 'auto' }}>
          {listQuery.isPending ? (
            <Stack spacing={1.5} sx={{ p: 2 }}>
              {[0, 1, 2].map((idx) => (
                <Stack key={idx} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  <Skeleton variant="circular" width={42} height={42} />
                  <Stack spacing={0.5} sx={{ flex: 1 }}>
                    <Skeleton width="65%" height={18} />
                    <Skeleton width="90%" height={16} />
                  </Stack>
                  <Skeleton variant="rounded" width={48} height={48} />
                </Stack>
              ))}
            </Stack>
          ) : listQuery.data && listQuery.data.items.length > 0 ? (
            <Stack divider={<Divider flexItem />}>
              {listQuery.data.items.map((item) => (
                <NotificationRow
                  key={item.id}
                  item={item}
                  compact
                  onOpen={handleOpenNotification}
                  onDismiss={(id) => dismissMutation.mutate(id)}
                />
              ))}
            </Stack>
          ) : (
            <Stack spacing={1} sx={{ py: 5.5, px: 3, alignItems: 'center', textAlign: 'center' }}>
              <NotificationsNoneOutlinedIcon sx={{ fontSize: 36, color: 'text.disabled' }} />
              <Typography variant="body2" color="text.secondary">
                {category === 'likes'
                  ? isEn
                    ? 'No likes yet'
                    : '还没有收到点赞通知'
                  : category === 'comments'
                    ? isEn
                      ? 'No comments or replies yet'
                      : '还没有收到评论与回复通知'
                    : isEn
                      ? 'You are all caught up'
                      : '暂时没有新的互动消息'}
              </Typography>
            </Stack>
          )}
        </Box>

        <Divider />
        <Box sx={{ px: 2, py: 1, textAlign: 'center' }}>
          <Button
            component={Link}
            to={path('/notifications')}
            size="small"
            fullWidth
            color="inherit"
            onClick={() => setAnchor(null)}
            sx={{ fontSize: '0.8rem', color: 'text.secondary' }}
          >
            {isEn ? 'View all notifications' : '查看全部消息'}
          </Button>
        </Box>
      </Popover>

      {/* Douyin-style live floating notification toast banner */}
      <Slide direction="left" in={Boolean(toastItem)} mountOnEnter unmountOnExit>
        <Paper
          elevation={8}
          onClick={() => {
            if (toastItem) handleOpenNotification(toastItem);
          }}
          sx={(theme) => ({
            position: 'fixed',
            top: { xs: 84, sm: 92 },
            right: { xs: 12, sm: 24 },
            zIndex: theme.zIndex.snackbar + 5,
            width: { xs: 'calc(100vw - 24px)', sm: 340 },
            p: 1.5,
            borderRadius: 3,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'var(--surface-elevated)',
            backdropFilter: 'blur(16px)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
          })}
        >
          {toastItem ? (
            <>
              <AvatarWithTypeBadge item={toastItem} size={40} />
              <Stack spacing={0.25} sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 700, ...lineClamp(1) }}>
                  {toastItem.actor.displayName}{' '}
                  <Box component="span" sx={{ fontWeight: 400, color: 'text.secondary' }}>
                    {notificationActionText(toastItem.type, isEn)}
                  </Box>
                </Typography>
                {toastItem.excerpt || toastItem.post ? (
                  <Typography variant="caption" color="text.secondary" sx={lineClamp(1)}>
                    {toastItem.excerpt || `《${toastItem.post?.title}》`}
                  </Typography>
                ) : null}
              </Stack>
              <IconButton
                size="small"
                aria-label={isEn ? 'Close' : '关闭'}
                onClick={(e) => {
                  e.stopPropagation();
                  setToastItem(null);
                }}
              >
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </>
          ) : null}
        </Paper>
      </Slide>
    </>
  );
}
