import { describe, expect, it } from 'vitest';
import {
  isLinkCurrency,
  PAYMENT_LINK_CURRENCIES,
  paymentLinkCreateSchema,
  paymentLinkForPackageSchema,
} from './schemas';

const ID = '11111111-1111-4111-8111-111111111111';
const BODY = {
  studentId: ID,
  kind: 'new',
  pricing: { tier: 'weekly' },
  amount: 250,
  currency: 'SAR',
  clientRequestId: ID,
};

describe('payment link commands', () => {
  it('a link: the package as the subscribe flow takes it plus a positive agreed amount', () => {
    expect(paymentLinkCreateSchema.safeParse(BODY).success).toBe(true);
    expect(
      paymentLinkCreateSchema.safeParse({ ...BODY, kind: 'renewal', startsOn: '2026-11-01' })
        .success,
    ).toBe(true);
    expect(paymentLinkCreateSchema.safeParse({ ...BODY, amount: 0 }).success).toBe(false);
    expect(paymentLinkCreateSchema.safeParse({ ...BODY, kind: 'gift' }).success).toBe(false);
    expect(paymentLinkCreateSchema.safeParse({ ...BODY, kind: undefined }).success).toBe(true); // the API derives it
    expect(paymentLinkCreateSchema.safeParse({ ...BODY, price: 1 }).success).toBe(false);
  });

  it('the subscribe step’s fields too: a teacher (uuid) and the lessons used before', () => {
    expect(
      paymentLinkCreateSchema.safeParse({
        ...BODY,
        teacherId: ID,
        alreadyStarted: true,
        lessonsUsedBefore: 3,
      }).success,
    ).toBe(true);
    expect(paymentLinkCreateSchema.safeParse({ ...BODY, teacherId: 'x' }).success).toBe(false);
    expect(paymentLinkCreateSchema.safeParse({ ...BODY, lessonsUsedBefore: -1 }).success).toBe(
      false,
    );
    expect(paymentLinkCreateSchema.safeParse({ ...BODY, phone: '+966501112223' }).success).toBe(
      false,
    );
  });

  it('link currencies: every catalog currency, nothing else', () => {
    const all = ['SAR', 'AED', 'QAR', 'KWD', 'OMR', 'USD'];
    expect(PAYMENT_LINK_CURRENCIES).toEqual(all);
    for (const c of all) expect(isLinkCurrency(c)).toBe(true);
    for (const c of ['EGP', 'BHD', 'qar', '']) expect(isLinkCurrency(c)).toBe(false);
  });
});

describe('a link for an existing package', () => {
  it('takes the package and the retry key only: the package sets price, currency and lessons', () => {
    const ok = { subscriptionId: ID, clientRequestId: ID };
    expect(paymentLinkForPackageSchema.safeParse(ok).success).toBe(true);
    for (const extra of [{ amount: 100 }, { currency: 'SAR' }, { pricing: { tier: 'weekly' } }])
      expect(paymentLinkForPackageSchema.safeParse({ ...ok, ...extra }).success).toBe(false);
    expect(paymentLinkForPackageSchema.safeParse({ clientRequestId: ID }).success).toBe(false);
    expect(paymentLinkForPackageSchema.safeParse({ ...ok, subscriptionId: 'x' }).success).toBe(
      false,
    );
  });
});
