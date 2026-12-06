import { expect, it } from 'vitest';
import { payMethodSchema } from './pay-method';

it('reads a manual method and refuses a platform one', () => {
  expect(payMethodSchema.parse('cash')).toBe('cash');
  expect(payMethodSchema.safeParse('card').success).toBe(false);
});
