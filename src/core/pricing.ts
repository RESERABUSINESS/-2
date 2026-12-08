import { isKarat, type ItemType, type Karat, type StoneType } from './constants';
import { goldValue, netGoldWeight, purityOf } from './purity';
import { splitVat, vatRateFor } from './vat';

export interface PriceCheckInput {
  karat: Karat;
  itemType: ItemType;
  totalWeightG: number;
  /** صفر لو ما فيها أحجار */
  stoneWeightG: number;
  stoneType: StoneType;
  quotedPrice: number;
  priceIncludesVat: boolean;
}

export type PriceCheckError =
  | 'invalid_karat'
  | 'invalid_weight'
  | 'invalid_stone_weight'
  | 'stones_exceed_total'
  | 'invalid_price'
  | 'no_market_price';

export interface PriceBreakdown {
  karat: Karat;
  purity: number;
  netWeightG: number;
  goldValue: number;
  vatRate: number;
  preVat: number;
  vat: number;
  total: number;
  /** المبلغ قبل الضريبة اللي فوق قيمة الذهب (مصنعية + قيمة الحجر الكريم لو فيه) */
  premium: number;
  /** المصنعية الضمنية لكل جرام صافي */
  makingPerGram: number;
}

export type PriceCheckResult =
  | { ok: true; breakdown: PriceBreakdown }
  | { ok: false; error: PriceCheckError };

const isPos = (n: number) => Number.isFinite(n) && n > 0;

export function computePrice(input: PriceCheckInput, sarPerGram24: number): PriceCheckResult {
  if (!isKarat(input.karat)) return { ok: false, error: 'invalid_karat' };
  if (!isPos(input.totalWeightG)) return { ok: false, error: 'invalid_weight' };
  const stones = input.stoneType === 'none' ? 0 : input.stoneWeightG;
  if (!Number.isFinite(stones) || stones < 0) return { ok: false, error: 'invalid_stone_weight' };
  if (stones >= input.totalWeightG) return { ok: false, error: 'stones_exceed_total' };
  if (!isPos(input.quotedPrice)) return { ok: false, error: 'invalid_price' };
  if (!isPos(sarPerGram24)) return { ok: false, error: 'no_market_price' };

  const purity = purityOf(input.karat);
  const netWeightG = netGoldWeight(input.totalWeightG, stones);
  const gv = goldValue(sarPerGram24, input.karat, netWeightG);
  const vatRate = vatRateFor(input.itemType, purity);
  const { preVat, vat, total } = splitVat(input.quotedPrice, input.priceIncludesVat, vatRate);
  const premium = preVat - gv;

  return {
    ok: true,
    breakdown: {
      karat: input.karat,
      purity,
      netWeightG,
      goldValue: gv,
      vatRate,
      preVat,
      vat,
      total,
      premium,
      makingPerGram: premium / netWeightG,
    },
  };
}
