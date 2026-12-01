# BoloSathi · बोलो साथी
### Bolo, khata likh jaayega. A voice-first udhaar khata for India's kirana shops
- **Theme:** Livelihoods & small business · Scaler × Wispr Flow *Build for Bharat*, Round 2
- **What it is:** a shopkeeper *speaks* a credit or payment in Hindi, English or Hinglish, confirms with "haan", and it is recorded. The app speaks the new balance back.
- **Runs today:** `docker compose up --build` → http://localhost:8765. No API key needed.
- **Code:** github.com/dipu01-code/BoloSathi

---

## 1. The problem
- India's kirana shops run on **udhaar** (store credit): customers buy now and pay weekly or monthly.
- That credit lives in a **paper notebook** or a **form-based app** (pick customer → type amount → choose type → save).
- At a busy counter this is slow. Entries get skipped, pages get lost, amounts get **disputed**, and money is never collected.
- Many shopkeepers are far more comfortable **speaking Hindi than typing it**. Typing Devanagari on a cheap phone is hard, and English menus exclude them.
- **Result:** a daily, high-frequency task that is done badly because the input method (typing and forms) doesn't fit the user.

---

## 2. The solution: one voice flow, end to end
- **Speak:** "रमेश को 200 रुपये उधार दिए" or "Sunita ne 500 jama kiye" or "Gurpreet ko dhai sau ka aata likh do"
- **Understand:** BoloSathi extracts *customer*, *amount* (including number words like *dedh sau* = 150), *credit vs payment*, and *item*.
- **Confirm by voice:** it asks out loud, "रमेश के खाते में ₹200 उधार लिखूँ?", and listens for **"haan / nahi"**. Nothing is written without a yes.
- **Act and answer:** it saves the entry, updates the khata and speaks: "लिख दिया। रमेश का कुल बाकी अब ₹1,450 है।"
- **Also by voice:** "Iqbal ka kitna baaki hai?", "Sabka hisaab batao", new customers, and "galti ho gayi, aakhri hatao" (undo).
- **Built for low-end Android Chrome:** one big mic button, large text, a live transcript, tap fallbacks, and clear messages when the mic, network or browser fails.

---

## 3. Who it's for, and how many
- **Primary user:** the owner or helper of a kirana or small general store in tier-2/3 towns and villages who extends credit to regular customers.
- **Kirana stores in India: ~12.8 million** (12.79M in 2021; INFORMS/ORMS research series). Other estimates run 12–15M+ (Invest India ~13M; Redseer >15M).
- **Language fit:** Hindi is the mother tongue of **43.6%** of Indians (528M, Census 2011). Hindi + Hinglish alone cover nearly half the market.
- **Our first addressable segment (our estimate):** ~12.8M × ~43% ≈ **5.5 million Hindi-belt kirana shops**. Adding Marathi, Bengali and Tamil expands this to most of the 12.8M.
- **They're online, in their language:** India has **886M** active internet users. **870M (98%)** use Indic languages online, and **55%** of users are rural (IAMAI–Kantar *Internet in India 2024*).
- **Beyond kirana:** the same flow fits chai stalls, medical stores, dairies and sabzi vendors: any business with a *khata*.

---

## 4. How it works
- **Voice in:** the browser's Web Speech API (`hi-IN`, `en-IN`) gives a live transcript. It's free and needs no install.
- **Understanding (no key):** our own rule engine for Devanagari and Latin script. It handles Hindi, English and Hinglish keywords, Hindi/English **number words** (*dhai sau*, *do hazaar paanch sau*), *ne/ko* grammar for payment vs credit, honorifics (*ji*, *bhai*), and fuzzy customer matching. It has 13 automated tests.
- **Understanding (optional):** if a key is set, sentences the rules can't parse go to **Claude** with a strict JSON schema. The rules stay the first line.
- **Voice out:** browser `speechSynthesis` in Hindi or English.
- **Data:** an append-only ledger of entries on the device, seeded with a realistic shop. Balances are always computed from the entries, so they stay auditable.
- **Ship:** one `docker compose up --build`, a `/health` endpoint, and works with no `.env`.

---

## Privacy by design: the khata never leaves the phone
- **No server-side data:** customers, amounts and balances live only in the phone's browser. Our server has no database.
- **Private mode (one tap):** speech recognition runs **on the device only** (Chrome on-device Web Speech). Replies use on-device voices, and no AI calls are made. Nothing leaves the phone.
- **AI mode leaks nothing it doesn't need:** only sentences the rules missed are sent, with customer names replaced by codes (C1, C2). The customer list is never sent, and nothing the user says is logged.
- **Locked-down page:** a strict Content-Security-Policy means the app *cannot* talk to any third party: no trackers, ads, CDNs or cookies.
- **User control:** "Erase all my data" in one tap. The privacy panel explains in Hindi and English exactly what goes where.

