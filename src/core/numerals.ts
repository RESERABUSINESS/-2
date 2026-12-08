const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/** يحوّل الأرقام اللاتينية لعربية (٠-٩) والفاصلة العشرية لـ «٫» والآلاف لـ «٬» */
export function toArabicDigits(s: string | number): string {
  return String(s)
    .replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)])
    .replace(/\./g, '٫')
    .replace(/,/g, '٬');
}

/** يقرأ رقم كتبته المستخدمة بالعربي أو الإنجليزي. يرجع null لو مو رقم صحيح */
export function parseNumber(input: string): number | null {
  const s = input
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٬\s]/g, '')
    .replace(/[٫,]/g, '.');
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** تنسيق رقم بخانات عشرية ثابتة وفواصل آلاف، بالأرقام العربية */
export function formatNumber(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '—';
  const neg = n < 0;
  const fixed = Math.abs(n).toFixed(decimals);
  const [int, frac] = fixed.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return toArabicDigits((neg ? '-' : '') + grouped + (frac ? '.' + frac : ''));
}

export function formatSAR(n: number, decimals = 2): string {
  return `${formatNumber(n, decimals)} ريال`;
}

export function formatGrams(n: number): string {
  return `${formatNumber(n, n % 1 === 0 ? 0 : 2)} جرام`;
}

/** وقت بصيغة ١٠:٠٥ ص (بتوقيت الجهاز) */
export function formatTime(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${toArabicDigits(h12)}:${toArabicDigits(String(m).padStart(2, '0'))} ${h < 12 ? 'ص' : 'م'}`;
}

/** تاريخ بصيغة ٢٠٢٦-١٢-٠٨ */
export function formatDate(iso: string): string {
  return toArabicDigits(iso.slice(0, 10));
}
