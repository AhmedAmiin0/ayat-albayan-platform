import { describe, expect, it } from 'vitest';
import {
  linkOriginalSchema,
  paymentLinkViewSchema,
  publicPaymentLinkSchema,
} from '../view.schemas';

const page = {
  status: 'open',
  first_name: 'Sara',
  amount: 107,
  currency: 'SAR',
  package: '4',
  lessons: 4,
  sandbox: false,
};
const original = { amount: 11, currency: 'OMR' };

const view = {
  id: 'l1',
  url: 'https://x/pay/t',
  kind: 'new',
  status: 'open',
  amount: 107,
  currency: 'SAR',
  reference_price: 107,
  student: { id: 's', code: 'AB-0001', name: 'Sara' },
  subscription_id: null,
  package: null,
  lessons: 4,
  duration: 45,
  expires_at: '2026-12-01T00:00:00Z',
  paid_at: null,
  created_at: '2026-11-29T00:00:00Z',
};

describe('the lesson length of a link', () => {
  it('reads a link for a package of 40 minutes', () => {
    const later = { ...view, duration: 40 };
    expect(paymentLinkViewSchema.parse(later)).toEqual(later);
    expect(paymentLinkViewSchema.safeParse({ ...view, duration: 0 }).success).toBe(false);
  });
});

describe('the original amount of a converted link', () => {
  it('parses on the public page and the staff view', () => {
    expect(publicPaymentLinkSchema.parse({ ...page, original }).original).toEqual(original);
    expect(paymentLinkViewSchema.parse({ ...view, original }).original).toEqual(original);
  });

  it('is null for a link charged in its own currency', () => {
    expect(publicPaymentLinkSchema.parse({ ...page, original: null }).original).toBeNull();
  });

  it('an older answer without it still parses', () => {
    expect(publicPaymentLinkSchema.parse(page).original).toBeUndefined();
    expect(paymentLinkViewSchema.parse(view).original).toBeUndefined();
  });

  it('refuses an amount that is not a positive number', () => {
    expect(linkOriginalSchema.safeParse({ amount: '11', currency: 'OMR' }).success).toBe(false);
    expect(linkOriginalSchema.safeParse({ amount: 0, currency: 'OMR' }).success).toBe(false);
  });
});
