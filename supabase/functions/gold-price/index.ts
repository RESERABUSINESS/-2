// GET /functions/v1/gold-price — سعر جرام ٢٤ و٢١ بالريال، مع كاش ٥ دقائق في gold_price_cache
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders, json } from '../_shared/cors.ts';
import { fetchQuote, getPrice } from './handler.ts';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } },
);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const provider = Deno.env.get('GOLD_API_PROVIDER') ?? 'goldapi';
  const apiKey = Deno.env.get('GOLD_API_KEY');
  if (!apiKey) return json({ error: 'server_misconfigured' }, 500);

  const { status, body } = await getPrice({
    now: () => new Date(),
    cacheSeconds: async () => {
      const { data } = await supabase.from('app_settings').select('value').eq('key', 'gold_price.cache_seconds').maybeSingle();
      const n = Number(data?.value);
      return Number.isFinite(n) && n > 0 ? n : 300;
    },
    readCache: async () => {
      const { data, error } = await supabase.from('gold_price_cache').select('*').eq('id', 1).maybeSingle();
      if (error) throw error;
      return data;
    },
    writeCache: async (row) => {
      const { error } = await supabase.from('gold_price_cache').upsert({ id: 1, ...row });
      if (error) throw error;
    },
    fetchQuote: () => fetchQuote(provider, apiKey),
  });
  return json(body, status, { 'Cache-Control': 'public, max-age=60' });
});
