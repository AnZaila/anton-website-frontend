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
import { ImageCropDialog, type CropRatio } from '../ImageCropDialog';
import { cropImage } from '../../utils/cropImage';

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
  ratio = '4:3',
}: {
  url: string;
  onChange: (url: string) => void;
  label?: string;
  ratio?: CropRatio;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);

  function closeCrop() {
    if (source) URL.revokeObjectURL(source);
    setSource(null);
  }

  function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setSource(URL.createObjectURL(file));
  }

  async function confirmCrop(area: Parameters<typeof cropImage>[1]) {
    if (!source) return;
    const current = source;
    setSource(null);
    setBusy(true);
    setError(null);
    try {
      const blob = await cropImage(current, area);
      onChange(await uploadImage(new File([blob], 'image.png', { type: 'image/png' })));
    } catch (err) {
      setError(errorText(err));
    } finally {
      URL.revokeObjectURL(current);
      setBusy(false);
    }
  }

  return (
    <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      {url ? (
        <img
          src={mediaSrc(url)}
          alt=""
          style={{
            width: ratio === '1:1' ? 160 : ratio === '3:4' ? 180 : 220,
            maxWidth: '100%',
            aspectRatio: ratio === '1:1' ? '1 / 1' : ratio === '3:4' ? '3 / 4' : '4 / 3',
            objectFit: 'cover',
            borderRadius: 4,
            backgroundColor: '#fff',
            backgroundImage:
              'linear-gradient(45deg, #d0d0d0 25%, transparent 25%), linear-gradient(-45deg, #d0d0d0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d0d0d0 75%), linear-gradient(-45deg, transparent 75%, #d0d0d0 75%)',
            backgroundSize: '16px 16px',
            backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
          }}
        />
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
            onChange={(event) => {
              onFile(event.target.files?.[0]);
              event.target.value = '';
            }}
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
      <ImageCropDialog src={source} ratio={ratio} onClose={closeCrop} onConfirm={(area) => void confirmCrop(area)} />
    </Stack>
  );
}
