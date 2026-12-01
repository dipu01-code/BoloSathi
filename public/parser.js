// BoloSathi rule-based understanding: Hindi (Devanagari), English and Hinglish shop-ledger commands.
// Runs in the browser (no key needed) and in Node for tests.

const DEV_DIGITS = '०१२३४५६७८९';

const NUM_UNITS = {
  ek: 1, one: 1, 'एक': 1, do: 2, two: 2, 'दो': 2, teen: 3, three: 3, 'तीन': 3,
  char: 4, chaar: 4, four: 4, 'चार': 4, panch: 5, paanch: 5, five: 5, 'पांच': 5, 'पाँच': 5,
  chhe: 6, chhah: 6, six: 6, 'छह': 6, 'छः': 6, saat: 7, seven: 7, 'सात': 7,
  aath: 8, eight: 8, 'आठ': 8, nau: 9, nine: 9, 'नौ': 9, das: 10, ten: 10, 'दस': 10,
  gyarah: 11, eleven: 11, 'ग्यारह': 11, barah: 12, twelve: 12, 'बारह': 12,
  pandrah: 15, fifteen: 15, 'पंद्रह': 15, bees: 20, twenty: 20, 'बीस': 20,
  pachchis: 25, 'पच्चीस': 25, tees: 30, thirty: 30, 'तीस': 30, chalis: 40, forty: 40, 'चालीस': 40,
  pachas: 50, fifty: 50, 'पचास': 50, sixty: 60, 'साठ': 60, sattar: 70, seventy: 70, 'सत्तर': 70,
  assi: 80, eighty: 80, 'अस्सी': 80, nabbe: 90, ninety: 90, 'नब्बे': 90,
  dedh: 1.5, 'डेढ़': 1.5, 'डेढ': 1.5, dhai: 2.5, 'ढाई': 2.5,
};
const NUM_MULT = {
  sau: 100, hundred: 100, 'सौ': 100, hazaar: 1000, hazar: 1000, thousand: 1000, 'हज़ार': 1000, 'हजार': 1000,
  lakh: 100000, 'लाख': 100000,
};
const AMBIGUOUS = new Set(['do', 'ek', 'दो', 'एक']);
const HALF = new Set(['saade', 'sadhe', 'साढ़े', 'साढे']);
const RUPEE = new Set(['₹', 'rs', 'inr', 'rupaye', 'rupay', 'rupaiya', 'rupee', 'rupees', 'rupe', 'रुपये', 'रुपए', 'रुपया', 'रूपये', 'रु']);

const KW = {
  query: ['kitna', 'kitne', 'kitni', 'baaki', 'baki', 'bakaya', 'hisaab', 'hisab', 'balance', 'owe', 'owes', 'due', 'dues', 'pending',
    'कितना', 'कितने', 'कितनी', 'बाकी', 'बाक़ी', 'बकाया', 'हिसाब'],
  all: ['sab', 'sabka', 'sabhi', 'sabke', 'total', 'all', 'everyone', 'everybody', 'list', 'kaun', 'kis', 'who', 'सब', 'सबका', 'सभी', 'सबके', 'कुल', 'कौन', 'किस', 'लिस्ट'],
  payment: ['jama', 'chukaya', 'chukaye', 'chukai', 'lautaya', 'lautaye', 'wapas', 'vapas', 'paid', 'pays', 'payment', 'received', 'receive',
    'deposit', 'mile', 'mila', 'जमा', 'चुकाया', 'चुकाए', 'चुकाये', 'लौटाए', 'लौटाया', 'वापस', 'मिले', 'मिला', 'पेमेंट'],
  credit: ['udhaar', 'udhar', 'udhari', 'credit', 'liya', 'liye', 'took', 'take', 'likh', 'likho', 'likhdo', 'add', 'khate', 'khata',
    'उधार', 'उधारी', 'लिया', 'लिए', 'लिये', 'ले', 'लिख', 'लिखो', 'खाते', 'खाता'],
  gave: ['diye', 'diya', 'di', 'gave', 'give', 'दिए', 'दिया', 'दी', 'दिये', 'de', 'दे'],
  undo: ['undo', 'galti', 'galat', 'mitao', 'mita', 'hatao', 'delete', 'remove', 'गलती', 'ग़लती', 'मिटाओ', 'मिटा', 'हटाओ', 'हटा'],
};
const TO = new Set(['ko', 'को', 'to']);
const FROM = new Set(['ne', 'ने', 'from']);
const POSTPOSITIONS = new Set(['ko', 'ne', 'ka', 'ki', 'ke', 'se', 'को', 'ने', 'का', 'की', 'के', 'से']);
const HONORIFIC = new Set(['ji', 'jee', 'bhai', 'bhaiya', 'didi', 'aunty', 'uncle', 'sahab', 'saheb', 'जी', 'भाई', 'भैया', 'दीदी', 'आंटी', 'अंकल', 'साहब']);
const STOP = new Set(['main', 'maine', 'mai', 'humne', 'hum', 'mera', 'meri', 'aaj', 'abhi', 'aur', 'ka', 'saman', 'samaan', 'paisa', 'paise',
  'the', 'a', 'an', 'of', 'for', 'on', 'in', 'is', 'has', 'have', 'how', 'much', 'does', 'mr', 'mrs', 'i', 'please', 'hai', 'he', 'ho', 'gaya', 'gayi', 'gaye',
  'diye', 'kar', 'karo', 'do', 'mein', 'me', 'wala', 'wali', 'kilo', 'kg', 'packet', 'liter', 'litre', 'मैंने', 'मैं', 'हमने', 'आज', 'अभी', 'और', 'सामान', 'पैसे',
  'है', 'हैं', 'गया', 'गई', 'गए', 'कर', 'करो', 'में', 'वाला', 'किलो', 'पैकेट', 'लीटर', 'account', 'ledger', 'customer']);

