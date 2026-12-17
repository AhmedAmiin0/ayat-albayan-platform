import { PRICE_TABLE_V1 } from '@ab/money';
import { aPriceTable } from '@ab/money/testing';
import { checkDraft, draftOf, priceRows, sameTable } from '@/finance/price-lists/price-draft';

test('rows: the four tiers then weekly and monthly, minutes ascending, the SAR bases', () => {
  const rows = priceRows(PRICE_TABLE_V1);
  expect(rows.map((r) => r.group)).toEqual([
    'starter',
    'standard',
    'premium',
    'bulk',
    'weekly',
    'monthly',
  ]);
  expect(rows[0]?.cells).toEqual([
    { key: 'starter:30', minutes: '30', amount: 90 },
    { key: 'starter:45', minutes: '45', amount: 120 },
    { key: 'starter:60', minutes: '60', amount: 160 },
  ]);
  expect(rows[4]?.cells.map((c) => c.minutes)).toEqual(['30', '45', '60', '90']);
});

test('a draft copies every price as text and reads back to the same table', () => {
  const draft = draftOf(PRICE_TABLE_V1);
  expect(Object.keys(draft)).toHaveLength(19);
  expect(draft['weekly:90']).toBe(String(PRICE_TABLE_V1.weekly.base[90]));
  expect(checkDraft(PRICE_TABLE_V1, draft)).toEqual({ ok: true, table: PRICE_TABLE_V1 });
});

test('edited prices, Arabic digits too, become the new table; counts and marks stay', () => {
  const raised = aPriceTable().raisedBy(10).build();
  const draft = Object.fromEntries(
    Object.entries(draftOf(raised)).map(([k, v]) => [k, k === 'bulk:60' ? '٥٠٠' : v]),
  );
  const check = checkDraft(PRICE_TABLE_V1, draft);
  expect(check.ok && check.table.tiers[3].base[60]).toBe(500);
  expect(check.ok && check.table.weekly.base[90]).toBe(PRICE_TABLE_V1.weekly.base[90] + 10);
  expect(check.ok && check.table.tiers[1].popular).toBe(true);
});

test.each([
  ['empty', ''],
  ['zero', '0'],
  ['a fraction', '12.5'],
  ['a negative', '-5'],
  ['words', 'abc'],
])('%s is refused and names its field only', (_name, text) => {
  const draft = { ...draftOf(PRICE_TABLE_V1), 'monthly:45': text, 'premium:30': text };
  const check = checkDraft(PRICE_TABLE_V1, draft);
  expect(check.ok).toBe(false);
  expect(check.ok ? [] : [...check.invalid].toSorted()).toEqual(['monthly:45', 'premium:30']);
});

test('same table: only when every price matches', () => {
  expect(sameTable(PRICE_TABLE_V1, aPriceTable().build())).toBe(true);
  expect(sameTable(PRICE_TABLE_V1, aPriceTable().raisedBy(1).build())).toBe(false);
});
