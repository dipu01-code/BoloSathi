# BoloSathi · बोलो साथी

**Bolo, khata likh jaayega.** A voice-first *udhaar khata* (credit ledger) for India's kirana shopkeepers.
Speak in Hindi, English or Hinglish (*"Ramesh ko 200 rupaye udhaar diye"*), confirm with *"haan"*, and it's written down.
BoloSathi says the new balance back to you.

Built for **Scaler × Wispr Flow "Build for Bharat"** (theme: *Livelihoods & small business*).

## Problem

India has over a crore kirana stores, and most of them run on credit. Customers buy now and pay at month-end.
Today that credit is tracked in a paper notebook or typed into a ledger app. Both are slow when there is a queue at the counter.
They are also hard if you're more comfortable speaking Hindi than typing it, and errors cause disputes.

## Users

Kirana and small-shop owners (and their helpers) in tier-2/3 towns and villages, using a low-end Android phone.
Today they write in a notebook or tap through a form: pick customer → type amount → choose credit/payment → save.

## The one core flow (by voice)

1. **Shopkeeper speaks:** "रमेश को 200 रुपये उधार दिए" / "Sunita ne 500 jama kiye" / "Iqbal ka kitna baaki hai?"
2. **BoloSathi understands** who, how much, credit or payment (and the item, if said), then **asks out loud:** "रमेश के खाते में ₹200 उधार लिखूँ?"
3. **Shopkeeper says "haan"**: the entry is saved, the ledger updates, and the app **speaks the new balance**.

It also handles questions ("who owes me money?"), new customers ("Pappu ko dedh sau ka doodh") and mistakes ("galti ho gayi, aakhri hatao").

## Quickstart (3 steps, no keys needed)

```bash
git clone https://github.com/dipu01-code/BoloSathi.git && cd BoloSathi
docker compose up --build
# open http://localhost:8765  (use Chrome for voice; allow the microphone)
```

The mic works on `localhost` or HTTPS (a browser rule). Health check: `http://localhost:8765/health`.
No Docker? Run `npm install && npm start` (Node 20+), then open the same URL.

## What works without keys vs. with keys

| | No key (default, demo mode) | With an AI key (`OPENROUTER_API_KEY` or `ANTHROPIC_API_KEY`) |
|---|---|---|
| Speech-to-text | Browser Web Speech API (`hi-IN`, `en-IN`) | same |
| Text-to-speech | Browser `speechSynthesis` (Hindi/English voices) | same |
| Understanding | On-device rule parser: Hindi (Devanagari), English, Hinglish, number words ("dhai sau" = 250) | Rules first; the AI (any OpenRouter model, default `anthropic/claude-haiku-5.5`, or Claude directly) handles phrases the rules can't parse |
| Ledger, confirmation, balances, undo | ✅ | ✅ |

A banner always shows the active mode, for example *"Demo mode: no API key set"*.
The whole core flow works with **no key and no `.env` file**.

**Errors handled:** mic permission denied, no speech heard, no microphone, unsupported browser (suggests Chrome), speech-network failure, server unreachable, missing key.
Every error shows a friendly message. You can always type a command or tap an example instead.

## Privacy: your khata never leaves your phone

| Data | Where it goes |
|---|---|
| Ledger (customers, amounts, items) | **Only** this browser's `localStorage`. The server has no database and stores nothing. |
| Your voice | **Private mode on (🔒 button):** on-device recognition only (Chrome `processLocally`), so audio never leaves the phone. If the browser can't do that, the mic stays off and you type. **Default:** private mode switches itself **on** wherever the browser already has on-device speech for the chosen language. Elsewhere it stays off so the mic still works, and then Chrome may send audio to Google to turn it into text. Tapping the toggle always overrides this. |
| Spoken replies | On-device voices are always preferred. In private mode *only* on-device voices are used; if there are none, replies are shown as text. |
| AI (only if a key is set) | Never in private mode. Otherwise only sentences the rules couldn't understand are sent, with known customers' names replaced by codes (`C1`, `C2`…). The customer list is never sent. |
| Server logs | Never contain what you said. |

