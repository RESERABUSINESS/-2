import { describe, expect, it } from 'vitest';
import {
  computePrice,
  goldValue,
  netGoldWeight,
  purityOf,
  sarPerGramForKarat,
  sarPerGramFromUsdPerOunce,
  splitVat,
  vatRateFor,
  type PriceCheckInput,
} from '../index';

const P24 = 250; // سعر جرام ٢٤ افتراضي للاختبار

const base: PriceCheckInput = {
  karat: 21,
  itemType: 'general',
  totalWeightG: 10,
  stoneWeightG: 0,
  stoneType: 'none',
  quotedPrice: 2600,
  priceIncludesVat: false,
};

describe('النقاء', () => {
  it('يطابق المواصفة لكل عيار', () => {
    expect(purityOf(24)).toBe(0.999);
    expect(purityOf(22)).toBe(0.916);
    expect(purityOf(21)).toBe(0.875);
    expect(purityOf(18)).toBe(0.75);
  });
  it('يرفض عيار غير مدعوم', () => {
    expect(() => purityOf(14 as never)).toThrow();
  });
  it('سعر جرام العيار = سعر ٢٤ × النقاء', () => {
    expect(sarPerGramForKarat(P24, 21)).toBeCloseTo(218.75, 10);
    expect(sarPerGramForKarat(P24, 18)).toBeCloseTo(187.5, 10);
  });
});

describe('تحويل سعر الأونصة', () => {
  it('دولار/أونصة → ريال/جرام (÷ 31.1034768 × 3.75)', () => {
    expect(sarPerGramFromUsdPerOunce(2000)).toBeCloseTo(241.130596, 5);
    expect(sarPerGramFromUsdPerOunce(31.1034768)).toBeCloseTo(3.75, 10);
  });
  it('يرفض صفر والسالب وNaN', () => {
    expect(() => sarPerGramFromUsdPerOunce(0)).toThrow();
    expect(() => sarPerGramFromUsdPerOunce(-5)).toThrow();
    expect(() => sarPerGramFromUsdPerOunce(NaN)).toThrow();
  });
});

describe('الوزن وقيمة الذهب', () => {
  it('الوزن الصافي = الكلي − الأحجار', () => {
    expect(netGoldWeight(12, 2)).toBe(10);
    expect(netGoldWeight(12)).toBe(12);
  });
  it('قيمة الذهب = سعر ٢٤ × النقاء × الوزن الصافي', () => {
    expect(goldValue(P24, 21, 10)).toBeCloseTo(2187.5, 10);
    expect(goldValue(P24, 24, 10)).toBeCloseTo(2497.5, 10);
  });
});

describe('الضريبة', () => {
  it('المشغولات ١٥٪', () => {
    expect(vatRateFor('ring', 0.875)).toBe(0.15);
    expect(vatRateFor('general', 0.999)).toBe(0.15); // مشغولات ٢٤ ضريبتها ١٥٪
  });
  it('سبيكة ٢٤ (نقاء ≥ ٩٩٪) صفر', () => {
    expect(vatRateFor('bullion', 0.999)).toBe(0);
    expect(vatRateFor('bullion', 0.99)).toBe(0);
  });
  it('«سبيكة» بنقاء أقل من ٩٩٪ ما تعفى', () => {
    expect(vatRateFor('bullion', 0.875)).toBe(0.15);
  });
  it('سعر غير شامل: الضريبة تنضاف', () => {
    const s = splitVat(1000, false, 0.15);
    expect(s.preVat).toBe(1000);
    expect(s.vat).toBeCloseTo(150, 10);
    expect(s.total).toBeCloseTo(1150, 10);
  });
  it('سعر شامل: نستخرج الضريبة منه', () => {
    const s = splitVat(1150, true, 0.15);
    expect(s.preVat).toBeCloseTo(1000, 10);
    expect(s.vat).toBeCloseTo(150, 10);
    expect(s.total).toBe(1150);
  });
  it('ضريبة صفر: السعر ما يتغير', () => {
    const s = splitVat(5000, true, 0);
    expect(s).toEqual({ preVat: 5000, vat: 0, total: 5000 });
  });
});

