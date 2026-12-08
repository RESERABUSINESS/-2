import { isKarat, type Karat, type StoneType } from './constants';
import { computePrice, type PriceBreakdown } from './pricing';
import { findRange, type RangeRow } from './ranges';
import { judge, type VerdictResult, type VerdictSettings } from './verdict';

/** شكل JSON اللي ترجعه Edge Function scan-invoice (نفس المخطط المرسل لـ Claude) */
export interface InvoiceItem {
  description: string | null;
  karat: number | null;
  total_weight_g: number | null;
  gold_weight_g: number | null;
  stone_weight_g: number | null;
  stone_type: 'precious' | 'non_precious' | 'none' | null;
  price_per_gram: number | null;
  line_total_before_vat: number | null;
  is_used: boolean | null;
}

export interface InvoiceExtraction {
  readable: boolean;
  unreadable_reason: string | null;
  is_gold_invoice: boolean;
  shop: {
    name: string | null;
    commercial_registration: string | null;
    vat_number: string | null;
    address: string | null;
    phone: string | null;
  };
  invoice_date: string | null;
  buyer: { name: string | null; national_id: string | null };
  items: InvoiceItem[];
  subtotal_before_vat: number | null;
  vat_amount: number | null;
  total_with_vat: number | null;
}

export const REQUIRED_FIELDS = [
  'shop_name',
  'shop_registration',
  'karat',
  'gold_weight',
  'stone_weight',
  'stone_type',
  'price_per_gram',
  'total',
  'date',
  'buyer_name',
  'buyer_id',
] as const;
export type RequiredField = (typeof REQUIRED_FIELDS)[number];
/** na = ما تنطبق (مثلاً وزن الحجر والقطعة بدون أحجار) */
export type FieldStatus = 'present' | 'missing' | 'na';

export type MismatchKind = 'gram_price_x_weight' | 'lines_sum' | 'subtotal_plus_vat' | 'vat_rate';
export interface Mismatch {
  kind: MismatchKind;
  expected: number;
  stated: number;
  itemIndex?: number;
}

export interface ItemCheck {
  index: number;
  breakdown: PriceBreakdown;
  verdict: VerdictResult;
  stoneType: StoneType;
}

export interface InvoiceAnalysis {
  fields: Record<RequiredField, FieldStatus>;
  missing: RequiredField[];
  mismatches: Mismatch[];
  itemChecks: ItemCheck[];
  /** أرقام ناقصة منعت إعادة الحسبة لبعض القطع */
  recomputeBlocked: boolean;
  /** تاريخ الفاتورة مو اليوم: المقارنة بسعر اليوم تقريبية */
  dateDiffers: boolean;
}

const has = (s: string | null | undefined) => typeof s === 'string' && s.trim().length > 0;
const num = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n);
const pos = (n: number | null | undefined): n is number => num(n) && n > 0;

/** هامش التطابق: أكبر من ريال واحد أو ٠٫٥٪ (تقريب الفواتير) */
export function close(a: number, b: number): boolean {
  return Math.abs(a - b) <= Math.max(1, Math.abs(b) * 0.005);
}

const hasStones = (it: InvoiceItem) =>
  it.stone_type === 'precious' || it.stone_type === 'non_precious' || pos(it.stone_weight_g);

/** وزن الذهب الصافي للقطعة: المكتوب، أو الكلي − الحجر، أو الكلي لو أكيد ما فيها حجر */
export function itemGoldWeight(it: InvoiceItem): number | null {
  if (pos(it.gold_weight_g)) return it.gold_weight_g;
  if (pos(it.total_weight_g)) {
    if (num(it.stone_weight_g)) return it.total_weight_g - it.stone_weight_g;
    if (it.stone_type === 'none') return it.total_weight_g;
  }
  return null;
}

