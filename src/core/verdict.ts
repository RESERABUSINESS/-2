import type { StoneType } from './constants';
import type { PriceBreakdown } from './pricing';

/** صف من جدول making_charge_ranges (ريال لكل جرام صافي) */
export interface MakingRange {
  min: number;
  mid: number;
  max: number;
  isPlaceholder: boolean;
}

/** إعدادات الحكم من جدول app_settings */
export interface VerdictSettings {
  /** «مرتفع شوي» لين أعلى حد × هذا المعامل، وفوقه «مرتفع» */
  slightlyHighFactor: number;
}

export type Verdict =
  | 'fair'
  | 'slightly_high'
  | 'high'
  | 'suspicious'
  /** فيها حجر كريم: قيمته ما نقدر نعرفها */
  | 'stone_unknown'
  /** ما عندنا نطاق مصنعية لهالعيار والنوع */
  | 'no_range';

export interface VerdictResult {
  verdict: Verdict;
  /** المصنعية المقترحة للمفاصلة (ريال/جرام) */
  targetMakingPerGram: number | null;
  /** السعر الإجمالي التقريبي لو نزلت المصنعية للمقترح */
  targetTotal: number | null;
  /** كم تقدر توفر تقريباً */
  potentialSaving: number | null;
}

export function judge(
  b: PriceBreakdown,
  stoneType: StoneType,
  range: MakingRange | null,
  settings: VerdictSettings,
): VerdictResult {
  const none = { targetMakingPerGram: null, targetTotal: null, potentialSaving: null };

  // السعر أقل من قيمة الذهب نفسه: احتمال غش في العيار أو الوزن
  if (b.premium < 0) return { verdict: 'suspicious', ...none };
  if (stoneType === 'precious') return { verdict: 'stone_unknown', ...none };
  if (!range) return { verdict: 'no_range', ...none };

  const factor = settings.slightlyHighFactor;
  if (!(Number.isFinite(factor) && factor >= 1)) {
    throw new Error('slightlyHighFactor لازم يكون رقم ≥ ١');
  }

  if (b.makingPerGram <= range.max) return { verdict: 'fair', ...none };

  const target = range.mid;
  const targetTotal = (b.goldValue + target * b.netWeightG) * (1 + b.vatRate);
  const result = {
    targetMakingPerGram: target,
    targetTotal,
    potentialSaving: Math.max(0, b.total - targetTotal),
  };
  if (b.makingPerGram <= range.max * factor) return { verdict: 'slightly_high', ...result };
  return { verdict: 'high', ...result };
}