describe('المصنعية الضمنية', () => {
  it('حالة عادية بدون ضريبة', () => {
    const r = computePrice(base, P24);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.breakdown.goldValue).toBeCloseTo(2187.5, 10);
    expect(r.breakdown.premium).toBeCloseTo(412.5, 10);
    expect(r.breakdown.makingPerGram).toBeCloseTo(41.25, 10);
    expect(r.breakdown.vat).toBeCloseTo(390, 10);
    expect(r.breakdown.total).toBeCloseTo(2990, 10);
  });
  it('نفس القطعة بسعر شامل الضريبة تعطي نفس المصنعية', () => {
    const r = computePrice({ ...base, quotedPrice: 2990, priceIncludesVat: true }, P24);
    if (!r.ok) throw new Error(r.error);
    expect(r.breakdown.preVat).toBeCloseTo(2600, 8);
    expect(r.breakdown.makingPerGram).toBeCloseTo(41.25, 8);
  });
  it('الأحجار تنطرح من الوزن قبل حساب المصنعية', () => {
    const r = computePrice(
      { ...base, totalWeightG: 12, stoneWeightG: 2, stoneType: 'non_precious' },
      P24,
    );
    if (!r.ok) throw new Error(r.error);
    expect(r.breakdown.netWeightG).toBe(10);
    expect(r.breakdown.makingPerGram).toBeCloseTo(41.25, 10);
  });
  it('وزن الأحجار يتجاهل لو اختارت «ما فيها أحجار»', () => {
    const r = computePrice({ ...base, stoneWeightG: 5, stoneType: 'none' }, P24);
    if (!r.ok) throw new Error(r.error);
    expect(r.breakdown.netWeightG).toBe(10);
  });
  it('سبيكة ٢٤: الضريبة صفر', () => {
    const r = computePrice(
      { ...base, karat: 24, itemType: 'bullion', quotedPrice: 2600, priceIncludesVat: true },
      P24,
    );
    if (!r.ok) throw new Error(r.error);
    expect(r.breakdown.vat).toBe(0);
    expect(r.breakdown.makingPerGram).toBeCloseTo((2600 - 2497.5) / 10, 10);
  });
  it('سعر أقل من قيمة الذهب = مصنعية سالبة', () => {
    const r = computePrice({ ...base, quotedPrice: 2000 }, P24);
    if (!r.ok) throw new Error(r.error);
    expect(r.breakdown.premium).toBeCloseTo(-187.5, 10);
    expect(r.breakdown.makingPerGram).toBeLessThan(0);
  });
});

describe('حالات حدّية', () => {
  it('وزن صفر', () => {
    expect(computePrice({ ...base, totalWeightG: 0 }, P24)).toEqual({ ok: false, error: 'invalid_weight' });
  });
  it('وزن سالب أو NaN', () => {
    expect(computePrice({ ...base, totalWeightG: -1 }, P24)).toEqual({ ok: false, error: 'invalid_weight' });
    expect(computePrice({ ...base, totalWeightG: NaN }, P24)).toEqual({ ok: false, error: 'invalid_weight' });
  });
  it('أحجار أثقل من القطعة', () => {
    expect(
      computePrice({ ...base, totalWeightG: 5, stoneWeightG: 6, stoneType: 'precious' }, P24),
    ).toEqual({ ok: false, error: 'stones_exceed_total' });
  });
  it('أحجار بنفس وزن القطعة (ما يبقى ذهب)', () => {
    expect(
      computePrice({ ...base, totalWeightG: 5, stoneWeightG: 5, stoneType: 'non_precious' }, P24),
    ).toEqual({ ok: false, error: 'stones_exceed_total' });
  });
  it('وزن أحجار سالب', () => {
    expect(
      computePrice({ ...base, stoneWeightG: -1, stoneType: 'non_precious' }, P24),
    ).toEqual({ ok: false, error: 'invalid_stone_weight' });
  });
  it('سعر صفر', () => {
    expect(computePrice({ ...base, quotedPrice: 0 }, P24)).toEqual({ ok: false, error: 'invalid_price' });
  });
  it('ما فيه سعر سوق', () => {
    expect(computePrice(base, 0)).toEqual({ ok: false, error: 'no_market_price' });
  });
  it('عيار غير مدعوم', () => {
    expect(computePrice({ ...base, karat: 14 as never }, P24)).toEqual({ ok: false, error: 'invalid_karat' });
  });
});
