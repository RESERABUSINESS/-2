import { ZAKAT_NISAB_GRAMS_24, ZAKAT_RATE, type Karat, PURITY } from './constants';
import { purityOf } from './purity';

export interface ZakatPiece {
  karat: Karat;
  /** وزن الذهب الصافي بدون أحجار */
  netWeightG: number;
}

export interface ZakatResult {
  /** وزن ذهبها كله محوّل لما يعادله من عيار ٢٤ */
  equivalent24G: number;
  nisabG: number;
  reachedNisab: boolean;
  /** قيمة الذهب اليوم (ذهب فقط) */
  totalValue: number;
  zakatDue: number;
}

/** يعادل عيار ٢٤ = الوزن × نقاء العيار ÷ نقاء ٢٤ */
export function toEquivalent24(karat: Karat, netWeightG: number): number {
  return (netWeightG * purityOf(karat)) / PURITY[24];
}

export function computeZakat(pieces: ZakatPiece[], sarPerGram24: number): ZakatResult {
  let equivalent24G = 0;
  let totalValue = 0;
  for (const p of pieces) {
    if (!Number.isFinite(p.netWeightG) || p.netWeightG <= 0) continue;
    equivalent24G += toEquivalent24(p.karat, p.netWeightG);
    totalValue += sarPerGram24 * purityOf(p.karat) * p.netWeightG;
  }
  // تقريب لـ ٦ خانات عشان أخطاء الكسور ما تغيّر حكم النصاب عند ٨٥ بالضبط
  const reachedNisab = Math.round(equivalent24G * 1e6) / 1e6 >= ZAKAT_NISAB_GRAMS_24;
  return {
    equivalent24G,
    nisabG: ZAKAT_NISAB_GRAMS_24,
    reachedNisab,
    totalValue,
    zakatDue: reachedNisab ? totalValue * ZAKAT_RATE : 0,
  };
}
