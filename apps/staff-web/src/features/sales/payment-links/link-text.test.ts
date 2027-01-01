import { describe, expect, it } from 'vitest';
import { convertedText, linkMessage } from './link-text';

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
      'السلام عليكم، هذا رابط دفع باقة سهيلة (8 حلقات). المبلغ 11 ر.ع، ويُدفع بالبطاقة بما يعادله: 107 ر.س.\nhttps://api.test/pay/tok',
    );
  });

  it('a link that was not converted keeps today’s text, with or without the field', () => {
    const plain =
      'السلام عليكم، هذا رابط دفع باقة سهيلة (8 حلقات): 107 ر.س\nhttps://api.test/pay/tok';
    expect(linkMessage(link)).toBe(plain);
    expect(linkMessage({ ...link, original: null })).toBe(plain);
  });
});

describe('linkMessage: the lesson count in Modern Standard Arabic', () => {
  it.each([
    [1, 'حلقة واحدة'],
    [2, 'حلقتان'],
    [8, '8 حلقات'],
    [12, '12 حلقة'],
  ])('%i lessons read «%s»', (lessons, words) => {
    expect(linkMessage({ ...link, lessons })).toContain(`(${words})`);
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
