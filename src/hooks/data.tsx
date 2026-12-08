import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import {
  cachedGoldPrice,
  cachedReference,
  fetchGoldPrice,
  fetchReference,
  type GoldPrice,
  type Reference,
} from '@/lib/api';
import { isConfigured } from '@/lib/env';

const REFRESH_MS = 5 * 60 * 1000;

type Status = 'loading' | 'ready' | 'error' | 'not_configured';

interface DataState {
  price: GoldPrice | null;
  /** true = السعر من الذاكرة المحلية لأن الشبكة فشلت */
  priceFromDevice: boolean;
  priceStatus: Status;
  reference: Reference | null;
  referenceStatus: Status;
  refresh: () => Promise<void>;
}

const Ctx = createContext<DataState | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [price, setPrice] = useState<GoldPrice | null>(null);
  const [priceFromDevice, setPriceFromDevice] = useState(false);
  const [priceStatus, setPriceStatus] = useState<Status>(isConfigured() ? 'loading' : 'not_configured');
  const [reference, setReference] = useState<Reference | null>(null);
  const [referenceStatus, setReferenceStatus] = useState<Status>(isConfigured() ? 'loading' : 'not_configured');
  const busy = useRef(false);

  const loadPrice = useCallback(async () => {
    try {
      const p = await fetchGoldPrice();
      setPrice(p);
      setPriceFromDevice(false);
      setPriceStatus('ready');
    } catch {
      const c = await cachedGoldPrice();
      if (c) {
        setPrice(c.value);
        setPriceFromDevice(true);
        setPriceStatus('ready');
      } else {
        setPriceStatus('error');
      }
    }
  }, []);

  const loadReference = useCallback(async () => {
    try {
      setReference(await fetchReference());
      setReferenceStatus('ready');
    } catch {
      const c = await cachedReference();
      if (c) {
        setReference(c.value);
        setReferenceStatus('ready');
      } else {
        setReferenceStatus('error');
      }
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!isConfigured() || busy.current) return;
    busy.current = true;
    try {
      await Promise.all([loadPrice(), loadReference()]);
    } finally {
      busy.current = false;
    }
  }, [loadPrice, loadReference]);

  useEffect(() => {
    if (!isConfigured()) return;
    // نعرض آخر سعر محفوظ فوراً لين يوصل الجديد
    cachedGoldPrice().then((c) => {
      if (c) setPrice((p) => p ?? c.value);
    });
    cachedReference().then((c) => {
      if (c) setReference((r) => r ?? c.value);
    });
    refresh();
    const id = setInterval(loadPrice, REFRESH_MS);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [refresh, loadPrice]);

  return (
    <Ctx.Provider value={{ price, priceFromDevice, priceStatus, reference, referenceStatus, refresh }}>
      {children}
    </Ctx.Provider>
  );
}

export function useData(): DataState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useData outside DataProvider');
  return v;
}
