-- اختبار عزل البيانات بين مستخدمتين. أي فشل = exception يوقف الملف.
\set ON_ERROR_STOP on
insert into auth.users values ('11111111-1111-1111-1111-111111111111', '+966500000001'),
                              ('22222222-2222-2222-2222-222222222222', '+966500000002');
-- الأولى مشتركة، الثانية مجانية
update public.entitlements set is_pro = true where user_id = '11111111-1111-1111-1111-111111111111';

do $$ begin
  assert (select count(*) from public.profiles) = 2, 'trigger ما سوّى profiles';
  assert public.is_pro('11111111-1111-1111-1111-111111111111'), 'المشتركة لازم تكون pro';
  assert not public.is_pro('22222222-2222-2222-2222-222222222222'), 'المجانية مو pro';
end $$;

-- المستخدمة ١ تضيف قطعة وملف
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into public.vault_items (karat, total_weight_g, stone_weight_g) values (21, 10, 1);
insert into storage.objects (bucket_id, name) values ('private', '11111111-1111-1111-1111-111111111111/vault/a.jpg');
do $$ begin
  assert (select count(*) from public.vault_items) = 1, 'ما تشوف قطعتها';
  assert (select count(*) from storage.objects) = 1, 'ما تشوف ملفها';
  assert (select count(*) from public.making_charge_ranges) >= 1, 'ما تقرأ النطاقات';
end $$;
-- ما تقدر ترفع ملف بمجلد غيرها
do $$ begin
  begin
    insert into storage.objects (bucket_id, name) values ('private', '22222222-2222-2222-2222-222222222222/x.jpg');
    raise exception 'FAIL: رفعت ملف في مجلد غيرها';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.vault_items (user_id, karat, total_weight_g) values ('22222222-2222-2222-2222-222222222222', 21, 5);
    raise exception 'FAIL: أضافت قطعة باسم غيرها';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.making_charge_ranges (karat, item_type, min_sar, mid_sar, max_sar) values (18,'ring',1,2,3);
    raise exception 'FAIL: عدّلت نطاقات المصنعية';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.invoice_scans (user_id, status) values (auth.uid(), 'ok');
    raise exception 'FAIL: سجلت فحص فاتورة بنفسها (لازم من الخادم بس)';
  exception when insufficient_privilege then null; end;
end $$;

-- المستخدمة ٢ ما تشوف شي من بيانات الأولى، وما تقدر تضيف للخزنة بدون اشتراك
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  assert (select count(*) from public.vault_items) = 0, 'FAIL: تشوف خزنة غيرها';
  assert (select count(*) from storage.objects) = 0, 'FAIL: تشوف ملفات غيرها';
  assert (select count(*) from public.entitlements) = 1, 'FAIL: تشوف اشتراكات غيرها';
  update public.vault_items set total_weight_g = 99;
  delete from public.vault_items;
  begin
    insert into public.vault_items (karat, total_weight_g) values (21, 5);
    raise exception 'FAIL: أضافت للخزنة بدون اشتراك';
  exception when insufficient_privilege then null; end;
  begin
    update public.entitlements set is_pro = true;
    raise exception 'FAIL: فعّلت اشتراكها بنفسها';
  exception when insufficient_privilege then null; end;
end $$;

-- الزائرة بدون حساب تقرأ السعر والنطاقات بس
reset role;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  assert (select count(*) from public.app_settings) >= 3, 'anon ما تقرأ الإعدادات';
  begin
    perform count(*) from public.vault_items;
    raise exception 'FAIL: anon قرأت الخزنة';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

do $$ begin
  assert (select total_weight_g from public.vault_items) = 10, 'FAIL: المستخدمة ٢ عدّلت قطعة غيرها';
  assert (select count(*) from public.vault_items) = 1, 'FAIL: المستخدمة ٢ حذفت قطعة غيرها';
  -- عدّاد الفواتير: بس الناجحة تنحسب
  insert into public.invoice_scans (user_id, status) values
    ('22222222-2222-2222-2222-222222222222','ok'),
    ('22222222-2222-2222-2222-222222222222','unreadable'),
    ('22222222-2222-2222-2222-222222222222','error'),
    ('22222222-2222-2222-2222-222222222222','ok');
  insert into public.invoice_scans (user_id, status, created_at) values
    ('22222222-2222-2222-2222-222222222222','ok', now() - interval '40 days');
  assert public.invoice_scans_this_month('22222222-2222-2222-2222-222222222222') = 2, 'عدّاد الشهر غلط';
  -- اشتراك منتهي = مو pro
  update public.entitlements set is_pro = true, expires_at = now() - interval '1 day'
    where user_id = '22222222-2222-2222-2222-222222222222';
  assert not public.is_pro('22222222-2222-2222-2222-222222222222'), 'اشتراك منتهي اعتُبر فعّال';
end $$;
select 'ALL RLS TESTS PASSED' as result;
