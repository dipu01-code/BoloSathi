// BoloSathi app: voice in -> understand -> confirm -> write to khata -> spoken + visual reply.
import { parse, parseYesNo, resolveCustomer, maskNames } from './parser.js';
import { SEED_CUSTOMERS, seedEntries } from './seed.js';

const $ = (id) => document.getElementById(id);
const STORE_KEY = 'bolosathi.v1';
const LOCALE = { hi: 'hi-IN', en: 'en-IN' };

const STR = {
  hi: {
    prompt: 'माइक दबाइए और बोलिए', listening: 'सुन रहा हूँ… बोलिए', confirmListening: 'हाँ या नहीं बोलिए…',
    yes: '✅ हाँ', no: '❌ नहीं', confirmHint: 'बोलकर या बटन दबाकर बताइए', tryLabel: 'ऐसे बोलकर देखिए (या टैप करें)',
    typePh: 'या यहाँ लिखिए…', ledger: 'उधार खाता', recent: 'हाल की एंट्री', reset: 'डेमो डेटा रीसेट करें',
    total: 'कुल बाकी {v}', advance: '₹0, और {v} एडवांस जमा', credit: 'उधार', payment: 'जमा', newTag: ' (नया ग्राहक)', clear: 'कोई बाकी नहीं', last: 'आखिरी:',
    askCredit: '{name}{tag} के खाते में {amt} उधार लिखूँ?', askPayment: '{name}{tag} से {amt} जमा लिखूँ?',
    savedCredit: 'लिख दिया। {name} का कुल बाकी अब {bal} है।', savedPayment: 'जमा हो गया। {name} का बाकी अब {bal} है।',
    cancelled: 'ठीक है, कुछ नहीं लिखा।', balance: '{name} का बाकी {bal} है।', balanceZero: '{name} का कोई बाकी नहीं है।',
    dues: 'कुल बाकी {total}, {count} ग्राहकों पर। सबसे ज़्यादा: {top}।', noDues: 'किसी का कोई बाकी नहीं है।',
    askUndo: 'आखिरी एंट्री हटाऊँ? {desc}', undone: 'आखिरी एंट्री हटा दी।', nothingUndo: 'हटाने के लिए कोई एंट्री नहीं है।',
    needAmount: '{name} के लिए रकम भी बोलिए, जैसे "{name} को 200 रुपये उधार दिए"।',
    notUnderstood: 'समझ नहीं आया। ऐसे बोलिए: "रमेश को 200 रुपये उधार दिए"।', didntCatch: 'हाँ या नहीं समझ नहीं आया। बटन दबा दीजिए।',
    micDenied: 'माइक की अनुमति नहीं मिली। ब्राउज़र में माइक Allow करें, या नीचे लिखकर चलाइए।',
    noSpeech: 'कुछ सुनाई नहीं दिया। माइक दबाकर फिर से बोलिए।', noMic: 'माइक नहीं मिला। माइक जोड़ें, या नीचे लिखिए।',
    network: 'आवाज़ पहचानने के लिए इंटरनेट चाहिए। नेटवर्क जाँचें, या नीचे लिखिए।',
    unsupported: 'इस ब्राउज़र में आवाज़ पहचान नहीं है। Android/Desktop पर Chrome खोलिए, या नीचे लिखिए / उदाहरण टैप कीजिए।',
    insecure: 'माइक के लिए HTTPS या localhost चाहिए। तब तक नीचे लिखकर चलाइए।',
    bannerDemo: 'डेमो मोड: API key सेट नहीं है। आवाज़ ब्राउज़र से, समझ ऑन-डिवाइस नियमों से। सब कुछ चलता है।',
    bannerAi: 'AI मोड: {provider} ({model}) से समझ, नियम बैकअप में।', bannerOffline: 'सर्वर से संपर्क नहीं: ऑन-डिवाइस मोड में चल रहा है।',
    via: { rules: 'समझ: नियम', ai: 'समझ: AI' },
    privOn: '🔒 निजी: चालू', privOff: '🔓 निजी: बंद',
    bannerPrivate: '🔒 निजी मोड: आवाज़, समझ और खाता सिर्फ़ इसी फ़ोन पर। कुछ भी बाहर नहीं जाता।',
    privNoVoice: 'निजी मोड में आवाज़ सिर्फ़ फ़ोन पर पहचानी जाती है, और यह ब्राउज़र इस भाषा के लिए ऐसा नहीं कर सकता। नीचे लिखिए, या निजी मोड बंद कीजिए।',
    privDownloading: 'फ़ोन पर आवाज़ पहचान डाउनलोड हो रही है… थोड़ी देर में फिर माइक दबाइए।',
    privacyTitle: '🔒 आपकी जानकारी', erase: 'मेरा सारा डेटा मिटाएँ', erased: 'सारा डेटा मिटा दिया। खाता अब खाली है।',
    privacy: ['आपका खाता (ग्राहक, रकम) सिर्फ़ इसी फ़ोन के ब्राउज़र में रहता है। हमारे सर्वर पर कुछ सेव नहीं होता।',
      'कोई विज्ञापन, ट्रैकिंग या बाहरी स्क्रिप्ट नहीं। पेज सिर्फ़ अपने सर्वर से बात कर सकता है।',
      'निजी मोड बंद होने पर: Chrome आपकी आवाज़ को टेक्स्ट बनाने के लिए Google को भेज सकता है। निजी मोड में सिर्फ़ फ़ोन पर पहचान होती है।',
      'AI मोड में सिर्फ़ न समझा गया वाक्य भेजा जाता है, और जाने-पहचाने ग्राहकों के नाम C1, C2 जैसे कोड से छिपा दिए जाते हैं।'],
    examples: ['रमेश को 200 रुपये उधार दिए', 'सुनीता ने 500 रुपये जमा किए', 'इकबाल का कितना बाकी है?', 'सबका हिसाब बताओ', 'पप्पू को डेढ़ सौ का दूध', 'गलती हो गई, आखिरी हटाओ'],
  },
  en: {
    prompt: 'Tap the mic and speak', listening: 'Listening… speak now', confirmListening: 'Say yes or no…',
    yes: '✅ Yes', no: '❌ No', confirmHint: 'Answer by voice or tap a button', tryLabel: 'Try saying (or tap)',
    typePh: 'Or type here…', ledger: 'Udhaar Khata', recent: 'Recent entries', reset: 'Reset demo data',
    total: 'Total due {v}', advance: '₹0 ({v} paid in advance)', credit: 'credit', payment: 'paid', newTag: ' (new customer)', clear: 'No dues', last: 'Last:',
    askCredit: 'Add {amt} credit to {name}{tag}?', askPayment: 'Record {amt} payment from {name}{tag}?',
    savedCredit: 'Done. {name} now owes {bal}.', savedPayment: 'Payment saved. {name} now owes {bal}.',
    cancelled: 'Okay, nothing was saved.', balance: '{name} owes {bal}.', balanceZero: '{name} has no dues.',
    dues: 'Total due is {total} across {count} customers. Highest: {top}.', noDues: 'Nobody owes you anything.',
    askUndo: 'Delete the last entry? {desc}', undone: 'Last entry deleted.', nothingUndo: 'There is no entry to delete.',
    needAmount: 'Please say an amount for {name}, like "{name} ko 200 rupaye udhaar".',
    notUnderstood: 'Sorry, I did not get that. Try: "Ramesh ko 200 rupaye udhaar diye".', didntCatch: 'Did not catch yes or no. Please tap a button.',
    micDenied: 'Microphone permission was denied. Allow the mic in your browser, or type below.',
    noSpeech: 'I did not hear anything. Tap the mic and try again.', noMic: 'No microphone found. Connect one, or type below.',
    network: 'Speech recognition needs internet. Check your network, or type below.',
    unsupported: 'This browser has no speech recognition. Please open in Chrome (Android or desktop), or type / tap an example below.',
    insecure: 'The mic needs HTTPS or localhost. You can type below meanwhile.',
    bannerDemo: 'Demo mode: no API key set. Voice via the browser, understanding via on-device rules. Everything works.',
    bannerAi: 'AI mode: understanding by {provider} ({model}), rules as backup.', bannerOffline: 'Server unreachable: running in on-device mode.',
    via: { rules: 'understood by rules', ai: 'understood by AI' },
    privOn: '🔒 Private: on', privOff: '🔓 Private: off',
    bannerPrivate: '🔒 Private mode: voice, understanding and your khata stay on this phone. Nothing leaves it.',
    privNoVoice: 'Private mode only uses on-device speech recognition, and this browser cannot do that for this language. Type below, or turn private mode off.',
    privDownloading: 'Downloading on-device speech recognition… tap the mic again in a moment.',
    privacyTitle: '🔒 Your data', erase: 'Erase all my data', erased: 'All data erased. Your khata is now empty.',
    privacy: ['Your khata (customers, amounts) lives only in this phone\'s browser. Our server stores nothing.',
      'No ads, no tracking, no third-party scripts. The page is only allowed to talk to its own server.',
      'With private mode off, Chrome may send your voice to Google to turn it into text. In private mode, recognition happens on the device only.',
      'In AI mode, only sentences the app could not understand are sent, and known customers\' names are replaced by codes like C1, C2.'],
    examples: ['Ramesh ko 200 rupaye udhaar diye', 'Sunita paid 500 rupees', 'How much does Iqbal owe?', 'Who owes me money?', 'Gurpreet ko dhai sau ka aata likh do', 'Undo the last entry'],
  },
};

