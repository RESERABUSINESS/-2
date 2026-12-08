# عيار — مستشارة الذهب في جيبك

تطبيق جوال عربي (RTL بالكامل) يساعدك تشترين الذهب بثقة:

| التبويب | الميزة | مجاني/مدفوع |
|---|---|---|
| **افحصي** | هل السعر عادل؟ قيمة الذهب، المصنعية لكل جرام، الضريبة، والحكم | مجاني بلا حدود |
| **في المحل** | قائمة تحقق من ٦ خطوات تأشرين عليها | مجاني بلا حدود |
| **الفاتورة** | تصوّرين الفاتورة، وClaude يقراها، ونطلع لك الناقص واللي ما يطابق | ٣ بالشهر مجاناً، بلا حدود للمشتركات |
| **ذهبي** | خزنة قطعك وصورها وفواتيرها، وقيمتها اليوم، وحاسبة الزكاة، وتنبيه السعر | للمشتركات |

فوق الشاشة الرئيسية دايماً تلقين سعر جرام ٢٤ و٢١ ووقت آخر تحديث.

---

## التقنية

- **التطبيق:** Expo SDK 58 + React Native + TypeScript + Expo Router، والأرقام بالعربي (٠-٩). الخط «ثمانية سانس» على الجوال لو ملفاته موجودة (شوفي «الخط» تحت)، وإلا IBM Plex Sans Arabic.
- **الخلفية:** Supabase (تسجيل برقم الجوال OTP، Postgres + RLS، Storage خاص، Edge Functions).
- **قراءة الفواتير:** Claude API (`claude-opus-5-5`) مع structured outputs، من داخل Edge Function فقط.
- **سعر الذهب:** GoldAPI أو Metals-API عن طريق Edge Function، مع كاش ٥ دقائق في جدول `gold_price_cache`.
- **الاشتراكات:** RevenueCat (أبل وقوقل) مع webhook يحدّث جدول `entitlements`.

```
src/
  app/                 الشاشات (Expo Router)
    (tabs)/            افحصي · في المحل · الفاتورة · ذهبي
    auth.tsx           تسجيل برقم الجوال
    paywall.tsx        الاشتراك
    alerts.tsx         تنبيه السعر
    vault/new.tsx      إضافة قطعة · vault/[id].tsx تفاصيل القطعة
  core/                كل الحسابات (TypeScript بحت) + اختباراتها
  components/ hooks/ lib/ theme/ copy/ar.ts (كل النصوص)
supabase/
  migrations/          الجداول + RLS + bucket خاص + بيانات تجريبية
  functions/           gold-price · scan-invoice · revenuecat-webhook · price-alerts
  tests/               اختبارات RLS على Postgres حقيقي
```

---

## الحسبة (src/core)

| | المعادلة |
|---|---|
| النقاء | ٢٤ = 0.999 · ٢٢ = 0.916 · ٢١ = 0.875 · ١٨ = 0.750 |
| سعر جرام ٢٤ | دولار/أونصة ÷ 31.1034768 × 3.75 |
| الوزن الصافي | الكلي − الأحجار |
| قيمة الذهب | سعر جرام ٢٤ × النقاء × الوزن الصافي |
| الضريبة | ١٥٪ على المشغولات. صفر للسبائك بنقاء ٩٩٪ فأكثر |
| المصنعية لكل جرام | (السعر قبل الضريبة − قيمة الذهب) ÷ الوزن الصافي |
| الحكم | مصنعية سالبة = **فيه شي غلط** · ≤ الأعلى = **عادل** · ≤ الأعلى × المعامل = **مرتفع شوي** · غيره **مرتفع** |
| الزكاة | (Σ الوزن × النقاء) ÷ 0.999 ≥ ٨٥ جرام → ٢٫٥٪ من قيمة الذهب |

