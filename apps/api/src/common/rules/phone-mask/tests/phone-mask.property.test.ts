import { expect, it } from 'vitest';
import { maskPhones } from '@/common/rules/phone-mask';
import { randomCut, randomHarmless, randomList, randomNumber, seeded } from './phone-texts';

const SEED = 20_261_224;
const ROUNDS = 20_000;
/** So many rounds take seconds on a runner that shares its processors. */
const TIMEOUT = 60_000;

interface Round {
  rand: () => number;
  /** A failure names the seed, the round and the text. */
  say: (text: string) => string;
}
const everyRound = (check: (round: Round) => void): void => {
  const rand = seeded(SEED);
  for (let round = 0; round < ROUNDS; round += 1)
    check({ rand, say: (text) => `seed ${SEED}, round ${round}: ${JSON.stringify(text)}` });
};

it('leaves no digit of a number, however it is cut, inside words', { timeout: TIMEOUT }, () => {
  everyRound(({ rand, say }) => {
    const { before, number, after } = randomNumber(rand);
    const text = `${before}${number}${after}`;
    expect(maskPhones(text), say(text)).toBe(`${before}•••${after}`);
  });
});

it('leaves no digit of 7 to 15, cut into twos, threes and fours', { timeout: TIMEOUT }, () => {
  everyRound(({ rand, say }) => {
    const { before, number, after } = randomCut(rand);
    const text = `${before}${number}${after}`;
    expect(maskPhones(text), say(text)).toBe(`${before}•••${after}`);
  });
});

it('gives lists of days, hours, marks and ranges back', { timeout: TIMEOUT }, () => {
  everyRound(({ rand, say }) => {
    const text = `قبل ${randomList(rand)} بعد`;
    expect(maskPhones(text), say(text)).toBe(text);
  });
});

it('masks once: a masked text stays as it is', { timeout: TIMEOUT }, () => {
  everyRound(({ rand, say }) => {
    const { before, number, after } = randomNumber(rand);
    const [first, last] = [randomHarmless(rand), randomList(rand)];
    const text = `${first} ${before}${number}${after} ${last}`;
    const once = maskPhones(text);
    expect(maskPhones(once), say(text)).toBe(once);
    expect(once, say(text)).toContain('•••');
  });
});

it('gives prices, days, times and verses back unchanged', { timeout: TIMEOUT }, () => {
  everyRound(({ rand, say }) => {
    const text = `قبل ${randomHarmless(rand)} بعد`;
    expect(maskPhones(text), say(text)).toBe(text);
  });
});
