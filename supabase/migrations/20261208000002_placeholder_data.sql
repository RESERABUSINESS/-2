-- ⚠️ قيم تجريبية فقط (is_placeholder = true). ما هي أسعار سوق حقيقية.
-- عدّليها من لوحة تحكم Supabase: Table Editor → making_charge_ranges، وحطي is_placeholder = false.
-- الوحدة: ريال لكل جرام ذهب صافي، قبل الضريبة.
insert into public.making_charge_ranges (karat, item_type, min_sar, mid_sar, max_sar, is_placeholder, note) values
  (18, 'general',  25, 45, 70, true, 'تجريبي'),
  (21, 'general',  15, 30, 50, true, 'تجريبي'),
  (21, 'ring',     15, 30, 50, true, 'تجريبي'),
  (21, 'necklace', 15, 30, 55, true, 'تجريبي'),
  (21, 'bracelet', 12, 25, 45, true, 'تجريبي'),
  (21, 'earrings', 20, 40, 60, true, 'تجريبي'),
  (21, 'set',      20, 40, 70, true, 'تجريبي'),
  (22, 'general',  15, 30, 50, true, 'تجريبي'),
  (24, 'general',  10, 20, 35, true, 'تجريبي'),
  (24, 'bullion',   2,  5, 10, true, 'تجريبي')
on conflict (karat, item_type) do nothing;

insert into public.app_settings (key, value, description) values
  ('verdict.slightly_high_factor', '1.3', '«مرتفع شوي» لين أعلى حد × هذا الرقم، وفوقه «مرتفع»'),
  ('invoice.free_monthly_limit',   '3',   'عدد فحوصات الفواتير المجانية بالشهر'),
  ('gold_price.cache_seconds',     '300', 'مدة كاش سعر الذهب بالثواني')
on conflict (key) do nothing;