**Also enforced:**
- **Content-Security-Policy** `default-src 'self'; connect-src 'self'`, so the page cannot load or send data to any other site: no trackers, CDNs or injected scripts.
- `Referrer-Policy: no-referrer` and `frame-ancestors 'none'`. The `Permissions-Policy` allows only the microphone.
- No analytics, no cookies, no external fonts.
- The container runs read-only, as a non-root user, with `no-new-privileges`.
- **"Erase all my data"** (in the 🔒 Your data panel) deletes everything on the device.

## `.env.example`

Everything is optional. Copy it to `.env` only if you want the Claude path:

- `OPENROUTER_API_KEY` + `OPENROUTER_MODEL`: AI understanding through OpenRouter (default model `anthropic/claude-haiku-5.5`).
- `ANTHROPIC_API_KEY` + `CLAUDE_MODEL`: AI understanding through Anthropic directly (default `claude-opus-5-5`). This is used instead of OpenRouter if both are set.
- Leave all keys unset for demo mode. AI output is validated on the server, and only name-masked text is ever sent.

`docker-compose.yml` uses `environment:` with empty defaults, so it starts fine when `.env` is missing.

## Tech stack

Node.js 22 (plain `http`, no framework) · vanilla HTML/CSS/JS (ES modules, no build step) · Web Speech API + speechSynthesis · optional Anthropic SDK (Claude) · `localStorage` for the ledger · Docker Compose.

## Architecture (5 lines)

1. `public/app.js`: mic → Web Speech API (live transcript) → `understand()` → confirmation card + spoken question → auto-listens for "haan/nahi".
2. `public/parser.js`: rule-based NLU shared by browser and tests. It handles Devanagari/Latin, Hindi/English number words, intents, customer matching and items.
3. If the rules return `unknown` and a key is set, `POST /api/understand` asks Claude for the same JSON shape (structured output).
4. The ledger is an append-only list of entries in `localStorage`, seeded with a realistic kirana khata. Balances are always computed from the entries.
5. `server.js` serves the app, `/health`, `/api/config` (which mode is on) and `/api/understand`. It needs no key.

## Demo script: say these into the mic

Pick **हिंदी** (top right) and say:

1. **"रमेश को 200 रुपये उधार दिए"** → app asks "रमेश के खाते में ₹200 उधार लिखूँ?" → say **"हाँ"** → "लिख दिया। रमेश का कुल बाकी अब ₹1,450 है।"
2. **"सुनीता ने 500 रुपये जमा किए"** → say **"हाँ"** → payment recorded.
3. **"इकबाल का कितना बाकी है?"** → "इकबाल का बाकी ₹2,100 है।"
4. **"पप्पू को डेढ़ सौ का दूध"** → new customer Pappu, ₹150, Doodh → **"हाँ"**.
5. **"गलती हो गई, आखिरी हटाओ"** → **"हाँ"** → last entry removed.
6. **"सबका हिसाब बताओ"** → total dues and the top 3 customers.

Switch to **English** and try: **"Gurpreet ko dhai sau ka aata likh do"**, **"Ramesh paid 300 rupees"**, **"Who owes me money?"**

No mic? Tap any example chip, or type into the box. It runs the same flow.

## Tests

```bash
npm test   # parser: Hindi/English/Hinglish intents, number words, yes/no
```

## Limits (honest)

- In Chrome, speech recognition uses Google's speech service, so it needs internet. Understanding and the ledger work offline.
- The ledger lives on the device (`localStorage`). Sync and backup are next steps.
- Hindi and English (including Hinglish) are supported today. Marathi, Bengali and Tamil are next. The parser is keyword-table driven.

## License

MIT

## Submission files

- [`DEMO_SCRIPT.md`](DEMO_SCRIPT.md): shot-by-shot script for the under-3-minute video
- [`PITCH_DECK.md`](PITCH_DECK.md) → [`docs/BoloSathi-Pitch-Deck.pdf`](docs/BoloSathi-Pitch-Deck.pdf) (rebuild with `node docs/build-deck.mjs`, then print `docs/deck.html` to PDF in Chrome)
