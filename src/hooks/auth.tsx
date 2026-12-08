import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { getSupabase } from '@/lib/supabase';

interface AuthState {
  session: Session | null;
  ready: boolean;
  /** اشتراك فعّال حسب جدول entitlements (يحدّثه webhook RevenueCat) */
  isPro: boolean;
  refreshEntitlement: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isPro, setIsPro] = useState(false);

  const refreshEntitlement = useCallback(async () => {
    const sb = getSupabase();
    const uid = (await sb?.auth.getSession())?.data.session?.user.id;
    if (!sb || !uid) return setIsPro(false);
    const { data } = await sb.rpc('is_pro', { uid });
    setIsPro(data === true);
  }, []);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) {
      setReady(true);
      return;
    }
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    refreshEntitlement();
  }, [session?.user.id, refreshEntitlement]);

  const signOut = useCallback(async () => {
    await getSupabase()?.auth.signOut();
  }, []);

  return <Ctx.Provider value={{ session, ready, isPro, refreshEntitlement, signOut }}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside AuthProvider');
  return v;
}
