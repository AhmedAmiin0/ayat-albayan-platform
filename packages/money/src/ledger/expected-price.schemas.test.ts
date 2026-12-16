import { describe, expect, it } from 'vitest';
import { subscriptionCreateSchema } from './schemas';

const ID = '00000000-0000-4000-8000-000000000001';
const base = { studentId: ID, startsOn: '2026-12-17', clientRequestId: ID, pricing: { count: 8 } };

describe('subscriptionCreateSchema.expectedPrice (docs/71 Part 4: the price the client showed)', () => {
  it('is optional: an older client sends none', () => {
    expect(subscriptionCreateSchema.parse(base).expectedPrice).toBeUndefined();
  });

  it('keeps a positive amount with decimals', () => {
    expect(subscriptionCreateSchema.parse({ ...base, expectedPrice: 13.5 }).expectedPrice).toBe(
      13.5,
    );
  });

  it.each([0, -1, 'abc'])('refuses %s', (expectedPrice) => {
    expect(subscriptionCreateSchema.safeParse({ ...base, expectedPrice }).success).toBe(false);
  });
});
