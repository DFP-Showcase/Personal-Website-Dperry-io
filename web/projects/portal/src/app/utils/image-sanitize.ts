const MAX_IMAGE_DIMENSION = 2048;
const IMAGE_QUALITY = 0.88;

export interface SanitizedImageResult {
  blob: Blob;
  contentType: string;
  extension: string;
}

/**
 * Re-encodes raster images through a browser canvas to strip all EXIF / GPS metadata
 * and cap dimensions at 2048px before uploading to Firebase Storage.
 */
export async function stripImageExif(file: File): Promise<SanitizedImageResult> {
  const mime = file.type || 'application/octet-stream';
  if (!mime.startsWith('image/') || mime === 'image/svg+xml' || mime === 'image/gif') {
    const ext = file.name.includes('.') ? file.name.split('.').pop() || 'bin' : 'bin';
    return { blob: file, contentType: mime, extension: ext };
  }

  const bitmap = await loadImage(file);
  try {
    const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context to sanitize image.');
    }
    ctx.drawImage(bitmap, 0, 0, width, height);

    const webpBlob = await canvasToBlob(canvas, 'image/webp', IMAGE_QUALITY);
    if (webpBlob && webpBlob.type === 'image/webp') {
      return { blob: webpBlob, contentType: 'image/webp', extension: 'webp' };
    }

    const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', IMAGE_QUALITY);
    if (jpegBlob) {
      return { blob: jpegBlob, contentType: 'image/jpeg', extension: 'jpg' };
    }

    throw new Error('Failed to re-encode image for EXIF stripping.');
  } finally {
    if ('close' in bitmap && typeof bitmap.close === 'function') {
      bitmap.close();
    }
  }
}

async function loadImage(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file);
  }

  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}
