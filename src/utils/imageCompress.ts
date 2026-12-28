import { appConfig } from '../config/appConfig';

/**
 * Rasmni brauzerda WebP formatiga (max 800px) siqib beradi.
 */
export async function compressImageToWebP(
  file: File,
  maxSize: number = appConfig.maxImageWidth,
  quality: number = 0.82,
): Promise<File> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Faqat rasm faylini tanlang (JPG, PNG, WebP).');
  }

  const image = await loadImage(file);
  const { width, height } = calculateDimensions(image.width, image.height, maxSize);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error("Rasmni qayta ishlashda xatolik yuz berdi.");
  }
  ctx.drawImage(image, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', quality),
  );
  if (!blob) {
    throw new Error("Rasmni WebP ga siqib bo'lmadi.");
  }

  const safeName = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  return new File([blob], `${safeName || 'product'}.webp`, {
    type: 'image/webp',
    lastModified: Date.now(),
  });
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Rasmni o'qib bo'lmadi."));
    };
    img.src = url;
  });
}

function calculateDimensions(
  srcW: number,
  srcH: number,
  maxSize: number,
): { width: number; height: number } {
  if (srcW <= maxSize && srcH <= maxSize) {
    return { width: srcW, height: srcH };
  }
  if (srcW >= srcH) {
    return { width: maxSize, height: Math.round((srcH * maxSize) / srcW) };
  }
  return { width: Math.round((srcW * maxSize) / srcH), height: maxSize };
}
