// تحقق إضافي من شكل الرد قبل ما نرجعه للتطبيق (حتى مع structured outputs)
const isStrOrNull = (v: unknown) => v === null || typeof v === 'string';
const isNumOrNull = (v: unknown) => v === null || (typeof v === 'number' && Number.isFinite(v) && v >= 0);

export function validateExtraction(x: any): string | null {
  if (!x || typeof x !== 'object') return 'not_object';
  if (typeof x.readable !== 'boolean' || typeof x.is_gold_invoice !== 'boolean') return 'flags';
  if (!x.shop || !x.buyer || !Array.isArray(x.items)) return 'shape';
  for (const k of ['name', 'commercial_registration', 'vat_number', 'address', 'phone']) {
    if (!isStrOrNull(x.shop[k])) return `shop.${k}`;
  }
  if (!isStrOrNull(x.buyer.name) || !isStrOrNull(x.buyer.national_id)) return 'buyer';
  if (x.invoice_date !== null && !/^\d{4}-\d{2}-\d{2}$/.test(String(x.invoice_date))) return 'invoice_date';
  for (const k of ['subtotal_before_vat', 'vat_amount', 'total_with_vat']) if (!isNumOrNull(x[k])) return k;
  for (const it of x.items) {
    for (const k of ['karat', 'total_weight_g', 'gold_weight_g', 'stone_weight_g', 'price_per_gram', 'line_total_before_vat']) {
      if (!isNumOrNull(it[k])) return `item.${k}`;
    }
    if (![null, 'precious', 'non_precious', 'none'].includes(it.stone_type)) return 'item.stone_type';
  }
  return null;
}
