import { useEffect, useMemo, useRef, useState } from 'react';
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import FavoriteBorderOutlinedIcon from '@mui/icons-material/FavoriteBorderOutlined';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';
import ReplyRoundedIcon from '@mui/icons-material/ReplyRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import ThumbUpAltOutlinedIcon from '@mui/icons-material/ThumbUpAltOutlined';
import ThumbUpAltRoundedIcon from '@mui/icons-material/ThumbUpAltRounded';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha, keyframes } from '@mui/material/styles';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useSearchParams } from 'react-router';

import { api, errorText, getJson } from '../api/client';
import type { CommentAuthor, CommentItem } from '../api/types';
import { usePermission } from '../hooks/usePermission';
import { useI18n } from '../i18n';
import { showNotice } from '../store/notice';
import { formatDate } from '../utils/format';
import { UserGeneratedAvatar } from './ColorAvatar';
import { LikeBurst } from './LikeBurst';
import { ConfirmAction } from './manage/Bits';

type ReplyTarget = {
  parentId: string;
  user: CommentAuthor;
};

const DOUYIN_RED = '#fe2c55';

const commentFocusPulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(254, 44, 85, 0.34); }
  40% { box-shadow: 0 0 0 6px rgba(254, 44, 85, 0.12); }
  100% { box-shadow: 0 0 0 0 rgba(254, 44, 85, 0); }
