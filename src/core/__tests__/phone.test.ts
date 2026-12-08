import { describe, expect, it } from 'vitest';
import { normalizeSaudiPhone } from '../phone';

describe('رقم الجوال', () => {
  it('يقبل الصيغ المعتادة', () => {
    expect(normalizeSaudiPhone('0501234567')).toBe('+966501234567');
    expect(normalizeSaudiPhone('501234567')).toBe('+966501234567');
    expect(normalizeSaudiPhone('+966 50 123 4567')).toBe('+966501234567');
    expect(normalizeSaudiPhone('00966501234567')).toBe('+966501234567');
    expect(normalizeSaudiPhone('٠٥٠١٢٣٤٥٦٧')).toBe('+966501234567');
  });
  it('يرفض الغلط', () => {
    expect(normalizeSaudiPhone('0401234567')).toBeNull();
    expect(normalizeSaudiPhone('05012345')).toBeNull();
    expect(normalizeSaudiPhone('')).toBeNull();
  });
});
