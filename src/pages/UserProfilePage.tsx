import { useEffect, useState } from 'react';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import NorthEastRoundedIcon from '@mui/icons-material/NorthEastRounded';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import ThumbUpOutlinedIcon from '@mui/icons-material/ThumbUpOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';

import { api, errorText, getJson } from '../api/client';
import type { AuthUser, UserPublicProfile } from '../api/types';
import { AvatarGeneratorDialog } from '../components/AvatarGeneratorDialog';
import { UserGeneratedAvatar } from '../components/ColorAvatar';
import { PageHeader } from '../components/PageHeader';
import { EmptyBlock, ErrorBlock } from '../components/StateView';
import { useSession } from '../hooks/usePermission';
import { roleLabel, useI18n } from '../i18n';
import { showNotice } from '../store/notice';
import { formatDate, useTitle } from '../utils/format';
import { handleSpotlightMove } from '../utils/spotlight';

export function UserProfilePage({ selfOnly = false }: { selfOnly?: boolean }) {
  const { username: routeUsername } = useParams();
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  const client = useQueryClient();
  const session = useSession();
  const currentUser = session.data?.user ?? null;

  const targetUsername = selfOnly ? currentUser?.username ?? '' : (routeUsername ?? '');
  const isSelf = Boolean(currentUser && targetUsername && currentUser.username === targetUsername);

  const profileQuery = useQuery({
    queryKey: ['user-profile', targetUsername],
    queryFn: () => getJson<UserPublicProfile>(`/users/profile/${encodeURIComponent(targetUsername)}`),
    enabled: Boolean(targetUsername),
  });

  const profileUser = profileQuery.data?.user;
  useTitle(
    profileUser
      ? isEn
        ? `${profileUser.displayName}'s Profile`
        : `${profileUser.displayName} 的个人主页`
      : isEn
        ? 'Profile'
        : '个人主页',
  );

  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isSelf && currentUser) {
      setDisplayName(currentUser.displayName);
      setBio(currentUser.bio ?? '');
      setEmail(currentUser.email ?? '');
    }
  }, [isSelf, currentUser]);

  const saveProfile = useMutation({
    mutationFn: async (payload: {
      displayName?: string;
      bio?: string;
      email?: string;
      avatarConfig?: string;
    }) => {
      const { data } = await api.put<{ user: AuthUser }>('/auth/profile', payload);
      return data.user;
    },
    onSuccess: async () => {
      setFormError(null);
      setEditing(false);
      setAvatarDialogOpen(false);
      await Promise.all([
        client.invalidateQueries({ queryKey: ['session'] }),
        client.invalidateQueries({ queryKey: ['user-profile', targetUsername] }),
      ]);
      showNotice(isEn ? 'Profile updated' : '个人资料已保存');
    },
    onError: (err) => setFormError(errorText(err)),
  });

  if (selfOnly && !session.isPending && !currentUser) {
    return (
      <Card variant="outlined" sx={{ maxWidth: 460, mx: 'auto', my: { xs: 4, sm: 8 } }}>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          <Stack spacing={2} sx={{ alignItems: 'center' }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {isEn ? 'Sign in to view your profile' : '请先登录查看个人主页'}
            </Typography>
            <Button component={Link} to={`${path('/login')}?next=${encodeURIComponent(path('/account'))}`} variant="contained">
              {isEn ? 'Sign In' : '前往登录'}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    );
  }

  if (profileQuery.isPending || (selfOnly && session.isPending)) {
    return (
      <Stack spacing={2.5}>
        <Skeleton variant="rounded" height={160} />
        <Skeleton variant="rounded" height={220} />
      </Stack>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return <ErrorBlock error={profileQuery.error} onRetry={() => void profileQuery.refetch()} />;
  }

  const { user, stats, recentComments } = profileQuery.data;

  return (
    <Stack spacing={3}>
      <PageHeader
        title={isSelf ? (isEn ? 'My Profile' : '个人主页') : user.displayName}
        subtitle={`@${user.username}`}
        action={
          isSelf ? (
            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                variant="contained"
                startIcon={<AutoAwesomeOutlinedIcon fontSize="small" />}
                onClick={() => setAvatarDialogOpen(true)}
              >
                {isEn ? 'Generate Avatar' : '生成 / 更换头像'}
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<EditOutlinedIcon fontSize="small" />}
                onClick={() => {
                  setFormError(null);
                  setEditing((v) => !v);
                }}
              >
                {editing ? (isEn ? 'Cancel' : '取消编辑') : isEn ? 'Edit Profile' : '编辑资料'}
              </Button>
            </Stack>
          ) : null
        }
      />

      {/* Profile Identity Card */}
      <Card variant="outlined" className="reveal-up">
        <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={3}
            sx={{ alignItems: { xs: 'flex-start', sm: 'center' } }}
          >
            <Box
              sx={{
                position: 'relative',
                cursor: isSelf ? 'pointer' : 'default',
              }}
              onClick={() => {
                if (isSelf) setAvatarDialogOpen(true);
              }}
            >
              <UserGeneratedAvatar
                username={user.username}
                avatarConfig={user.avatarConfig}
                size={96}
                circle={false}
              />
            </Box>

            <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  {user.displayName}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)' }}>
                  @{user.username}
                </Typography>
                <Chip
                  size="small"
                  variant="outlined"
                  label={roleLabel(locale, {
                    code: user.roleCode,
                    name: user.roleCode === 'admin' ? '管理员' : '普通用户',
                  })}
                />
              </Stack>

              <Typography variant="body2" color={user.bio ? 'text.primary' : 'text.secondary'} sx={{ lineHeight: 1.7 }}>
                {user.bio || (isEn ? 'No bio yet.' : '这个人很懒，还没有写个人简介。')}
              </Typography>

              <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'var(--font-mono)' }}>
                {isEn ? `Joined ${formatDate(user.createdAt, locale)}` : `加入于 ${formatDate(user.createdAt, locale)}`}
              </Typography>
            </Stack>
          </Stack>

          {isSelf && editing ? (
            <>
              <Divider sx={{ my: 2.5 }} />
              <Stack
                component="form"
                spacing={2}
                sx={{ maxWidth: 520 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  saveProfile.mutate({
                    displayName: displayName.trim(),
                    bio: bio.trim(),
                    email: email.trim(),
                  });
                }}
              >
                <TextField
                  size="small"
                  fullWidth
                  required
                  label={isEn ? 'Display Name' : '昵称'}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label={isEn ? 'Bio' : '个人简介'}
                  placeholder={isEn ? 'Say a few words about yourself...' : '写一句话介绍自己（最多 240 字）'}
                  value={bio}
                  onChange={(e) => setBio(e.target.value.slice(0, 240))}
                />
                <TextField
                  size="small"
                  fullWidth
                  type="email"
                  label={isEn ? 'Email (optional)' : '邮箱（选填）'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {formError ? <Alert severity="error">{formError}</Alert> : null}
                <Stack direction="row" spacing={1}>
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={saveProfile.isPending || !displayName.trim()}
                  >
                    {isEn ? 'Save Changes' : '保存资料'}
                  </Button>
                  <Button variant="outlined" onClick={() => setEditing(false)}>
                    {isEn ? 'Cancel' : '取消'}
                  </Button>
                </Stack>
              </Stack>
            </>
          ) : null}
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' },
          gap: 1.5,
        }}
      >
        {[
          {
            icon: <ForumOutlinedIcon fontSize="small" color="primary" />,
            value: stats.commentsCount,
            label: isEn ? 'Comments' : '发表评论',
          },
          {
            icon: <ThumbUpOutlinedIcon fontSize="small" color="primary" />,
            value: stats.likesReceived,
            label: isEn ? 'Likes Received' : '评论获赞',
          },
          {
            icon: <SchoolOutlinedIcon fontSize="small" color="primary" />,
            value: `${stats.pinyinXp} XP`,
            label: isEn ? `${stats.pinyinLessons} Pinyin lessons` : `拼音完成 ${stats.pinyinLessons} 课`,
          },
          {
            icon: <AutoAwesomeOutlinedIcon fontSize="small" color="primary" />,
            value: stats.pinyinBestWpm > 0 ? `${stats.pinyinBestWpm}` : '--',
            label: isEn ? 'Best Typing (cpm)' : '拼音最佳打字（字/分）',
          },
        ].map((item) => (
          <Card key={item.label} variant="outlined">
            <CardContent sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
              {item.icon}
              <Typography variant="h5" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                {item.value}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {item.label}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Recent Comments */}
      <Stack spacing={1.5}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          {isEn ? 'Recent Comments' : '最近评论'}
        </Typography>
        {recentComments.length === 0 ? (
          <EmptyBlock>{isEn ? 'No comments posted yet.' : '还没有发表过评论。'}</EmptyBlock>
        ) : (
          recentComments.map((c) => (
            <Card
              key={c.id}
              variant="outlined"
              className="interactive-card"
              onMouseMove={handleSpotlightMove}
            >
              <CardActionArea
                component={Link}
                to={`${path(`/posts/${c.postId}`)}?comment=${encodeURIComponent(c.id)}#comments`}
              >
                <CardContent sx={{ p: 2.25 }}>
                  <Stack spacing={1}>
                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                      <Typography variant="subtitle2" color="primary.main" sx={{ fontWeight: 700 }}>
                        {c.postTitle}
                      </Typography>
                      <NorthEastRoundedIcon className="hover-arrow" sx={{ fontSize: 16, color: 'text.secondary' }} />
                    </Stack>
                    <Typography variant="body2" sx={{ lineHeight: 1.65 }}>
                      {c.content}
                    </Typography>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Typography variant="caption" color="text.disabled" sx={{ fontFamily: 'var(--font-mono)' }}>
                        {formatDate(c.createdAt, locale)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)' }}>
                        ♥ {c.likeCount}
                      </Typography>
                    </Stack>
                  </Stack>
                </CardContent>
              </CardActionArea>
            </Card>
          ))
        )}
      </Stack>

      {isSelf ? (
        <AvatarGeneratorDialog
          open={avatarDialogOpen}
          initialConfig={user.avatarConfig}
          seed={user.username}
          saving={saveProfile.isPending}
          onClose={() => setAvatarDialogOpen(false)}
          onConfirm={(avatarConfig) => saveProfile.mutate({ avatarConfig })}
        />
      ) : null}
    </Stack>
  );
}
