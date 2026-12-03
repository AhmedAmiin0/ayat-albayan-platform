import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { paymentsQuery, payoutMonth } from '@/modules/reporting/exports/export-query';

function codeOf(run: () => unknown): unknown {
  try {
    run();
  } catch (e) {
    return e instanceof HttpException ? e.getResponse() : e;
  }
  return undefined;
}

describe('export queries: each route keeps its own 400 codes', () => {
  it('payments: the range and the page filters, read from one query', () => {
    const q = { from: '2026-10-01', to: '2026-10-31', method: 'cash' };
    expect(paymentsQuery(q)).toEqual({
      range: { from: '2026-10-01', to: '2026-10-31' },
      filter: { method: 'cash' },
    });
  });

  it('payments: a bad range answers its range code before the filter is read', () => {
    const q = { from: '2025-01-01', to: '2026-10-01', method: 'nope' };
    expect(codeOf(() => paymentsQuery(q))).toMatchObject({ code: 'range_too_large' });
  });

  it('payments: a good range with a bad filter is the validation envelope', () => {
    const q = { from: '2026-10-01', to: '2026-10-31', method: 'nope' };
    expect(codeOf(() => paymentsQuery(q))).toMatchObject({ message: 'validation_failed' });
  });

  it('payouts: the month of a valid query', () => {
    expect(payoutMonth({ month: '2026-11' })).toBe('2026-11');
  });

  it('payouts: a bad or missing month is invalid_month', () => {
    expect(codeOf(() => payoutMonth({ month: '2026-13' }))).toMatchObject({
      code: 'invalid_month',
    });
    expect(codeOf(() => payoutMonth({}))).toMatchObject({ code: 'invalid_month' });
  });
});
