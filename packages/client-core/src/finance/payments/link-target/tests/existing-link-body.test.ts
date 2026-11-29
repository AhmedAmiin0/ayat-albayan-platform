import { paymentLinkCreateSchema } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { existingLinkBody } from '../existing-link-body';

const ID = '11111111-1111-4111-8111-111111111111';

describe('existingLinkBody', () => {
  it('pays the package at its own price and currency and passes the create contract', () => {
    const pkg = { id: ID, studentId: ID, price: 145, currency: 'SAR' };
    const body = existingLinkBody(pkg, ID);
    expect(body).toMatchObject({ subscriptionId: ID, studentId: ID, amount: 145, currency: 'SAR' });
    expect(paymentLinkCreateSchema.safeParse(body).success).toBe(true);
  });
});
