import CloudDoneOutlinedIcon from '@mui/icons-material/CloudDoneOutlined';
import CloudOffOutlinedIcon from '@mui/icons-material/CloudOffOutlined';
import CloudSyncOutlinedIcon from '@mui/icons-material/CloudSyncOutlined';
import LocalFireDepartmentOutlinedIcon from '@mui/icons-material/LocalFireDepartmentOutlined';
import RecordVoiceOverOutlinedIcon from '@mui/icons-material/RecordVoiceOverOutlined';
import StarOutlineOutlinedIcon from '@mui/icons-material/StarOutlineOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { useQuery } from '@tanstack/react-query';
import { Link, Outlet, useLocation } from 'react-router';

import { getJson } from '../../api/client';
import type { MenuItem } from '../../api/types';
import { MenuGlyph } from '../../components/MenuGlyph';
import { PageHeader } from '../../components/PageHeader';
import { useSession } from '../../hooks/usePermission';
import { barePath, menuLabel, useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';
import {
  dismissGuestProgress,
  importGuestProgressToAccount,
  usePinyinStore,
} from '../../store/pinyin';
import { navMenus } from '../../utils/menus';
import { speakMandarin, usePinyinVoiceStore } from '../../utils/pinyin/audio';

const FALLBACK_NAV = [
  { id: 'fb-home', label: '学习路径', path: '/pinyin', icon: 'route' },
  { id: 'fb-chart', label: '拼音表与拼读', path: '/pinyin/chart', icon: 'grid_view' },
  { id: 'fb-listen', label: '听音写拼音', path: '/pinyin/listen', icon: 'hearing' },
  { id: 'fb-typing', label: '拼音打字', path: '/pinyin/typing', icon: 'keyboard' },
  { id: 'fb-mistakes', label: '错题复习', path: '/pinyin/mistakes', icon: 'psychology' },
];

export function PinyinLayout() {
  const { locale, path } = useI18n();
  const isEn = locale === 'en';
  const location = useLocation();
  const session = useSession();
  const xp = usePinyinStore((s) => s.xp);
  const streakDays = usePinyinStore((s) => s.streakDays);
  const mistakeCount = usePinyinStore((s) => s.mistakes.length);
  const syncStatus = usePinyinStore((s) => s.syncStatus);
  const hasGuestProgressToImport = usePinyinStore((s) => s.hasGuestProgressToImport);
  const guestSummary = usePinyinStore((s) => s.guestSummary);
  const importingGuest = usePinyinStore((s) => s.importingGuest);
  const voice = usePinyinVoiceStore((s) => s.voice);
  const setVoice = usePinyinVoiceStore((s) => s.setVoice);

  const menus = useQuery({
    queryKey: ['menus'],
    queryFn: () => getJson<{ items: MenuItem[] }>('/menus'),
    staleTime: 5 * 60 * 1000,
  });

  const visibleMenus = navMenus(menus.data?.items ?? []);
  const pinyinDir = visibleMenus.find((m) => m.kind === 'directory' && m.path === '/pinyin');
  const dynamicChildren = (
    pinyinDir
      ? visibleMenus.filter((m) => m.parentId === pinyinDir.id)
      : visibleMenus.filter(
          (m) => m.kind === 'menu' && (m.path === '/pinyin' || m.path.startsWith('/pinyin/')),
        )
  ).sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));

  const tabs =
    dynamicChildren.length > 0
      ? dynamicChildren.map((m) => ({
          id: m.id,
          label: menuLabel(locale, m),
          path: m.path,
          icon: m.icon,
        }))
      : FALLBACK_NAV.map((m) => ({
          ...m,
          label: menuLabel(locale, m),
        }));

  const currentBare = barePath(location.pathname);
  const activeTab =
    tabs.find((tab) =>
      tab.path === '/pinyin'
        ? currentBare === '/pinyin' || currentBare.startsWith('/pinyin/lesson/')
        : currentBare === tab.path || currentBare.startsWith(`${tab.path}/`),
    )?.id ?? false;

  const signedIn = Boolean(session.data?.user);

  const syncChip = signedIn ? (
    <Chip
      size="small"
      variant="outlined"
      color={syncStatus === 'error' ? 'warning' : 'success'}
      icon={
        syncStatus === 'syncing' ? (
          <CloudSyncOutlinedIcon fontSize="small" />
        ) : syncStatus === 'error' ? (
          <CloudOffOutlinedIcon fontSize="small" />
        ) : (
          <CloudDoneOutlinedIcon fontSize="small" />
        )
      }
      label={
        syncStatus === 'syncing'
          ? isEn
            ? 'Syncing'
            : '同步中'
          : syncStatus === 'error'
            ? isEn
              ? 'Local only'
              : '本地暂存'
            : isEn
              ? 'Cloud synced'
              : '云端已同步'
      }
    />
  ) : (
    <Chip
      size="small"
      variant="outlined"
      color="primary"
      clickable
      component={Link}
      to={`${path('/login')}?next=${encodeURIComponent(location.pathname)}`}
      icon={<CloudOffOutlinedIcon fontSize="small" />}
      label={isEn ? 'Sign in to sync' : '登录同步进度'}
    />
  );

  return (
    <Stack spacing={3}>
      <PageHeader
        title={isEn ? "Pinyin" : "拼音"}
        subtitle={
          isEn
            ? "My girlfriend mentioned that she wasn't very good at Pinyin, so I created this module specifically for her—a systematic training program for adults with zero prior knowledge, covering Pinyin pronunciation, transcribing sounds into Pinyin, and typing on a keyboard."
            : "女朋友说自己拼音不好，于是我专门做了这个模块，面向零基础成人的系统拼读、听音写拼音与键盘打字训练。"
        }
        action={
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ flexWrap: "wrap", alignItems: "center" }}
          >
            <Chip
              size="small"
              variant="outlined"
              clickable
              icon={<RecordVoiceOverOutlinedIcon fontSize="small" />}
              label={
                voice === "xiaoxiao"
                  ? isEn
                    ? "Voice: Xiaoxiao"
                    : "女声 · 晓晓"
                  : isEn
                    ? "Voice: Yunxi"
                    : "男声 · 云希"
              }
              onClick={() => {
                const next = voice === "xiaoxiao" ? "yunxi" : "xiaoxiao";
                setVoice(next);
                speakMandarin("你好", { voice: next });
              }}
            />
            <Chip
              size="small"
              variant="outlined"
              icon={<StarOutlineOutlinedIcon fontSize="small" />}
              label={`${xp} XP`}
              sx={{ fontFamily: "var(--font-mono)" }}
            />
            <Chip
              size="small"
              variant="outlined"
              icon={<LocalFireDepartmentOutlinedIcon fontSize="small" />}
              label={isEn ? `${streakDays}d` : `${streakDays} 天`}
              sx={{ fontFamily: "var(--font-mono)" }}
            />
            {syncChip}
          </Stack>
        }
      />

      {signedIn && hasGuestProgressToImport && guestSummary ? (
        <Alert
          severity="info"
          action={
            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                variant="contained"
                disabled={importingGuest}
                onClick={() => {
                  void importGuestProgressToAccount().then((ok) => {
                    if (ok)
                      showNotice(
                        isEn
                          ? "Guest progress merged"
                          : "访客本地进度已合并到当前账号",
                      );
                  });
                }}
              >
                {isEn ? "Merge into account" : "合并到当前账号"}
              </Button>
              <Button
                size="small"
                color="inherit"
                disabled={importingGuest}
                onClick={() => {
                  dismissGuestProgress();
                  showNotice(
                    isEn
                      ? "Guest local cache cleared"
                      : "已忽略并清空本地访客进度",
                  );
                }}
              >
                {isEn ? "Ignore" : "忽略"}
              </Button>
            </Stack>
          }
        >
          {isEn
            ? `Found unsynced guest progress on this device (${guestSummary.lessons} lessons · ${guestSummary.xp} XP). Merge it into your current account?`
            : `检测到本设备有未登录时的本地学习进度（${guestSummary.lessons} 课 · ${guestSummary.xp} XP），是否合并到当前账号？`}
        </Alert>
      ) : null}

      <Tabs
        value={activeTab}
        aria-label={isEn ? "Pinyin sections" : "拼音学习分区"}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ borderBottom: 1, borderColor: "divider", mt: "8px !important" }}
      >
        {tabs.map((item) => (
          <Tab
            key={item.id}
            value={item.id}
            component={Link}
            to={path(item.path)}
            icon={<MenuGlyph name={item.icon} />}
            iconPosition="start"
            label={
              item.path === "/pinyin/mistakes" && mistakeCount > 0 ? (
                <Stack
                  direction="row"
                  spacing={0.75}
                  sx={{ alignItems: "center" }}
                >
                  <span>{item.label}</span>
                  <Box
                    component="span"
                    sx={{
                      px: 0.75,
                      py: 0.1,
                      borderRadius: 999,
                      fontSize: "0.72rem",
                      fontFamily: "var(--font-mono)",
                      fontWeight: 700,
                      bgcolor: "error.main",
                      color: "error.contrastText",
                      lineHeight: 1.4,
                    }}
                  >
                    {mistakeCount}
                  </Box>
                </Stack>
              ) : (
                item.label
              )
            }
          />
        ))}
      </Tabs>

      <Outlet />
    </Stack>
  );
}
