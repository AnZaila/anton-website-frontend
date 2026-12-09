import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Slider from '@mui/material/Slider';
import Cropper, { type Area } from 'react-easy-crop';

import { useI18n } from '../i18n';

const aspects = { '1:1': 1, '4:3': 4 / 3, '3:4': 3 / 4, '16:9': 16 / 9 } as const;

export type CropRatio = keyof typeof aspects;

export function ImageCropDialog({
  src,
  ratio = '4:3',
  onClose,
  onConfirm,
}: {
  src: string | null;
  ratio?: CropRatio;
  onClose: () => void;
  onConfirm: (area: Area) => void;
}) {
  const { t } = useI18n();
  return (
    <Dialog open={src !== null} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t.cropTitle(ratio)}</DialogTitle>
      <DialogContent>
        {src ? (
          <CropStage key={src} src={src} ratio={ratio} onClose={onClose} onConfirm={onConfirm} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function CropStage({
  src,
  ratio,
  onClose,
  onConfirm,
}: {
  src: string;
  ratio: CropRatio;
  onClose: () => void;
  onConfirm: (area: Area) => void;
}) {
  const { t } = useI18n();
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);

  return (
    <>
      <Box
        sx={{
          position: 'relative',
          height: 360,
          backgroundColor: '#fff',
          backgroundImage:
            'linear-gradient(45deg, #d0d0d0 25%, transparent 25%), linear-gradient(-45deg, #d0d0d0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d0d0d0 75%), linear-gradient(-45deg, transparent 75%, #d0d0d0 75%)',
          backgroundSize: '20px 20px',
          backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0',
        }}
      >
        <Cropper
          image={src}
          crop={crop}
          zoom={zoom}
          aspect={aspects[ratio]}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={(_cropped, pixels) => setArea(pixels)}
          style={{ containerStyle: { background: 'transparent' } }}
        />
      </Box>
      <Slider
        sx={{ mt: 2 }}
        min={1}
        max={3}
        step={0.05}
        value={zoom}
        aria-label={t.zoom}
        onChange={(_event, value) => {
          if (typeof value === 'number') setZoom(value);
        }}
      />
      <DialogActions sx={{ px: 0 }}>
        <Button onClick={onClose}>{t.cancel}</Button>
        <Button variant="contained" disabled={!area} onClick={() => area && onConfirm(area)}>
          {t.useCrop}
        </Button>
      </DialogActions>
    </>
  );
}
