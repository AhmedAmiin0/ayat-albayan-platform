import { describe, expect, it } from 'vitest';
import { firstState } from './first-state';

describe('firstState', () => {
  it('picks the first case that holds, in order', () => {
    const cases = [
      [false, 'a'],
      [true, 'b'],
      [true, 'c'],
    ] as const;
    expect(firstState(cases, 'z')).toBe('b');
  });

  it('falls back when no case holds or there are none', () => {
    expect(firstState([[false, 'a']], 'z')).toBe('z');
    expect(firstState([], 'z')).toBe('z');
  });
});