const pref = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
let lang = pref('bolosathi.lang') || 'hi';
// Starts off; autoPrivate() turns it on when on-device speech is ready and the user hasn't chosen.
let privateMode = pref('bolosathi.private') === '1';
let llm = { enabled: false, provider: null, model: null, offline: false };
let db = loadDb();
let pending = null; // { kind: 'entry', type, customer, amount, item } | { kind: 'undo', entry }
let rec = null;
let lastFlash = null;

const t = (key, vars = {}) => STR[lang][key].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const rupees = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const displayName = (c) => (lang === 'hi' && c.hi ? c.hi : c.name);
const dueText = (bal) => (bal < 0 ? t('advance', { v: rupees(-bal) }) : rupees(bal));

// ---------- ledger ----------
function loadDb() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE_KEY));
    if (Array.isArray(d?.customers) && Array.isArray(d?.entries)) return d;
  } catch { /* corrupted storage: reseed below */ }
  return { customers: SEED_CUSTOMERS.map((c) => ({ ...c })), entries: seedEntries() };
}
function saveDb() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); } catch { /* private mode: keep in memory */ }
}
const balanceOf = (id) => db.entries.filter((e) => e.customerId === id).reduce((s, e) => s + (e.type === 'credit' ? e.amount : -e.amount), 0);
const customerById = (id) => db.customers.find((c) => c.id === id);

