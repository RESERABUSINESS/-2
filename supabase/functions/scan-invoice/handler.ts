import { validateExtraction } from './validate.ts';

export type ScanStatus = 'ok' | 'unreadable' | 'error';

export interface ScanDeps {
  userId: string;
  imagePath: string;
  isPro: () => Promise<boolean>;
  usedThisMonth: () => Promise<number>;
  freeLimit: () => Promise<number>;
  downloadImage: (path: string) => Promise<{ base64: string; mediaType: string; bytes: number }>;
  extract: (img: { base64: string; mediaType: string }) => Promise<{ refused: boolean; truncated: boolean; json: unknown }>;
  record: (status: ScanStatus, result: unknown) => Promise<void>;
}

const MAX_BYTES = 5 * 1024 * 1024; // حد Claude للصورة الواحدة
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

export async function scanInvoice(d: ScanDeps): Promise<{ status: number; body: Record<string, unknown> }> {
  // المسار لازم يكون داخل مجلد المستخدمة نفسها
  if (!d.imagePath.startsWith(`${d.userId}/`) || d.imagePath.includes('..')) {
    return { status: 403, body: { error: 'forbidden_path' } };
  }
  const pro = await d.isPro();
  const limit = await d.freeLimit();
  const used = await d.usedThisMonth();
  if (!pro && used >= limit) {
    return { status: 402, body: { error: 'quota_exceeded', used, limit } };
  }

  let img;
  try {
    img = await d.downloadImage(d.imagePath);
  } catch {
    return { status: 400, body: { error: 'image_not_found' } };
  }
  if (!ALLOWED.includes(img.mediaType)) return { status: 400, body: { error: 'unsupported_image' } };
  if (img.bytes > MAX_BYTES) return { status: 413, body: { error: 'image_too_large' } };

  let out;
  try {
    out = await d.extract(img);
  } catch (e) {
    console.error('scan-invoice claude error:', e instanceof Error ? e.message : e);
    await d.record('error', null);
    return { status: 502, body: { error: 'extraction_failed' } };
  }
  const problem = out.refused || out.truncated ? 'refused_or_truncated' : validateExtraction(out.json);
  if (problem) {
    console.error('scan-invoice invalid output:', problem);
    await d.record('error', null);
    return { status: 502, body: { error: 'extraction_failed' } };
  }
  const x = out.json as any;
  const status: ScanStatus = x.readable && x.is_gold_invoice ? 'ok' : 'unreadable';
  await d.record(status, x);
  const remaining = pro ? null : Math.max(0, limit - used - 1);
  return { status: 200, body: { status, extraction: x, remaining_free: remaining } };
}
