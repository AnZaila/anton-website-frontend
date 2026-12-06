import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Slider from '@mui/material/Slider';
import Cropper, { type Area } from 'react-easy-crop';

const aspect = 4 / 3;

export function ImageCropDialog({
  src,
  onClose,
  onConfirm,
}: {
  src: string | null;
  onClose: () => void;
  onConfirm: (area: Area) => void;
}) {
  return (
    <Dialog open={src !== null} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>按 4:3 裁剪</DialogTitle>
      <DialogContent>
        {src ? <CropStage key={src} src={src} onClose={onClose} onConfirm={onConfirm} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function CropStage({
  src,
  onClose,
  onConfirm,
}: {
  src: string;
  onClose: () => void;
  onConfirm: (area: Area) => void;
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);

  return (
    <>
      <Box sx={{ position: 'relative', height: 360, bgcolor: 'grey.900' }}>
        <Cropper
          image={src}
          crop={crop}
          zoom={zoom}
          aspect={aspect}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={(_cropped, pixels) => setArea(pixels)}
        />
      </Box>
      <Slider
        sx={{ mt: 2 }}
        min={1}
        max={3}
        step={0.05}
        value={zoom}
        aria-label="缩放"
        onChange={(_event, value) => {
          if (typeof value === 'number') setZoom(value);
        }}
      />
      <DialogActions sx={{ px: 0 }}>
        <Button onClick={onClose}>取消</Button>
        <Button variant="contained" disabled={!area} onClick={() => area && onConfirm(area)}>
          使用裁剪结果
        </Button>
      </DialogActions>
    </>
  );
}
