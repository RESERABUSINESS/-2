import { assertEquals } from 'jsr:@std/assert@1';
import { mapEvent, safeEqual } from './handler.ts';

const U = '11111111-1111-1111-1111-111111111111';
const exp = Date.UTC(2027, 0, 8);

Deno.test('شراء أول مرة يفعّل الاشتراك مع تاريخ الانتهاء', () => {
  assertEquals(mapEvent({ type: 'INITIAL_PURCHASE', app_user_id: U, entitlement_ids: ['pro'], product_id: 'm', expiration_at_ms: exp }, 'pro'), [
    { user_id: U, is_pro: true, expires_at: '2027-01-08T00:00:00.000Z', product_id: 'm' },
  ]);
});

Deno.test('الإلغاء يبقيه فعّال لين ينتهي، والانتهاء يطفيه', () => {
  assertEquals(mapEvent({ type: 'CANCELLATION', app_user_id: U, expiration_at_ms: exp }, 'pro')[0].is_pro, true);
  assertEquals(mapEvent({ type: 'EXPIRATION', app_user_id: U, expiration_at_ms: exp }, 'pro')[0].is_pro, false);
});

Deno.test('entitlement ثاني أو id مو UUID: يتجاهل', () => {
  assertEquals(mapEvent({ type: 'RENEWAL', app_user_id: U, entitlement_ids: ['other'] }, 'pro'), []);
  assertEquals(mapEvent({ type: 'RENEWAL', app_user_id: '$RCAnonymousID:abc' }, 'pro'), []);
  assertEquals(mapEvent({ type: 'TEST', app_user_id: U }, 'pro'), []);
});

Deno.test('ياخذ الـ UUID من aliases لو app_user_id مجهول', () => {
  assertEquals(mapEvent({ type: 'RENEWAL', app_user_id: '$RCAnonymousID:abc', aliases: ['$RCAnonymousID:abc', U] }, 'pro')[0].user_id, U);
});

Deno.test('نقل الاشتراك يطفيه عند القديم', () => {
  assertEquals(mapEvent({ type: 'TRANSFER', transferred_from: [U], transferred_to: ['x'] }, 'pro'), [
    { user_id: U, is_pro: false, expires_at: null, product_id: null },
  ]);
});

Deno.test('مقارنة السر', () => {
  assertEquals(safeEqual('Bearer abc', 'Bearer abc'), true);
  assertEquals(safeEqual('Bearer abd', 'Bearer abc'), false);
  assertEquals(safeEqual('', 'Bearer abc'), false);
});
