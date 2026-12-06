import { expect, it } from 'vitest';
import { payMethodSchema } from '@/features/finance/payments/record/MethodSelect/pay-method.schemas';

it('reads a manual method and refuses a platform one', () => {
  expect(payMethodSchema.parse('cash')).toBe('cash');
  expect(payMethodSchema.safeParse('card').success).toBe(false);
});
