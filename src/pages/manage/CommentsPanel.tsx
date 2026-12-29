import { useState } from 'react';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import RestoreOutlinedIcon from '@mui/icons-material/RestoreOutlined';
import ThumbUpAltOutlinedIcon from '@mui/icons-material/ThumbUpAltOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';

import { api, errorText, getJson } from '../../api/client';
import type { ManageCommentRow, Page } from '../../api/types';
import { UserGeneratedAvatar } from '../../components/ColorAvatar';
import { Pager } from '../../components/Pager';
import { SearchField } from '../../components/SearchField';
import { CardListSkeleton } from '../../components/Skeletons';
import { EmptyBlock, ErrorBlock } from '../../components/StateView';
import { ConfirmAction } from '../../components/manage/Bits';
import { usePermission } from '../../hooks/usePermission';
import { useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';
import { formatDate } from '../../utils/format';

type StatusFilter = 'all' | 'active' | 'deleted';

export function CommentsPanel() {
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  const client = useQueryClient();
  const session = usePermission();
  const canWrite = session.has('comments:write') || Boolean(session.data?.roles.includes('admin'));

  const [status, setStatus] = useState<StatusFilter>('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<ManageCommentRow | null>(null);

  const query = useQuery({
    queryKey: ['manage-comments', status, q, page],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '12',
        status,
      });
      if (q.trim()) params.set('q', q.trim());
      return getJson<Page<ManageCommentRow>>(`/comments/manage?${params}`);
    },
  });

  const softDelete = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/comments/${id}`);
    },
    onSuccess: () => {
      setDeleteTarget(null);
      void client.invalidateQueries({ queryKey: ['manage-comments'] });
      void client.invalidateQueries({ queryKey: ['post-comments'] });
      void client.invalidateQueries({ queryKey: ['posts'] });
      showNotice(isEn ? 'Comment soft-deleted' : '评论已软删除');
    },
    onError: (err) => {
      setDeleteTarget(null);
      showNotice(errorText(err));
    },
  });

  const restore = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/comments/${id}/restore`);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['manage-comments'] });
      void client.invalidateQueries({ queryKey: ['post-comments'] });
      void client.invalidateQueries({ queryKey: ['posts'] });
      showNotice(isEn ? 'Comment restored' : '评论已恢复');
    },
    onError: (err) => showNotice(errorText(err)),
  });

  const statusChips: { key: StatusFilter; label: string }[] = [
    { key: 'all', label: isEn ? 'All' : '全部' },
    { key: 'active', label: isEn ? 'Active' : '正常' },
    { key: 'deleted', label: isEn ? 'Soft-deleted' : '已软删' },
  ];

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
      >
        <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap' }}>
          {statusChips.map((chip) => (
            <Chip
              key={chip.key}
              size="small"
              label={chip.label}
              color={status === chip.key ? 'primary' : 'default'}
              variant={status === chip.key ? 'filled' : 'outlined'}
              onClick={() => {
                setStatus(chip.key);
                setPage(1);
              }}
            />
          ))}
        </Stack>
        <SearchField
          label={isEn ? 'Search comments, user, post...' : '搜索评论内容、用户、文章'}
          value={q}
          onChange={(val) => {
            setQ(val);
            setPage(1);
          }}
        />
      </Stack>

      {query.isPending ? <CardListSkeleton /> : null}
      {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}
      {query.data && query.data.items.length === 0 ? (
        <EmptyBlock>{isEn ? 'No matching comments.' : '暂无符合条件的评论。'}</EmptyBlock>
      ) : null}

      <Stack spacing={1.5}>
        {query.data?.items.map((row) => (
          <Card
            key={row.id}
            variant="outlined"
            sx={{
              opacity: row.deleted ? 0.72 : 1,
              borderStyle: row.deleted ? 'dashed' : 'solid',
            }}
          >
            <CardContent sx={{ p: 2.25, '&:last-child': { pb: 2.25 } }}>
              <Stack spacing={1.25}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1.5}
                  sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
                >
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
                    <Box
                      component={Link}
                      to={path(`/u/${encodeURIComponent(row.author.username)}`)}
                      sx={{ flexShrink: 0, textDecoration: 'none' }}
                    >
                      <UserGeneratedAvatar
                        username={row.author.username}
                        avatarConfig={row.author.avatarConfig}
                        size={34}
                        circle
                      />
                    </Box>
                    <Stack spacing={0.25} sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                        <Typography
                          component={Link}
                          to={path(`/u/${encodeURIComponent(row.author.username)}`)}
                          variant="subtitle2"
                          sx={{ fontWeight: 700, color: 'text.primary', textDecoration: 'none', '&:hover': { color: 'primary.main' } }}
                        >
                          {row.author.displayName}
                        </Typography>
                        <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'var(--font-mono)' }}>
                          @{row.author.username}
                        </Typography>
                        {row.deleted ? (
                          <Chip
                            size="small"
                            color="error"
                            variant="outlined"
                            label={isEn ? 'Soft-deleted' : '已软删'}
                            sx={{ height: 20, fontSize: '0.7rem' }}
                          />
                        ) : (
                          <Chip
                            size="small"
                            color="success"
                            variant="outlined"
                            label={isEn ? 'Active' : '正常'}
                            sx={{ height: 20, fontSize: '0.7rem' }}
                          />
                        )}
                        {row.parentId ? (
                          <Chip
                            size="small"
                            variant="outlined"
                            label={
                              row.replyToUser
                                ? `${isEn ? 'Reply' : '回复'} @${row.replyToUser.displayName}`
                                : isEn
                                  ? 'Reply'
                                  : '回复'
                            }
                            sx={{ height: 20, fontSize: '0.7rem' }}
                          />
                        ) : null}
                      </Stack>
                      <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                        <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'var(--font-mono)' }}>
                          {formatDate(row.createdAt, locale)}
                        </Typography>
                        <Typography
                          component={Link}
                          to={`${path(`/posts/${row.postId}`)}?comment=${encodeURIComponent(row.id)}#comments`}
                          variant="caption"
                          sx={{
                            color: 'primary.main',
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 0.35,
                            '&:hover': { textDecoration: 'underline' },
                          }}
                        >
                          {row.postTitle}
                          <OpenInNewRoundedIcon sx={{ fontSize: 12 }} />
                        </Typography>
                      </Stack>
                    </Stack>
                  </Stack>

                  {canWrite ? (
                    <Stack direction="row" spacing={1} sx={{ flexShrink: 0, alignSelf: { xs: 'flex-end', sm: 'center' } }}>
                      {row.deleted ? (
                        <Button
                          size="small"
                          variant="outlined"
                          color="primary"
                          startIcon={<RestoreOutlinedIcon fontSize="small" />}
                          disabled={restore.isPending}
                          onClick={() => restore.mutate(row.id)}
                        >
                          {isEn ? 'Restore' : '恢复'}
                        </Button>
                      ) : (
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          startIcon={<DeleteOutlineOutlinedIcon fontSize="small" />}
                          disabled={softDelete.isPending}
                          onClick={() => setDeleteTarget(row)}
                        >
                          {isEn ? 'Soft Delete' : '软删除'}
                        </Button>
                      )}
                    </Stack>
                  ) : null}
                </Stack>

                <Typography
                  variant="body2"
                  sx={{
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    textDecoration: row.deleted ? 'line-through' : 'none',
                    color: row.deleted ? 'text.secondary' : 'text.primary',
                    pl: { sm: 5.75 },
                  }}
                >
                  {row.content}
                </Typography>

                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', pl: { sm: 5.75 }, color: 'text.disabled' }}>
                  <Stack direction="row" spacing={0.4} sx={{ alignItems: 'center' }}>
                    <ThumbUpAltOutlinedIcon sx={{ fontSize: 14 }} />
                    <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)' }}>
                      {row.likeCount}
                    </Typography>
                  </Stack>
                  {!row.parentId ? (
                    <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)' }}>
                      {isEn ? `${row.replyCount} replies` : `${row.replyCount} 条回复`}
                    </Typography>
                  ) : null}
                  {row.deletedAt ? (
                    <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)' }}>
                      {isEn ? 'Deleted:' : '删除于:'} {formatDate(row.deletedAt, locale)}
                    </Typography>
                  ) : null}
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>

      {query.data ? (
        <Pager
          page={query.data.page}
          pageSize={query.data.pageSize}
          total={query.data.total}
          onChange={setPage}
        />
      ) : null}

      <ConfirmAction
        open={Boolean(deleteTarget)}
        pending={softDelete.isPending}
        title={isEn ? 'Soft-delete this comment?' : '软删除该评论？'}
        body={
          isEn
            ? 'This comment will be hidden from readers and can be restored anytime from this panel.'
            : '评论将被软删除并从前台隐藏，你随时可以在当前列表恢复。'
        }
        confirmLabel={isEn ? 'Soft Delete' : '确认软删'}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) softDelete.mutate(deleteTarget.id);
        }}
      />
    </Stack>
  );
}
