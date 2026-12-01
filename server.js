// BoloSathi server: serves the voice app, /health, and an optional AI understanding endpoint
// (Anthropic directly, or any model via OpenRouter). Starts and works fully without any API key.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT) || 8765;
const API_KEY = (process.env.ANTHROPIC_API_KEY || '').trim();
const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-5';
const OPENROUTER_KEY = (process.env.OPENROUTER_API_KEY || '').trim();
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'anthropic/claude-haiku-5.5';
const PUBLIC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png',
};

let claude = null;
if (API_KEY) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  claude = new Anthropic({ apiKey: API_KEY });
}
// Which AI (if any) handles sentences the on-device rules can't parse. Anthropic wins if both keys are set.
const AI = claude ? { provider: 'Claude', model: MODEL } : OPENROUTER_KEY ? { provider: 'OpenRouter', model: OPENROUTER_MODEL } : null;

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['intent', 'customer', 'amount', 'item'],
  properties: {
    intent: { type: 'string', enum: ['add_credit', 'add_payment', 'query_balance', 'list_dues', 'undo', 'unknown'] },
    customer: { type: ['string', 'null'] },
    amount: { type: ['number', 'null'] },
    item: { type: ['string', 'null'] },
  },
};

const SYSTEM = `You turn a kirana (small grocery) shopkeeper's spoken command into a ledger action.
Speech may be Hindi (Devanagari), English, Hinglish or another Indian language, and may contain speech-recognition errors.
Intents: add_credit = customer took goods/money on credit (udhaar); add_payment = customer paid back (jama);
query_balance = ask one customer's due; list_dues = ask about all customers; undo = remove the last entry; unknown = anything else.
customer: customers already in the ledger appear as codes like C1, C2: return the code itself; otherwise the name as spoken; null if none.
amount: rupees as a number (convert number words like "dhai sau" = 250); null if none. item: goods mentioned, in short Hinglish, else null.`;

const INTENTS = SCHEMA.properties.intent.enum;
// AI output is untrusted: keep only well-formed fields before it reaches the app.
function cleanResult(r) {
  const str = (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 60) : null);
  const amount = Number(r?.amount);
  return {
    intent: INTENTS.includes(r?.intent) ? r.intent : 'unknown',
    customer: str(r?.customer),
    amount: Number.isFinite(amount) && amount > 0 ? amount : null,
    item: str(r?.item),
  };
}

async function understandOpenRouter(text) {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Bearer ${OPENROUTER_KEY}`, 'Content-Type': 'application/json', 'X-Title': 'BoloSathi' },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      max_tokens: 2000, // room for models that think before answering
      reasoning: { effort: 'low', exclude: true },
      messages: [
        { role: 'system', content: `${SYSTEM}\nReply with only a JSON object with keys intent, customer, amount, item.` },
        { role: 'user', content: JSON.stringify({ utterance: text }) },
      ],
      response_format: { type: 'json_schema', json_schema: { name: 'ledger_action', strict: true, schema: SCHEMA } },
    }),
  });
  if (!res.ok) throw new Error(`openrouter_${res.status}`);
  const data = await res.json();
  const content = String(data.choices?.[0]?.message?.content ?? '');
  return JSON.parse(content.replace(/^```(?:json)?\s*|\s*```$/g, ''));
}

async function understand(text) {
  if (!claude) return understandOpenRouter(text);
  const res = await claude.beta.messages.create({
    model: MODEL,
    max_tokens: 1024,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    system: SYSTEM,
    messages: [{ role: 'user', content: JSON.stringify({ utterance: text }) }],
  });
  if (res.stop_reason === 'refusal') throw new Error('refused');
  const block = res.content.find((b) => b.type === 'text');
  return JSON.parse(block.text);
}

// Privacy headers on every response: the page may only talk to this server (no trackers, CDNs or
// third-party calls can be added or injected), sends no referrer, and can't be framed by other sites.
const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; "
    + "object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Permissions-Policy': 'microphone=(self), camera=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { ...SECURITY_HEADERS, 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
}

async function readJson(req, limit = 16_000) {
  let data = '';
  for await (const chunk of req) {
    data += chunk;
    if (data.length > limit) throw new Error('too_large');
  }
  return JSON.parse(data || '{}');
}

async function serveStatic(req, res) {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.normalize(path.join(PUBLIC_DIR, urlPath === '/' ? 'index.html' : urlPath));
  if (!file.startsWith(PUBLIC_DIR)) return send(res, 403, { error: 'forbidden' });
  try {
    const body = await fs.readFile(file);
    res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    // Unknown paths fall back to the app's main screen, never a blank 404 page.
    const body = await fs.readFile(path.join(PUBLIC_DIR, 'index.html'));
    res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': TYPES['.html'] });
    res.end(body);
  }
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.url === '/health') return send(res, 200, { status: 'ok', llm: Boolean(AI) });
    if (req.url === '/api/config') return send(res, 200, { llm: Boolean(AI), provider: AI?.provider ?? null, model: AI?.model ?? null });
    if (req.url === '/api/understand' && req.method === 'POST') {
      if (!AI) return send(res, 503, { error: 'key_not_set', message: 'No AI key set (ANTHROPIC_API_KEY or OPENROUTER_API_KEY); using on-device rules.' });
      const { text } = await readJson(req);
      if (typeof text !== 'string' || !text.trim() || text.length > 500) return send(res, 400, { error: 'bad_text' });
      try {
        return send(res, 200, cleanResult(await understand(text)));
      } catch (err) {
        console.error('AI error:', err.status ?? err.message); // never log what the user said
        return send(res, 502, { error: 'llm_failed' });
      }
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method_not_allowed' });
    return serveStatic(req, res);
  } catch (err) {
    return send(res, 400, { error: 'bad_request', message: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`BoloSathi running on http://localhost:${PORT} (${AI ? `AI: ${AI.provider} ${AI.model}` : 'demo mode: no API key, rule-based understanding'})`);
});
