import { describe, expect, it } from 'vitest';
import { sameEntry } from './same-entry';

const BOOKED = { amount: 70, currency: 'SAR', method: 'bank', paidAt: '2026-10-01T09:00:00Z' };

describe('sameEntry: a repeated send is about the payment that its id booked', () => {
  it.each([
    ['all the same', {}],
    ['later on the same day in Riyadh', { paidAt: '2026-10-01T20:59:00Z' }],
    ['a method that is not asked', { method: undefined }],
    ['a day that is not said', { paidAt: undefined }],
  ])('%s: yes', (_what, change) => {
    expect(sameEntry(BOOKED, { ...BOOKED, ...change })).toBe(true);
  });

  it.each([
    ['another amount', { amount: 65 }],
    ['another currency', { currency: 'EGP' }],
    ['another method', { method: 'cash' }],
    ['the next day in Riyadh', { paidAt: '2026-10-01T21:00:00Z' }],
  ])('%s: no', (_what, change) => {
    expect(sameEntry(BOOKED, { ...BOOKED, ...change })).toBe(false);
  });
});
