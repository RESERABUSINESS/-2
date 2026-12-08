/**
 * ثوابت شرعية ونظامية وفيزيائية فقط.
 * نطاقات المصنعية وحدود الأحكام ما تنكتب هنا: مكانها جداول Supabase.
 */

/** العيارات المدعومة */
export const KARATS = [18, 21, 22, 24] as const;
export type Karat = (typeof KARATS)[number];

/** نسبة النقاء لكل عيار (حسب المواصفة) */
export const PURITY: Record<Karat, number> = {
  24: 0.999,
  22: 0.916,
  21: 0.875,
  18: 0.75,
};

/** ضريبة القيمة المضافة في السعودية */
export const VAT_RATE = 0.15;

/** الذهب بهذا النقاء فأكثر وقابل للتداول كسبائك = ضريبة صفر */
export const INVESTMENT_GOLD_MIN_PURITY = 0.99;

/** الأونصة الترويسية بالجرام */
export const GRAMS_PER_TROY_OUNCE = 31.1034768;

/** سعر صرف الريال المربوط بالدولار */
export const SAR_PER_USD = 3.75;

/** نصاب الذهب بالجرام (عيار ٢٤) */
export const ZAKAT_NISAB_GRAMS_24 = 85;

/** نسبة الزكاة */
export const ZAKAT_RATE = 0.025;

export const ITEM_TYPES = [
  'general',
  'ring',
  'necklace',
  'bracelet',
  'earrings',
  'set',
  'bullion',
] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export type StoneType = 'none' | 'precious' | 'non_precious';

export function isKarat(n: unknown): n is Karat {
  return typeof n === 'number' && (KARATS as readonly number[]).includes(n);
}
