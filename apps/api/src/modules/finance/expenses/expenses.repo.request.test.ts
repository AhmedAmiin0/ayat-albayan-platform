import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ExpensesRepo } from './expenses.repo';

// Postgres names the unique index in its message (migration 20261229000550).
const raced = {
  code: '23505',
  message: 'duplicate key value violates unique constraint "expenses_client_request_id_key"',
};

const MIGRATION = '../../packages/db/supabase/migrations/20261229000550_expense_request_id.sql';

describe('ExpensesRepo and the expense form key (rule 8)', () => {
  it('the unique index is named so its violation message mentions client_request_id', () => {
    expect(readFileSync(MIGRATION, 'utf8')).toContain('expenses_client_request_id_key');
  });

  it('insert: a retry that raced the first save is null, so the service returns the winner', async () => {
    const { db } = fakeDb({ expenses: [{ error: raced }] });
    expect(
      await new ExpensesRepo(db).insert({ month: '2026-09-01', category: 'ads', amount: 1 }),
    ).toBeNull();
  });

  it('byRequest: one row by its client_request_id, an explicit column list', async () => {
    const row = { id: 'e1' };
    const { db, calls } = fakeDb({ expenses: [{ data: row }] });
    expect(await new ExpensesRepo(db).byRequest('k1')).toBe(row);
    const select = calls.find((c) => c.method === 'select')?.args[0];
    expect(select).not.toBe('*');
    expect(select).toContain('client_request_id');
    expect(calls.filter((c) => c.method === 'eq').map((c) => c.args)).toEqual([
      ['client_request_id', 'k1'],
    ]);
  });
});
