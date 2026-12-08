// POST /functions/v1/scan-invoice  { image_path: "<uid>/invoices/<file>.jpg" }
// يقرأ صورة الفاتورة من Storage الخاص ويرسلها لـ Claude. مفتاح Claude هنا فقط.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { encodeBase64 } from 'jsr:@std/encoding@1/base64';
import { corsHeaders, json } from '../_shared/cors.ts';
import { scanInvoice } from './handler.ts';
import { invoiceSchema, SYSTEM_PROMPT } from './schema.ts';

const MODEL = Deno.env.get('CLAUDE_MODEL') ?? 'claude-opus-5-5';
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});
const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const jwt = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!jwt) return json({ error: 'unauthorized' }, 401);
  const { data: auth, error: authErr } = await admin.auth.getUser(jwt);
  if (authErr || !auth.user) return json({ error: 'unauthorized' }, 401);
  const uid = auth.user.id;

  let body: { image_path?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  if (typeof body.image_path !== 'string') return json({ error: 'bad_request' }, 400);
  const imagePath = body.image_path;

  const { status, body: out } = await scanInvoice({
    userId: uid,
    imagePath,
    isPro: async () => (await admin.rpc('is_pro', { uid })).data === true,
    usedThisMonth: async () => {
      const { data, error } = await admin.rpc('invoice_scans_this_month', { uid });
      if (error) throw error;
      return Number(data);
    },
    freeLimit: async () => {
      const { data } = await admin.from('app_settings').select('value').eq('key', 'invoice.free_monthly_limit').maybeSingle();
      const n = Number(data?.value);
      return Number.isFinite(n) ? n : 3;
    },
    downloadImage: async (path) => {
      const { data, error } = await admin.storage.from('private').download(path);
      if (error || !data) throw error ?? new Error('not found');
      const buf = new Uint8Array(await data.arrayBuffer());
      return { base64: encodeBase64(buf), mediaType: data.type || 'image/jpeg', bytes: buf.byteLength };
    },
    extract: async (img) => {
      const res = await anthropic.beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: SYSTEM_PROMPT,
        output_config: { effort: 'high', format: { type: 'json_schema', schema: invoiceSchema } },
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: { type: 'base64', media_type: img.mediaType as 'image/jpeg', data: img.base64 },
              },
              { type: 'text', text: 'Transcribe this invoice into the schema.' },
            ],
          },
        ],
      });
      const text = res.content.find((b: { type: string }) => b.type === 'text') as { text: string } | undefined;
      return {
        refused: res.stop_reason === 'refusal',
        truncated: res.stop_reason === 'max_tokens',
        json: text ? JSON.parse(text.text) : null,
      };
    },
    record: async (st, result) => {
      const { error } = await admin.from('invoice_scans').insert({ user_id: uid, status: st, result, image_path: imagePath });
      if (error) console.error('record scan failed', error.message);
    },
  });
  return json(out, status);
});
