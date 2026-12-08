import { describe, expect, it } from 'vitest';
import { computeZakat, toEquivalent24 } from '../index';

const P24 = 250;

describe('الزكاة', () => {
  it('يحوّل لعيار ٢٤', () => {
    expect(toEquivalent24(24, 10)).toBeCloseTo(10, 12);
    expect(toEquivalent24(21, 99.9)).toBeCloseTo(87.5, 10);
    expect(toEquivalent24(18, 99.9)).toBeCloseTo(75, 10);
  });
  it('ما يبلغ النصاب: الزكاة صفر', () => {
    const r = computeZakat([{ karat: 21, netWeightG: 97 }], P24);
    expect(r.equivalent24G).toBeCloseTo(84.96, 2);
    expect(r.reachedNisab).toBe(false);
    expect(r.zakatDue).toBe(0);
    expect(r.totalValue).toBeCloseTo(21218.75, 8);
  });
  it('٨٥ جرام ٢٤ بالضبط يبلغ النصاب', () => {
    const r = computeZakat([{ karat: 24, netWeightG: 85 }], P24);
    expect(r.reachedNisab).toBe(true);
    expect(r.zakatDue).toBeCloseTo(85 * 0.999 * 250 * 0.025, 8);
  });
  it('مجموع قطع من عيارات مختلفة', () => {
    const r = computeZakat(
      [
        { karat: 21, netWeightG: 60 },
        { karat: 18, netWeightG: 40 },
      ],
      P24,
    );
    // (٦٠×٠٫٨٧٥ + ٤٠×٠٫٧٥) ÷ ٠٫٩٩٩ = ٨٢٫٥ ÷ ٠٫٩٩٩
    expect(r.equivalent24G).toBeCloseTo(82.5 / 0.999, 10);
    expect(r.reachedNisab).toBe(false);
    const more = computeZakat([{ karat: 21, netWeightG: 60 }, { karat: 18, netWeightG: 45 }], P24);
    expect(more.reachedNisab).toBe(true);
    expect(more.zakatDue).toBeCloseTo(more.totalValue * 0.025, 10);
  });
  it('خزنة فاضية أو أوزان صفر', () => {
    expect(computeZakat([], P24)).toMatchObject({ equivalent24G: 0, reachedNisab: false, zakatDue: 0 });
    expect(computeZakat([{ karat: 21, netWeightG: 0 }], P24).zakatDue).toBe(0);
  });
});
