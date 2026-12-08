// POST من RevenueCat. في لوحة RevenueCat حطي Authorization header = "Bearer <RC_WEBHOOK_SECRET>"
import { createClient } from 'npm:@supabase/supabase-js@2';
import { json } from '../_shared/cors.ts';
import { mapEvent, safeEqual } from './handler.ts';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});
const SECRET = Deno.env.get('RC_WEBHOOK_SECRET') ?? '';
const ENTITLEMENT = Deno.env.get('RC_ENTITLEMENT') ?? 'pro';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!SECRET || !safeEqual(req.headers.get('Authorization') ?? '', `Bearer ${SECRET}`)) {
    return json({ error: 'unauthorized' }, 401);
  }
  let payload: { event?: unknown };
  try {
    payload = await req.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  if (!payload.event || typeof payload.event !== 'object') return json({ error: 'bad_request' }, 400);

  for (const u of mapEvent(payload.event as never, ENTITLEMENT)) {
    const { error } = await admin
      .from('entitlements')
      .upsert({ ...u, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    // مستخدمة ما لها حساب (FK): نتجاهل بدل ما RevenueCat يعيد المحاولة للأبد
    if (error && error.code !== '23503') return json({ error: 'db_error' }, 500);
  }
  return json({ ok: true });
});
