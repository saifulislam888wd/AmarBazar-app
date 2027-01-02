const MAX_IMAGE_EDGE = 1200;
const WEBP_QUALITY = 0.82;

export async function optimizeUploadImage(file) {
  if (!(file instanceof Blob) || !file.type.startsWith('image/')) return file;
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) return file;
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file;

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, width, height);

    const optimizedBlob = await new Promise((resolve) => {
      canvas.toBlob(resolve, 'image/webp', WEBP_QUALITY);
    });
    if (!optimizedBlob || optimizedBlob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'product-image';
    return new File([optimizedBlob], `${baseName}.webp`, {
      type: 'image/webp',
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  } finally {
    bitmap?.close();
  }
}
