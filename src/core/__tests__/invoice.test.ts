import { describe, expect, it } from 'vitest';
import { analyzeInvoice, itemGoldWeight, type InvoiceExtraction, type RangeRow } from '../index';

const P24 = 250;
const ranges: RangeRow[] = [{ karat: 21, item_type: 'general', min_sar: 15, mid_sar: 30, max_sar: 50, is_placeholder: true }];
const settings = { slightlyHighFactor: 1.3 };
const TODAY = '2026-12-08';

// فاتورة كاملة ومضبوطة: ٢١، ١٠ جرام، ٢٥٠ للجرام شامل المصنعية = ٢٥٠٠ + ضريبة ٣٧٥ = ٢٨٧٥
const full = (): InvoiceExtraction => ({
  readable: true,
  unreadable_reason: null,
  is_gold_invoice: true,
  shop: { name: 'مجوهرات الاختبار', commercial_registration: '1010000000', vat_number: null, address: null, phone: null },
  invoice_date: TODAY,
  buyer: { name: 'نورة', national_id: '1000000000' },
  items: [
    {
      description: 'خاتم',
      karat: 21,
      total_weight_g: 10,
      gold_weight_g: 10,
      stone_weight_g: null,
      stone_type: 'none',
      price_per_gram: 250,
      line_total_before_vat: 2500,
      is_used: false,
    },
  ],
  subtotal_before_vat: 2500,
  vat_amount: 375,
  total_with_vat: 2875,
});

