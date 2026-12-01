// Demo data: a small kirana store's udhaar khata, so the app works with zero setup.
export const SEED_CUSTOMERS = [
  { id: 'c1', name: 'Ramesh Kumar', hi: 'रमेश', aliases: ['ramesh', 'रमेश कुमार'] },
  { id: 'c2', name: 'Sunita Devi', hi: 'सुनीता', aliases: ['sunita', 'सुनीता देवी'] },
  { id: 'c3', name: 'Mohammed Iqbal', hi: 'इकबाल', aliases: ['iqbal', 'इक़बाल', 'mohammed', 'मोहम्मद'] },
  { id: 'c4', name: 'Gurpreet Singh', hi: 'गुरप्रीत', aliases: ['gurpreet', 'गुरप्रीत सिंह'] },
  { id: 'c5', name: 'Anjali Sharma', hi: 'अंजलि', aliases: ['anjali', 'अंजली'] },
  { id: 'c6', name: 'Lakshmi Amma', hi: 'लक्ष्मी', aliases: ['lakshmi', 'laxmi', 'लक्ष्मी अम्मा'] },
];

const day = 24 * 60 * 60 * 1000;
export function seedEntries(now = Date.now()) {
  return [
    ['c1', 'credit', 850, 'Aata', 6], ['c1', 'credit', 400, 'Tel', 3],
    ['c2', 'credit', 680, 'Chawal', 5], ['c2', 'payment', 200, null, 2],
    ['c3', 'credit', 2100, 'Daal', 9], ['c3', 'credit', 350, 'Cheeni', 4], ['c3', 'payment', 350, null, 1],
    ['c4', 'credit', 760, 'Doodh', 2],
    ['c5', 'credit', 300, 'Sabun', 1],
    ['c6', 'credit', 500, 'Sabzi', 8], ['c6', 'payment', 500, null, 3],
  ].map(([customerId, type, amount, item, daysAgo], i) => ({ id: `s${i}`, customerId, type, amount, item, ts: now - daysAgo * day }))
    .sort((a, b) => a.ts - b.ts); // entries are kept in time order; the last one is the newest
}
