import { describe, expect, it } from 'vitest';
import { uuidFor } from '@/modules/finance/stripe/links/link-ids';
import {
  cardPayment,
  idOf,
  isOurSession,
  isUnbrought,
  orphanText,
  pastIso,
  sessionMoney,
} from '@/modules/finance/stripe/webhook/paid-session';

const noRef = { client_reference_id: null, metadata: null };

describe('paid session helpers', () => {
  it('sessionMoney: the session currency upper case, else the link currency', () => {
    expect(sessionMoney({ amount_total: 12000, currency: 'sar' }, 'USD')).toEqual({
      amount: 120,
      currency: 'SAR',
    });
    expect(sessionMoney({ amount_total: null, currency: null }, 'usd')).toEqual({
      amount: 0,
      currency: 'USD',
    });
  });

  it('isOurSession: a link, a reference id or a link id in the metadata', () => {
    expect(isOurSession(noRef, { id: 'l1' })).toBe(true);
    expect(isOurSession({ ...noRef, client_reference_id: 'l1' }, null)).toBe(true);
    expect(isOurSession({ ...noRef, metadata: { payment_link_id: 'l1' } }, null)).toBe(true);
    expect(isOurSession({ client_reference_id: '', metadata: {} }, null)).toBe(false);
    expect(isOurSession(noRef, null)).toBe(false);
  });

  it('orphanText: amount, currency and session id; blank currency when Stripe sent none', () => {
    expect(orphanText({ id: 'cs_1', amount_total: 12000, currency: 'sar' })).toBe('120 SAR (cs_1)');
    expect(orphanText({ id: 'cs_2', amount_total: null, currency: null })).toBe('0  (cs_2)');
  });

  it('isUnbrought: nobody brought the student and no other priced package', () => {
    expect(isUnbrought({ broughtBy: null, priced: [] }, 's1')).toBe(true);
    expect(isUnbrought({ broughtBy: null, priced: ['s1'] }, 's1')).toBe(true);
    expect(isUnbrought({ broughtBy: null, priced: ['s0', 's1'] }, 's1')).toBe(false);
    expect(isUnbrought({ broughtBy: 'a1', priced: [] }, 's1')).toBe(false);
    expect(isUnbrought(null, 's1')).toBe(false);
  });

  it('idOf: a plain id, an expanded object, or null', () => {
    expect(idOf('pi_1')).toBe('pi_1');
    expect(idOf({ id: 'pi_2' })).toBe('pi_2');
    expect(idOf(null)).toBeNull();
  });

  it('pastIso: the event time, never later than now', () => {
    const now = new Date('2026-10-26T00:00:00Z');
    expect(pastIso(1_700_000_000, now)).toBe('2023-11-14T22:13:20.000Z');
    expect(pastIso(1_900_000_000, now)).toBe(now.toISOString());
  });

  it('cardPayment: one card payment keyed on the session', () => {
    const money = { amount: 120, currency: 'SAR' };
    const input = cardPayment({ subscriptionId: 'sub1', sessionId: 'cs_1', money, eventAt: 0 });
    expect(input).toEqual({
      subscriptionId: 'sub1',
      amount: 120,
      currency: 'SAR',
      kind: 'payment',
      method: 'card',
      paidAt: '1970-01-01T00:00:00.000Z',
      note: 'Stripe cs_1',
      clientRequestId: uuidFor('cs_1'),
    });
  });
});