function addEntry({ type, customer, amount, item }) {
  let c = customer.isNew ? null : customerById(customer.id);
  if (!c) {
    const devanagari = /[ऀ-ॿ]/.test(customer.name);
    c = { id: 'c' + Date.now(), name: customer.name, hi: devanagari ? customer.name : undefined, aliases: [customer.name.toLowerCase()] };
    db.customers.push(c);
  }
  db.entries.push({ id: 'e' + Date.now(), customerId: c.id, type, amount, item: item || null, ts: Date.now() });
  saveDb();
  lastFlash = c.id;
  return c;
}

function describeEntry(e) {
  const c = customerById(e.customerId);
  return `${c ? displayName(c) : '?'}: ${rupees(e.amount)} ${t(e.type)}${e.item ? ' (' + e.item + ')' : ''}`;
}

// ---------- speech out ----------
function speak(text, then) {
  const synth = window.speechSynthesis;
  if (!synth) { then?.(); return; }
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LOCALE[lang];
  // Prefer voices that run on the device; network voices send the reply text to the voice provider.
  const voices = synth.getVoices().filter((v) => !privateMode || v.localService).sort((a, b) => b.localService - a.localService);
  const voice = voices.find((v) => v.lang.replace('_', '-').toLowerCase() === LOCALE[lang].toLowerCase())
    || voices.find((v) => v.lang.toLowerCase().startsWith(lang));
  if (voice) u.voice = voice;
  else if (privateMode) { then?.(); return; } // no on-device voice: show text only
  u.rate = 0.95;
  let done = false;
  const finish = () => { if (done) return; done = true; $('mic').classList.remove('speaking'); then?.(); };
  u.onend = finish;
  u.onerror = finish;
  setTimeout(finish, 1500 + text.length * 90); // some Android builds never fire onend
  $('mic').classList.add('speaking');
  synth.speak(u);
}

function reply(text, kind = '', then) {
  const el = $('reply');
  el.textContent = text;
  el.className = 'reply ' + kind;
  speak(text, then);
}

// ---------- speech in ----------
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// Private mode: use Chrome's on-device recognition (audio never leaves the phone) or don't listen at all.
async function onDeviceStatus() {
  if (typeof Recognition?.available !== 'function' || !('processLocally' in Recognition.prototype)) return 'unavailable';
  try { return await Recognition.available({ langs: [LOCALE[lang]], processLocally: true }); } catch { return 'unavailable'; }
}

