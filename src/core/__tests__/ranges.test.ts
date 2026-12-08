import { describe, expect, it } from 'vitest';
import { findRange, type RangeRow } from '../index';

const rows: RangeRow[] = [
  { karat: 21, item_type: 'general', min_sar: 15, mid_sar: 30, max_sar: 50, is_placeholder: true },
  { karat: 21, item_type: 'ring', min_sar: 10, mid_sar: 20, max_sar: 40, is_placeholder: false },
  { karat: 24, item_type: 'general', min_sar: 10, mid_sar: 20, max_sar: 35, is_placeholder: true },
];

describe('اختيار نطاق المصنعية', () => {
  it('يطابق العيار والنوع', () => {
    expect(findRange(rows, 21, 'ring')).toEqual({ min: 10, mid: 20, max: 40, isPlaceholder: false });
  });
  it('يرجع للعام لو النوع ما له صف', () => {
    expect(findRange(rows, 21, 'bracelet')?.max).toBe(50);
  });
  it('السبيكة ما ترجع لنطاق المشغولات', () => {
    expect(findRange(rows, 24, 'bullion')).toBeNull();
  });
  it('عيار بدون أي صف', () => {
    expect(findRange(rows, 18, 'general')).toBeNull();
  });
});
