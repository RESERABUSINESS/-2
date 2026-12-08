// تشتغل بجدولة (pg_cron) كل ٥ دقائق. محمية بـ CRON_SECRET.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { json } from '../_shared/cors.ts';
import { safeEqual } from '../revenuecat-webhook/handler.ts';
import { message, shouldTrigger, type Alert } from './handler.ts';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});
const CRON_SECRET = Deno.env.get('CRON_SECRET') ?? '';

Deno.serve(async (req) => {
  if (!CRON_SECRET || !safeEqual(req.headers.get('x-cron-secret') ?? '', CRON_SECRET)) {
    return json({ error: 'unauthorized' }, 401);
  }
  // نجيب السعر عن طريق gold-price عشان نحترم الكاش ونحدّثه
  const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/gold-price`, {
    headers: { Authorization: `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}` },
  });
  const price = await res.json().catch(() => null);
  const p24 = Number(price?.sar_per_gram_24);
  if (!res.ok || !(p24 > 0) || price?.stale) return json({ skipped: 'no_fresh_price' });

  const { data: alerts, error } = await admin
    .from('price_alerts')
    .select('id,user_id,karat,target_sar_per_gram,direction')
    .eq('active', true);
  if (error) return json({ error: 'db_error' }, 500);

  const hits = (alerts as Alert[]).filter((a) => shouldTrigger(a, p24));
  let sent = 0;
  for (const a of hits) {
    // ما نرسل للمشتركة اللي انتهى اشتراكها
    const { data: pro } = await admin.rpc('is_pro', { uid: a.user_id });
    if (pro !== true) continue;
    const { data: tokens } = await admin.from('push_tokens').select('token').eq('user_id', a.user_id);
    const msg = message(a, p24);
    const messages = (tokens ?? []).map((t) => ({ to: t.token, sound: 'default', ...msg }));
    if (messages.length) {
      const r = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(messages),
      });
      if (!r.ok) continue; // نجرب المرة الجاية
      sent += messages.length;
    }
    await admin.from('price_alerts').update({ active: false, last_triggered_at: new Date().toISOString() }).eq('id', a.id);
  }
  return json({ checked: alerts?.length ?? 0, triggered: hits.length, sent });
});
