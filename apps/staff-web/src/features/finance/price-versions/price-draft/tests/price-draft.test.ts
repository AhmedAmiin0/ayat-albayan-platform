import { PRICE_TABLE_V1, priceTableSchema } from '@ab/money';
import { aPriceTable } from '@ab/money/testing';
import { describe, expect, it } from 'vitest';
import { draftIssues, draftOf, noteOf, tableOf } from '@/features/finance/price-versions/price-draft';

const edited = () => {
  const draft = draftOf(PRICE_TABLE_V1);
  return { ...draft, tiers: draft.tiers.map((tier) => ({ base: { ...tier.base } })) };
};

describe('draftOf / tableOf: «نسخة جديدة» copies the current table as editable text', () => {
  it('copies every price of the current version as text', () => {
    const draft = draftOf(aPriceTable().raisedBy(5).build());
    expect(draft.tiers[1]?.base).toEqual({ 30: '140', 45: '185', 60: '240' });
    expect(draft.weekly.base[90]).toBe('150');
    expect(draft.monthly.base[60]).toBe('380');
  });

  it('an unchanged draft makes the same table back', () => {
    expect(tableOf(PRICE_TABLE_V1, draftOf(PRICE_TABLE_V1))).toEqual(PRICE_TABLE_V1);
  });

  it('a raised price makes a table the shared schema accepts, lesson counts kept', () => {
    const draft = edited();
    draft.tiers[1] = { base: { 30: '150', 45: ' 200 ', 60: '250' } };
    const table = priceTableSchema.parse(tableOf(PRICE_TABLE_V1, draft));
    const base = { 30: 150, 45: 200, 60: 250 };
    expect(table.tiers[1]).toEqual({ ...PRICE_TABLE_V1.tiers[1], base });
    expect(table.tiers[0]).toEqual(PRICE_TABLE_V1.tiers[0]);
  });
});

describe('draftIssues: whole positive SAR prices, and something must change', () => {
  it('an unchanged draft is refused on the form line', () => {
    expect(draftIssues(PRICE_TABLE_V1, draftOf(PRICE_TABLE_V1))).toEqual([
      { path: '', message: 'unchanged' },
    ]);
  });

  it('a changed, valid draft has no issue', () => {
    const draft = { ...draftOf(PRICE_TABLE_V1), weekly: { base: { 30: '50', 45: '60', 60: '80', 90: '150' } } };
    expect(draftIssues(PRICE_TABLE_V1, draft)).toEqual([]);
  });

  it.each(['', '0', '-5', '12.5', 'abc', '١٢.٥'])('«%s» is refused under its own field', (text) => {
    const draft = edited();
    draft.tiers[2] = { base: { 30: '175', 45: text, 60: '315' } };
    expect(draftIssues(PRICE_TABLE_V1, draft)).toEqual([
      { path: 'data.tiers.2.base.45', message: 'price_invalid' },
    ]);
  });

  it('every bad price is named, the monthly and weekly ones included', () => {
    const draft = {
      ...draftOf(PRICE_TABLE_V1),
      monthly: { base: { 30: '', 45: '285', 60: '375' } },
      weekly: { base: { 30: '45', 45: '60', 60: '80', 90: 'x' } },
    };
    expect(draftIssues(PRICE_TABLE_V1, draft).map((i) => i.path)).toEqual([
      'data.weekly.base.90',
      'data.monthly.base.30',
    ]);
  });
});

describe('noteOf: the note is optional', () => {
  it('a blank note is left out; a written one is kept as typed', () => {
    expect(noteOf('')).toBeUndefined();
    expect(noteOf('   ')).toBeUndefined();
    expect(noteOf(' رمضان ')).toBe(' رمضان ');
  });
});

describe('prices typed in Arabic digits', () => {
  it('«١٥٠» is 150: no issue, and the table carries the number', () => {
    const draft = edited();
    draft.tiers[1] = { base: { 30: '١٥٠', 45: '٢٠٠', 60: '۲۵۰' } };
    expect(draftIssues(PRICE_TABLE_V1, draft).filter((i) => i.path.startsWith('data.tiers.1'))).toEqual([]);
    expect(tableOf(PRICE_TABLE_V1, draft).tiers[1].base).toEqual({ 30: 150, 45: 200, 60: 250 });
  });
});
