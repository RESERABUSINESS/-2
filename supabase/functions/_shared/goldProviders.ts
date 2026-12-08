// قراءة سعر الذهب من المزوّد. كل الأرقام: دولار للأونصة الترويسية.
export const GRAMS_PER_TROY_OUNCE = 31.1034768;
export const SAR_PER_USD = 3.75;
export const PURITY_21 = 0.875;

/** حدود منطقية: أي رقم براها نعتبره رد خربان ما نعرضه */
const MIN_SANE_USD_OZ = 300;
const MAX_SANE_USD_OZ = 50000;

export interface ProviderQuote {
  usdPerOz: number;
  provider: 'goldapi' | 'metals-api';
  providerTs: string | null;
}

export class ProviderError extends Error {}

function sane(n: unknown): number {
  if (typeof n !== 'number' || !Number.isFinite(n) || n < MIN_SANE_USD_OZ || n > MAX_SANE_USD_OZ) {
    throw new ProviderError(`سعر غير منطقي من المزوّد: ${String(n)}`);
  }
  return n;
}

const tsFromUnix = (t: unknown) =>
  typeof t === 'number' && t > 0 ? new Date((t > 1e12 ? t : t * 1000)).toISOString() : null;

export function parseGoldApi(body: any): ProviderQuote {
  if (!body || typeof body !== 'object') throw new ProviderError('رد GoldAPI فاضي');
  if (body.error) throw new ProviderError(`GoldAPI: ${body.error}`);
  if (body.metal && body.metal !== 'XAU') throw new ProviderError('GoldAPI رجّع معدن غير الذهب');
  if (body.currency && body.currency !== 'USD') throw new ProviderError('GoldAPI رجّع عملة غير الدولار');
  return { usdPerOz: sane(body.price), provider: 'goldapi', providerTs: tsFromUnix(body.timestamp) };
}

export function parseMetalsApi(body: any): ProviderQuote {
  if (!body || body.success === false) {
    throw new ProviderError(`Metals-API: ${body?.error?.info ?? body?.error?.type ?? 'فشل'}`);
  }
  if (body.base && body.base !== 'USD') throw new ProviderError('Metals-API: العملة الأساسية مو دولار');
  const rates = body.rates ?? {};
  let usdPerOz: number;
  if (typeof rates.USDXAU === 'number') usdPerOz = rates.USDXAU;
  else if (typeof rates.XAU === 'number' && rates.XAU > 0) usdPerOz = 1 / rates.XAU;
  else throw new ProviderError('Metals-API: ما فيه سعر XAU');
  return { usdPerOz: sane(usdPerOz), provider: 'metals-api', providerTs: tsFromUnix(body.timestamp) };
}

export async function fetchQuote(
  provider: string,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<ProviderQuote> {
  const signal = AbortSignal.timeout(8000);
  if (provider === 'goldapi') {
    const res = await fetchFn('https://www.goldapi.io/api/XAU/USD', {
      headers: { 'x-access-token': apiKey, 'Content-Type': 'application/json' },
      signal,
    });
    if (!res.ok) throw new ProviderError(`GoldAPI HTTP ${res.status}`);
    return parseGoldApi(await res.json());
  }
  if (provider === 'metals-api') {
    const url = `https://metals-api.com/api/latest?access_key=${encodeURIComponent(apiKey)}&base=USD&symbols=XAU`;
    const res = await fetchFn(url, { signal });
    if (!res.ok) throw new ProviderError(`Metals-API HTTP ${res.status}`);
    return parseMetalsApi(await res.json());
  }
  throw new ProviderError(`مزوّد غير معروف: ${provider}`);
}

export function sarPerGram24(usdPerOz: number): number {
  return (usdPerOz / GRAMS_PER_TROY_OUNCE) * SAR_PER_USD;
}
