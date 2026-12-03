import { learnServerTime } from '@ab/client-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { paidAtFor } from '@/features/finance/payments/api';
import { currentMonth } from '@/features/finance/payouts/api';
import { broughtAtOf } from '@/features/people/assistants/students/brought-at';
import { formatAge } from '@/features/sales/leads/format';
import { paidAtDay } from '@/features/finance/payments/record/pay-day';

// The PC says 31 October, 23:30 in Riyadh; the API's Date header says 1 November, 01:30.
const DEVICE = Date.parse('2026-10-31T20:30:00.000Z');
const SERVER = 'Sat, 31 Oct 2026 22:30:00 GMT';

beforeEach(() => {
  vi.useFakeTimers({ now: DEVICE });
  learnServerTime(SERVER, DEVICE);
});

afterEach(() => {
  learnServerTime(new Date(DEVICE).toUTCString(), DEVICE);
  vi.useRealTimers();
});

describe('pay days and months read the server clock (docs/57 R16)', () => {
  it('today is the server day, not the PC day', () => {
    expect(paidAtDay()).toBe('2026-11-01');
  });

  it('a payment made today is paid at the server time', () => {
    expect(paidAtFor('2026-11-01')).toBe('2026-10-31T22:30:00.000Z');
  });

  it('the server day is still today, not a future day', () => {
    expect(paidAtFor('2026-10-31')).toBe('2026-10-31T09:00:00.000Z');
  });

  it('the payroll month is the server month', () => {
    expect(currentMonth()).toBe('2026-11');
  });

  it('a student brought today is stamped at the server time', () => {
    expect(broughtAtOf('2026-11-01')).toEqual({ broughtAt: '2026-10-31T22:30:00.000Z' });
  });

  it('a lead age counts from the server time', () => {
    expect(formatAge('2026-10-31T19:30:00.000Z')).toContain('3');
  });
});
