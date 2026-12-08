import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { env, isConfigured } from './env';

let client: SupabaseClient | null = null;

/** يرجع null لو التطبيق مو مربوط بـ Supabase (أو أثناء التصيير الثابت للويب) */
export function getSupabase(): SupabaseClient | null {
  if (client) return client;
  if (!isConfigured()) return null;
  if (Platform.OS === 'web' && typeof window === 'undefined') return null;
  client = createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  if (Platform.OS !== 'web') {
    AppState.addEventListener('change', (s) => {
      if (s === 'active') client?.auth.startAutoRefresh();
      else client?.auth.stopAutoRefresh();
    });
  }
  return client;
}

export class NotConfiguredError extends Error {
  constructor() {
    super('not_configured');
  }
}

export function requireSupabase(): SupabaseClient {
  const c = getSupabase();
  if (!c) throw new NotConfiguredError();
  return c;
}
