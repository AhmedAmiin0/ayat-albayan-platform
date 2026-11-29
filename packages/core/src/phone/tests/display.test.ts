import { describe, expect, it } from 'vitest';
import { displayE164 } from '../display';

describe('displayE164', () => {
  it.each([
    ['+966 55 123 4567', '+966551234567'],
    ['20 100 123 4567', '+201001234567'],
    ['1 555-000-1234', '+15550001234'],
    [null, null],
    ['', null],
    ['12', null],
  ])('%s → %s', (input, out) => {
    expect(displayE164(input)).toBe(out);
  });
});
