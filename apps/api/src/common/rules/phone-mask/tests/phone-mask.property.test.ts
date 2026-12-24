import { expect, it } from 'vitest';
import { maskPhones } from '@/common/rules/phone-mask';
import { randomHarmless, randomNumber, seeded } from './phone-texts.fakes';

const SEED = 20_261_224;
const ROUNDS = 20_000;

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

it('leaves no digit of a number, in any script, however it is cut, inside words', () => {
  everyRound(({ rand, say }) => {
    const { before, number, after } = randomNumber(rand);
    const text = `${before}${number}${after}`;
    expect(maskPhones(text), say(text)).toBe(`${before}•••${after}`);
  });
});

it('masks once: a masked text stays as it is', () => {
  everyRound(({ rand, say }) => {
    const { before, number, after } = randomNumber(rand);
    const text = `${randomHarmless(rand)} ${before}${number}${after} ${randomHarmless(rand)}`;
    const once = maskPhones(text);
    expect(maskPhones(once), say(text)).toBe(once);
    expect(once, say(text)).toContain('•••');
  });
});

it('gives prices, days, times and verses back unchanged', () => {
  everyRound(({ rand, say }) => {
    const text = `قبل ${randomHarmless(rand)} بعد`;
    expect(maskPhones(text), say(text)).toBe(text);
  });
});
