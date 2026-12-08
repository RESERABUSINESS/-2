import { assertEquals, assertThrows } from 'jsr:@std/assert@1';
import { gramPrice, message, shouldTrigger, type Alert } from './handler.ts';

const a = (over: Partial<Alert>): Alert => ({ id: '1', user_id: 'u', karat: 21, target_sar_per_gram: 300, direction: 'below', ...over });

Deno.test('سعر الجرام حسب العيار', () => {
  assertEquals(gramPrice(400, 21), 350);
  assertThrows(() => gramPrice(400, 14));
});

Deno.test('تحت/فوق الرقم مع الحد بالضبط', () => {
  // ٢١ = ٣٤٢٫٨٦ × ٠٫٨٧٥ = ٣٠٠
  const p24 = 300 / 0.875;
  assertEquals(shouldTrigger(a({ direction: 'below' }), p24), true);
  assertEquals(shouldTrigger(a({ direction: 'above' }), p24), true);
  assertEquals(shouldTrigger(a({ direction: 'below' }), p24 + 1), false);
  assertEquals(shouldTrigger(a({ direction: 'above' }), p24 - 1), false);
});

Deno.test('نص الإشعار بالأرقام العربية', () => {
  assertEquals(message(a({}), 400).body, 'جرام ٢١ الحين ٣٥٠٫٠٠ ريال (تحت ٣٠٠٫٠٠).');
});
