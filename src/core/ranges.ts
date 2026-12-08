import type { ItemType, Karat } from './constants';
import type { MakingRange } from './verdict';

/** صف كما يجي من جدول making_charge_ranges */
export interface RangeRow {
  karat: Karat;
  item_type: ItemType;
  min_sar: number;
  mid_sar: number;
  max_sar: number;
  is_placeholder: boolean;
}

/**
 * نطاق العيار ونوع القطعة. لو ما فيه صف للنوع، نرجع للنطاق «العام» لنفس العيار.
 * السبائك ما ترجع للعام: مصنعيتها تختلف تماماً عن المشغولات.
 */
export function findRange(ranges: RangeRow[], karat: Karat, itemType: ItemType): MakingRange | null {
  const exact = ranges.find((r) => r.karat === karat && r.item_type === itemType);
  const row = exact ?? (itemType === 'bullion' ? undefined : ranges.find((r) => r.karat === karat && r.item_type === 'general'));
  return row ? { min: row.min_sar, mid: row.mid_sar, max: row.max_sar, isPlaceholder: row.is_placeholder } : null;
}
