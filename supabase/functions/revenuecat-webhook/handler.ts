// يحوّل أحداث RevenueCat لحالة الاشتراك في جدول entitlements
export interface RcEvent {
  type: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  entitlement_ids?: string[] | null;
  product_id?: string;
  expiration_at_ms?: number | null;
  transferred_from?: string[];
  transferred_to?: string[];
}

export interface EntitlementUpdate {
  user_id: string;
  is_pro: boolean;
  expires_at: string | null;
  product_id: string | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACTIVE = new Set([
  'INITIAL_PURCHASE',
  'RENEWAL',
  'PRODUCT_CHANGE',
  'UNCANCELLATION',
  'NON_RENEWING_PURCHASE',
  // الإلغاء ومشكلة الدفع: الاشتراك يبقى لين تاريخ الانتهاء
  'CANCELLATION',
  'BILLING_ISSUE',
  'SUBSCRIPTION_EXTENDED',
  'TEMPORARY_ENTITLEMENT_GRANT',
]);

/** id المستخدمة في Supabase (UUID) من الحدث */
function userIds(e: RcEvent): string[] {
  const ids = [e.app_user_id, e.original_app_user_id, ...(e.aliases ?? [])].filter(
    (x): x is string => typeof x === 'string' && UUID.test(x),
  );
  return [...new Set(ids)].slice(0, 1);
}

export function mapEvent(e: RcEvent, entitlement: string): EntitlementUpdate[] {
  if (e.type === 'TRANSFER') {
    // الاشتراك انتقل لحساب ثاني: نطفيه عند القديم. الجديد يجيه حدث خاص فيه.
    return (e.transferred_from ?? [])
      .filter((x) => UUID.test(x))
      .map((user_id) => ({ user_id, is_pro: false, expires_at: null, product_id: null }));
  }
  if (e.entitlement_ids && !e.entitlement_ids.includes(entitlement)) return [];
  const expires = typeof e.expiration_at_ms === 'number' ? new Date(e.expiration_at_ms).toISOString() : null;
  if (ACTIVE.has(e.type)) {
    return userIds(e).map((user_id) => ({ user_id, is_pro: true, expires_at: expires, product_id: e.product_id ?? null }));
  }
  if (e.type === 'EXPIRATION') {
    return userIds(e).map((user_id) => ({ user_id, is_pro: false, expires_at: expires, product_id: e.product_id ?? null }));
  }
  return [];
}

/** مقارنة ثابتة الوقت للسر */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
