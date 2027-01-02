import { useState } from 'react';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import PersonAddDisabledOutlinedIcon from '@mui/icons-material/PersonAddDisabledOutlined';
import PersonAddOutlinedIcon from '@mui/icons-material/PersonAddOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, errorText, getJson } from '../../api/client';
import type { AdminUserRow, Role } from '../../api/types';
import { UserGeneratedAvatar } from '../../components/ColorAvatar';
import { ConfirmDelete } from '../../components/manage/Bits';
import { ErrorBlock } from '../../components/StateView';
import { usePermission } from '../../hooks/usePermission';
import { roleLabel, useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';

type UsersResponse = {
  registrationEnabled: boolean;
  items: AdminUserRow[];
};

export function UsersPanel() {
  const client = useQueryClient();
  const { locale, t } = useI18n();
  const isEn = locale === 'en';
  const session = usePermission();
  const canWrite = session.has('users:write');
  const currentUserId = session.data?.user?.id;

  const [resetTarget, setResetTarget] = useState<AdminUserRow | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  const usersQuery = useQuery({
    queryKey: ['manage-users'],
    queryFn: () => getJson<UsersResponse>('/users'),
  });

  const rolesQuery = useQuery({
    queryKey: ['manage-roles'],
    queryFn: () => getJson<{ items: Role[] }>('/roles'),
  });

  const toggleReg = useMutation({
    mutationFn: async (enabled: boolean) => {
      const { data } = await api.put<{ registrationEnabled: boolean }>('/users/settings', {
        registrationEnabled: enabled,
      });
      return data.registrationEnabled;
    },
    onSuccess: (enabled) => {
      setError(null);
      void client.invalidateQueries({ queryKey: ['manage-users'] });
      void client.invalidateQueries({ queryKey: ['auth-config'] });
      void client.invalidateQueries({ queryKey: ['session'] });
      showNotice(
        enabled
          ? isEn
            ? 'Registration enabled'
            : '已开放新用户注册'
          : isEn
            ? 'Registration closed'
            : '已关闭新用户注册',
      );
    },
    onError: (err) => setError(errorText(err)),
  });

  const patchUser = useMutation({
    mutationFn: async ({
      id,
      body,
    }: {
      id: string;
      body: { roleCode?: string; active?: boolean; zombieAutoAssist?: boolean; password?: string };
    }) => {
      const { data } = await api.patch<AdminUserRow>(`/users/${id}`, body);
      return data;
    },
    onSuccess: () => {
      setError(null);
      setResetTarget(null);
      setNewPassword('');
      void client.invalidateQueries({ queryKey: ['manage-users'] });
      void client.invalidateQueries({ queryKey: ['session'] });
      showNotice(t.saved);
    },
    onError: (err) => setError(errorText(err)),
  });

  const deleteUser = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/users/${id}`);
    },
    onSuccess: () => {
      setError(null);
      setDeleteTarget(null);
      void client.invalidateQueries({ queryKey: ['manage-users'] });
      showNotice(t.deleted);
    },
    onError: (err) => setError(errorText(err)),
  });

  if (usersQuery.isPending) {
    return (
      <Stack spacing={2}>
        <Skeleton variant="rounded" height={96} />
        <Skeleton variant="rounded" height={240} />
      </Stack>
    );
  }

  if (usersQuery.isError) {
    return <ErrorBlock error={usersQuery.error} onRetry={() => void usersQuery.refetch()} />;
  }

  const registrationEnabled = usersQuery.data.registrationEnabled;
  const rows = usersQuery.data.items;
  const assignableRoles = (rolesQuery.data?.items ?? []).filter((r) => r.code !== 'guest');
  const roleOptions =
    assignableRoles.length > 0
      ? assignableRoles.map((r) => ({ code: r.code, label: roleLabel(locale, r) }))
      : [
          { code: 'admin', label: isEn ? 'Admin' : '管理员' },
          { code: 'user', label: isEn ? 'Member' : '普通用户' },
        ];

  return (
    <Stack spacing={2.5}>
      {error ? (
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      ) : null}

      <Card variant="outlined">
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
          >
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: 2,
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: registrationEnabled ? 'success.main' : 'action.disabledBackground',
                  color: registrationEnabled ? 'success.contrastText' : 'text.secondary',
                }}
              >
                {registrationEnabled ? <PersonAddOutlinedIcon /> : <PersonAddDisabledOutlinedIcon />}
              </Box>
              <Stack spacing={0.25}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {isEn ? 'Open User Registration' : '开放新用户注册'}
                  </Typography>
                  <Chip
                    size="small"
                    color={registrationEnabled ? 'success' : 'default'}
                    label={
                      registrationEnabled
                        ? isEn
                          ? 'Open'
                          : '已开启'
                        : isEn
                          ? 'Closed'
                          : '已关闭'
                    }
                  />
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  {isEn
                    ? 'When disabled, visitors cannot register new accounts; existing accounts can still sign in.'
                    : '关闭后前端隐藏注册入口且后端接口拒绝注册请求；已有账号仍可正常登录与同步拼音进度。'}
                </Typography>
              </Stack>
            </Stack>
            <FormControlLabel
              control={
                <Switch
                  checked={registrationEnabled}
                  disabled={!canWrite || toggleReg.isPending}
                  onChange={(_e, checked) => toggleReg.mutate(checked)}
                />
              }
              label={registrationEnabled ? (isEn ? 'Enabled' : '开启') : isEn ? 'Disabled' : '关闭'}
            />
          </Stack>
        </CardContent>
      </Card>

      <Stack spacing={1.5}>
        <Typography variant="subtitle2" color="text.secondary">
          {isEn ? `Registered Accounts (${rows.length})` : `账号列表（共 ${rows.length} 位用户）`}
        </Typography>
        {rows.map((user) => {
          const isSelf = user.id === currentUserId;
          return (
            <Card key={user.id} variant="outlined">
              <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                <Stack
                  direction={{ xs: 'column', md: 'row' }}
                  spacing={2}
                  sx={{ alignItems: { xs: 'flex-start', md: 'center' }, justifyContent: 'space-between' }}
                >
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
                    <UserGeneratedAvatar
                      username={user.username}
                      avatarConfig={user.avatarConfig}
                      size={40}
                      circle={false}
                    />
                    <Stack spacing={0.25} sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                          {user.displayName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)' }}>
                          @{user.username}
                        </Typography>
                        {isSelf ? (
                          <Chip size="small" color="primary" variant="outlined" label={isEn ? 'You' : '当前账号'} />
                        ) : null}
                        {!user.active ? (
                          <Chip size="small" color="warning" label={isEn ? 'Disabled' : '已停用'} />
                        ) : null}
                        {user.zombieAutoAssist ? (
                          <Chip
                            size="small"
                            color="info"
                            variant="outlined"
                            label={isEn ? '🤖 Auto-Combat' : '🤖 自动打怪'}
                          />
                        ) : null}
                      </Stack>
                      <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', color: 'text.secondary' }}>
                        {user.email ? (
                          <Typography variant="caption" color="text.secondary">
                            {user.email}
                          </Typography>
                        ) : null}
                        <Typography variant="caption" color="text.secondary">
                          {isEn
                            ? `Pinyin: ${user.pinyinLessons} lessons · ${user.pinyinXp} XP · ${user.pinyinBestWpm} WPM`
                            : `拼音进度：${user.pinyinLessons} 课 · ${user.pinyinXp} XP · 最高 ${user.pinyinBestWpm} 字/分`}
                        </Typography>
                      </Stack>
                    </Stack>
                  </Stack>

                  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                    <Select
                      size="small"
                      value={user.roleCode}
                      disabled={!canWrite || isSelf || patchUser.isPending}
                      onChange={(event) =>
                        patchUser.mutate({ id: user.id, body: { roleCode: String(event.target.value) } })
                      }
                      sx={{ minWidth: 118 }}
                    >
                      {roleOptions.map((r) => (
                        <MenuItem key={r.code} value={r.code}>
                          {r.label}
                        </MenuItem>
                      ))}
                    </Select>

                    <Tooltip
                      title={
                        isEn
                          ? 'Grant full Auto-Combat AI (auto kite, farm XP, cast skills & dodge) in Zombie Survivor 3D'
                          : '授权该用户在《丧尸围城 3D》中启用全自动打怪辅助（自动走位/刷经验/选技能/放大招/闪避）'
                      }
                    >
                      <FormControlLabel
                        sx={{ ml: 0.5, mr: 0 }}
                        control={
                          <Switch
                            size="small"
                            color="info"
                            checked={Boolean(user.zombieAutoAssist)}
                            disabled={!canWrite || patchUser.isPending}
                            onChange={(_e, checked) =>
                              patchUser.mutate({ id: user.id, body: { zombieAutoAssist: checked } })
                            }
                          />
                        }
                        label={
                          <Typography variant="caption" color="text.secondary">
                            {isEn ? 'Auto-Combat' : '自动打怪'}
                          </Typography>
                        }
                      />
                    </Tooltip>

                    <FormControlLabel
                      sx={{ ml: 0.5, mr: 0 }}
                      control={
                        <Switch
                          size="small"
                          checked={user.active}
                          disabled={!canWrite || isSelf || patchUser.isPending}
                          onChange={(_e, checked) =>
                            patchUser.mutate({ id: user.id, body: { active: checked } })
                          }
                        />
                      }
                      label={
                        <Typography variant="caption" color="text.secondary">
                          {user.active ? (isEn ? 'Active' : '启用') : isEn ? 'Off' : '停用'}
                        </Typography>
                      }
                    />

                    {canWrite ? (
                      <>
                        <Tooltip title={isEn ? 'Reset password' : '重置密码'}>
                          <IconButton
                            size="small"
                            onClick={() => {
                              setResetTarget(user);
                              setNewPassword('');
                            }}
                          >
                            <KeyOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={isEn ? 'Delete user' : '删除账号'}>
                          <span>
                            <IconButton
                              size="small"
                              color="error"
                              disabled={isSelf}
                              onClick={() => setDeleteTarget(user)}
                            >
                              <DeleteOutlineOutlinedIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </>
                    ) : null}
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          );
        })}
      </Stack>

      <Dialog open={Boolean(resetTarget)} onClose={() => setResetTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {isEn
            ? `Reset password for @${resetTarget?.username ?? ''}`
            : `重置 @${resetTarget?.username ?? ''} 的密码`}
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            size="small"
            type="password"
            margin="dense"
            label={isEn ? 'New password (min 6 chars)' : '新密码（至少 6 位）'}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setResetTarget(null)}>{t.cancel}</Button>
          <Button
            variant="contained"
            disabled={newPassword.length < 6 || patchUser.isPending}
            onClick={() => {
              if (resetTarget) {
                patchUser.mutate({ id: resetTarget.id, body: { password: newPassword } });
              }
            }}
          >
            {t.confirm}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDelete
        open={Boolean(deleteTarget)}
        pending={deleteUser.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteUser.mutate(deleteTarget.id);
        }}
      />
    </Stack>
  );
}
