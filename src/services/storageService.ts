import { appConfig } from '../config/appConfig';
import { compressImageToWebP } from '../utils/imageCompress';
import { requireSupabase } from './supabaseClient';

export async function uploadProductImage(
  file: File,
  storeId: string,
): Promise<string> {
  const client = requireSupabase();
  const compressed = await compressImageToWebP(file, appConfig.maxImageWidth, 0.82);

  const uniquePart = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `${storeId}/${uniquePart}.webp`;

  const { error } = await client.storage
    .from(appConfig.storageBucket)
    .upload(path, compressed, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: false,
    });

  if (error) {
    throw new Error(`Rasm yuklashda xato: ${error.message}`);
  }

  const { data } = client.storage.from(appConfig.storageBucket).getPublicUrl(path);
  return data.publicUrl;
}
