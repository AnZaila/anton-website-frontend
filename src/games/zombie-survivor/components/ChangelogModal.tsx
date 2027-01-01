import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';

import { api } from '../../../api/client';
import {
  PATCH_TAG_META,
  type PatchNoteEntry,
  type PatchTag,
} from '../data/changelog';
import {
  BRAWL_GREEN_LIP,
  BRAWL_INK,
  BRAWL_PANEL_BG,
  BRAWL_TEXT_OUTLINE,
  BRAWL_TEXT_OUTLINE_SM,
  BRAWL_YELLOW,
  BRAWL_YELLOW_LIP,
  brawlBtnSx,
} from './BrawlEffects';

type Props = {
  open: boolean;
  isEn: boolean;
  notes: PatchNoteEntry[];
  loading: boolean;
  canManage?: boolean;
  onClose: () => void;
  onRefresh: () => void;
};

const TAG_OPTIONS: PatchTag[] = ['combat', 'content', 'feature', 'ui', 'coop', 'balance'];

export function ChangelogModal({ open, isEn, notes, loading, canManage = false, onClose, onRefresh }: Props) {
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  // Admin quick-create / edit form state
  const [version, setVersion] = useState('');
  const [titleZh, setTitleZh] = useState('');
  const [summaryZh, setSummaryZh] = useState('');
  const [badgeZh, setBadgeZh] = useState('最新');
  const [defaultTag, setDefaultTag] = useState<PatchTag>('combat');
  const [linesText, setLinesText] = useState('');

  useEffect(() => {
    if (!open) {
      setCreating(false);
      setEditingId(null);
      setFormErr(null);
      return;
    }
    if (notes.length > 0 && !notes.some((n) => (n.id ?? n.version) === selectedKey)) {
      setSelectedKey(notes[0].id ?? notes[0].version);
    }
  }, [open, notes, selectedKey]);

  if (!open) return null;

  const activeNote = notes.find((n) => (n.id ?? n.version) === selectedKey) ?? notes[0] ?? null;

  const startEditNote = (note: PatchNoteEntry) => {
    if (!note.id) return;
    setEditingId(note.id);
    setVersion(note.version);
    setTitleZh(note.headlineZh);
    setSummaryZh(note.summaryZh ?? '');
    setBadgeZh(note.badgeZh ?? '');
    setDefaultTag(note.items[0]?.tag ?? 'combat');
    setLinesText(
      note.items
        .map((it) => (it.titleZh && it.descZh && it.titleZh !== it.descZh ? `${it.titleZh}：${it.descZh}` : it.descZh || it.titleZh))
        .join('\n'),
    );
    setFormErr(null);
    setCreating(true);
  };

  const handlePublish = async () => {
    const v = version.trim();
    const t = titleZh.trim();
    const rawLines = linesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (!v || !t || rawLines.length === 0) {
      setFormErr(isEn ? 'Please fill Version, Title and at least 1 update line.' : '请填写版本号、公告标题及至少 1 条更新内容');
      return;
    }
    const items = rawLines.map((line) => {
      const sep = line.indexOf('：') >= 0 ? '：' : line.indexOf(':') >= 0 ? ':' : '';
      if (sep) {
        const idx = line.indexOf(sep);
        const head = line.slice(0, idx).trim();
        const body = line.slice(idx + 1).trim();
        if (head && body) {
          return { tag: defaultTag, titleZh: head, titleEn: head, descZh: body, descEn: body };
        }
      }
      return { tag: defaultTag, titleZh: line.slice(0, 32), titleEn: line.slice(0, 32), descZh: line, descEn: line };
    });

    setSaving(true);
    setFormErr(null);
    try {
      const payload = {
        game: 'zombie-survivor',
        version: v,
        titleZh: t,
        titleEn: t,
        summaryZh: summaryZh.trim(),
        summaryEn: summaryZh.trim(),
        badgeZh: badgeZh.trim(),
        badgeEn: badgeZh.trim(),
        items,
        published: true,
        pinned: true,
      };
      if (editingId) {
        await api.put(`/arcade/announcements/${editingId}`, payload);
      } else {
        await api.post('/arcade/announcements', payload);
      }
      setVersion('');
      setTitleZh('');
      setSummaryZh('');
      setLinesText('');
      setEditingId(null);
      setCreating(false);
      onRefresh();
    } catch {
      setFormErr(
        editingId
          ? isEn
            ? 'Failed to update announcement.'
            : '更新公告失败（请检查版本号或管理员权限）'
          : isEn
            ? 'Failed to publish announcement (check version uniqueness).'
            : '发布失败（请检查版本号是否重复或权限是否正常）',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    setSaving(true);
    try {
      await api.delete(`/arcade/announcements/${id}`);
      onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box
      onClick={onClose}
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 34,
        bgcolor: 'rgba(6, 10, 22, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 1, sm: 2.25 },
      }}
    >
      <Box
        onClick={(e) => e.stopPropagation()}
        sx={{
          width: '100%',
          maxWidth: 740,
          height: { xs: '84%', sm: 520 },
          maxHeight: '90%',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 2.4,
          background: BRAWL_PANEL_BG,
          border: `3px solid ${BRAWL_INK}`,
          boxShadow: `inset 0 3px 0 rgba(255,255,255,0.24), 0 8px 0 ${BRAWL_INK}, 0 18px 42px rgba(0,0,0,0.75)`,
          overflow: 'hidden',
          animation: 'brawlPatchPop 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
          '@keyframes brawlPatchPop': {
            '0%': { opacity: 0, transform: 'scale(0.9) translateY(14px)' },
            '100%': { opacity: 1, transform: 'scale(1) translateY(0)' },
          },
        }}
      >
        {/* Top Header */}
        <Stack
          direction="row"
          sx={{
            px: { xs: 1.5, sm: 2 },
            py: 1.15,
            background: 'linear-gradient(180deg, #1E40AF 0%, #172554 100%)',
            borderBottom: `3px solid ${BRAWL_INK}`,
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
            <Typography sx={{ fontSize: '1.1rem', lineHeight: 1 }}>📢</Typography>
            <Box>
              <Stack direction="row" spacing={0.65} sx={{ alignItems: 'center' }}>
                <Typography
                  sx={{
                    fontWeight: 900,
                    fontSize: { xs: '0.94rem', sm: '1.05rem' },
                    color: BRAWL_YELLOW,
                    textShadow: BRAWL_TEXT_OUTLINE,
                    lineHeight: 1.1,
                  }}
                >
                  {isEn ? 'UPDATE ANNOUNCEMENTS' : '版本更新公告'}
                </Typography>
                {notes[0]?.version ? (
                  <Box
                    sx={{
                      px: 0.65,
                      py: 0.1,
                      borderRadius: 0.75,
                      bgcolor: '#EF4444',
                      border: `1.5px solid ${BRAWL_INK}`,
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.6rem',
                      fontWeight: 900,
                      color: '#FFFFFF',
                    }}
                  >
                    {notes[0].version}
                  </Box>
                ) : null}
              </Stack>
              <Typography sx={{ fontSize: '0.62rem', color: '#BAE6FD', mt: 0.1 }}>
                {isEn ? 'Select a version on the left to view full patch notes' : '点击左侧版本标题，右侧查看详细更新内容'}
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            {canManage ? (
              <Button
                size="small"
                startIcon={<AddRoundedIcon sx={{ fontSize: 15 }} />}
                onClick={() => {
                  if (creating) {
                    setCreating(false);
                    setEditingId(null);
                  } else {
                    setEditingId(null);
                    setVersion('');
                    setTitleZh('');
                    setSummaryZh('');
                    setBadgeZh('最新');
                    setLinesText('');
                    setCreating(true);
                  }
                  setFormErr(null);
                }}
                sx={{
                  ...(creating
                    ? brawlBtnSx('#475569', '#334155', '#0F172A', '#E2E8F0')
                    : brawlBtnSx('#4ADE80', '#16A34A', BRAWL_GREEN_LIP, '#FFFFFF')),
                  height: 30,
                  px: 1.1,
                  fontSize: '0.68rem',
                }}
              >
                {creating ? (isEn ? 'Cancel' : editingId ? '取消编辑' : '取消发布') : isEn ? 'New Post' : '发布公告'}
              </Button>
            ) : null}
            <IconButton
              size="small"
              onClick={onClose}
              aria-label={isEn ? 'Close' : '关闭'}
              sx={{
                color: '#FFFFFF',
                bgcolor: 'rgba(15, 23, 42, 0.55)',
                border: `2px solid ${BRAWL_INK}`,
                '&:hover': { bgcolor: '#EF4444' },
              }}
            >
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Stack>

        {/* Left-Right Master-Detail Split Body */}
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'row',
            overflow: 'hidden',
          }}
        >
          {/* LEFT COLUMN: Clickable Announcement Titles */}
          <Stack
            spacing={0.65}
            sx={{
              width: { xs: 122, sm: 218 },
              flexShrink: 0,
              p: { xs: 0.75, sm: 1.1 },
              borderRight: `2.5px solid ${BRAWL_INK}`,
              bgcolor: 'rgba(9, 15, 32, 0.65)',
              overflowY: 'auto',
            }}
          >
            {loading && notes.length === 0 ? (
              <Typography sx={{ fontSize: '0.7rem', color: '#94A3B8', textAlign: 'center', py: 2 }}>
                {isEn ? 'Loading...' : '加载公告中...'}
              </Typography>
            ) : notes.length === 0 ? (
              <Typography sx={{ fontSize: '0.7rem', color: '#64748B', textAlign: 'center', py: 2 }}>
                {isEn ? 'No posts yet' : '暂无公告'}
              </Typography>
            ) : (
              notes.map((n, idx) => {
                const key = n.id ?? n.version;
                const active = !creating && (activeNote?.id ?? activeNote?.version) === key;
                return (
                  <Box
                    key={key}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setCreating(false);
                      setSelectedKey(key);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        setCreating(false);
                        setSelectedKey(key);
                      }
                    }}
                    sx={{
                      p: { xs: 0.7, sm: 0.95 },
                      borderRadius: 1.3,
                      cursor: 'pointer',
                      background: active
                        ? 'linear-gradient(180deg, #1E3A8A 0%, #172554 100%)'
                        : 'rgba(20, 32, 62, 0.62)',
                      border: `2px solid ${active ? BRAWL_YELLOW : BRAWL_INK}`,
                      borderLeft: active ? `4px solid ${BRAWL_YELLOW}` : `2px solid ${BRAWL_INK}`,
                      boxShadow: active ? `0 3px 0 ${BRAWL_INK}, 0 0 12px rgba(255,208,40,0.28)` : 'none',
                      transition: 'all 0.12s ease',
                      '&:hover': { borderColor: BRAWL_YELLOW },
                    }}
                  >
                    <Stack direction="row" spacing={0.45} sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.25 }}>
                      <Typography
                        sx={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: { xs: '0.62rem', sm: '0.68rem' },
                          fontWeight: 900,
                          color: active ? BRAWL_YELLOW : '#7DD3FC',
                        }}
                      >
                        {n.version}
                      </Typography>
                      {idx === 0 || n.badgeZh ? (
                        <Box
                          sx={{
                            px: 0.45,
                            py: 0.04,
                            borderRadius: 0.5,
                            bgcolor: idx === 0 ? '#EF4444' : '#334155',
                            fontSize: '0.5rem',
                            fontWeight: 900,
                            color: '#FFFFFF',
                            lineHeight: 1.2,
                          }}
                        >
                          {isEn ? n.badgeEn || 'NEW' : n.badgeZh || '最新'}
                        </Box>
                      ) : null}
                    </Stack>
                    <Typography
                      sx={{
                        fontWeight: 900,
                        fontSize: { xs: '0.68rem', sm: '0.76rem' },
                        color: active ? '#FFFFFF' : '#CBD5E1',
                        lineHeight: 1.25,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {isEn ? n.headlineEn : n.headlineZh}
                    </Typography>
                    <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.54rem', color: '#64748B', mt: 0.3 }}>
                      {n.date}
                    </Typography>
                  </Box>
                );
              })
            )}
          </Stack>

          {/* RIGHT COLUMN: Selected Announcement Detail OR Admin Publish Form */}
          <Box sx={{ flex: 1, minWidth: 0, overflowY: 'auto', p: { xs: 1.15, sm: 1.65 } }}>
            {creating && canManage ? (
              <Stack spacing={1.05}>
                <Typography sx={{ fontWeight: 900, fontSize: '0.92rem', color: BRAWL_YELLOW, textShadow: BRAWL_TEXT_OUTLINE_SM }}>
                  {editingId
                    ? isEn
                      ? 'Edit Update Announcement (Sync to MySQL)'
                      : '编辑版本更新公告（更新数据库）'
                    : isEn
                      ? 'Publish New Update Announcement (Saved to MySQL)'
                      : '发布新版本更新公告（写入数据库）'}
                </Typography>
                <Stack direction="row" spacing={0.8}>
                  <TextField
                    size="small"
                    label={isEn ? 'Version (e.g. v2.5.0)' : '版本号 (如 v2.5.0)'}
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    sx={{ width: 135, '& input': { color: '#FFFFFF', fontSize: '0.78rem' }, '& label': { color: '#94A3B8', fontSize: '0.74rem' } }}
                  />
                  <TextField
                    size="small"
                    fullWidth
                    label={isEn ? 'Headline' : '公告标题'}
                    value={titleZh}
                    onChange={(e) => setTitleZh(e.target.value)}
                    sx={{ '& input': { color: '#FFFFFF', fontSize: '0.78rem' }, '& label': { color: '#94A3B8', fontSize: '0.74rem' } }}
                  />
                </Stack>
                <Stack direction="row" spacing={0.8}>
                  <TextField
                    size="small"
                    fullWidth
                    label={isEn ? 'Summary (optional)' : '一句话摘要（可选）'}
                    value={summaryZh}
                    onChange={(e) => setSummaryZh(e.target.value)}
                    sx={{ '& input': { color: '#FFFFFF', fontSize: '0.76rem' }, '& label': { color: '#94A3B8', fontSize: '0.72rem' } }}
                  />
                  <TextField
                    size="small"
                    label={isEn ? 'Badge' : '角标'}
                    value={badgeZh}
                    onChange={(e) => setBadgeZh(e.target.value)}
                    sx={{ width: 92, '& input': { color: '#FFFFFF', fontSize: '0.76rem' }, '& label': { color: '#94A3B8', fontSize: '0.72rem' } }}
                  />
                </Stack>
                <Stack direction="row" spacing={0.45} sx={{ flexWrap: 'wrap', gap: 0.45 }}>
                  {TAG_OPTIONS.map((tag) => {
                    const tm = PATCH_TAG_META[tag];
                    const sel = defaultTag === tag;
                    return (
                      <Box
                        key={tag}
                        role="button"
                        onClick={() => setDefaultTag(tag)}
                        sx={{
                          px: 0.75,
                          py: 0.25,
                          borderRadius: 0.75,
                          cursor: 'pointer',
                          bgcolor: sel ? tm.bg : 'rgba(15,23,42,0.7)',
                          border: `1.5px solid ${sel ? tm.color : 'rgba(255,255,255,0.12)'}`,
                          fontSize: '0.64rem',
                          fontWeight: 900,
                          color: sel ? tm.color : '#94A3B8',
                        }}
                      >
                        {isEn ? tm.en : tm.zh}
                      </Box>
                    );
                  })}
                </Stack>
                <TextField
                  multiline
                  minRows={5}
                  fullWidth
                  placeholder={
                    isEn
                      ? 'One item per line, format "Title: Description"'
                      : '每行 1 条更新内容，格式示例：\n完美闪避：冲刺擦边躲开攻击触发子弹时间与 100% 必暴\n新增激光狙击尸：远距离红线锁定，冲刺可反打'
                  }
                  value={linesText}
                  onChange={(e) => setLinesText(e.target.value)}
                  sx={{ '& textarea': { color: '#FFFFFF', fontSize: '0.74rem', lineHeight: 1.5 } }}
                />
                {formErr ? (
                  <Typography sx={{ fontSize: '0.68rem', color: '#FCA5A5', fontWeight: 700 }}>{formErr}</Typography>
                ) : null}
                <Button
                  disabled={saving}
                  onClick={() => void handlePublish()}
                  sx={{ ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK), height: 38, fontSize: '0.82rem' }}
                >
                  {saving
                    ? isEn
                      ? 'Saving...'
                      : '保存中...'
                    : editingId
                      ? isEn
                        ? 'Save Changes to Database'
                        : '保存修改到数据库'
                      : isEn
                        ? 'Publish to Database'
                        : '确认发布到数据库'}
                </Button>
              </Stack>
            ) : activeNote ? (
              <Stack spacing={1.0}>
                {/* Selected Announcement Hero Header */}
                <Box
                  sx={{
                    p: 1.15,
                    borderRadius: 1.5,
                    bgcolor: 'rgba(15, 23, 42, 0.72)',
                    border: `2px solid ${BRAWL_YELLOW}`,
                  }}
                >
                  <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={0.65} sx={{ alignItems: 'center', mb: 0.35, flexWrap: 'wrap' }}>
                        <Box
                          sx={{
                            px: 0.75,
                            py: 0.12,
                            borderRadius: 0.7,
                            bgcolor: BRAWL_YELLOW,
                            border: `1.5px solid ${BRAWL_INK}`,
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.68rem',
                            fontWeight: 900,
                            color: BRAWL_INK,
                          }}
                        >
                          {activeNote.version}
                        </Box>
                        <Typography sx={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: '#94A3B8' }}>
                          {activeNote.date}
                        </Typography>
                      </Stack>
                      <Typography
                        sx={{
                          fontWeight: 900,
                          fontSize: { xs: '0.88rem', sm: '1rem' },
                          color: '#FFFFFF',
                          textShadow: BRAWL_TEXT_OUTLINE_SM,
                          lineHeight: 1.25,
                        }}
                      >
                        {isEn ? activeNote.headlineEn : activeNote.headlineZh}
                      </Typography>
                      {activeNote.summaryZh || activeNote.summaryEn ? (
                        <Typography sx={{ fontSize: '0.68rem', color: '#BAE6FD', mt: 0.35, lineHeight: 1.38 }}>
                          {isEn ? activeNote.summaryEn || activeNote.summaryZh : activeNote.summaryZh}
                        </Typography>
                      ) : null}
                    </Box>

                    {canManage && activeNote.id ? (
                      <Stack direction="row" spacing={0.35} sx={{ flexShrink: 0 }}>
                        <IconButton
                          size="small"
                          disabled={saving}
                          onClick={() => startEditNote(activeNote)}
                          title={isEn ? 'Edit announcement' : '编辑此条公告'}
                          sx={{ color: '#93C5FD', '&:hover': { bgcolor: 'rgba(59,130,246,0.22)' } }}
                        >
                          <EditRoundedIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          disabled={saving}
                          onClick={() => void handleDelete(activeNote.id)}
                          title={isEn ? 'Delete announcement' : '删除此条公告'}
                          sx={{ color: '#FCA5A5', '&:hover': { bgcolor: 'rgba(239,68,68,0.22)' } }}
                        >
                          <DeleteOutlineRoundedIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    ) : null}
                  </Stack>
                </Box>

                {/* Detailed Items */}
                <Stack spacing={0.7}>
                  {activeNote.items.map((item, i) => {
                    const tm = PATCH_TAG_META[item.tag] ?? PATCH_TAG_META.feature;
                    return (
                      <Box
                        key={i}
                        sx={{
                          p: 0.95,
                          borderRadius: 1.25,
                          bgcolor: 'rgba(11, 18, 33, 0.76)',
                          border: `1.5px solid rgba(255,255,255,0.08)`,
                          borderLeft: `3.5px solid ${tm.color}`,
                        }}
                      >
                        <Stack direction="row" spacing={0.55} sx={{ alignItems: 'center', mb: 0.3, flexWrap: 'wrap' }}>
                          <Box
                            sx={{
                              px: 0.55,
                              py: 0.06,
                              borderRadius: 0.55,
                              bgcolor: tm.bg,
                              border: `1px solid ${tm.color}88`,
                              fontSize: '0.56rem',
                              fontWeight: 900,
                              color: tm.color,
                            }}
                          >
                            {isEn ? tm.en : tm.zh}
                          </Box>
                          <Typography sx={{ fontWeight: 900, fontSize: '0.78rem', color: '#FFFFFF' }}>
                            {isEn ? item.titleEn : item.titleZh}
                          </Typography>
                        </Stack>
                        <Typography sx={{ fontSize: '0.7rem', color: '#CBD5E1', lineHeight: 1.48 }}>
                          {isEn ? item.descEn : item.descZh}
                        </Typography>
                      </Box>
                    );
                  })}
                </Stack>
              </Stack>
            ) : (
              <Typography sx={{ fontSize: '0.76rem', color: '#94A3B8', textAlign: 'center', py: 6 }}>
                {isEn ? 'No announcements available.' : '暂无更新公告'}
              </Typography>
            )}
          </Box>
        </Box>

        {/* Footer */}
        <Box sx={{ px: 2, py: 1.05, borderTop: `2.5px solid ${BRAWL_INK}`, bgcolor: 'rgba(11, 18, 33, 0.78)', flexShrink: 0 }}>
          <Button
            fullWidth
            onClick={onClose}
            sx={{ ...brawlBtnSx('#FFE14D', '#FFB800', BRAWL_YELLOW_LIP, BRAWL_INK), height: 36, fontSize: '0.82rem' }}
          >
            {isEn ? 'Got It · Back to Lobby' : '我知道了 · 返回大厅'}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
