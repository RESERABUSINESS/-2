// يتأكد إن نسخ الثوابت في Edge Functions (Deno) مطابقة لحسابات التطبيق
import { describe, expect, it } from 'vitest';
import { gramPrice } from '../../../supabase/functions/price-alerts/handler';
import { GRAMS_PER_TROY_OUNCE, PURITY_21, sarPerGram24 } from '../../../supabase/functions/_shared/goldProviders';
import { KARATS, PURITY, sarPerGramForKarat, sarPerGramFromUsdPerOunce, GRAMS_PER_TROY_OUNCE as G } from '../index';

describe('تطابق الخادم والتطبيق', () => {
  it('سعر جرام كل عيار', () => {
    for (const k of KARATS) expect(gramPrice(320, k)).toBe(sarPerGramForKarat(320, k));
  });
  it('تحويل الأونصة ونقاء ٢١', () => {
    expect(GRAMS_PER_TROY_OUNCE).toBe(G);
    expect(PURITY_21).toBe(PURITY[21]);
    expect(sarPerGram24(2650)).toBe(sarPerGramFromUsdPerOunce(2650));
  });
});