const ITEMS = [
  ['Aata', ['aata', 'atta', 'flour', 'आटा']], ['Chawal', ['chawal', 'rice', 'चावल']], ['Daal', ['daal', 'dal', 'दाल']],
  ['Doodh', ['doodh', 'dudh', 'milk', 'दूध']], ['Cheeni', ['cheeni', 'chini', 'sugar', 'चीनी']], ['Tel', ['tel', 'oil', 'तेल']],
  ['Sabun', ['sabun', 'soap', 'साबुन']], ['Chai patti', ['chai', 'tea', 'चाय']], ['Namak', ['namak', 'salt', 'नमक']],
  ['Biscuit', ['biscuit', 'biscuits', 'बिस्कुट']], ['Ande', ['anda', 'ande', 'eggs', 'egg', 'अंडे', 'अंडा']],
  ['Sabzi', ['sabzi', 'sabji', 'vegetables', 'सब्ज़ी', 'सब्जी']], ['Masala', ['masala', 'मसाला']],
];
const ITEM_WORDS = new Set(ITEMS.flatMap(([, w]) => w));
const ALL_KW = new Set(Object.values(KW).flat());

export function normalize(text) {
  return String(text || '')
    .replace(/[०-९]/g, (d) => DEV_DIGITS.indexOf(d))
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/₹/g, ' ₹ ')
    .replace(/(\d)([a-zA-Zऀ-ॿ])/g, '$1 $2')
    .toLowerCase()
    .replace(/'s\b/g, ' ')
    .replace(/[^\p{L}\p{M}\d.₹\s]/gu, ' ')
    .replace(/\.(?!\d)/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

// Turns number words ("dhai sau", "do hazaar paanch sau", "two hundred") into numeric tokens.
export function foldNumbers(tokens) {
  const out = [];
  let total = 0, current = 0, active = false, half = false;
  const flush = () => {
    if (active) out.push({ num: total + current });
    total = 0; current = 0; active = false; half = false;
  };
  tokens.forEach((t, i) => {
    const next = tokens[i + 1];
    // "do"/"ek" are also everyday words ("bata do"); count them only before sau/hazaar/rupaye
    const ambiguous = AMBIGUOUS.has(t) && !(next in NUM_MULT) && !RUPEE.has(next);
    const digit = /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
    if (HALF.has(t)) { flush(); half = true; return; }
    if (digit !== null || (t in NUM_UNITS && !ambiguous)) {
      const value = digit ?? NUM_UNITS[t];
      if (active && current % 100 !== 0 && value >= 10) flush(); // "10 kilo 450" vs "twenty five"
      current += value + (half ? 0.5 : 0);
      half = false; active = true;
    } else if (t in NUM_MULT && active) {
      current = (current || 1) * NUM_MULT[t];
      if (NUM_MULT[t] >= 1000) { total += current; current = 0; }
    } else if (!(t === 'and' && active)) {
      flush();
      out.push(t);
    }
  });
  flush();
  return out;
}

function pickAmount(folded) {
  const nums = folded.map((t, i) => (typeof t === 'object' ? { n: t.num, i } : null)).filter(Boolean);
  if (!nums.length) return null;
  const nearRupee = nums.find(({ i }) => RUPEE.has(folded[i + 1]) || RUPEE.has(folded[i - 1]));
  const n = nearRupee ? nearRupee.n : Math.max(...nums.map((x) => x.n));
  return Math.round(n);
}

function aliasesOf(c) {
  return [c.name, c.name.split(' ')[0], c.hi, ...(c.aliases || [])].filter(Boolean).map((a) => a.toLowerCase());
}

// Finds a known customer by any alias, in either script.
export function resolveCustomer(name, customers) {
  if (!name) return null;
  const n = name.toLowerCase().trim();
  return customers.find((c) => aliasesOf(c).includes(n)) || customers.find((c) => aliasesOf(c).some((a) => a.includes(n) || n.includes(a))) || null;
}

const has = (tokens, list) => tokens.some((t) => list.includes(t));
const isWord = (t) => typeof t === 'string' && /^[\p{L}\p{M}]+$/u.test(t) && !STOP.has(t) && !ALL_KW.has(t)
  && !POSTPOSITIONS.has(t) && !RUPEE.has(t) && !ITEM_WORDS.has(t) && !HONORIFIC.has(t) && !TO.has(t) && !FROM.has(t) && t.length > 1;

function findCustomer(tokens, customers) {
  for (const c of customers) {
    const al = aliasesOf(c);
    if (tokens.some((t) => typeof t === 'string' && al.includes(t))) return { ...c, isNew: false };
  }
  const words = tokens.filter((t) => !HONORIFIC.has(t));
  let cand = null;
  for (let i = 1; i < words.length && !cand; i++) if (POSTPOSITIONS.has(words[i]) && isWord(words[i - 1])) cand = words[i - 1];
  for (let i = 0; i < words.length - 1 && !cand; i++) if (['to', 'from', 'for'].includes(words[i]) && isWord(words[i + 1])) cand = words[i + 1];
  if (!cand && isWord(words[0])) cand = words[0];
  if (!cand) return null;
  const known = resolveCustomer(cand, customers);
  if (known) return { ...known, isNew: false };
  return { name: cand[0].toUpperCase() + cand.slice(1), isNew: true };
}

function findItem(tokens) {
  const hit = ITEMS.find(([, words]) => tokens.some((t) => words.includes(t)));
  return hit ? hit[0] : null;
}

/**
 * parse("Ramesh ko 200 rupaye udhaar diye", customers)
 *  -> { intent: 'add_credit', customer: {...}, amount: 200, item: null }
 * intents: add_credit | add_payment | query_balance | list_dues | undo | unknown
 * confident: false when credit vs payment was only guessed (no keyword); an AI, if enabled, should decide.
 */
export function parse(text, customers = []) {
  const raw = normalize(text);
  const tokens = foldNumbers(raw);
  const words = tokens.filter((t) => typeof t === 'string');
  const amount = pickAmount(tokens);
  const result = { intent: 'unknown', customer: null, amount, item: findItem(words), text };

  if (has(words, KW.undo)) return { ...result, intent: 'undo' };

  const customer = findCustomer(tokens, customers);
  if (has(words, KW.query) && amount === null) {
    if (customer && !customer.isNew) return { ...result, intent: 'query_balance', customer };
    return { ...result, intent: 'list_dues' };
  }
  if (has(words, KW.all) && amount === null) return { ...result, intent: 'list_dues' };
  if (amount === null || !customer) return { ...result, customer };

  let intent = 'add_credit';
  let confident = true;
  if (has(words, KW.payment)) intent = 'add_payment';
  else if (has(words, KW.credit)) intent = 'add_credit';
  else if (has(words, KW.gave)) {
    // "Ramesh ne 500 diye" / "Ramesh gave 500" = customer paid; "Ramesh ko 500 diye" = shop gave on credit
    const firstIsName = words[0] && aliasesOf(customer).includes(words[0]);
    intent = has(words, [...FROM]) || (firstIsName && !has(words, [...TO])) ? 'add_payment' : 'add_credit';
  } else confident = false;
  return { ...result, intent, customer, confident };
}

const YES = ['haan', 'han', 'ha', 'haa', 'haanji', 'ji', 'yes', 'yeah', 'yep', 'ok', 'okay', 'theek', 'thik', 'sahi', 'confirm', 'correct', 'right', 'sure', 'bilkul',
  'हाँ', 'हां', 'हा', 'जी', 'ठीक', 'सही', 'बिल्कुल', 'ओके'];
const NO = ['nahi', 'nahin', 'nai', 'na', 'no', 'nope', 'cancel', 'galat', 'mat', 'wrong', 'stop', 'नहीं', 'नही', 'ना', 'मत', 'गलत', 'ग़लत', 'रद्द', 'कैंसल'];

export function parseYesNo(text) {
  const t = normalize(text);
  if (t.some((w) => NO.includes(w))) return 'no';
  if (t.some((w) => YES.includes(w)) || /likh|kar do|कर दो|लिख/.test(String(text).toLowerCase())) return 'yes';
  return null;
}

// Privacy: before any text leaves the device, replace known customers' names with codes (C1, C2…).
// Returns the masked text and a code -> customer map to translate the answer back.
export function maskNames(text, customers) {
  let out = String(text);
  const map = {};
  customers.forEach((c, i) => {
    for (const alias of aliasesOf(c).sort((a, b) => b.length - a.length)) {
      const safe = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const masked = out.replace(new RegExp(`(^|[^\\p{L}\\p{M}])${safe}(?=$|[^\\p{L}\\p{M}])`, 'giu'), `$1C${i + 1}`);
      if (masked !== out) { out = masked; map[`C${i + 1}`] = c; }
    }
  });
  return { text: out, map };
}
