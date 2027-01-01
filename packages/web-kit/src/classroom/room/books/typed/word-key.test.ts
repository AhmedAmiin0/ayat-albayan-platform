import { expect, it } from 'vitest';
import { locatorOf, wordKeyOf } from './word-key';

it('a typed word’s name on the page reads back to its place', () => {
  const at = { n: 12, h: 1, w: 3 } as const;
  expect(wordKeyOf(at)).toBe('12:1:3');
  expect(locatorOf('12:1:3')).toEqual(at);
});

it('anything else is refused', () => {
  for (const key of ['', '12:1', '12:2:3', '0:1:3', 'a:b:c'])
    expect(() => locatorOf(key)).toThrow();
});
