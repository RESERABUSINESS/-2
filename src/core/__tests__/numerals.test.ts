import { describe, expect, it } from 'vitest';
import { formatNumber, formatSAR, parseNumber, toArabicDigits } from '../index';

describe('الأرقام العربية', () => {
  it('يحوّل الأرقام', () => {
    expect(toArabicDigits('0123456789')).toBe('٠١٢٣٤٥٦٧٨٩');
  });
  it('ينسق مع فواصل الآلاف والكسور', () => {
    expect(formatNumber(1234567.891)).toBe('١٬٢٣٤٬٥٦٧٫٨٩');
    expect(formatNumber(5, 0)).toBe('٥');
    expect(formatNumber(-12.5)).toBe('-١٢٫٥٠');
    expect(formatSAR(2990)).toBe('٢٬٩٩٠٫٠٠ ريال');
  });
  it('يقرأ مدخلات عربية وإنجليزية', () => {
    expect(parseNumber('١٢٫٥')).toBe(12.5);
    expect(parseNumber('12.5')).toBe(12.5);
    expect(parseNumber('12,5')).toBe(12.5);
    expect(parseNumber('١٬٢٣٤')).toBe(1234);
    expect(parseNumber('۱۲')).toBe(12);
  });
  it('يرفض مدخلات غلط', () => {
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('1.2.3')).toBeNull();
    expect(parseNumber('-5')).toBeNull();
  });
});

import { formatTime } from '../index';
describe('الوقت', () => {
  it('١٢ ساعة بالعربي', () => {
    expect(formatTime(new Date(2026, 0, 1, 0, 5))).toBe('١٢:٠٥ ص');
    expect(formatTime(new Date(2026, 0, 1, 13, 30))).toBe('١:٣٠ م');
    expect(formatTime(new Date(2026, 0, 1, 12, 0))).toBe('١٢:٠٠ م');
  });
});
