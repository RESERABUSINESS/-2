import { assertEquals } from 'jsr:@std/assert@1';
import { scanInvoice, type ScanDeps } from './handler.ts';

const UID = '11111111-1111-1111-1111-111111111111';
const good = {
  readable: true, unreadable_reason: null, is_gold_invoice: true,
  shop: { name: 'محل', commercial_registration: '1', vat_number: null, address: null, phone: null },
  invoice_date: '2026-12-08', buyer: { name: null, national_id: null },
  items: [{ description: null, karat: 21, total_weight_g: null, gold_weight_g: 10, stone_weight_g: null, stone_type: 'none', price_per_gram: 250, line_total_before_vat: 2500, is_used: null }],
  subtotal_before_vat: 2500, vat_amount: 375, total_with_vat: 2875,
};

function deps(over: Partial<ScanDeps> = {}) {
  const recorded: string[] = [];
  let extracted = 0;
  const d: ScanDeps = {
    userId: UID,
    imagePath: `${UID}/invoices/a.jpg`,
    isPro: async () => false,
    usedThisMonth: async () => 0,
    freeLimit: async () => 3,
    downloadImage: async () => ({ base64: 'AAAA', mediaType: 'image/jpeg', bytes: 1000 }),
    extract: async () => { extracted++; return { refused: false, truncated: false, json: good }; },
    record: async (s) => { recorded.push(s); },
    ...over,
  };
  return { d, recorded, extracted: () => extracted };
}

Deno.test('فحص ناجح: يسجل ok ويرجع الباقي', async () => {
  const t = deps({ usedThisMonth: async () => 1 });
  const r = await scanInvoice(t.d);
  assertEquals(r.status, 200);
  assertEquals(r.body.status, 'ok');
  assertEquals(r.body.remaining_free, 1);
  assertEquals(t.recorded, ['ok']);
});

Deno.test('خلص الحد المجاني: 402 بدون ما نتصل بـ Claude', async () => {
  const t = deps({ usedThisMonth: async () => 3 });
  const r = await scanInvoice(t.d);
  assertEquals(r.status, 402);
  assertEquals(t.extracted(), 0);
  assertEquals(t.recorded, []);
});

Deno.test('المشتركة بلا حدود', async () => {
  const t = deps({ isPro: async () => true, usedThisMonth: async () => 500 });
  const r = await scanInvoice(t.d);
  assertEquals(r.status, 200);
  assertEquals(r.body.remaining_free, null);
});

Deno.test('مسار مو حقها: 403', async () => {
  const t = deps({ imagePath: '22222222-2222-2222-2222-222222222222/invoices/a.jpg' });
  assertEquals((await scanInvoice(t.d)).status, 403);
  const t2 = deps({ imagePath: `${UID}/../x.jpg` });
  assertEquals((await scanInvoice(t2.d)).status, 403);
});

Deno.test('صورة غير واضحة: unreadable وتنحسب', async () => {
  const t = deps({ extract: async () => ({ refused: false, truncated: false, json: { ...good, readable: false, unreadable_reason: 'ضبابية', items: [] } }) });
  const r = await scanInvoice(t.d);
  assertEquals(r.body.status, 'unreadable');
  assertEquals(t.recorded, ['unreadable']); // تنحفظ لكن عدّاد الشهر يحسب ok بس
});

Deno.test('رد خربان أو رفض: error وما ينحسب عليها', async () => {
  for (const out of [
    { refused: true, truncated: false, json: null },
    { refused: false, truncated: true, json: null },
    { refused: false, truncated: false, json: { ...good, total_with_vat: '2875' } },
    { refused: false, truncated: false, json: { ...good, items: [{ ...good.items[0], karat: -21 }] } },
  ]) {
    const t = deps({ extract: async () => out });
    const r = await scanInvoice(t.d);
    assertEquals(r.status, 502);
    assertEquals(t.recorded, ['error']);
  }
});

Deno.test('Claude ما رد: error', async () => {
  const t = deps({ extract: async () => { throw new Error('overloaded'); } });
  assertEquals((await scanInvoice(t.d)).status, 502);
  assertEquals(t.recorded, ['error']);
});

Deno.test('صورة كبيرة أو نوع غلط', async () => {
  assertEquals((await scanInvoice(deps({ downloadImage: async () => ({ base64: '', mediaType: 'image/jpeg', bytes: 6e6 }) }).d)).status, 413);
  assertEquals((await scanInvoice(deps({ downloadImage: async () => ({ base64: '', mediaType: 'application/pdf', bytes: 10 }) }).d)).status, 400);
});