- **حجر كريم:** قيمته ما نعرفها، فما نحكم على المصنعية ونطلب شهادة للحجر. بس لو السعر أقل من قيمة الذهب نقول «فيه شي غلط» حتى مع وجود الحجر.
- **ما فيه نطاق للعيار أو النوع:** نعرض التفصيل بدون حكم. وما فيه أرقام احتياطية داخل الكود.
- **سعر الذهب مو متوفر:** ما نحسب ولا نعرض رقم وهمي. لو المزوّد طاح، نعرض آخر سعر محفوظ مع علامة إنه قديم.

### نطاقات المصنعية (لازم تعدلينها)

الأرقام الحالية في جدول `making_charge_ranges` **تجريبية** (`is_placeholder = true`)، والتطبيق يعرض تحتها «أرقام المصنعية تجريبية ولسا ما اعتمدت».

عشان تعدلينها: لوحة Supabase ← Table Editor ← `making_charge_ranges`. عدّلي `min_sar` و`mid_sar` و`max_sar` (ريال لكل جرام ذهب صافي، قبل الضريبة)، وحطي `is_placeholder = false`. صف `general` لكل عيار هو الاحتياطي لأي نوع قطعة ما له صف خاص، ما عدا السبيكة.

حدّ «مرتفع شوي» موجود في `app_settings` ← `verdict.slightly_high_factor` (حالياً 1.3)، والحد المجاني للفواتير في `invoice.free_monthly_limit` (حالياً 3).

---

## التشغيل

