import { useState } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { Area } from 'react-easy-crop';

import { errorText, mediaSrc, uploadImage } from '../../api/client';
import { ConfirmAction } from './Bits';
import { useI18n } from '../../i18n';
import { showNotice } from '../../store/notice';
import { cropImage } from '../../utils/cropImage';
import { ImageCropDialog, type CropRatio } from '../ImageCropDialog';

export function ImageQueue({
  urls,
  onChange,
  label,
  ratio,
  width = 160,
}: {
  urls: string[];
  onChange: (urls: string[]) => void;
  label: string;
  ratio: CropRatio;
  width?: number;
}) {
  const { t } = useI18n();
  const [queue, setQueue] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);
  const current = queue[0] ?? null;

  function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const room = 12 - urls.length - queue.length;
    if (room <= 0) {
      setError(t.imageLimit);
      return;
    }
    const picked = [...files];
    if (picked.length > room) setError(t.imageLimit);
    else setError(null);
    setQueue((list) => [...list, ...picked.slice(0, room).map((file) => URL.createObjectURL(file))]);
  }

  function dropCurrent() {
    setQueue((list) => {
      const [first, ...rest] = list;
      if (first) URL.revokeObjectURL(first);
      return rest;
    });
  }

  async function confirmCrop(area: Area) {
    if (!current) return;
    const src = current;
    setQueue((list) => list.slice(1));
    setBusy(true);
    setError(null);
    try {
      const blob = await cropImage(src, area);
      const url = await uploadImage(new File([blob], 'image.png', { type: 'image/png' }));
      onChange([...urls, url]);
      showNotice(t.uploaded);
    } catch (err) {
      setError(errorText(err));
    } finally {
      URL.revokeObjectURL(src);
      setBusy(false);
    }
  }

  return (
    <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      {urls.length > 0 ? (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {urls.map((url) => (
            <Box key={url} sx={{ position: 'relative', width }}>
              <Box
                component="img"
                src={mediaSrc(url)}
                alt=""
                sx={{ display: 'block', width: '100%', aspectRatio: ratio.replace(':', ' / '), objectFit: 'cover', borderRadius: 1 }}
              />
              <IconButton
                aria-label={t.removeImage}
                size="small"
                onClick={() => setPendingUrl(url)}
                sx={{ position: 'absolute', top: 4, right: 4, bgcolor: 'background.paper' }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
          ))}
        </Box>
      ) : (
        <Typography color="text.secondary">{t.noImages}</Typography>
      )}
      <Button component="label" variant="outlined" disabled={busy || urls.length + queue.length >= 12}>
        {busy ? t.uploading : queue.length > 0 ? t.cropsLeft(queue.length) : t.uploadImage}
        <input
          hidden
          multiple
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = '';
          }}
        />
      </Button>
      {error ? (
        <Typography color="error" role="alert">
          {error}
        </Typography>
      ) : null}
      <ImageCropDialog src={current} ratio={ratio} onClose={dropCurrent} onConfirm={(area) => void confirmCrop(area)} />
      <ConfirmAction
        open={pendingUrl !== null}
        title={t.removeTitle}
        body={t.removeBody}
        confirmLabel={t.remove}
        onClose={() => setPendingUrl(null)}
        onConfirm={() => {
          onChange(urls.filter((item) => item !== pendingUrl));
          setPendingUrl(null);
          showNotice(t.removed);
        }}
      />
    </Stack>
  );
}
