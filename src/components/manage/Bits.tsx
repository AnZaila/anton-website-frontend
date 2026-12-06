import { useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { mediaSrc, errorText, uploadImage } from '../../api/client';

export function SavedNote({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Snackbar open={open} autoHideDuration={2200} onClose={onClose} message="已保存" />
  );
}

export function ConfirmDelete({
  open,
  pending,
  onClose,
  onConfirm,
}: {
  open: boolean;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>删除这条？</DialogTitle>
      <DialogContent>删除后不能恢复。</DialogContent>
      <DialogActions>
        <Button onClick={onClose}>取消</Button>
        <Button color="error" disabled={pending} onClick={onConfirm}>
          删除
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function ImageField({
  url,
  onChange,
  label = '封面',
}: {
  url: string;
  onChange: (url: string) => void;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await uploadImage(file));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      {url ? (
        <img src={mediaSrc(url)} alt="" style={{ width: 160, maxWidth: '100%', borderRadius: 4 }} />
      ) : (
        <Typography color="text.secondary">还没有{label}</Typography>
      )}
      <Stack direction="row" spacing={1}>
        <Button component="label" variant="outlined" disabled={busy}>
          {busy ? '正在上传' : '上传图片'}
          <input
            hidden
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(event) => void onFile(event.target.files?.[0])}
          />
        </Button>
        {url ? (
          <Button variant="text" onClick={() => onChange('')}>
            移除
          </Button>
        ) : null}
      </Stack>
      {error ? (
        <Typography color="error" role="alert">
          {error}
        </Typography>
      ) : null}
    </Stack>
  );
}
