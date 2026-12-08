import * as ImagePicker from 'expo-image-picker';
import { requireSupabase } from './supabase';

export type PickSource = 'camera' | 'library';

/** يفتح الكاميرا أو الصور. يرجع null لو ألغت أو رفضت الإذن */
export async function pickImage(source: PickSource): Promise<ImagePicker.ImagePickerAsset | null> {
  const perm =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return null;
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, exif: false };
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  return res.canceled ? null : (res.assets[0] ?? null);
}

/** يرفع الصورة لمجلد المستخدمة الخاص: private/<uid>/<folder>/<time>.<ext> */
export async function uploadPrivateImage(
  uid: string,
  folder: 'invoices' | 'vault',
  asset: ImagePicker.ImagePickerAsset,
): Promise<string> {
  const sb = requireSupabase();
  const contentType = asset.mimeType === 'image/png' ? 'image/png' : asset.mimeType === 'image/webp' ? 'image/webp' : 'image/jpeg';
  const ext = contentType.split('/')[1].replace('jpeg', 'jpg');
  const path = `${uid}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const body = await (await fetch(asset.uri)).arrayBuffer();
  const { error } = await sb.storage.from('private').upload(path, body, { contentType, upsert: false });
  if (error) throw error;
  return path;
}

/** رابط مؤقت (ساعة) لعرض صورة خاصة */
export async function signedUrl(path: string): Promise<string | null> {
  const { data } = await requireSupabase().storage.from('private').createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
