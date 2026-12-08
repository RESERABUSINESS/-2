// مفاتيح عامة فقط (تنكشف داخل التطبيق). الأسرار مكانها Edge Functions.
export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  rcIosKey: process.env.EXPO_PUBLIC_RC_IOS_KEY ?? '',
  rcAndroidKey: process.env.EXPO_PUBLIC_RC_ANDROID_KEY ?? '',
  rcEntitlement: process.env.EXPO_PUBLIC_RC_ENTITLEMENT ?? 'pro',
};

export const isConfigured = () => Boolean(env.supabaseUrl && env.supabaseAnonKey);
