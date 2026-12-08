import { assertEquals, assertAlmostEquals, assertThrows } from 'jsr:@std/assert@1';
import { getPrice, type CacheRow, type Deps } from './handler.ts';
import { parseGoldApi, parseMetalsApi, ProviderError } from '../_shared/goldProviders.ts';

const T0 = new Date('2026-12-08T10:00:00Z');
function deps(over: Partial<Deps> & { cache?: CacheRow | null } = {}) {
  let cache = over.cache ?? null;
  let fetches = 0;
  const d: Deps = {
    now: () => T0,
    cacheSeconds: async () => 300,
    readCache: async () => cache,
    writeCache: async (r) => { cache = r; },
    fetchQuote: async () => { fetches++; return { usdPerOz: 2000, provider: 'goldapi', providerTs: null }; },
    ...over,
  };
  return { d, fetches: () => fetches, cache: () => cache };
}
const row = (ageSec: number, usd = 1900): CacheRow => ({
  usd_per_oz: usd, sar_per_gram_24: (usd / 31.1034768) * 3.75, provider: 'goldapi', provider_ts: null,
  fetched_at: new Date(T0.getTime() - ageSec * 1000).toISOString(),
});

Deno.test('بدون كاش: يجيب من المزوّد ويحسب الريال صح', async () => {
  const t = deps();
  const r = await getPrice(t.d);
  assertEquals(r.status, 200);
  const b = r.body as any;
  assertAlmostEquals(b.sar_per_gram_24, 241.130596, 1e-5);
  assertAlmostEquals(b.sar_per_gram_21, 241.130596 * 0.875, 1e-5);
  assertEquals(b.stale, false);
  assertEquals(t.fetches(), 1);
  assertEquals(t.cache()?.usd_per_oz, 2000);
});

Deno.test('كاش عمره أقل من ٥ دقايق: ما يتصل بالمزوّد', async () => {
  const t = deps({ cache: row(299) });
  const r = await getPrice(t.d);
  assertEquals(t.fetches(), 0);
  assertEquals((r.body as any).usd_per_oz, 1900);
});

Deno.test('كاش عمره ٥ دقايق بالضبط: يحدّث', async () => {
  const t = deps({ cache: row(300) });
  await getPrice(t.d);
  assertEquals(t.fetches(), 1);
});

Deno.test('المزوّد فشل وفيه كاش قديم: يرجعه ويعلّمه stale', async () => {
  const t = deps({ cache: row(3600), fetchQuote: async () => { throw new ProviderError('down'); } });
  const r = await getPrice(t.d);
  assertEquals(r.status, 200);
  assertEquals((r.body as any).stale, true);
});

Deno.test('المزوّد فشل وما فيه كاش: 503 بدون أرقام وهمية', async () => {
  const t = deps({ fetchQuote: async () => { throw new ProviderError('down'); } });
  const r = await getPrice(t.d);
  assertEquals(r.status, 503);
  assertEquals(r.body, { error: 'price_unavailable' });
});

Deno.test('GoldAPI: يقرأ price ويرفض الأرقام الخربانة', () => {
  assertEquals(parseGoldApi({ metal: 'XAU', currency: 'USD', price: 2650.5, timestamp: 1765000000 }).usdPerOz, 2650.5);
  assertThrows(() => parseGoldApi({ metal: 'XAU', currency: 'USD', price: 0 }), ProviderError);
  assertThrows(() => parseGoldApi({ metal: 'XAU', currency: 'USD', price: 26.5 }), ProviderError);
  assertThrows(() => parseGoldApi({ error: 'Invalid API Key' }), ProviderError);
  assertThrows(() => parseGoldApi({ metal: 'XAU', currency: 'EUR', price: 2500 }), ProviderError);
});

Deno.test('Metals-API: USDXAU أو 1/XAU', () => {
  assertEquals(parseMetalsApi({ success: true, base: 'USD', rates: { USDXAU: 2650 } }).usdPerOz, 2650);
  assertAlmostEquals(parseMetalsApi({ success: true, base: 'USD', rates: { XAU: 1 / 2650 } }).usdPerOz, 2650, 1e-6);
  assertThrows(() => parseMetalsApi({ success: false, error: { info: 'bad key' } }), ProviderError);
  assertThrows(() => parseMetalsApi({ success: true, base: 'USD', rates: {} }), ProviderError);
});
