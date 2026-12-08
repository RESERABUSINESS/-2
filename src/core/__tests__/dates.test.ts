import { describe, expect, it } from 'vitest';
import { parseISODate } from '../index';

const today = new Date(2026, 11, 8);
describe('التاريخ', () => {
  it('يقبل عربي وإنجليزي', () => {
    expect(parseISODate('٢٠٢٦-١٢-٠٨', today)).toBe('2026-12-08');
    expect(parseISODate('2026/1/5', today)).toBe('2026-01-05');
  });
  it('يرفض تاريخ غير موجود أو مستقبلي', () => {
    expect(parseISODate('2026-02-30', today)).toBeNull();
    expect(parseISODate('2026-12-09', today)).toBeNull();
    expect(parseISODate('08-12-2026', today)).toBeNull();
    expect(parseISODate('', today)).toBeNull();
  });
});