### ١. المتطلبات
Node 20+، و[Supabase CLI](https://supabase.com/docs/guides/cli)، وDeno 2 (لاختبارات الدوال)، وPostgres 16 (لاختبار RLS المحلي، اختياري).

```bash
npm install
```

```bash
cp .env.example .env
```

عبّي `.env` بقيم مشروعك (شوفي الجدول تحت).

### ٢. Supabase

```bash
supabase link --project-ref YOUR_REF
```

```bash
supabase db push
```

```bash
supabase secrets set --env-file supabase/functions/.env
```

```bash
supabase functions deploy gold-price scan-invoice revenuecat-webhook price-alerts
```

في لوحة Supabase بعد:

- **Authentication → Providers → Phone:** فعّليه واربطيه بمزوّد SMS (Twilio أو MessageBird أو Vonage).
- **Integrations → Cron و pg_net:** فعّليهم، وبعدها شغّلي هذا في SQL Editor عشان تنبيهات السعر تشتغل كل ٥ دقائق:

```sql
select vault.create_secret('https://YOUR_REF.supabase.co', 'project_url');
select vault.create_secret('نفس قيمة CRON_SECRET', 'cron_secret');
select cron.schedule('ayar-price-alerts', '*/5 * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/price-alerts',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{}'::jsonb);
$$);
```

### ٣. RevenueCat
1. سوّي entitlement اسمه `pro` (أو غيّري `EXPO_PUBLIC_RC_ENTITLEMENT` و`RC_ENTITLEMENT`)، واربطيه بمنتجات الاشتراك في App Store Connect وGoogle Play، وحطيها في الـ offering الحالي.
2. Integrations → Webhooks: الرابط `https://YOUR_REF.supabase.co/functions/v1/revenuecat-webhook`، و Authorization header = `Bearer <RC_WEBHOOK_SECRET>`.
3. التطبيق يسجّل في RevenueCat بنفس id المستخدمة في Supabase، فالـ webhook يعرف مين اشتركت.

### ٤. التطبيق

```bash
npx expo start
```

- **الاشتراكات والإشعارات** تحتاج development build، ما تشتغل في Expo Go:

```bash
npx expo run:ios
```

- **الإشعارات** تحتاج `extra.eas.projectId` في `app.json`، وينضاف لما تشغلين `eas init`.
- **RTL:** إعداد `expo-localization` (`forcesRTL`) يطبّقه من أول تشغيل في الـ dev build. في Expo Go يطبّق من ثاني تشغيل.
- **نسخة الويب** للمعاينة بس. الاشتراك والكاميرا والإشعارات للجوال.

### ٥. الخط (اختياري)
ملفات «ثمانية سانس» **ما تنرفع على git**، لأن ترخيص ثمانية يمنع رفع الخط أو إتاحته للتحميل، والمستودع عام. حمّليه من https://font.thmanyah.com وحطي الملفات الثلاثة في `assets/fonts/` بالأسماء المكتوبة في `assets/fonts/README.md`، وبعدها شغّلي `npx expo start -c`.

- `metro.config.js` يشوف إذا الملفات موجودة: موجودة → ثمانية على iOS وأندرويد. مو موجودة → IBM Plex. وما يحتاج تعدلين أي كود.
- الويب دايماً على IBM Plex، لأن خط الويب ينحمّل كملف يقدر أي أحد ياخذه، والترخيص يمنع هذا.
- `.easignore` نسخة من `.gitignore` بدون استثناء الخط، عشان EAS ياخذ الملفات من جهازك وقت البناء. أي تعديل على `.gitignore` سوّيه فيه بعد.
- ثمانية ما فيه وزن SemiBold، فالعناوين والأرقام تاخذ Bold.

---

## متغيرات البيئة

| المتغير | وين | وش هو |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | التطبيق | رابط مشروع Supabase |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | التطبيق | المفتاح العام (anon). محمي بـ RLS |
| `EXPO_PUBLIC_RC_IOS_KEY` / `EXPO_PUBLIC_RC_ANDROID_KEY` | التطبيق | مفاتيح RevenueCat العامة |
| `EXPO_PUBLIC_RC_ENTITLEMENT` | التطبيق | اسم الـ entitlement (الافتراضي `pro`) |
| `ANTHROPIC_API_KEY` | سر Edge Function | مفتاح Claude. **ممنوع يكون في التطبيق** |
| `CLAUDE_MODEL` | سر Edge Function | اختياري، الافتراضي `claude-opus-5-5` |
| `GOLD_API_PROVIDER` | سر Edge Function | `goldapi` أو `metals-api` |
| `GOLD_API_KEY` | سر Edge Function | مفتاح مزوّد السعر |
| `RC_WEBHOOK_SECRET` | سر Edge Function | سر webhook RevenueCat |
| `RC_ENTITLEMENT` | سر Edge Function | نفس اسم الـ entitlement |
| `CRON_SECRET` | سر Edge Function | يحمي دالة price-alerts |

أي متغير يبدأ بـ `EXPO_PUBLIC_` ينبني داخل التطبيق ويقدر أي أحد يشوفه، فلا تحطين فيه أي سر.

---

## الاختبارات

```bash
npm test
```
دوال الحساب كلها: النقاء، والضريبة، والمصنعية، والحكم، والزكاة، وتحليل الفاتورة، والأرقام العربية، والتاريخ، ورقم الجوال. وتشمل حالات حدّية مثل وزن صفر، وأحجار أثقل من القطعة، وسعر أقل من قيمة الذهب، و٨٥ جرام بالضبط. وفيه اختبار يتأكد إن ثوابت الخادم مطابقة لحسابات التطبيق.

```bash
npm run test:functions
```
منطق Edge Functions: كاش السعر، وفشل المزوّد، وحد الفواتير المجاني، ورفض المسارات الغريبة، والردود الخربانة من Claude، وأحداث RevenueCat، والتنبيهات.

```bash
npm run test:db
```
يشغّل الـ migrations على Postgres مؤقت ويتأكد من RLS: كل مستخدمة تشوف بياناتها وملفاتها بس، والمجانية ما تضيف للخزنة، وما أحد يفعّل اشتراكه بنفسه أو يعدّل نطاقات المصنعية.

```bash
npm run typecheck
```

---

## الخصوصية

- الصور والفواتير في bucket خاص (`private`)، والمسار يبدأ بـ id المستخدمة، وسياسات Storage تمنع أي وحدة تشوف ملفات غيرها. والعرض بروابط موقّعة مدتها ساعة.
- كل الجداول الخاصة عليها RLS. فحوصات الفواتير والاشتراكات ما يكتب فيها إلا الخادم.
- التطبيق ما يقيّم محلات بالاسم، وما ياخذ فلوس من أي محل.
