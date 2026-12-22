import { useEffect, useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { mediaSrc, errorText, uploadImage } from '../../api/client';
import { useI18n } from '../../i18n';
import { showNotice, useNoticeStore } from '../../store/notice';
import { ImageCropDialog, type CropRatio } from '../ImageCropDialog';
import { cropImage } from '../../utils/cropImage';

export function NoticeBar() {
  const message = useNoticeStore((state) => state.message);
  const tick = useNoticeStore((state) => state.tick);
  const open = useNoticeStore((state) => state.open);
  const close = useNoticeStore((state) => state.close);
  useEffect(() => () => close(), [close]);
  return (
    <Snackbar
      key={tick}
      open={open}
      autoHideDuration={2200}
      onClose={close}
      message={message}
    />
  );
}

export function ConfirmAction({
  open,
  pending = false,
  title,
  body,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  open: boolean;
  pending?: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onClose={pending ? undefined : onClose}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>{body}</DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.25 }}>
        <Button onClick={onClose} disabled={pending}>
          {t.cancel}
        </Button>
        <Button variant="contained" color="error" disabled={pending} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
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
  const { t } = useI18n();
  return (
    <ConfirmAction
      open={open}
      pending={pending}
      title={t.deleteTitle}
      body={t.deleteBody}
      confirmLabel={t.delete}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

export function ImageField({
  url,
  onChange,
  label,
  ratio = '4:3',
}: {
  url: string;
  onChange: (url: string) => void;
  label?: string;
  ratio?: CropRatio;
}) {
  const { t } = useI18n();
  const name = label ?? t.cover;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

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
      showNotice(t.uploaded);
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
        {name}
      </Typography>
      {url ? (
        <img
          src={mediaSrc(url)}
          alt=""
          style={{
            width: ratio === '1:1' ? 160 : ratio === '16:9' ? 240 : ratio === '3:4' ? 180 : 220,
            maxWidth: '100%',
            aspectRatio: ratio === '1:1' ? '1 / 1' : ratio === '16:9' ? '16 / 9' : ratio === '3:4' ? '3 / 4' : '4 / 3',
            objectFit: 'cover',
            borderRadius: 8,
            backgroundColor: '#fff',
            backgroundImage:
              'linear-gradient(45deg, #d0d0d0 25%, transparent 25%), linear-gradient(-45deg, #d0d0d0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d0d0d0 75%), linear-gradient(-45deg, transparent 75%, #d0d0d0 75%)',
            backgroundSize: '16px 16px',
            backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
          }}
        />
      ) : (
        <Typography color="text.secondary">{t.noImage(name)}</Typography>
      )}
      <Stack direction="row" spacing={1}>
        <Button component="label" variant="outlined" disabled={busy}>
          {busy ? t.uploading : t.uploadImage}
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
          <Button variant="text" onClick={() => setConfirmRemove(true)}>
            {t.remove}
          </Button>
        ) : null}
      </Stack>
      {error ? (
        <Typography color="error" role="alert">
          {error}
        </Typography>
      ) : null}
      <ImageCropDialog src={source} ratio={ratio} onClose={closeCrop} onConfirm={(area) => void confirmCrop(area)} />
      <ConfirmAction
        open={confirmRemove}
        title={t.removeTitle}
        body={t.removeBody}
        confirmLabel={t.remove}
        onClose={() => setConfirmRemove(false)}
        onConfirm={() => {
          setConfirmRemove(false);
          onChange('');
          showNotice(t.removed);
        }}
      />
    </Stack>
  );
}
