import { useState } from 'react';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';

import { api, errorText } from '../api/client';
import { UserGeneratedAvatar } from './ColorAvatar';
import { usePermission } from '../hooks/usePermission';
import { roleLabel, useI18n } from '../i18n';
import { setToken } from '../store/auth';
import { enterArcadeGuestMode } from '../store/arcade';
import { showNotice } from '../store/notice';
import { enterGuestMode } from '../store/pinyin';

export function AccountMenu() {
  const { locale, path, t } = useI18n();
  const isEn = locale === 'en';
  const location = useLocation();
  const client = useQueryClient();
  const session = usePermission();
  const user = session.data?.user ?? null;

  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdError, setPwdError] = useState<string | null>(null);

  const canManage =
    session.data?.roles.includes('admin') ||
    session.has([
      'users:view',
      'roles:view',
      'menus:view',
      'profile:view',
      'profile:write',
      'posts:write',
      'comments:view',
      'comments:write',
      'arcade:view',
      'arcade:write',
    ]);

  const changePassword = useMutation({
    mutationFn: async () => {
      await api.put('/auth/password', { oldPassword, newPassword });
    },
    onSuccess: () => {
      setPwdOpen(false);
      setOldPassword('');
      setNewPassword('');
      setPwdError(null);
      showNotice(isEn ? 'Password updated' : '密码已修改');
    },
    onError: (err) => setPwdError(errorText(err)),
  });

  if (!user) {
    const nextParam =
      location.pathname.includes('/login') || location.pathname.includes('/register')
        ? ''
        : `?next=${encodeURIComponent(location.pathname + location.search)}`;
    return (
      <Button
        component={Link}
        to={`${path('/login')}${nextParam}`}
        size="small"
        variant="outlined"
        sx={{
          ml: 0.5,
          borderRadius: 999,
          px: 1.75,
          minHeight: 34,
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        {isEn ? 'Sign in' : '登录'}
      </Button>
    );
  }

  return (
    <>
      <Button
        color="inherit"
        size="small"
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{
          ml: 0.5,
          borderRadius: 999,
          minWidth: 0,
          pl: 0.6,
          pr: { xs: 0.6, sm: 1.25 },
          py: 0.4,
          minHeight: 34,
          gap: { xs: 0, sm: 0.75 },
          border: '1px solid',
          borderColor: 'divider',
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        <UserGeneratedAvatar
          username={user.username}
          avatarConfig={user.avatarConfig}
          size={24}
          circle
        />
        <Box
          component="span"
          sx={{
            maxWidth: 88,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: { xs: 'none', sm: 'inline' },
            fontWeight: 600,
            fontSize: '0.82rem',
          }}
        >
          {user.displayName}
        </Box>
      </Button>

      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        disableScrollLock
        slotProps={{ paper: { sx: { minWidth: 210, borderRadius: 2.5, mt: 0.5 } } }}
      >
        <Box sx={{ px: 2, py: 1.25 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {user.displayName}
            </Typography>
            <Chip
              size="small"
              label={roleLabel(locale, { code: user.roleCode, name: user.roleCode === 'admin' ? '管理员' : '普通用户' })}
            />
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)' }}>
            @{user.username}
          </Typography>
        </Box>
        <Divider sx={{ my: 0.5 }} />
        <MenuItem component={Link} to={path('/account')} onClick={() => setAnchor(null)}>
          <ListItemIcon>
            <PersonOutlineOutlinedIcon fontSize="small" />
          </ListItemIcon>
          {isEn ? 'My Profile' : '个人主页'}
        </MenuItem>
        <MenuItem component={Link} to={path('/pinyin')} onClick={() => setAnchor(null)}>
          <ListItemIcon>
            <SchoolOutlinedIcon fontSize="small" />
          </ListItemIcon>
          {isEn ? 'Pinyin Studio' : '拼音学习'}
        </MenuItem>
        {canManage ? (
          <MenuItem component={Link} to={path('/manage')} onClick={() => setAnchor(null)}>
            <ListItemIcon>
              <AdminPanelSettingsOutlinedIcon fontSize="small" />
            </ListItemIcon>
            {t.admin}
          </MenuItem>
        ) : null}
        <MenuItem
          onClick={() => {
            setAnchor(null);
            setPwdError(null);
            setPwdOpen(true);
          }}
        >
          <ListItemIcon>
            <KeyOutlinedIcon fontSize="small" />
          </ListItemIcon>
          {isEn ? 'Change password' : '修改密码'}
        </MenuItem>
        <Divider sx={{ my: 0.5 }} />
        <MenuItem
          onClick={() => {
            setAnchor(null);
            setToken(null);
            enterGuestMode();
            enterArcadeGuestMode();
            void client.invalidateQueries({ queryKey: ['menus'] });
            void client.invalidateQueries({ queryKey: ['session'] });
            showNotice(t.loggedOut);
          }}
        >
          <ListItemIcon>
            <LogoutOutlinedIcon fontSize="small" />
          </ListItemIcon>
          {isEn ? 'Sign out' : '退出登录'}
        </MenuItem>
      </Menu>

      <Dialog open={pwdOpen} onClose={() => setPwdOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{isEn ? 'Change Password' : '修改密码'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              fullWidth
              size="small"
              type="password"
              label={isEn ? 'Current password' : '当前密码'}
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
            />
            <TextField
              fullWidth
              size="small"
              type="password"
              label={isEn ? 'New password (min 6 chars)' : '新密码（至少 6 位）'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            {pwdError ? <Alert severity="error">{pwdError}</Alert> : null}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setPwdOpen(false)}>{t.cancel}</Button>
          <Button
            variant="contained"
            disabled={!oldPassword || newPassword.length < 6 || changePassword.isPending}
            onClick={() => changePassword.mutate()}
          >
            {t.confirm}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
