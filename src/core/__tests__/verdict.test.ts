import { describe, expect, it } from 'vitest';
import { computePrice, judge, type MakingRange, type PriceCheckInput } from '../index';

const P24 = 250;
const range: MakingRange = { min: 20, mid: 35, max: 50, isPlaceholder: true };
const settings = { slightlyHighFactor: 1.3 };

// ٢١، ١٠ جرام: قيمة الذهب ٢١٨٧٫٥
const at = (makingPerGram: number, extra: Partial<PriceCheckInput> = {}) => {
  const r = computePrice(
    {
      karat: 21,
      itemType: 'general',
      totalWeightG: 10,
      stoneWeightG: 0,
      stoneType: 'none',
      quotedPrice: 2187.5 + makingPerGram * 10,
      priceIncludesVat: false,
      ...extra,
    },
    P24,
  );
  if (!r.ok) throw new Error(r.error);
  return r.breakdown;
};

describe('الحكم', () => {
  it('عادل لين أعلى حد بالضبط', () => {
    expect(judge(at(0), 'none', range, settings).verdict).toBe('fair');
    expect(judge(at(50), 'none', range, settings).verdict).toBe('fair');
  });
  it('مرتفع شوي بين الأعلى والأعلى × المعامل', () => {
    expect(judge(at(50.01), 'none', range, settings).verdict).toBe('slightly_high');
    expect(judge(at(65), 'none', range, settings).verdict).toBe('slightly_high');
  });
  it('مرتفع فوق ذلك', () => {
    expect(judge(at(65.01), 'none', range, settings).verdict).toBe('high');
  });
  it('فيه شي غلط لو السعر أقل من قيمة الذهب', () => {
    expect(judge(at(-1), 'none', range, settings).verdict).toBe('suspicious');
  });
  it('السعر أقل من قيمة الذهب يطلع «فيه شي غلط» حتى مع حجر كريم أو بدون نطاق', () => {
    expect(judge(at(-1), 'precious', range, settings).verdict).toBe('suspicious');
    expect(judge(at(-1), 'none', null, settings).verdict).toBe('suspicious');
  });
  it('حجر كريم: ما نحكم على المصنعية', () => {
    expect(judge(at(200), 'precious', range, settings).verdict).toBe('stone_unknown');
  });
  it('بدون نطاق: ما نحكم', () => {
    expect(judge(at(40), 'none', null, settings).verdict).toBe('no_range');
  });
  it('النصيحة: المصنعية المقترحة = المتوسط والسعر المستهدف شامل الضريبة', () => {
    const v = judge(at(80), 'none', range, settings);
    expect(v.verdict).toBe('high');
    expect(v.targetMakingPerGram).toBe(35);
    // (٢١٨٧٫٥ + ٣٥ × ١٠) × ١٫١٥ = ٢٩١٨٫١٢٥
    expect(v.targetTotal).toBeCloseTo(2918.125, 8);
    // الحالي: (٢١٨٧٫٥ + ٨٠٠) × ١٫١٥ = ٣٤٣٥٫٦٢٥ → التوفير ٥١٧٫٥
    expect(v.potentialSaving).toBeCloseTo(517.5, 8);
  });
  it('العادل ما يعطي رقم مستهدف', () => {
    expect(judge(at(30), 'none', range, settings).targetTotal).toBeNull();
  });
  it('يرفض معامل أقل من ١', () => {
    expect(() => judge(at(60), 'none', range, { slightlyHighFactor: 0.5 })).toThrow();
  });
});
