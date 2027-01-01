import { expect, it } from 'vitest';
import { earlierWords } from '..';

const texts = { bookedEarlier: '{amount} is booked', bookedEarlierRest: '{amount}, {rest} left' };

it('names the rest once it is read, and only the amount before', () => {
  expect(earlierWords(texts, { amount: '100', rest: '190' })).toBe('100, 190 left');
  expect(earlierWords(texts, { amount: '100', rest: undefined })).toBe('100 is booked');
});