async function onDeviceSpeechReady() {
  const status = await onDeviceStatus();
  if (status === 'available') return true;
  if (status === 'downloadable' || status === 'downloading') {
    reply(t('privDownloading'));
    try { await Recognition.install({ langs: [LOCALE[lang]], processLocally: true }); } catch { /* stays unavailable */ }
  }
  return false;
}

// Smart default: until the user picks, be private wherever on-device speech already works for this
// language, and keep normal (cloud) voice elsewhere so the mic never stops working.
async function autoPrivate() {
  if (pref('bolosathi.private') !== null) return;
  const ready = (await onDeviceStatus()) === 'available';
  if (ready !== privateMode) { privateMode = ready; render(); }
}

async function listen(mode = 'command') {
  if (!Recognition) return reply(t('unsupported'), 'error');
  if (!window.isSecureContext) return reply(t('insecure'), 'error');
  // Auto-listen after a question just stays quiet (the Yes/No buttons remain); a mic tap explains why.
  if (privateMode && !(await onDeviceSpeechReady())) return mode === 'command' && reply(t('privNoVoice'), 'error');
  window.speechSynthesis?.cancel();
  stopListening();
  rec = new Recognition();
  if (privateMode) rec.processLocally = true;
  rec.lang = LOCALE[lang];
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  let finalText = '';
  let failed = false;
  $('mic').classList.add('listening');
  $('prompt').textContent = mode === 'confirm' ? t('confirmListening') : t('listening');
  if (mode === 'command') setTranscript('', true);

  rec.onresult = (ev) => {
    let interim = '';
    for (const r of ev.results) (r.isFinal ? (finalText = r[0].transcript) : (interim += r[0].transcript));
    setTranscript(finalText || interim, !finalText);
  };
  rec.onerror = (ev) => {
    failed = true;
    const map = { 'not-allowed': 'micDenied', 'service-not-allowed': 'micDenied', 'no-speech': 'noSpeech', 'audio-capture': 'noMic', network: 'network' };
    if (ev.error !== 'aborted') reply(t(map[ev.error] || 'noSpeech'), 'error');
  };
  rec.onend = () => {
    $('mic').classList.remove('listening');
    $('prompt').textContent = t('prompt');
    rec = null;
    if (finalText.trim()) handle(finalText.trim());
    else if (!failed && mode === 'command') reply(t('noSpeech'), 'error');
  };
  try { rec.start(); } catch { reply(t('noSpeech'), 'error'); }
}

function stopListening() {
  if (rec) { rec.onend = null; rec.onerror = null; rec.abort(); rec = null; }
  $('mic').classList.remove('listening');
}

function setTranscript(text, interim = false) {
  const el = $('transcript');
  el.textContent = text ? `“${text}”` : '';
  el.classList.toggle('interim', interim);
}

// ---------- understanding ----------
async function understand(text) {
  const local = parse(text, db.customers);
  // AI only for sentences the rules didn't understand or could only guess; never in private mode.
  if ((local.intent !== 'unknown' && local.confident !== false) || !llm.enabled || privateMode) return { ...local, via: 'rules' };
  try {
    const masked = maskNames(text, db.customers); // the ledger and real names stay on the phone
    const res = await fetch('/api/understand', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: masked.text }),
    });
    if (!res.ok) return { ...local, via: 'rules' };
    const ai = await res.json();
    if (ai.intent === 'unknown' && local.intent !== 'unknown') return { ...local, via: 'rules' };
    const known = masked.map[String(ai.customer).toUpperCase()] || resolveCustomer(ai.customer, db.customers);
    const customer = known ? { ...known, isNew: false } : ai.customer ? { name: ai.customer, isNew: true } : null;
    return { intent: ai.intent, customer, amount: ai.amount ? Math.round(ai.amount) : null, item: ai.item, via: 'ai' };
  } catch {
    return { ...local, via: 'rules' }; // network failure: rules result stands
  }
}