`;

function formatDateTime(iso: string, locale: 'zh' | 'en') {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return formatDate(iso, locale);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec >= 0 && diffSec < 60) return locale === 'en' ? 'Just now' : '刚刚';
  if (diffSec >= 60 && diffSec < 3600) {
    const mins = Math.floor(diffSec / 60);
    return locale === 'en' ? `${mins}m ago` : `${mins} 分钟前`;
  }
  if (diffSec >= 3600 && diffSec < 86400) {
    const hrs = Math.floor(diffSec / 3600);
    return locale === 'en' ? `${hrs}h ago` : `${hrs} 小时前`;
  }
  return formatDate(iso, locale);
}

export function PostComments({
  postId,
  likeCount,
  liked,
}: {
  postId: string;
  likeCount: number;
  liked: boolean;
}) {
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const client = useQueryClient();
  const session = usePermission();
  const currentUser = session.data?.user ?? null;

  const focusCommentId = searchParams.get('comment') ?? '';

  const [content, setContent] = useState('');
  const [replyTo, setReplyTo] = useState<ReplyTarget | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CommentItem | null>(null);
  const [postBurstKey, setPostBurstKey] = useState(0);
  const [commentBursts, setCommentBursts] = useState<Record<string, number>>({});
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [missingTargetId, setMissingTargetId] = useState<string | null>(null);
  const scrolledFocusRef = useRef<string>('');
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const commentsQuery = useQuery({
    queryKey: ['post-comments', postId, currentUser?.id ?? 'guest'],
    queryFn: () => getJson<{ items: CommentItem[]; total: number }>(`/comments/post/${postId}`),
  });

  const roots = commentsQuery.data?.items ?? [];

  const targetExists = useMemo(() => {
    if (!focusCommentId) return false;
    for (const root of roots) {
      if (root.id === focusCommentId && !root.deleted) return true;
      if (root.replies.some((r) => r.id === focusCommentId && !r.deleted)) return true;
    }
    return false;
  }, [focusCommentId, roots]);

  // Douyin-style auto-scroll & spotlight highlight for ?comment=<id>
  useEffect(() => {
    if (!focusCommentId) {
      setHighlightedId(null);
      setMissingTargetId(null);
      scrolledFocusRef.current = '';
      return;
    }
    if (commentsQuery.isPending || !commentsQuery.data) return;

    const focusKey = `${postId}:${focusCommentId}`;
    if (scrolledFocusRef.current === focusKey) return;
    scrolledFocusRef.current = focusKey;

    if (targetExists) {
      setMissingTargetId(null);
      setHighlightedId(focusCommentId);
      const timer = window.setTimeout(() => {
        const el = document.getElementById(`comment-${focusCommentId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 140);
      return () => window.clearTimeout(timer);
    } else {
      setHighlightedId(null);
      setMissingTargetId(focusCommentId);
      const timer = window.setTimeout(() => {
        document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 140);
      return () => window.clearTimeout(timer);
    }
  }, [focusCommentId, postId, commentsQuery.isPending, commentsQuery.data, targetExists]);

  const clearFocusComment = () => {
    setHighlightedId(null);
    setMissingTargetId(null);
    if (searchParams.has('comment')) {
      const next = new URLSearchParams(searchParams);
      next.delete('comment');
      setSearchParams(next, { replace: true });
    }
  };

  const togglePostLike = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ liked: boolean; likeCount: number }>(`/posts/${postId}/like`);
      return data;
    },
    onSuccess: (res) => {
      client.setQueryData(['post', postId], (prev: Record<string, unknown> | undefined) =>
        prev ? { ...prev, liked: res.liked, likeCount: res.likeCount } : prev,
      );
      void client.invalidateQueries({ queryKey: ['posts'] });
    },
    onError: (err) => showNotice(errorText(err)),
  });

  const createComment = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<CommentItem>(`/comments/post/${postId}`, {
        content: content.trim(),
        parentId: replyTo?.parentId ?? null,
        replyToUserId: replyTo?.user.id ?? null,
      });
      return data;
    },
    onSuccess: () => {
      setContent('');
      setReplyTo(null);
      setSubmitError(null);
      void client.invalidateQueries({ queryKey: ['post-comments', postId] });
      void client.invalidateQueries({ queryKey: ['post', postId] });
      void client.invalidateQueries({ queryKey: ['posts'] });
      showNotice(isEn ? 'Comment posted' : '评论已发布');
    },
    onError: (err) => setSubmitError(errorText(err)),
  });

  const toggleCommentLike = useMutation({
    mutationFn: async (commentId: string) => {
      const { data } = await api.post<{ liked: boolean; likeCount: number }>(`/comments/${commentId}/like`);
      return { commentId, ...data };
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['post-comments', postId] });
    },
    onError: (err) => showNotice(errorText(err)),
  });

  const softDelete = useMutation({
    mutationFn: async (commentId: string) => {
      await api.delete(`/comments/${commentId}`);
    },
    onSuccess: () => {
      setDeleteTarget(null);
      void client.invalidateQueries({ queryKey: ['post-comments', postId] });
      void client.invalidateQueries({ queryKey: ['post', postId] });
      void client.invalidateQueries({ queryKey: ['posts'] });
      showNotice(isEn ? 'Comment deleted' : '评论已删除');
    },
    onError: (err) => {
      setDeleteTarget(null);
      showNotice(errorText(err));
    },
  });

  const loginUrl = `${path('/login')}?next=${encodeURIComponent(location.pathname + location.search)}`;

  const handleReplyClick = (item: CommentItem, rootId: string) => {
    if (!currentUser) {
      showNotice(isEn ? 'Sign in to reply' : '请先登录后再回复');
      return;
    }
    setReplyTo({ parentId: rootId, user: item.author });
    setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  };

  const renderCommentNode = (item: CommentItem, rootId: string, isReply: boolean) => {
    const profileHref = path(`/u/${encodeURIComponent(item.author.username)}`);
    const isFocused = highlightedId === item.id;
    const burstKey = commentBursts[item.id] ?? 0;

    return (
      <Box
        key={item.id}
        id={`comment-${item.id}`}
        sx={(theme) => ({
          scrollMarginTop: 120,
          borderRadius: isFocused ? 2 : 0,
          px: isFocused ? 1.5 : 0,
          mx: isFocused ? -1.5 : 0,
          transition: 'background-color 260ms ease, border-color 260ms ease',
          ...(isFocused
            ? {
                bgcolor: alpha(DOUYIN_RED, theme.palette.mode === 'dark' ? 0.13 : 0.065),
                borderLeft: `3px solid ${DOUYIN_RED}`,
                animation: `${commentFocusPulse} 1.4s ease-out 2`,
              }
            : {}),
        })}
      >
        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            alignItems: 'flex-start',
            py: isReply ? 1.25 : 1.75,
          }}
        >
          <Box component={Link} to={profileHref} sx={{ flexShrink: 0, mt: 0.25, textDecoration: 'none' }}>
            <UserGeneratedAvatar
              username={item.author.username}
              avatarConfig={item.author.avatarConfig}
              size={isReply ? 30 : 36}
              circle
            />
          </Box>
          <Stack spacing={0.6} sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={0.85} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography
                component={Link}
                to={profileHref}
                variant="subtitle2"
                sx={{
                  fontWeight: 700,
                  color: 'text.primary',
                  textDecoration: 'none',
                  '&:hover': { color: 'primary.main' },
                }}
              >
                {item.author.displayName}
              </Typography>
              {item.author.roleCode === 'admin' ? (
                <Chip
                  size="small"
                  color="primary"
                  variant="outlined"
                  label={isEn ? 'Admin' : '作者 / 管理员'}
                  sx={{ height: 20, fontSize: '0.7rem' }}
                />
              ) : null}
              {isFocused ? (
                <Chip
                  size="small"
                  icon={<PushPinOutlinedIcon sx={{ fontSize: '13px !important', color: `${DOUYIN_RED} !important` }} />}
                  label={isEn ? 'Located' : '定位评论'}
                  sx={{
                    height: 20,
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    bgcolor: alpha(DOUYIN_RED, 0.14),
                    color: DOUYIN_RED,
                  }}
                />
              ) : null}
              <Typography
                variant="caption"
                sx={{ color: 'text.disabled', fontFamily: 'var(--font-mono)' }}
              >
                {formatDateTime(item.createdAt, locale)}
              </Typography>
            </Stack>

            {item.deleted ? (
              <Typography variant="body2" color="text.disabled" sx={{ fontStyle: 'italic' }}>
                {isEn ? 'This comment has been deleted.' : '该评论已删除'}
              </Typography>
            ) : (
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.7 }}>
                {isReply && item.replyToUser ? (
                  <Typography
                    component={Link}
                    to={path(`/u/${encodeURIComponent(item.replyToUser.username)}`)}
                    variant="body2"
                    sx={{
                      color: 'primary.main',
                      fontWeight: 600,
                      textDecoration: 'none',
                      mr: 0.75,
                      '&:hover': { textDecoration: 'underline' },
                    }}
                  >
                    @{item.replyToUser.displayName}
                  </Typography>
                ) : null}
                {item.content}
              </Typography>
            )}

            {!item.deleted ? (
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', pt: 0.25 }}>
                <Button
                  size="small"
                  color={item.liked ? 'primary' : 'inherit'}
                  startIcon={
                    <LikeBurst burstKey={burstKey} variant="thumb">
                      {item.liked ? (
                        <ThumbUpAltRoundedIcon sx={{ fontSize: '15px !important' }} />
                      ) : (
                        <ThumbUpAltOutlinedIcon sx={{ fontSize: '15px !important' }} />
                      )}
                    </LikeBurst>
                  }
                  disabled={toggleCommentLike.isPending}
                  onClick={() => {
                    if (!currentUser) {
                      showNotice(isEn ? 'Sign in to like comments' : '请先登录后再点赞');
                      return;
                    }
                    if (!item.liked) {
                      setCommentBursts((prev) => ({
                        ...prev,
                        [item.id]: (prev[item.id] ?? 0) + 1,
                      }));
                    }
                    toggleCommentLike.mutate(item.id);
                  }}
                  sx={{
                    minWidth: 0,
                    px: 1,
                    py: 0.25,
                    fontSize: '0.78rem',
                    overflow: 'visible',
                    color: item.liked ? 'primary.main' : 'text.secondary',
                  }}
                >
                  {item.likeCount > 0 ? item.likeCount : isEn ? 'Like' : '点赞'}
                </Button>
                <Button
                  size="small"
                  color="inherit"
                  startIcon={<ReplyRoundedIcon sx={{ fontSize: '16px !important' }} />}
                  onClick={() => handleReplyClick(item, rootId)}
                  sx={{
                    minWidth: 0,
                    px: 1,
                    py: 0.25,
                    fontSize: '0.78rem',
                    color: 'text.secondary',
                  }}
                >
                  {isEn ? 'Reply' : '回复'}
                </Button>
                {item.canDelete ? (
                  <Button
                    size="small"
                    color="error"
                    startIcon={<DeleteOutlineOutlinedIcon sx={{ fontSize: '15px !important' }} />}
                    onClick={() => setDeleteTarget(item)}
                    sx={{
                      minWidth: 0,
                      px: 1,
                      py: 0.25,
                      fontSize: '0.78rem',
                    }}
                  >
                    {isEn ? 'Delete' : '删除'}
                  </Button>
                ) : null}
              </Stack>
            ) : null}

            {!isReply && item.replies.length > 0 ? (
              <Box
                sx={(theme) => ({
                  mt: 1,
                  pl: { xs: 1.5, sm: 2 },
                  pr: 1.5,
                  py: 0.25,
                  borderRadius: 2,
                  bgcolor: alpha(theme.palette.text.primary, theme.palette.mode === 'dark' ? 0.04 : 0.025),
                  borderLeft: '2px solid',
                  borderColor: 'divider',
                })}
              >
                <Stack divider={<Divider flexItem />}>
                  {item.replies.map((reply) => renderCommentNode(reply, item.id, true))}
                </Stack>
              </Box>
            ) : null}
          </Stack>
        </Stack>
      </Box>
    );
  };

  const totalComments = commentsQuery.data?.total ?? 0;

  return (
    <Stack spacing={2.5}>
      {/* Post engagement bar */}
      <Card variant="outlined" className="reveal-up" sx={{ overflow: 'visible' }}>
        <CardContent sx={{ py: 2, px: { xs: 2.5, sm: 3.5 }, '&:last-child': { pb: 2 } }}>
          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 1.5 }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <Button
                variant={liked ? 'contained' : 'outlined'}
                color={liked ? 'error' : 'inherit'}
                startIcon={
                  <LikeBurst burstKey={postBurstKey} variant="heart">
                    {liked ? <FavoriteRoundedIcon /> : <FavoriteBorderOutlinedIcon />}
                  </LikeBurst>
                }
                disabled={togglePostLike.isPending}
                onClick={() => {
                  if (!currentUser) {
                    showNotice(isEn ? 'Sign in to like this post' : '请先登录后再为文章点赞');
                    return;
                  }
                  if (!liked) {
                    setPostBurstKey((k) => k + 1);
                  }
                  togglePostLike.mutate();
                }}
                sx={{
                  borderRadius: 999,
                  px: 2.25,
                  overflow: 'visible',
                  borderColor: liked ? undefined : 'divider',
                  ...(liked ? { bgcolor: DOUYIN_RED, '&:hover': { bgcolor: '#e02348' } } : {}),
                }}
              >
                {liked ? (isEn ? 'Liked' : '已赞') : isEn ? 'Like' : '点赞'} · {likeCount}
              </Button>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: 'text.secondary', pl: 0.5 }}>
                <ChatBubbleOutlineOutlinedIcon sx={{ fontSize: 18 }} />
                <Typography variant="body2" sx={{ fontFamily: 'var(--font-mono)' }}>
                  {isEn ? `${totalComments} comments` : `${totalComments} 条评论`}
                </Typography>
              </Stack>
            </Stack>
            {!currentUser ? (
              <Button component={Link} to={loginUrl} size="small" variant="text">
                {isEn ? 'Sign in to join the discussion' : '登录后参与点赞与评论'}
              </Button>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      {/* Comments card */}
      <Card variant="outlined" className="reveal-up" id="comments" sx={{ scrollMarginTop: 100 }}>
        <CardContent sx={{ p: { xs: 2.5, sm: 3.5 }, '&:last-child': { pb: { xs: 2.5, sm: 3.5 } } }}>
          <Stack spacing={2.5}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {isEn ? 'Comments' : '评论区'}
                </Typography>
                <Chip
                  size="small"
                  variant="outlined"
                  label={`${totalComments}`}
                  sx={{ fontFamily: 'var(--font-mono)' }}
                />
              </Stack>
              {highlightedId ? (
                <Chip
                  size="small"
                  label={isEn ? 'Showing located comment' : '已定位到指定评论'}
                  onDelete={clearFocusComment}
                  deleteIcon={<CloseRoundedIcon fontSize="small" />}
                  sx={{
                    bgcolor: alpha(DOUYIN_RED, 0.12),
                    color: DOUYIN_RED,
                    fontWeight: 600,
                    '& .MuiChip-deleteIcon': { color: DOUYIN_RED },
                  }}
                />
              ) : null}
            </Stack>

            {missingTargetId ? (
              <Alert severity="info" onClose={clearFocusComment}>
                {isEn ? 'The linked comment was deleted and is no longer visible.' : '对应的评论已被删除，暂无法定位展示。'}
              </Alert>
            ) : null}

            {/* Composer */}
            {currentUser ? (
              <Stack
                component="form"
                spacing={1.25}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!content.trim()) return;
                  createComment.mutate();
                }}
              >
                {replyTo ? (
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Chip
                      size="small"
                      color="primary"
                      variant="outlined"
                      label={isEn ? `Replying to @${replyTo.user.displayName}` : `回复 @${replyTo.user.displayName}`}
                      onDelete={() => setReplyTo(null)}
                      deleteIcon={<CloseRoundedIcon fontSize="small" />}
                    />
                  </Stack>
                ) : null}
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
                  <Box sx={{ display: { xs: 'none', sm: 'block' }, mt: 0.5 }}>
                    <UserGeneratedAvatar
                      username={currentUser.username}
                      avatarConfig={currentUser.avatarConfig}
                      size={36}
                      circle
                    />
                  </Box>
                  <Stack spacing={1} sx={{ flex: 1 }}>
                    <TextField
                      inputRef={inputRef}
                      fullWidth
                      multiline
                      minRows={2}
                      maxRows={6}
                      placeholder={
                        replyTo
                          ? isEn
                            ? `Reply to @${replyTo.user.displayName}...`
                            : `回复 @${replyTo.user.displayName}...`
                          : isEn
                            ? 'Write a comment...'
                            : '写下你的想法...'
                      }
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      slotProps={{ htmlInput: { maxLength: 1000 } }}
                    />
                    {submitError ? <Alert severity="error">{submitError}</Alert> : null}
                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'var(--font-mono)' }}>
                        {content.length} / 1000
                      </Typography>
                      <Button
                        type="submit"
                        variant="contained"
                        size="small"
                        endIcon={<SendRoundedIcon fontSize="small" />}
                        disabled={createComment.isPending || !content.trim()}
                      >
                        {replyTo ? (isEn ? 'Post Reply' : '发布回复') : isEn ? 'Post Comment' : '发表评论'}
                      </Button>
                    </Stack>
                  </Stack>
                </Stack>
              </Stack>
            ) : (
              <Box
                sx={(theme) => ({
                  p: 2.25,
                  borderRadius: 2,
                  border: '1px dashed',
                  borderColor: 'divider',
                  bgcolor: alpha(theme.palette.text.primary, theme.palette.mode === 'dark' ? 0.03 : 0.02),
                  textAlign: 'center',
                })}
              >
                <Stack spacing={1.25} sx={{ alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    {isEn ? 'Sign in to leave a comment, reply, or like.' : '登录后即可发表评论、回复互动与点赞。'}
                  </Typography>
                  <Button component={Link} to={loginUrl} variant="contained" size="small">
                    {isEn ? 'Sign In' : '去登录'}
                  </Button>
                </Stack>
              </Box>
            )}

            <Divider />

            {/* List */}
            {commentsQuery.isPending ? (
              <Stack spacing={2}>
                <Skeleton variant="rounded" height={64} />
                <Skeleton variant="rounded" height={64} />
              </Stack>
            ) : commentsQuery.isError ? (
              <Alert severity="error">{errorText(commentsQuery.error)}</Alert>
            ) : roots.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
                {isEn ? 'No comments yet. Be the first to share your thoughts!' : '还没有评论，来抢个沙发吧！'}
              </Typography>
            ) : (
              <Stack divider={<Divider flexItem />}>
                {roots.map((root) => renderCommentNode(root, root.id, false))}
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>

      <ConfirmAction
        open={Boolean(deleteTarget)}
        pending={softDelete.isPending}
        title={isEn ? 'Delete comment?' : '删除这条评论？'}
        body={
          isEn
            ? 'The comment will be soft-deleted and hidden from public view.'
            : '评论将被软删除并从前台隐藏，管理员可在后台评论管理中查看或恢复。'
        }
        confirmLabel={isEn ? 'Delete' : '确认删除'}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) softDelete.mutate(deleteTarget.id);
        }}
      />
    </Stack>
  );
}
