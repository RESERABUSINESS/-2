// مخطط JSON اللي يرجعه Claude. لازم يطابق InvoiceExtraction في src/core/invoice.ts
const nullable = (t: Record<string, unknown>) => ({ anyOf: [t, { type: 'null' }] });
const str = nullable({ type: 'string' });
const n = nullable({ type: 'number' });

export const invoiceSchema = {
  type: 'object',
  additionalProperties: false,
  required: [
    'readable', 'unreadable_reason', 'is_gold_invoice', 'shop', 'invoice_date', 'buyer',
    'items', 'subtotal_before_vat', 'vat_amount', 'total_with_vat',
  ],
  properties: {
    readable: { type: 'boolean' },
    unreadable_reason: str,
    is_gold_invoice: { type: 'boolean' },
    shop: {
      type: 'object',
      additionalProperties: false,
      required: ['name', 'commercial_registration', 'vat_number', 'address', 'phone'],
      properties: { name: str, commercial_registration: str, vat_number: str, address: str, phone: str },
    },
    invoice_date: nullable({ type: 'string', format: 'date' }),
    buyer: {
      type: 'object',
      additionalProperties: false,
      required: ['name', 'national_id'],
      properties: { name: str, national_id: str },
    },
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'description', 'karat', 'total_weight_g', 'gold_weight_g', 'stone_weight_g',
          'stone_type', 'price_per_gram', 'line_total_before_vat', 'is_used',
        ],
        properties: {
          description: str,
          karat: n,
          total_weight_g: n,
          gold_weight_g: n,
          stone_weight_g: n,
          stone_type: nullable({ type: 'string', enum: ['precious', 'non_precious', 'none'] }),
          price_per_gram: n,
          line_total_before_vat: n,
          is_used: nullable({ type: 'boolean' }),
        },
      },
    },
    subtotal_before_vat: n,
    vat_amount: n,
    total_with_vat: n,
  },
} as const;

export const SYSTEM_PROMPT = `You read photos of gold jewelry invoices from shops in Saudi Arabia (Arabic and/or English) and transcribe them into the JSON schema.

The result is shown to a shopper deciding whether to pay, so a wrong number is worse than a missing one:
- Transcribe only what is printed or handwritten on the invoice. Never infer, estimate, compute or fill in a value that is not written. If a field is absent, cut off, covered, or you cannot read it with confidence, return null for it.
- Convert Arabic-Indic digits (٠١٢٣٤٥٦٧٨٩) to plain numbers. Amounts are in Saudi riyals; weights in grams. Return numbers without currency symbols or thousands separators.
- karat: the karat number written for the item (18, 21, 22 or 24). If purity is written instead (e.g. 875, 750, 916, 999), map 875→21, 750→18, 916→22, 999→24.
- gold_weight_g: the gold weight written for the item (sometimes labelled net weight / الوزن الصافي / وزن الذهب). total_weight_g: the gross weight if written separately. If the invoice has a single weight column and no stones are mentioned for that item, put that weight in gold_weight_g and leave total_weight_g null.
- stone_weight_g: the stone weight if written (حجر / فصوص / أحجار). stone_type: "precious" for diamonds/gemstones (ألماس، أحجار كريمة)، "non_precious" for zircon, crystal, cubic zirconia or stones described as non-precious (زركون، كريستال، أحجار غير كريمة)، "none" only if the invoice states there are no stones or the item clearly has no stone line; otherwise null.
- price_per_gram: the per-gram price written for the item. line_total_before_vat: the item's amount before VAT as written.
- subtotal_before_vat, vat_amount, total_with_vat: the invoice totals as written.
- shop: the seller's name, commercial registration number (السجل التجاري / س.ت)، VAT number (الرقم الضريبي)، address and phone, as written.
- buyer: the customer's name and national ID / iqama number if written (اسم العميل، رقم الهوية).
- invoice_date: ISO YYYY-MM-DD. Convert a Hijri date only if a Gregorian date is not printed; if you cannot convert it reliably, return null.
- is_used: true only if the invoice says the item is used (مستعمل)، false if it says new (جديد)، otherwise null.
- readable: false if the image is too blurry, dark, cropped or angled to read the key amounts and weights reliably, or if it is not an invoice. In that case give a short unreadable_reason in Arabic and leave the other fields null or empty. Do not return partial guesses when readable is false.
- is_gold_invoice: whether this is a sales invoice for gold/jewelry.`;
