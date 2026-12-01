import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, parseYesNo, foldNumbers, normalize, maskNames } from '../public/parser.js';
import { SEED_CUSTOMERS } from '../public/seed.js';

const C = SEED_CUSTOMERS;
const amountOf = (s) => foldNumbers(normalize(s)).find((t) => typeof t === 'object')?.num;

test('number words in Hindi, Hinglish and English', () => {
  assert.equal(amountOf('dhai sau'), 250);
  assert.equal(amountOf('saade teen sau'), 350);
  assert.equal(amountOf('do hazaar paanch sau'), 2500);
  assert.equal(amountOf('डेढ़ सौ'), 150);
  assert.equal(amountOf('दो हज़ार'), 2000);
  assert.equal(amountOf('two hundred fifty'), 250);
  assert.equal(amountOf('twenty five'), 25);
  assert.equal(amountOf('₹१,२००'), 1200);
  assert.equal(amountOf('bata do'), undefined);
});

const cases = [
  ['Ramesh ko 200 rupaye udhaar diye', 'add_credit', 'Ramesh Kumar', 200],
  ['रमेश को ₹200 उधार दिए', 'add_credit', 'Ramesh Kumar', 200],
  ['सुनीता ने 500 रुपये जमा किए', 'add_payment', 'Sunita Devi', 500],
  ['Iqbal bhai ne 1000 diye', 'add_payment', 'Mohammed Iqbal', 1000],
  ['Gurpreet ko 10 kilo aata ke 450 rupaye likh do', 'add_credit', 'Gurpreet Singh', 450],
  ['Ramesh paid 300 rupees', 'add_payment', 'Ramesh Kumar', 300],
  ["Add 120 to Sunita's account", 'add_credit', 'Sunita Devi', 120],
  ['Anjali ne dhai sau wapas kiye', 'add_payment', 'Anjali Sharma', 250],
  ['Pappu ko 150 ka saman udhaar', 'add_credit', 'Pappu', 150],
  ['मोहन जी को डेढ़ सौ का दूध', 'add_credit', 'मोहन', 150],
];

for (const [text, intent, name, amount] of cases) {
  test(`parse: ${text}`, () => {
    const r = parse(text, C);
    assert.equal(r.intent, intent);
    assert.equal(r.customer?.name, name);
    assert.equal(r.amount, amount);
  });
}

test('queries, list and undo', () => {
  assert.equal(parse('Ramesh ka kitna baaki hai', C).intent, 'query_balance');
  assert.equal(parse('रमेश का हिसाब बता दो', C).customer.name, 'Ramesh Kumar');
  assert.equal(parse('How much does Sunita owe', C).intent, 'query_balance');
  assert.equal(parse('सबका हिसाब', C).intent, 'list_dues');
  assert.equal(parse('who owes me money', C).intent, 'list_dues');
  assert.equal(parse('galti ho gayi, last wala hatao', C).intent, 'undo');
  assert.equal(parse('namaste', C).intent, 'unknown');
  assert.equal(parse('Doodh 50 rupaye', C).item, 'Doodh');
});

test('yes / no', () => {
  assert.equal(parseYesNo('haan'), 'yes');
  assert.equal(parseYesNo('हाँ ठीक है'), 'yes');
  assert.equal(parseYesNo('yes please'), 'yes');
  assert.equal(parseYesNo('nahi'), 'no');
  assert.equal(parseYesNo('नहीं, गलत है'), 'no');
  assert.equal(parseYesNo('kya?'), null);
});

test('maskNames hides known customer names before text leaves the device', () => {
  const { text, map } = maskNames('Ramesh Kumar ne aur रमेश ko, Sunita bhi', C);
  assert.equal(text, 'C1 ne aur C1 ko, C2 bhi');
  assert.equal(map.C1.name, 'Ramesh Kumar');
  assert.equal(map.C2.name, 'Sunita Devi');
  assert.equal(maskNames('Rameshwar ko 50', C).text, 'Rameshwar ko 50'); // whole words only
});

test('confident flag: keyword-backed vs guessed credit/payment', () => {
  assert.equal(parse('Ramesh ko 200 rupaye udhaar diye', C).confident, true);
  assert.equal(parse('Iqbal bhai ka pura hisaab aa gaya, do hazaar', C).confident, false);
});
