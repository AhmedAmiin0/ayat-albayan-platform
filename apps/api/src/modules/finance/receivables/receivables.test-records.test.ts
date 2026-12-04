import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ReceivablesRepo } from './receivables.repo';

// docs/65 DATA-6: a test student's package is never owed money in the receivables totals.

const row = (id: string) => ({
  id,
  price: '100',
  currency: 'SAR',
  starts_on: '2026-11-01',
  status: 'unpaid',
  cancel_kind: null,
  stop_owed_amount: null,
  student: { id: `st-${id}`, code: null, name: 'طالب', guardian: null },
});

describe('ReceivablesRepo leaves test students out', () => {
  it('joins the student as inner and keeps only rows not flagged as tests', async () => {
    const { db, calls, argsOf } = fakeDb({ subscriptions: [{ data: [row('a')] }] });
    const out = await new ReceivablesRepo(db).packages();
    expect(out.map((p) => p.id)).toEqual(['a']);
    expect(String(argsOf('subscriptions', 'select')?.[0])).toContain('student:students!inner(');
    expect(calls).toContainEqual({
      table: 'subscriptions',
      method: 'eq',
      args: ['student.is_test', false],
    });
  });

  it('a package with no student row is still dropped', async () => {
    const { db } = fakeDb({ subscriptions: [{ data: [{ ...row('b'), student: null }] }] });
    expect(await new ReceivablesRepo(db).packages()).toEqual([]);
  });
});
