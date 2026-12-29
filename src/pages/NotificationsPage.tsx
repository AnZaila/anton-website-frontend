import { useState } from 'react';
import ChatBubbleRoundedIcon from '@mui/icons-material/ChatBubbleRounded';
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';

import { api, errorText, getJson } from '../api/client';
import type { NotificationFeed, NotificationItem } from '../api/types';
import {
  NotificationRow,
  notificationTargetHref,
  type NotificationCategory,
} from '../components/NotificationCenter';
import { PageHeader } from '../components/PageHeader';
import { Pager } from '../components/Pager';
import { CardListSkeleton } from '../components/Skeletons';
import { ErrorBlock } from '../components/StateView';
import { usePermission } from '../hooks/usePermission';
import { useI18n } from '../i18n';
import { showNotice } from '../store/notice';
import { useTitle } from '../utils/format';

const DOUYIN_RED = '#fe2c55';

export function NotificationsPage() {
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  const navigate = useNavigate();
  const client = useQueryClient();
  const session = usePermission();
  const user = session.data?.user ?? null;

  const [category, setCategory] = useState<NotificationCategory>('all');
  const [page, setPage] = useState(1);

  useTitle(isEn ? 'Notifications' : '互动消息');

  const query = useQuery({
    queryKey: ['notifications', 'page', user?.id ?? 'guest', category, page],
    queryFn: () =>
      getJson<NotificationFeed>(`/notifications?category=${category}&page=${page}&pageSize=15`),
    enabled: Boolean(user),
  });

  const markRead = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAll = useMutation({
    mutationFn: async (cat: NotificationCategory) => {
      await api.post('/notifications/read-all', { category: cat });
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['notifications'] });
      showNotice(isEn ? 'Marked as read' : '已全部标为已读');
    },
    onError: (err) => showNotice(errorText(err)),
  });

  const dismiss = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/notifications/${id}`);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => showNotice(errorText(err)),
  });

  if (!session.isPending && !user) {
    return (
      <Card variant="outlined" sx={{ maxWidth: 460, mx: 'auto', my: { xs: 4, sm: 8 } }}>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          <Stack spacing={2} sx={{ alignItems: 'center' }}>
            <NotificationsNoneOutlinedIcon sx={{ fontSize: 40, color: 'text.disabled' }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {isEn ? 'Sign in to view notifications' : '登录后查看互动消息'}
            </Typography>
            <Button component={Link} to={`${path('/login')}?next=${encodeURIComponent(path('/notifications'))}`} variant="contained">
              {isEn ? 'Sign in' : '去登录'}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    );
  }

  const unreadCount = query.data?.unreadCount ?? 0;
  const unreadLikes = query.data?.unreadLikes ?? 0;
  const unreadComments = query.data?.unreadComments ?? 0;

  const chips: { key: NotificationCategory; label: string; count: number; icon?: 'heart' | 'chat' }[] = [
    { key: 'all', label: isEn ? 'All' : '全部消息', count: unreadCount },
    { key: 'likes', label: isEn ? 'Likes' : '赞', count: unreadLikes, icon: 'heart' },
    { key: 'comments', label: isEn ? 'Comments' : '评论', count: unreadComments, icon: 'chat' },
  ];

  const handleOpen = (item: NotificationItem) => {
    if (!item.read) markRead.mutate(item.id);
    navigate(notificationTargetHref(item, path));
  };

  return (
    <Box sx={{ maxWidth: 760, mx: 'auto', width: '100%' }}>
      <Stack spacing={2.5}>
        <PageHeader
          title={isEn ? 'Notifications' : '互动消息'}
          count={query.data?.total}
          action={
            <Button
              size="small"
              variant="outlined"
              startIcon={<DoneAllRoundedIcon fontSize="small" />}
              disabled={unreadCount === 0 || markAll.isPending}
              onClick={() => markAll.mutate(category)}
            >
              {isEn ? 'Mark all read' : '全部已读'}
            </Button>
          }
        />

        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          {chips.map((c) => (
            <Chip
              key={c.key}
              label={c.count > 0 ? `${c.label} · ${c.count}` : c.label}
              icon={
                c.icon === 'heart' ? (
                  <FavoriteRoundedIcon sx={{ fontSize: '15px !important', color: `${DOUYIN_RED} !important` }} />
                ) : c.icon === 'chat' ? (
                  <ChatBubbleRoundedIcon sx={{ fontSize: '14px !important' }} />
                ) : undefined
              }
              color={category === c.key ? 'primary' : 'default'}
              variant={category === c.key ? 'filled' : 'outlined'}
              onClick={() => {
                setCategory(c.key);
                setPage(1);
              }}
            />
          ))}
        </Stack>

        {query.isPending ? <CardListSkeleton /> : null}
        {query.isError ? <ErrorBlock error={query.error} onRetry={() => void query.refetch()} /> : null}

        {query.data ? (
          <Card variant="outlined" sx={{ overflow: 'hidden' }}>
            {query.data.items.length === 0 ? (
              <Stack spacing={1.25} sx={{ py: 7, px: 3, alignItems: 'center', textAlign: 'center' }}>
                <NotificationsNoneOutlinedIcon sx={{ fontSize: 42, color: 'text.disabled' }} />
                <Typography variant="body2" color="text.secondary">
                  {isEn ? 'No notifications in this category yet.' : '当前分类暂无互动消息'}
                </Typography>
              </Stack>
            ) : (
              <Stack divider={<Divider flexItem />}>
                {query.data.items.map((item) => (
                  <NotificationRow
                    key={item.id}
                    item={item}
                    onOpen={handleOpen}
                    onDismiss={(id) => dismiss.mutate(id)}
                  />
                ))}
              </Stack>
            )}
          </Card>
        ) : null}

        {query.data ? (
          <Pager
            page={query.data.page}
            pageSize={query.data.pageSize}
            total={query.data.total}
            onChange={setPage}
          />
        ) : null}
      </Stack>
    </Box>
  );
}
