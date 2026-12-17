import { PRICE_TABLE_V1 } from '../../price-table';
import { describe, expect, it } from 'vitest';
import { namedBulk, offerLabels } from '../../labels.fixture';
import { namesItsSessions, offerText, packageLine } from '../offer-text';
import { quote } from '../../quote';

const NBSP = '\u00A0';
const base = { duration: 30, country: 'SA', students: 1, discount: 0 } as const;
const named = { ...offerLabels, packages: namedBulk.packages };

describe('offerText keeps every currency sign beside its amount', () => {
  it.each([
    ['SA', 'SR'],
    ['AE', 'AED'],
    ['QA', 'QR'],
    ['KW', 'KD'],
    ['OM', 'OR'],
    ['EG', '$'],
  ])('%s: each priced line ends «<amount>\\u00A0<sign>»', (country, sign) => {
    const q = quote({
      table: PRICE_TABLE_V1,
      ...base,
      tier: 'standard',
      country,
      discount: 10,
      usdRate: 0.25,
    });
    const priced = offerText(q, offerLabels)
      .split('\n')
      .filter((l) => l.endsWith(sign));
    expect(priced).toHaveLength(2);
    for (const line of priced) expect(line).toMatch(/\d\u00A0\S+$/);
    for (const line of priced) expect(line.endsWith(`${NBSP}${sign}`)).toBe(true);
    expect(offerText(q, offerLabels)).not.toContain(` ${sign}`);
  });

  it('a custom total is joined the same way', () => {
    const q = quote({
      table: PRICE_TABLE_V1,
      ...base,
      tier: 'starter',
      country: 'EG',
      usdRate: 0.25,
    });
    expect(offerText(q, offerLabels, 1500).split('\n')[2]).toBe(`Total: 1,500${NBSP}$`);
  });
});

describe('a package whose name already says its count', () => {
  it('namesItsSessions is true only when the name holds the sessions text', () => {
    expect(namesItsSessions(namedBulk.packages.bulk)).toBe(true);
    expect(namesItsSessions(offerLabels.packages.bulk)).toBe(false);
    expect(namesItsSessions({ name: 'Pack of 2', sessions: '28 lessons' })).toBe(false);
  });

  it('packageLine says the minutes only', () => {
    expect(packageLine(quote({ table: PRICE_TABLE_V1, ...base, tier: 'bulk' }), named)).toBe(
      'The 28 lessons pack (30 min each)',
    );
  });

  it('the other packages and a custom count still say their lessons', () => {
    expect(packageLine(quote({ table: PRICE_TABLE_V1, ...base, tier: 'standard' }), named)).toBe(
      'Standard (12 lessons - 30 min each)',
    );
    expect(packageLine(quote({ table: PRICE_TABLE_V1, ...base, count: 28 }), named)).toBe(
      'Custom (28 lessons - 30 min each)',
    );
  });

  it('the whole offer, two students and a discount', () => {
    const q = quote({
      table: PRICE_TABLE_V1,
      ...base,
      tier: 'bulk',
      students: 2,
      discount: 10,
      country: 'EG',
      usdRate: 1,
    });
    expect(offerText(q, named).split('\n')).toEqual([
      'Hello, our offer: The 28 lessons pack (30 min each)',
      'Students: 2',
      `Total: ${q.total}${NBSP}$`,
      'Discount: 10%',
      `After discount: ${q.afterDiscount}${NBSP}$`,
      'The first lesson is free.',
    ]);
  });

  it('no discount: no discount lines', () => {
    const q = quote({ table: PRICE_TABLE_V1, ...base, tier: 'bulk' });
    expect(offerText(q, named).split('\n')).toEqual([
      'Hello, our offer: The 28 lessons pack (30 min each)',
      'Students: 1',
      `Total: 275${NBSP}SR`,
      'The first lesson is free.',
    ]);
  });
});
