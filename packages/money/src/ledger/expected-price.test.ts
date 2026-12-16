import { describe, expect, it } from 'vitest';
import { subscriptionCreateSchema } from './schemas';

const ID = '00000000-0000-4000-8000-000000000001';
const base = {
  studentId: ID,
  startsOn: '2026-10-01',
  clientRequestId: ID,
  pricing: { tier: 'bulk' },
};

describe('subscriptionCreateSchema expectedPrice (docs/71 Part 4)', () => {
  it('carries the price the user saw', () => {
    expect(subscriptionCreateSchema.parse({ ...base, expectedPrice: 499.5 }).expectedPrice).toBe(
      499.5,
    );
  });

  it('is optional: an old client sends none', () => {
    expect(subscriptionCreateSchema.parse(base)).not.toHaveProperty('expectedPrice');
  });

  it.each([0, -1, 1.005])('rejects %s', (expectedPrice) => {
    expect(subscriptionCreateSchema.safeParse({ ...base, expectedPrice }).success).toBe(false);
  });
});