async function handle(text) {
  setTranscript(text);
  if (pending) return handleConfirm(text);
  $('understood').textContent = lang === 'hi' ? 'समझ रहा हूँ…' : 'Thinking…'; // AI can take a few seconds
  const r = await understand(text);
  $('understood').textContent = `${STR[lang].via[r.via]} · ${r.intent}${r.customer ? ' · ' + r.customer.name : ''}${r.amount ? ' · ' + rupees(r.amount) : ''}${r.item ? ' · ' + r.item : ''}`;

  if (r.intent === 'add_credit' || r.intent === 'add_payment') {
    if (!r.customer) return reply(t('notUnderstood'), 'error');
    if (!r.amount || r.amount <= 0 || r.amount > 1_000_000) return reply(t('needAmount', { name: displayName(r.customer) }), 'error');
    return ask({ kind: 'entry', type: r.intent === 'add_credit' ? 'credit' : 'payment', customer: r.customer, amount: r.amount, item: r.item });
  }
  if (r.intent === 'query_balance' && r.customer && !r.customer.isNew) {
    const bal = balanceOf(r.customer.id);
    lastFlash = r.customer.id; render();
    return reply(bal > 0 ? t('balance', { name: displayName(r.customer), bal: rupees(bal) }) : t('balanceZero', { name: displayName(r.customer) }));
  }
  if (r.intent === 'list_dues' || r.intent === 'query_balance') {
    const due = db.customers.map((c) => ({ c, bal: balanceOf(c.id) })).filter((x) => x.bal > 0).sort((a, b) => b.bal - a.bal);
    if (!due.length) return reply(t('noDues'), 'ok');
    const total = due.reduce((s, x) => s + x.bal, 0);
    const top = due.slice(0, 3).map((x) => `${displayName(x.c)} ${rupees(x.bal)}`).join(', ');
    return reply(t('dues', { total: rupees(total), count: due.length, top }));
  }
  if (r.intent === 'undo') {
    const entry = db.entries.at(-1);
    if (!entry) return reply(t('nothingUndo'), 'error');
    return ask({ kind: 'undo', entry });
  }
  if (r.customer && !r.customer.isNew) return reply(t('needAmount', { name: displayName(r.customer) }), 'error');
  return reply(t('notUnderstood'), 'error');
}

function ask(p) {
  pending = p;
  const question = p.kind === 'undo'
    ? t('askUndo', { desc: describeEntry(p.entry) })
    : t(p.type === 'credit' ? 'askCredit' : 'askPayment', { name: displayName(p.customer), amt: rupees(p.amount), tag: p.customer.isNew ? t('newTag') : '' })
      + (p.item ? ` (${p.item})` : '');
  $('confirmText').textContent = question;
  $('confirm').hidden = false;
  $('reply').textContent = '';
  // Voice-first: ask out loud, then listen for "haan / nahi" automatically.
  speak(question, () => { if (pending === p && Recognition && window.isSecureContext) listen('confirm'); });
}

function handleConfirm(text) {
  const answer = parseYesNo(text);
  if (answer === 'yes') return confirmPending(true);
  if (answer === 'no') return confirmPending(false);
  // A new command instead of yes/no (typed, tapped or spoken): drop the question and run it.
  if (parse(text, db.customers).intent !== 'unknown') {
    pending = null; stopListening(); $('confirm').hidden = true;
    return handle(text);
  }
  reply(t('didntCatch'), 'error');
}

function confirmPending(ok) {
  const p = pending;
  pending = null;
  stopListening();
  $('confirm').hidden = true;
  if (!p) return;
  if (!ok) return reply(t('cancelled'));
  if (p.kind === 'undo') {
    db.entries = db.entries.filter((e) => e.id !== p.entry.id);
    saveDb(); render();
    return reply(t('undone'), 'ok');
  }
  const c = addEntry(p);
  render();
  reply(t(p.type === 'credit' ? 'savedCredit' : 'savedPayment', { name: displayName(c), bal: dueText(balanceOf(c.id)) }), 'ok');
}

