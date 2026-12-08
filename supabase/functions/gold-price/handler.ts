import { fetchQuote, PURITY_21, sarPerGram24, type ProviderQuote } from '../_shared/goldProviders.ts';

export interface CacheRow {
  usd_per_oz: number;
  sar_per_gram_24: number;
  provider: string;
  provider_ts: string | null;
  fetched_at: string;
}

export interface Deps {
  now: () => Date;
  cacheSeconds: () => Promise<number>;
  readCache: () => Promise<CacheRow | null>;
  writeCache: (row: CacheRow) => Promise<void>;
  fetchQuote: () => Promise<ProviderQuote>;
}

export interface PriceResponse {
  sar_per_gram_24: number;
  sar_per_gram_21: number;
  usd_per_oz: number;
  provider: string;
  fetched_at: string;
  /** true = المزوّد ما رد، وهذا آخر سعر محفوظ */
  stale: boolean;
}

const toResponse = (row: CacheRow, stale: boolean): PriceResponse => ({
  sar_per_gram_24: Number(row.sar_per_gram_24),
  sar_per_gram_21: Number(row.sar_per_gram_24) * PURITY_21,
  usd_per_oz: Number(row.usd_per_oz),
  provider: row.provider,
  fetched_at: row.fetched_at,
  stale,
});

/** يرجع السعر من الكاش لو عمره أقل من المدة، وإلا يجيب سعر جديد. لو المزوّد فشل يرجع آخر سعر ويعلّمه stale. */
export async function getPrice(deps: Deps): Promise<{ status: number; body: PriceResponse | { error: string } }> {
  const cached = await deps.readCache();
  const ttl = await deps.cacheSeconds();
  const now = deps.now();
  if (cached && now.getTime() - new Date(cached.fetched_at).getTime() < ttl * 1000) {
    return { status: 200, body: toResponse(cached, false) };
  }
  try {
    const q = await deps.fetchQuote();
    const row: CacheRow = {
      usd_per_oz: q.usdPerOz,
      sar_per_gram_24: sarPerGram24(q.usdPerOz),
      provider: q.provider,
      provider_ts: q.providerTs,
      fetched_at: now.toISOString(),
    };
    await deps.writeCache(row);
    return { status: 200, body: toResponse(row, false) };
  } catch (e) {
    console.error('gold-price provider error:', e instanceof Error ? e.message : e);
    if (cached) return { status: 200, body: toResponse(cached, true) };
    return { status: 503, body: { error: 'price_unavailable' } };
  }
}

export { fetchQuote };
