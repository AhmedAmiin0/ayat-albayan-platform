import { describe, expect, it } from 'vitest';
import { convertedText, fillText, linkMessage } from './link-text';

const link = {
  student: { id: 's', code: 'AB-0001', name: 'سهيلة' },
  lessons: 8,
  amount: 107,
  currency: 'SAR',
  url: 'https://api.test/pay/tok',
};

describe('linkMessage', () => {
  it('a converted link states the quoted amount and its card equivalent: 11 OMR = 107 SAR', () => {
    const text = linkMessage({ ...link, original: { amount: 11, currency: 'OMR' } });
    expect(text).toBe(
      'السلام عليكم، هذا رابط دفع باقة سهيلة (8 حلقة). المبلغ 11 ر.ع، ويُدفع بالبطاقة بما يعادله: 107 ر.س.\nhttps://api.test/pay/tok',
    );
  });

  it('a link that was not converted keeps today’s text, with or without the field', () => {
    const plain =
      'السلام عليكم، هذا رابط دفع باقة سهيلة (8 حلقة): 107 ر.س\nhttps://api.test/pay/tok';
    expect(linkMessage(link)).toBe(plain);
    expect(linkMessage({ ...link, original: null })).toBe(plain);
  });
});

describe('convertedText', () => {
  it('shows both amounts, or the bare note when the answer has no original', () => {
    const both = convertedText({
      amount: 107,
      currency: 'SAR',
      original: { amount: 11, currency: 'OMR' },
    });
    expect(both).toContain('11 ر.ع = 107 ر.س');
    expect(convertedText({ amount: 107, currency: 'SAR' })).not.toContain('=');
  });
});

describe('fillText', () => {
  it('fills the known slots, numbers included, and keeps an unknown slot as written', () => {
    expect(fillText('{n} حلقات {gone}', { n: 0 })).toBe('0 حلقات {gone}');
  });
});
