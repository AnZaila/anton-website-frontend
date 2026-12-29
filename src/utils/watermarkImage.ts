/**
 * Burns a crisp photography-style corner watermark (e.g. "Anton·@昵称")
 * onto an uploaded image file via Canvas before upload.
 * Animated GIFs and non-image files are returned untouched.
 */
export async function addImageWatermark(file: File, text: string): Promise<File> {
  const label = text.trim();
  if (!label || !file.type.startsWith('image/') || file.type === 'image/gif') {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load image for watermark'));
      el.src = objectUrl;
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) return file;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    // Responsive font size scaled to image dimensions, capped cleanly
    const baseSize = Math.round(Math.min(width, height) * 0.032);
    let fontSize = Math.max(13, Math.min(36, baseSize));
    const fontFamily = '"Inter", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif';
    ctx.font = `600 ${fontSize}px ${fontFamily}`;

    // Ensure watermark text never exceeds 48% of image width
    const measured = ctx.measureText(label).width;
    const maxAllowedWidth = width * 0.48;
    if (measured > maxAllowedWidth && measured > 0) {
      fontSize = Math.max(11, Math.floor(fontSize * (maxAllowedWidth / measured)));
      ctx.font = `600 ${fontSize}px ${fontFamily}`;
    }

    const padX = Math.max(12, Math.round(fontSize * 0.85));
    const padY = Math.max(10, Math.round(fontSize * 0.7));
    const x = width - padX;
    const y = height - padY;

    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';

    // Subtle dark drop shadow + delicate stroke for legibility on both light & dark photos
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = Math.max(4, Math.round(fontSize * 0.35));
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(1, Math.round(fontSize * 0.08));

    ctx.lineWidth = Math.max(1, fontSize * 0.08);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.strokeText(label, x, y);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fillText(label, x, y);
    ctx.restore();

    const outputType =
      file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/jpeg'
        ? file.type
        : 'image/png';
    const quality = outputType === 'image/png' ? undefined : 0.92;

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), outputType, quality),
    );
    if (!blob) return file;

    return new File([blob], file.name, {
      type: outputType,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
