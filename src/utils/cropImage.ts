import type { Area } from 'react-easy-crop';

const maxEdge = 1600;

export function cropImage(src: string, area: Area): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, maxEdge / Math.max(area.width, area.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(area.width * scale));
      canvas.height = Math.max(1, Math.round(area.height * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('无法裁剪这张图片'));
        return;
      }
      context.drawImage(
        image,
        area.x,
        area.y,
        area.width,
        area.height,
        0,
        0,
        canvas.width,
        canvas.height,
      );
      const transparent = hasTransparency(context, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('无法裁剪这张图片'));
        },
        transparent ? 'image/png' : 'image/jpeg',
        transparent ? undefined : 0.92,
      );
    };
    image.onerror = () => reject(new Error('无法读取这张图片'));
    image.src = src;
  });
}

function hasTransparency(context: CanvasRenderingContext2D, width: number, height: number) {
  const { data } = context.getImageData(0, 0, width, height);
  for (let index = 3; index < data.length; index += 4) {
    if (data[index] < 255) return true;
  }
  return false;
}
