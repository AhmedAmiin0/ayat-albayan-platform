import { describe, expect, it } from 'vitest';
import { maskBody, maskPhones } from '@/common/rules/phone-mask';

type Mask = (text: string) => string;
/** What is repeated, and what stands before it and behind it. */
interface Shape {
  head?: string;
  part: string;
  tail?: string;
}

const timed = (mask: Mask, text: string): number => {
  const started = performance.now();
  mask(text);
  return performance.now() - started;
};
/** So long that no busy machine explains it. */
const ENDLESS = 2_000;
/** The fastest of five, as a busy machine only ever adds to it. */
const cost = (mask: Mask, { head = '1', part, tail = '' }: Shape, length: number): number => {
  const text = `${head}${part.repeat(length / part.length)}${tail}`;
  const runs = [timed(mask, text)];
  while (runs.length < 5 && Math.min(...runs) < ENDLESS) runs.push(timed(mask, text));
  return Math.min(...runs);
};

const isOneWalk = (mask: Mask, shape: Shape): void => {
  cost(mask, shape, 2_000);
  const [short, long] = [cost(mask, shape, 2_000), cost(mask, shape, 20_000)];
  expect(long).toBeLessThan((short + 0.2) * 40);
};

it('reads a long text in one pass, whatever it repeats', () => {
  const started = performance.now();
  for (const part of ['1', '1 ', '1\uFEFF', '\uFEFF', '\u200F ', '16/12/', '1/1/2010-', '('])
    maskPhones(`1${part.repeat(40_000 / part.length)}`);
  expect(performance.now() - started).toBeLessThan(2_000);
});

describe('a long text takes one walk: ten times the text, about ten times', () => {
  const LISTED = ['16/12/2026 ', '2026-12-16 - ', '10.30-', '1-9 ', '95/100 ', '100% ', '16/12 5 '];
  const SPLIT = ['16/12/2026\n', '0100 123 4567\n', '9 آيات\n', '582-604\n9 آيات ', ' (30 م) '];
  const SIGNS = ['1', '1 ', '1\uFEFF', '\uFEFF', '\u200F ', '#1', '1 # ', '❤️', '(', '\n', '1/1'];

  it.each([...LISTED, ...SPLIT, ...SIGNS])('of %j', (part) => {
    isOneWalk(maskPhones, { part });
  });

  it.each(['\uFEFF', '\u200F', '\u200F ', '\u00AD\n', '....  '])(
    'of %j between two groups of digits',
    (part) => {
      isOneWalk(maskPhones, { head: 'رقمي 0501', part, tail: '234567' });
      isOneWalk(maskPhones, { head: '582-604\n', part, tail: '55 أم' });
      isOneWalk(maskPhones, { head: '582-604\n9 آيات', part, tail: '2- أم' });
    },
  );

  const DAYS = ['10.30 - ', '16/12 - ', '5 - 16/12/2026 ', '16 / 12 / 2026 ', '27/12 95/100 '];
  const PAGES = ['1- 582-584\n', '34-56\n×5. ', '582 10/10 ', '142-150 ×5\n', '1-20 21-40 '];
  const NUMBERS = ['1-5 6-10 ', '1 2 ', '100 200 ', '(2/255)'];

  it.each([...DAYS, ...PAGES, ...NUMBERS])('of a list of %j that is none at its end', (part) => {
    isOneWalk(maskPhones, { head: '', part, tail: '999' });
    isOneWalk(maskPhones, { head: '', part, tail: '999 آية' });
  });

  it.each([
    { head: 'https://zoom.us/j/1?pwd=', part: 'a', tail: '!' },
    { head: 'https://zoom.us/meeting/register/', part: 'a', tail: '!' },
    { head: 'https://zoom.us/rec/share/', part: 'a', tail: '!' },
    { head: 'https://zoom.us/j/1?', part: 'pwd=a.', tail: '!' },
    { head: 'https://www.google.com/maps/', part: '@30.0444196,', tail: '!' },
    { head: 'https://api.whatsapp.com/send?', part: 'x&phone=', tail: 'a' },
    { head: 'https://wa.me/', part: '1-', tail: ' 1' },
    { head: 'https://x', part: ')', tail: 'x' },
    { head: '', part: 'https://wa.me/9665 ', tail: '1' },
  ])('of a link of $head$part', (shape) => {
    isOneWalk(maskBody, shape);
  });
});