export function analyzeInvoice(
  inv: InvoiceExtraction,
  sarPerGram24: number,
  ranges: RangeRow[],
  settings: VerdictSettings,
  today: string,
): InvoiceAnalysis {
  const items = inv.items ?? [];
  const all = (f: (it: InvoiceItem) => boolean) => items.length > 0 && items.every(f);
  const stoneItems = items.filter(hasStones);

  const fields: Record<RequiredField, FieldStatus> = {
    shop_name: has(inv.shop?.name) ? 'present' : 'missing',
    shop_registration: has(inv.shop?.commercial_registration) || has(inv.shop?.vat_number) ? 'present' : 'missing',
    karat: all((it) => isKarat(it.karat)) ? 'present' : 'missing',
    gold_weight: all((it) => itemGoldWeight(it) !== null) ? 'present' : 'missing',
    stone_weight:
      stoneItems.length === 0 ? 'na' : stoneItems.every((it) => num(it.stone_weight_g)) ? 'present' : 'missing',
    stone_type:
      stoneItems.length === 0
        ? 'na'
        : stoneItems.every((it) => it.stone_type === 'precious' || it.stone_type === 'non_precious')
          ? 'present'
          : 'missing',
    price_per_gram: all((it) => pos(it.price_per_gram)) ? 'present' : 'missing',
    total: pos(inv.total_with_vat) ? 'present' : 'missing',
    date: has(inv.invoice_date) ? 'present' : 'missing',
    buyer_name: has(inv.buyer?.name) ? 'present' : 'missing',
    buyer_id: has(inv.buyer?.national_id) ? 'present' : 'missing',
  };
  const missing = REQUIRED_FIELDS.filter((f) => fields[f] === 'missing');

  // ── تطابق أرقام الفاتورة مع بعض ──
  const mismatches: Mismatch[] = [];
  items.forEach((it, i) => {
    const w = itemGoldWeight(it);
    if (pos(it.price_per_gram) && w !== null && pos(it.line_total_before_vat)) {
      const expected = it.price_per_gram * w;
      if (!close(expected, it.line_total_before_vat)) {
        mismatches.push({ kind: 'gram_price_x_weight', expected, stated: it.line_total_before_vat, itemIndex: i });
      }
    }
  });
  if (items.length > 1 && pos(inv.subtotal_before_vat) && items.every((it) => pos(it.line_total_before_vat))) {
    const sum = items.reduce((a, it) => a + (it.line_total_before_vat as number), 0);
    if (!close(sum, inv.subtotal_before_vat)) {
      mismatches.push({ kind: 'lines_sum', expected: sum, stated: inv.subtotal_before_vat });
    }
  }
  if (pos(inv.subtotal_before_vat) && num(inv.vat_amount) && pos(inv.total_with_vat)) {
    const expected = inv.subtotal_before_vat + inv.vat_amount;
    if (!close(expected, inv.total_with_vat)) {
      mismatches.push({ kind: 'subtotal_plus_vat', expected, stated: inv.total_with_vat });
    }
  }
  if (pos(inv.subtotal_before_vat) && num(inv.vat_amount) && inv.vat_amount > 0) {
    const expected = inv.subtotal_before_vat * 0.15;
    if (!close(expected, inv.vat_amount)) {
      mismatches.push({ kind: 'vat_rate', expected, stated: inv.vat_amount });
    }
  }

  // ── إعادة الحسبة بالمرحلة ١ لكل قطعة ──
  const itemChecks: ItemCheck[] = [];
  let recomputeBlocked = items.length === 0;
  items.forEach((it, i) => {
    const w = itemGoldWeight(it);
    let price: number | null = pos(it.line_total_before_vat) ? it.line_total_before_vat : null;
    let includesVat = false;
    if (price === null && items.length === 1) {
      if (pos(inv.subtotal_before_vat)) price = inv.subtotal_before_vat;
      else if (pos(inv.total_with_vat)) {
        price = inv.total_with_vat;
        includesVat = true;
      }
    }
    if (price === null && pos(it.price_per_gram) && w !== null) price = it.price_per_gram * w;
    if (!isKarat(it.karat) || w === null || w <= 0 || price === null) {
      recomputeBlocked = true;
      return;
    }
    const karat = it.karat as Karat;
    const stones = num(it.stone_weight_g) ? it.stone_weight_g : 0;
    // حجر موجود ونوعه مو مكتوب: نعامله ككريم (ما نحكم على المصنعية) بدل ما نخمّن
    const stoneType: StoneType = hasStones(it)
      ? it.stone_type === 'non_precious'
        ? 'non_precious'
        : 'precious'
      : 'none';
    const r = computePrice(
      {
        karat,
        itemType: 'general',
        totalWeightG: w + stones,
        stoneWeightG: stones,
        stoneType,
        quotedPrice: price,
        priceIncludesVat: includesVat,
      },
      sarPerGram24,
    );
    if (!r.ok) {
      recomputeBlocked = true;
      return;
    }
    const range = findRange(ranges, karat, 'general');
    itemChecks.push({ index: i, breakdown: r.breakdown, verdict: judge(r.breakdown, stoneType, range, settings), stoneType });
  });

  return {
    fields,
    missing,
    mismatches,
    itemChecks,
    recomputeBlocked,
    dateDiffers: has(inv.invoice_date) ? inv.invoice_date!.slice(0, 10) !== today : false,
  };
}
