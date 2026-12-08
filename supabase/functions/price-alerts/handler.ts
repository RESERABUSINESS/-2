// يفحص التنبيهات مقابل السعر الحالي. التنبيه يشتغل مرة وحدة ثم يتوقف.
const PURITY: Record<number, number> = { 24: 0.999, 22: 0.916, 21: 0.875, 18: 0.75 };

export interface Alert {
  id: string;
  user_id: string;
  karat: number;
  target_sar_per_gram: number;
  direction: 'above' | 'below';
}

export function gramPrice(sarPerGram24: number, karat: number): number {
  const p = PURITY[karat];
  if (!p) throw new Error(`bad karat ${karat}`);
  return sarPerGram24 * p;
}

export function shouldTrigger(a: Alert, sarPerGram24: number): boolean {
  const price = gramPrice(sarPerGram24, a.karat);
  const target = Number(a.target_sar_per_gram);
  return a.direction === 'above' ? price >= target : price <= target;
}

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const ar = (s: string) => s.replace(/\d/g, (d) => AR[Number(d)]).replace('.', '٫');

export function message(a: Alert, sarPerGram24: number): { title: string; body: string } {
  const price = gramPrice(sarPerGram24, a.karat).toFixed(2);
  return {
    title: 'وصل سعر الذهب لرقمك',
    body: `جرام ${ar(String(a.karat))} الحين ${ar(price)} ريال (${a.direction === 'above' ? 'فوق' : 'تحت'} ${ar(Number(a.target_sar_per_gram).toFixed(2))}).`,
  };
}
