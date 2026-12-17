import { PRICE_TABLE_V1 } from '../../price-table';
import { describe, expect, it } from 'vitest';
import { listLabels, namedBulk } from '../../labels.fixture';
import { priceList } from '../price-list';
import { priceListText } from '../price-list-text';

const NBSP = '\u00A0';
const base = { country: 'SA', students: 1, discount: 0 };
const pricedLines = (text: string, sign: string): string[] =>
  text.split('\n').filter((l) => l.endsWith(sign));

describe('priceListText keeps every currency sign beside its amount', () => {
  it.each([
    ['SA', 'SR'],
    ['AE', 'AED'],
    ['QA', 'QR'],
    ['KW', 'KD'],
    ['OM', 'OR'],
    ['EG', '$'],
  ])('%s: all 19 prices end «<amount>\\u00A0<sign>»', (country, sign) => {
    const text = priceListText(
      priceList({ table: PRICE_TABLE_V1, ...base, country, usdRate: 0.25 }),
      listLabels,
    );
    const priced = pricedLines(text, sign);
    expect(priced).toHaveLength(19);
    for (const line of priced) expect(line).toMatch(/\d\u00A0\S+$/);
    for (const line of priced) expect(line.endsWith(`${NBSP}${sign}`)).toBe(true);
    expect(text).not.toContain(` ${sign}`);
  });

  it('a discount and more students change the prices, not the joiner', () => {
    const list = priceList({
      table: PRICE_TABLE_V1,
      country: 'EG',
      students: 3,
      discount: 15,
      usdRate: 1,
    });
    const text = priceListText(list, listLabels);
    expect(pricedLines(text, '$')).toHaveLength(19);
    expect(text).not.toContain(' $');
  });
});

describe('the bulk bullet does not say its count twice', () => {
  it('a name that says its count is the whole label', () => {
    const lines = priceListText(priceList({ ...base, table: PRICE_TABLE_V1 }), namedBulk).split(
      '\n',
    );
    expect(lines.filter((l) => l.includes('28 lessons'))).toEqual([
      `• The 28 lessons pack: 275${NBSP}SR`,
      `• The 28 lessons pack: 385${NBSP}SR`,
      `• The 28 lessons pack: 495${NBSP}SR`,
    ]);
  });

  it('the other bullets and weekly keep their lessons', () => {
    const lines = priceListText(priceList({ ...base, table: PRICE_TABLE_V1 }), namedBulk).split(
      '\n',
    );
    expect(lines[3]).toBe(`• Starter (8 lessons): 90${NBSP}SR`);
    expect(lines[7]).toBe(`• Weekly (4 lessons): 45${NBSP}SR`);
    expect(lines[8]).toBe(`• Monthly (20 lessons): 210${NBSP}SR`);
    expect(lines).toContain(`Weekly (4 lessons - 90 min each): 145${NBSP}SR`);
  });

  it('a name without its count keeps the count', () => {
    const lines = priceListText(priceList({ ...base, table: PRICE_TABLE_V1 }), listLabels).split(
      '\n',
    );
    expect(lines[6]).toBe(`• Bulk (28 lessons): 275${NBSP}SR`);
  });
});
