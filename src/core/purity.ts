import { GRAMS_PER_TROY_OUNCE, isKarat, PURITY, SAR_PER_USD, type Karat } from './constants';

export function purityOf(karat: Karat): number {
  if (!isKarat(karat)) throw new Error(`عيار غير مدعوم: ${String(karat)}`);
  return PURITY[karat];
}

/**
 * سعر جرام الذهب الخالص بالريال من سعر الأونصة بالدولار.
 * هذا هو «سعر جرام ٢٤» اللي تنضرب فيه نسبة النقاء.
 */
export function sarPerGramFromUsdPerOunce(usdPerOunce: number): number {
  if (!Number.isFinite(usdPerOunce) || usdPerOunce <= 0) {
    throw new Error('سعر الأونصة لازم يكون رقم موجب');
  }
  return (usdPerOunce / GRAMS_PER_TROY_OUNCE) * SAR_PER_USD;
}

/** سعر جرام عيار معيّن = سعر جرام ٢٤ × النقاء */
export function sarPerGramForKarat(sarPerGram24: number, karat: Karat): number {
  return sarPerGram24 * purityOf(karat);
}

/** وزن الذهب الصافي = الوزن الكلي − وزن الأحجار */
export function netGoldWeight(totalWeightG: number, stoneWeightG = 0): number {
  return totalWeightG - stoneWeightG;
}

/** قيمة الذهب = سعر جرام ٢٤ × النقاء × وزن الذهب الصافي */
export function goldValue(sarPerGram24: number, karat: Karat, netWeightG: number): number {
  return sarPerGram24 * purityOf(karat) * netWeightG;
}