// ---------- render ----------
function render() {
  document.documentElement.lang = lang;
  document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  $('prompt').textContent = t('prompt');
  $('yes').textContent = t('yes');
  $('no').textContent = t('no');
  $('confirmHint').textContent = t('confirmHint');
  $('tryLabel').textContent = t('tryLabel');
  $('typeInput').placeholder = t('typePh');
  $('ledgerTitle').textContent = t('ledger');
  $('recentTitle').textContent = t('recent');
  $('reset').textContent = t('reset');
  $('private').textContent = privateMode ? t('privOn') : t('privOff');
  $('private').setAttribute('aria-pressed', String(privateMode));
  $('privacyTitle').textContent = t('privacyTitle');
  $('privacyList').replaceChildren(...STR[lang].privacy.map((line) => Object.assign(document.createElement('li'), { textContent: line })));
  $('erase').textContent = t('erase');
  renderBanner();

  $('examples').replaceChildren(...STR[lang].examples.map((ex) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = ex;
    b.onclick = () => handle(ex);
    return b;
  }));

  const rows = db.customers.map((c) => ({ c, bal: balanceOf(c.id), last: db.entries.filter((e) => e.customerId === c.id).at(-1) }))
    .sort((a, b) => b.bal - a.bal);
  $('total').textContent = t('total', { v: rupees(rows.reduce((s, r) => s + Math.max(r.bal, 0), 0)) });
  $('customers').replaceChildren(...rows.map(({ c, bal, last }) => {
    const li = document.createElement('li');
    if (c.id === lastFlash) li.className = 'flash';
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<span><span class="name"></span><span class="sub"></span></span><span class="bal"></span>';
    b.querySelector('.name').textContent = displayName(c);
    b.querySelector('.sub').textContent = last ? `${t('last')} ${rupees(last.amount)} ${t(last.type)}${last.item ? ' · ' + last.item : ''} · ${new Date(last.ts).toLocaleDateString('en-IN')}` : '';
    const balEl = b.querySelector('.bal');
    balEl.textContent = bal > 0 ? rupees(bal) : t('clear');
    balEl.classList.toggle('zero', bal <= 0);
    b.onclick = () => handle(lang === 'hi' ? `${displayName(c)} का कितना बाकी है` : `How much does ${c.name} owe`);
    li.append(b);
    return li;
  }));
  lastFlash = null;

  $('recent').replaceChildren(...db.entries.slice(-5).reverse().map((e) => {
    const li = document.createElement('li');
    const left = document.createElement('span');
    left.textContent = describeEntry(e);
    left.className = e.type;
    const right = document.createElement('span');
    right.textContent = new Date(e.ts).toLocaleDateString('en-IN');
    li.append(left, right);
    return li;
  }));
}

function renderBanner() {
  const el = $('banner');
  el.className = 'banner' + (privateMode ? ' private' : llm.enabled ? ' ai' : llm.offline ? ' offline' : '');
  el.textContent = privateMode ? t('bannerPrivate') : llm.enabled ? t('bannerAi', { provider: llm.provider, model: llm.model }) : llm.offline ? t('bannerOffline') : t('bannerDemo');
}

// ---------- wire up ----------
$('mic').onclick = () => {
  if (rec) return stopListening();
  listen(pending ? 'confirm' : 'command');
};
$('yes').onclick = () => confirmPending(true);
$('no').onclick = () => confirmPending(false);
$('typeForm').onsubmit = (e) => {
  e.preventDefault();
  const v = $('typeInput').value.trim();
  if (v) { $('typeInput').value = ''; handle(v); }
};
document.querySelectorAll('.lang button').forEach((b) => {
  b.onclick = () => { lang = b.dataset.lang; try { localStorage.setItem('bolosathi.lang', lang); } catch { /* ignore */ } render(); autoPrivate(); };
});
$('private').onclick = () => {
  privateMode = !privateMode;
  try { localStorage.setItem('bolosathi.private', privateMode ? '1' : '0'); } catch { /* ignore */ }
  stopListening(); window.speechSynthesis?.cancel();
  render();
};
$('erase').onclick = () => {
  try { Object.keys(localStorage).filter((k) => k.startsWith('bolosathi.')).forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
  try { if (privateMode) localStorage.setItem('bolosathi.private', '1'); } catch { /* ignore */ } // keep the privacy choice
  db = { customers: [], entries: [] };
  saveDb(); // stays empty on reload instead of re-seeding the demo shop
  pending = null; $('confirm').hidden = true; setTranscript(''); $('understood').textContent = '';
  render();
  reply(t('erased'), 'ok');
};
$('reset').onclick = () => {
  try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
  db = loadDb(); pending = null; $('confirm').hidden = true; render();
};

render();
autoPrivate();
if (!Recognition) reply(t('unsupported'), 'error');
fetch('/api/config')
  .then((r) => r.json())
  .then((cfg) => { llm = { enabled: Boolean(cfg.llm), provider: cfg.provider, model: cfg.model, offline: false }; renderBanner(); })
  .catch(() => { llm = { enabled: false, provider: null, model: null, offline: true }; renderBanner(); });
