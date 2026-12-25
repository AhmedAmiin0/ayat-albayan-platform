import { describe, expect, it } from 'vitest';
import { unbackedClaim } from '@/modules/messaging/numbers/crm/ai/draft/checks/claims';

const WORDS = [
  ...['نضمن', 'مضمون', 'ضمان', 'نعدك', 'خصم', 'مجان', 'استرداد', 'استرجاع'],
  ...['guarantee', 'promise', 'discount', 'free', 'refund'],
  ...['ريال', 'دولار', 'جنيه', 'درهم', 'دينار', 'يورو', 'sar', 'usd', '$', '€', '£'],
];

describe('unbackedClaim: each price or promise word on its own', () => {
  it.each(WORDS)('«%s» not in the texts drops the draft; in them it passes', (word) => {
    expect(unbackedClaim(`نص ${word} هنا`, ['نص آخر'])).toBe(true);
    expect(unbackedClaim(`نص ${word} هنا`, [`فيه ${word} أيضا`])).toBe(false);
  });
});

describe('unbackedClaim: where a number starts and ends', () => {
  it('two texts are never glued into one number', () => {
    expect(unbackedClaim('12', ['حلقة 1', '2 حلقات'])).toBe(true);
  });

  it('a decimal is one number with all its digits', () => {
    expect(unbackedClaim('1.50', ['1.5'])).toBe(true);
    expect(unbackedClaim('1.5', ['1.50'])).toBe(true);
    expect(unbackedClaim('12.75', ['12.75'])).toBe(false);
    expect(unbackedClaim('12x75', ['12x75'])).toBe(false);
  });
});
