import { describe, expect, it } from 'vitest';
import { earlierWords } from '..';

const texts = {
  bookedEarlier: '{amount} is booked, yours is not',
  bookedEarlierRest: '{amount} is booked, yours is not, {rest} left',
  bookedSame: '{amount} is booked already',
  bookedSameRest: '{amount} is booked already, {rest} left',
};

describe('earlierWords', () => {
  it.each([
    ['another amount, the rest read', { rest: '190', same: false }, texts.bookedEarlierRest],
    ['another amount', { rest: undefined, same: false }, texts.bookedEarlier],
    ['the amount entered, the rest read', { rest: '190', same: true }, texts.bookedSameRest],
    ['the amount entered', { rest: undefined, same: true }, texts.bookedSame],
  ])('%s', (_what, booked, text) => {
    const said = text.replace('{amount}', '100').replace('{rest}', '190');
    expect(earlierWords(texts, { amount: '100', ...booked })).toBe(said);
  });
});
