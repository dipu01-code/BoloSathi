// BoloSathi server: serves the voice app, /health, and an optional Claude-powered
// understanding endpoint. Starts and works fully without any API key.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT) || 8765;
const API_KEY = (process.env.ANTHROPIC_API_KEY || '').trim();
const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-5';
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

async function understand(text) {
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
    if (req.url === '/health') return send(res, 200, { status: 'ok', llm: Boolean(claude) });
    if (req.url === '/api/config') return send(res, 200, { llm: Boolean(claude), model: claude ? MODEL : null });
    if (req.url === '/api/understand' && req.method === 'POST') {
      if (!claude) return send(res, 503, { error: 'key_not_set', message: 'ANTHROPIC_API_KEY is not set; using on-device rules.' });
      const { text } = await readJson(req);
      if (typeof text !== 'string' || !text.trim() || text.length > 500) return send(res, 400, { error: 'bad_text' });
      try {
        return send(res, 200, await understand(text));
      } catch (err) {
        console.error('LLM error:', err.status ?? err.name); // never log what the user said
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
  console.log(`BoloSathi running on http://localhost:${PORT} (${claude ? `Claude: ${MODEL}` : 'demo mode: no API key, rule-based understanding'})`);
});
