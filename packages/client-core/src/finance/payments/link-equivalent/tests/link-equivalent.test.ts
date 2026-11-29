import { describe, expect, it } from 'vitest';
import { equivalentSlots, linkMessageTemplate } from '../link-equivalent';

const format = {
  amount: (n: number) => String(n),
  currency: (c: string) => ({ SAR: 'ر.س', OMR: 'ر.ع' })[c] ?? c,
};
const converted = { amount: 107, currency: 'SAR', original: { amount: 11, currency: 'OMR' } };

describe('equivalentSlots', () => {
  it('11 OMR charged as 107 SAR: both amounts in the text slots', () => {
    expect(equivalentSlots(converted, format)).toEqual({
      original: '11',
      originalCurrency: 'ر.ع',
      amount: '107',
      currency: 'ر.س',
    });
  });

  it('no original, null or an older answer: null, never a guessed amount', () => {
    expect(equivalentSlots({ amount: 107, currency: 'SAR', original: null }, format)).toBeNull();
    expect(equivalentSlots({ amount: 107, currency: 'SAR' }, format)).toBeNull();
  });
});

describe('linkMessageTemplate', () => {
  const texts = { plain: 'plain', converted: 'converted' };

  it('a converted link takes the converted wording, any other the plain one', () => {
    expect(linkMessageTemplate(converted, texts)).toBe('converted');
    expect(linkMessageTemplate({ original: null }, texts)).toBe('plain');
    expect(linkMessageTemplate({}, texts)).toBe('plain');
  });
});