describe('فحص الفاتورة', () => {
  it('فاتورة كاملة: ما فيه نواقص ولا اختلاف', () => {
    const a = analyzeInvoice(full(), P24, ranges, settings, TODAY);
    expect(a.missing).toEqual([]);
    expect(a.fields.stone_weight).toBe('na');
    expect(a.mismatches).toEqual([]);
    expect(a.dateDiffers).toBe(false);
    expect(a.itemChecks).toHaveLength(1);
    // قيمة الذهب ٢١٨٧٫٥ → مصنعية (٢٥٠٠−٢١٨٧٫٥)/١٠ = ٣١٫٢٥ → عادل
    expect(a.itemChecks[0].breakdown.makingPerGram).toBeCloseTo(31.25, 10);
    expect(a.itemChecks[0].verdict.verdict).toBe('fair');
  });

  it('يطلع النواقص: الهوية والسجل والتاريخ', () => {
    const inv = full();
    inv.buyer.national_id = null;
    inv.shop.commercial_registration = '  ';
    inv.invoice_date = null;
    const a = analyzeInvoice(inv, P24, ranges, settings, TODAY);
    expect(a.missing).toEqual(['shop_registration', 'date', 'buyer_id']);
  });

  it('الرقم الضريبي يكفي بدل السجل', () => {
    const inv = full();
    inv.shop.commercial_registration = null;
    inv.shop.vat_number = '300000000000003';
    expect(analyzeInvoice(inv, P24, ranges, settings, TODAY).fields.shop_registration).toBe('present');
  });

  it('فيها حجر بدون وزنه ونوعه = ناقص', () => {
    const inv = full();
    inv.items[0].stone_type = null;
    inv.items[0].stone_weight_g = 0.5;
    inv.items[0].gold_weight_g = null;
    inv.items[0].total_weight_g = 10.5;
    const a = analyzeInvoice(inv, P24, ranges, settings, TODAY);
    expect(a.fields.stone_weight).toBe('present');
    expect(a.fields.stone_type).toBe('missing');
    // الوزن الصافي = ١٠٫٥ − ٠٫٥
    expect(itemGoldWeight(inv.items[0])).toBe(10);
    // نوع الحجر مو معروف: ما نحكم على المصنعية بدل ما نخمّن
    expect(a.itemChecks[0].verdict.verdict).toBe('stone_unknown');
  });

  it('سعر الجرام × الوزن ما يطابق المبلغ', () => {
    const inv = full();
    inv.items[0].line_total_before_vat = 2700;
    inv.subtotal_before_vat = 2700;
    inv.vat_amount = 405;
    inv.total_with_vat = 3105;
    const a = analyzeInvoice(inv, P24, ranges, settings, TODAY);
    expect(a.mismatches).toEqual([{ kind: 'gram_price_x_weight', expected: 2500, stated: 2700, itemIndex: 0 }]);
  });

  it('الإجمالي ما يساوي المبلغ + الضريبة', () => {
    const inv = full();
    inv.total_with_vat = 2975;
    const kinds = analyzeInvoice(inv, P24, ranges, settings, TODAY).mismatches.map((m) => m.kind);
    expect(kinds).toEqual(['subtotal_plus_vat']);
  });

  it('الضريبة مو ١٥٪', () => {
    const inv = full();
    inv.vat_amount = 500;
    inv.total_with_vat = 3000;
    const kinds = analyzeInvoice(inv, P24, ranges, settings, TODAY).mismatches.map((m) => m.kind);
    expect(kinds).toEqual(['vat_rate']);
  });

  it('فرق التقريب الصغير ما ينحسب اختلاف', () => {
    const inv = full();
    inv.total_with_vat = 2875.6;
    expect(analyzeInvoice(inv, P24, ranges, settings, TODAY).mismatches).toEqual([]);
  });

  it('مجموع القطع ما يطابق المبلغ', () => {
    const inv = full();
    inv.items.push({ ...inv.items[0], description: 'سلسال' });
    inv.subtotal_before_vat = 4000;
    inv.vat_amount = 600;
    inv.total_with_vat = 4600;
    const a = analyzeInvoice(inv, P24, ranges, settings, TODAY);
    expect(a.mismatches.map((m) => m.kind)).toEqual(['lines_sum']);
    expect(a.itemChecks).toHaveLength(2);
  });

  it('سعر الفاتورة أقل من قيمة الذهب = فيه شي غلط', () => {
    const inv = full();
    inv.items[0].price_per_gram = 200;
    inv.items[0].line_total_before_vat = 2000;
    inv.subtotal_before_vat = 2000;
    inv.vat_amount = 300;
    inv.total_with_vat = 2300;
    expect(analyzeInvoice(inv, P24, ranges, settings, TODAY).itemChecks[0].verdict.verdict).toBe('suspicious');
  });

  it('قطعة وحدة بدون مبلغ السطر: يستخدم الإجمالي شامل الضريبة', () => {
    const inv = full();
    inv.items[0].line_total_before_vat = null;
    inv.items[0].price_per_gram = null;
    inv.subtotal_before_vat = null;
    const a = analyzeInvoice(inv, P24, ranges, settings, TODAY);
    expect(a.itemChecks[0].breakdown.preVat).toBeCloseTo(2500, 8);
  });

  it('ما فيه عيار: ما نعيد الحسبة ونقول كذا', () => {
    const inv = full();
    inv.items[0].karat = null;
    const a = analyzeInvoice(inv, P24, ranges, settings, TODAY);
    expect(a.missing).toContain('karat');
    expect(a.recomputeBlocked).toBe(true);
    expect(a.itemChecks).toHaveLength(0);
  });

  it('عيار غير مدعوم (١٤) ينحسب ناقص', () => {
    const inv = full();
    inv.items[0].karat = 14;
    expect(analyzeInvoice(inv, P24, ranges, settings, TODAY).fields.karat).toBe('missing');
  });

  it('فاتورة قديمة', () => {
    const inv = full();
    inv.invoice_date = '2026-01-15';
    expect(analyzeInvoice(inv, P24, ranges, settings, TODAY).dateDiffers).toBe(true);
  });

  it('فاتورة بدون قطع', () => {
    const inv = full();
    inv.items = [];
    const a = analyzeInvoice(inv, P24, ranges, settings, TODAY);
    expect(a.fields.karat).toBe('missing');
    expect(a.recomputeBlocked).toBe(true);
  });
});