---

## 5. What it depends on, and what if it gets costly or stops working
| Dependency | Used for | Cost today | If it gets costly or goes down |
|---|---|---|---|
| Browser Web Speech API (Chrome / Google speech) | Speech-to-text | **₹0** to us | Typing and tap-examples always work. Swap in **Bhashini** (Govt. of India Indic ASR), **AI4Bharat IndicConformer** (open-source, self-hostable) or Sarvam AI STT |
| Browser speechSynthesis | Spoken replies | **₹0** | Text replies are always on screen. Bhashini or AI4Bharat Indic TTS as an alternative |
| BoloSathi rule engine (our code) | Understanding | **₹0**, runs on the phone, works offline | We own it, so there is no vendor risk |
| Claude API (optional) | Hard or free-form sentences only | ~₹0.4 per AI-parsed sentence on Claude Opus 5.5 (our estimate: ~450 input + ~160 output tokens). At 5 hard sentences a day, about ₹60–70 per shop per month | Rules-first keeps AI calls rare. Use Claude Haiku 5.5 (~40× cheaper: ~₹2 per shop per month) or a self-hosted open model. With no key, the app falls back to rules automatically |
| Hosting | Static app + tiny API | A few hundred rupees a month covers thousands of shops | Static files can go on any CDN. The ledger stays on the device |

- **Our cost per shop in default mode: about ₹0.** Every paid component is optional and has a free fallback.
- The app **always shows which mode is active** ("Demo mode: no API key set"), so a failure is never silent.

---

## 6. Launch plan: first users, then growth
- **Weeks 0–4, our neighbourhood:** onboard **50 kirana shops** door-to-door with a 30-second live demo. The app is a link (no install). We sit with each shopkeeper for their first 10 entries.
- **Measure:** entries per shop per day, % of entries by voice, recognition misses (to grow the keyword tables), and 30-day retention.
- **Weeks 4–12, distribution through people who already visit kiranas:** FMCG distributor salesmen, wholesale mandis and local traders' associations. We pay a small referral per *active* shop.
- **Built-in growth loop:** WhatsApp payment reminders ("Ramesh ji, aapka ₹1,450 baaki hai, BoloSathi se"). Every reminder shows the product to another person, and many customers run shops too.
- **Content:** short Hindi videos (Reels, YouTube Shorts) showing "bolke khata likho" in a real shop.
- **Business model (later):** the core stays free. Paid backup/multi-device sync and bulk reminders. With consent, the khata history can help the shop get fair credit from lending partners.

---

## 7. Status and next steps
- **Working today:** the full voice flow in Hindi, English and Hinglish: credit, payment, balance query, dues list, new customers, undo, voice and tap confirmation, every error state, and demo mode without keys.
- **Next 30 days:** Marathi, Bengali and Tamil keyword tables and voices; installable PWA with offline cache; cloud backup; WhatsApp reminders.
- **Next 90 days:** on-device or self-hosted Indic ASR (AI4Bharat or Bhashini) for noisy shops and patchy internet; pilot with 50 → 500 shops.
- **Ask:** pilot shops, distributor partners, and mentors in Indic speech.

---

## Sources
- Kirana store count (12.64M in 2020, 12.79M in 2021): INFORMS *ORMS Today*, pubsonline.informs.org/do/10.1287/orms.2023.01.01/full/
- ~13M kirana and neighbourhood stores: Invest India, investindia.gov.in/team-india-blogs/modernization-kirana-stores-india
- >15M kirana stores (Redseer): siliconindia.com (15 Million Kirana Stores in India Embrace eB2B Transformation)
- Hindi 528M speakers, 43.63% (Census 2011): en.wikipedia.org/wiki/List_of_languages_by_number_of_native_speakers_in_India
- 886M internet users, 870M (98%) Indic-language users, 55% rural: IAMAI–Kantar *Internet in India 2024*, iamai.in/sites/default/files/research/Kantar_%20IAMAI%20report_2024_.pdf
- Claude pricing (Opus 5.5 $4/$20, Haiku 5.5 $0.10/$0.50 per million tokens): Anthropic API pricing. The per-shop costs above are our estimates from those rates.
