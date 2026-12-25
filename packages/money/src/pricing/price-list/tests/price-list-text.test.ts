import { PRICE_TABLE_V1 } from '../../price-table';
import { describe, expect, it } from 'vitest';
import { priceList } from '../price-list';
import { priceListText } from '../price-list-text';
import { listLabels as labels } from '../../labels.fixture';

const base = { country: 'SA', students: 1, discount: 0 };
const blocks = (text: string): string[][] => text.split('\n\n').map((b) => b.split('\n'));

describe('priceListText — one message with every price', () => {
  it('intro, a block per duration, weekly at 90, then the trial note, a blank line between', () => {
    expect(priceListText(priceList({ ...base, table: PRICE_TABLE_V1 }), labels)).toBe(
      [
        'Our prices:',
        '',
        'Lessons of 30 min:',
        '• Starter (8 lessons): 90\u00A0SR',
        '• Standard (12 lessons): 135\u00A0SR',
        '• Premium (16 lessons): 175\u00A0SR',
        '• Bulk (28 lessons): 275\u00A0SR',
        '• Weekly (4 lessons): 45\u00A0SR',
        '• Monthly (20 lessons): 210\u00A0SR',
        '',
        'Lessons of 45 min:',
        '• Starter (8 lessons): 120\u00A0SR',
        '• Standard (12 lessons): 180\u00A0SR',
        '• Premium (16 lessons): 240\u00A0SR',
        '• Bulk (28 lessons): 385\u00A0SR',
        '• Weekly (4 lessons): 60\u00A0SR',
        '• Monthly (20 lessons): 285\u00A0SR',
        '',
        'Lessons of 60 min:',
        '• Starter (8 lessons): 160\u00A0SR',
        '• Standard (12 lessons): 235\u00A0SR',
        '• Premium (16 lessons): 315\u00A0SR',
        '• Bulk (28 lessons): 495\u00A0SR',
        '• Weekly (4 lessons): 80\u00A0SR',
        '• Monthly (20 lessons): 375\u00A0SR',
        '',
        'Weekly (4 lessons - 90 min each): 145\u00A0SR',
        '',
        'The first lesson is free.',
      ].join('\n'),
    );
  });

  it('says the discount only when there is one, as the percent was chosen', () => {
    const head = (discount: number) =>
      blocks(priceListText(priceList({ table: PRICE_TABLE_V1, ...base, discount }), labels))[0];
    expect(head(0)).toEqual(['Our prices:']);
    expect(head(10)).toEqual(['Our prices:', 'After 10% off']);
    expect(head(12.5)).toEqual(['Our prices:', 'After 12.5% off']);
  });

  it('says the students only when there is more than one', () => {
    const head = (students: number) =>
      blocks(
        priceListText(
          priceList({ table: PRICE_TABLE_V1, ...base, students, discount: 10 }),
          labels,
        ),
      )[0];
    expect(head(1)).toEqual(['Our prices:', 'After 10% off']);
    expect(head(2)).toEqual(['Our prices:', 'After 10% off', 'Students: 2']);
    expect(
      blocks(priceListText(priceList({ table: PRICE_TABLE_V1, ...base, students: 3 }), labels))[0],
    ).toEqual(['Our prices:', 'Students: 3']);
  });

  it('prints the price after the discount, in the list currency', () => {
    const list = priceList({
      table: PRICE_TABLE_V1,
      country: 'KW',
      students: 3,
      discount: 10,
      rounding: 'down',
    });
    const text = blocks(priceListText(list, labels));
    expect(text[2]?.[2]).toBe('• Standard (12 lessons): 48\u00A0KD');
    expect(text[4]).toEqual(['Weekly (4 lessons - 90 min each): 40\u00A0KD']);
  });

  it('USD with a thousands separator', () => {
    const list = priceList({
      table: PRICE_TABLE_V1,
      country: 'EG',
      students: 6,
      discount: 0,
      usdRate: 1,
    });
    const text = blocks(priceListText(list, labels));
    expect(text[3]?.[4]).toBe('• Bulk (28 lessons): 2,970\u00A0$');
  });

  it('a duration without a label is said in minutes, never a bare number', () => {
    const bare = { ...labels, durations: {} };
    const text = blocks(priceListText(priceList({ ...base, table: PRICE_TABLE_V1 }), bare));
    expect(text[1]?.[0]).toBe('Lessons of 30 minutes:');
    expect(text[4]).toEqual(['Weekly (4 lessons - 90 minutes each): 145\u00A0SR']);
  });
});
