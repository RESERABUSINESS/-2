import { INVESTMENT_GOLD_MIN_PURITY, VAT_RATE, type ItemType } from './constants';

/**
 * نسبة الضريبة على القطعة.
 * المشغولات: ١٥٪. الذهب الاستثماري (سبيكة بنقاء ٩٩٪ فأكثر): صفر.
 */
export function vatRateFor(itemType: ItemType, purity: number): number {
  if (itemType === 'bullion' && purity >= INVESTMENT_GOLD_MIN_PURITY) return 0;
  return VAT_RATE;
}

export interface VatSplit {
  preVat: number;
  vat: number;
  total: number;
}

/** يفصل السعر لقبل الضريبة والضريبة والإجمالي */
export function splitVat(price: number, includesVat: boolean, rate: number): VatSplit {
  if (includesVat) {
    const preVat = price / (1 + rate);
    return { preVat, vat: price - preVat, total: price };
  }
  const vat = price * rate;
  return { preVat: price, vat, total: price + vat };
}
