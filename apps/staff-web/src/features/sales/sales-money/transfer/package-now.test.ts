import { describe, expect, it } from 'vitest';
import { OPEN_SUB, paymentView } from '@/features/sales/sales-money/sales-money-fixture';
import { isBookedAsSent, offeredWith, packageNow } from './package-now';
import type { SentTransfer } from './transfer.types';

const PAID_80 = { ...OPEN_SUB, paid: 80, due: 210 };
const OTHER = { ...OPEN_SUB, id: 'other' };

/** A transfer of `amount` that went out while nothing was paid, answered with `booked`. */
const sent = (amount: number, booked?: number): SentTransfer => ({
  id: 1,
  asked: true,
  mayBeThis: true,
  bookedBy: [],
  status: booked === undefined ? 'error' : 'success',
  error: null,
  answer: booked === undefined ? undefined : { ...paymentView(), amount: booked },
  input: {
    sub: OPEN_SUB,
    amount,
    form: { amount: `${amount}`, day: '2026-10-12', note: '' },
    attachments: [],
  },
  mark: {
    target: 'sales-payment',
    clientRequestId: 'r1',
    form: Symbol('form'),
    standing: 0,
  },
});

describe('packageNow: the package on the form', () => {
  it('is the one the family lists while the form has sent nothing', () => {
    expect(packageNow(PAID_80, undefined)).toBe(PAID_80);
    expect(packageNow(undefined, undefined)).toBeUndefined();
  });

  it('stays when an unanswered transfer has taken it off the list', () => {
    expect(packageNow(undefined, sent(290))).toBe(OPEN_SUB);
  });

  it('counts what is booked until the list counts it, or more', () => {
    expect(packageNow(OPEN_SUB, sent(65, 80))).toEqual(PAID_80);
    expect(packageNow(undefined, sent(65, 80))).toEqual(PAID_80);
    expect(packageNow(PAID_80, sent(65, 80))).toBe(PAID_80);
    const more = { ...PAID_80, paid: 100, due: 190 };
    expect(packageNow(more, sent(65, 80))).toBe(more);
  });

  it('is the listed one once the list was read after the answer: that may be refunded since', () => {
    expect(packageNow(OPEN_SUB, sent(65, 80), true)).toBe(OPEN_SUB);
    expect(packageNow(undefined, sent(65, 80), true)).toEqual(PAID_80);
  });

  it('owes nothing, not less, after more than its price is booked', () => {
    expect(packageNow(OPEN_SUB, sent(65, 300))).toMatchObject({ paid: 300, due: 0 });
  });
});

describe('offeredWith: the packages to pick from', () => {
  it('shows the one on the form as it stands now, in its place', () => {
    expect(offeredWith([OTHER, OPEN_SUB], PAID_80)).toEqual([OTHER, PAID_80]);
    expect(offeredWith([OTHER], undefined)).toEqual([OTHER]);
  });

  it('keeps it when the family no longer lists it', () => {
    expect(offeredWith([OTHER], PAID_80)).toEqual([PAID_80, OTHER]);
  });
});

describe('isBookedAsSent: whether the answer is this transfer', () => {
  it('is not with another amount or currency than the one sent', () => {
    const { input } = sent(80);
    const booked = { ...paymentView(), amount: 80, currency: OPEN_SUB.currency };
    expect(isBookedAsSent(booked, input)).toBe(true);
    expect(isBookedAsSent({ ...booked, amount: 65 }, input)).toBe(false);
    expect(isBookedAsSent({ ...booked, currency: 'USD' }, input)).toBe(false);
  });
});
