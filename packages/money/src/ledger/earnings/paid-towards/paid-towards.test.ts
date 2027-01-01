import { describe, expect, it } from 'vitest';
import { paidTowards } from './paid-towards';

const payment = { amount: 30, voided_at: null };
const sent = (amount: number, ...ids: string[]) => ({
  amount,
  earningIds: ids.length > 0 ? ids : undefined,
});

describe('paidTowards', () => {
  it('is the payment when a send of it shares a session, in whatever order', () => {
    const sends = [sent(30, 'e1', 'e2')];
    expect(paidTowards({ payment, sends, earningIds: ['e3', 'e2'] })).toBe(30);
  });

  it('is nothing when it was for other sessions alone', () => {
    expect(paidTowards({ payment, sends: [sent(30, 'e1')], earningIds: ['e2'] })).toBe(0);
  });

  it('a send without ticks pays for any session, and any payment for all that is owed', () => {
    expect(paidTowards({ payment, sends: [sent(30)], earningIds: ['e2'] })).toBe(30);
    expect(paidTowards({ payment, sends: [sent(30, 'e1')], earningIds: undefined })).toBe(30);
  });

  it('a send of another amount did not book it', () => {
    const sends = [sent(30, 'e1'), sent(50, 'e2')];
    expect(paidTowards({ payment, sends, earningIds: ['e2'] })).toBe(0);
  });

  it('a voided payment took nothing off', () => {
    const voided = { ...payment, voided_at: '2026-09-05T10:00:00Z' };
    expect(paidTowards({ payment: voided, sends: [sent(30)], earningIds: ['e1'] })).toBe(0);
  });
});
