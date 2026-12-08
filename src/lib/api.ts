import type { RangeRow, VerdictSettings } from '@/core';
import { readCache, writeCache } from './cache';
import { requireSupabase } from './supabase';

export interface GoldPrice {
  sar_per_gram_24: number;
  sar_per_gram_21: number;
  usd_per_oz: number;
  provider: string;
  fetched_at: string;
  stale: boolean;
}

function assertPrice(p: any): asserts p is GoldPrice {
  if (!p || !(Number(p.sar_per_gram_24) > 0) || typeof p.fetched_at !== 'string') {
    throw new Error('bad_price_response');
  }
}

export async function fetchGoldPrice(): Promise<GoldPrice> {
  const sb = requireSupabase();
  const { data, error } = await sb.functions.invoke('gold-price', { method: 'GET' });
  if (error) throw error;
  assertPrice(data);
  await writeCache('gold-price', data);
  return data;
}

export const cachedGoldPrice = () => readCache<GoldPrice>('gold-price');

export interface Reference {
  ranges: RangeRow[];
  verdict: VerdictSettings;
  freeInvoiceLimit: number;
}

/** نطاقات المصنعية والإعدادات من Supabase. ما فيه أرقام افتراضية في الكود: لو ما وصلنا ولا فيه كاش، نرمي خطأ. */
export async function fetchReference(): Promise<Reference> {
  const sb = requireSupabase();
  const [r, s] = await Promise.all([
    sb.from('making_charge_ranges').select('karat,item_type,min_sar,mid_sar,max_sar,is_placeholder'),
    sb.from('app_settings').select('key,value'),
  ]);
  if (r.error) throw r.error;
  if (s.error) throw s.error;
  const settings = Object.fromEntries((s.data ?? []).map((x) => [x.key, x.value]));
  const factor = Number(settings['verdict.slightly_high_factor']);
  const limit = Number(settings['invoice.free_monthly_limit']);
  if (!(factor >= 1)) throw new Error('missing_setting:verdict.slightly_high_factor');
  const ref: Reference = {
    ranges: (r.data ?? []).map((x) => ({
      ...x,
      min_sar: Number(x.min_sar),
      mid_sar: Number(x.mid_sar),
      max_sar: Number(x.max_sar),
    })) as RangeRow[],
    verdict: { slightlyHighFactor: factor },
    freeInvoiceLimit: Number.isFinite(limit) ? limit : 0,
  };
  await writeCache('reference', ref);
  return ref;
}

export const cachedReference = () => readCache<Reference>('reference');

export { findRange } from '@/core';

import type { InvoiceExtraction } from '@/core';

export type ScanResult =
  | { kind: 'ok'; extraction: InvoiceExtraction; remainingFree: number | null }
  | { kind: 'unreadable'; reason: string | null; remainingFree: number | null }
  | { kind: 'quota' }
  | { kind: 'too_large' }
  | { kind: 'error' };

export async function scanInvoice(imagePath: string): Promise<ScanResult> {
  const { data, error } = await requireSupabase().functions.invoke('scan-invoice', { body: { image_path: imagePath } });
  if (error) {
    const status = (error as { context?: Response }).context?.status;
    if (status === 402) return { kind: 'quota' };
    if (status === 413) return { kind: 'too_large' };
    return { kind: 'error' };
  }
  if (data?.status === 'ok') return { kind: 'ok', extraction: data.extraction, remainingFree: data.remaining_free };
  if (data?.status === 'unreadable')
    return { kind: 'unreadable', reason: data.extraction?.unreadable_reason ?? null, remainingFree: data.remaining_free };
  return { kind: 'error' };
}
