import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ExportsRepo } from '@/modules/reporting/exports/exports.repo';

const WINDOW = { from: new Date('2027-01-01T00:00:00Z'), to: new Date('2027-02-01T00:00:00Z') };
const ROW = { id: 'r1' };

/** One page with one row of `table`, and the filters and order it was asked with. */
function exporting(table: string) {
  const { db, calls } = fakeDb({ [table]: [{ data: [ROW] }] });
  const asked = () =>
    calls.filter((c) => !['select', 'range'].includes(c.method)).map((c) => [c.method, ...c.args]);
  const columns = () => String(calls.find((c) => c.method === 'select')?.args[0]);
  return { repo: new ExportsRepo(db), asked, columns };
}

const within = (column: string) => [
  ['gte', column, '2027-01-01T00:00:00.000Z'],
  ['lt', column, '2027-02-01T00:00:00.000Z'],
];

describe('ExportsRepo', () => {
  it('lessons: those of the window, with who stands in for whom', async () => {
    const t = exporting('lessons');
    expect(await t.repo.lessons(WINDOW)).toEqual([ROW]);
    expect(t.asked()).toEqual([...within('starts_at'), ['order', 'starts_at'], ['order', 'id']]);
    expect(t.columns()).toContain('teacher_id, stand_in_for');
    expect(t.columns()).toContain('moved_to:lessons!rescheduled_from_id(teacher_id, stand_in_for)');
  });

  it('payments: every one of the window without a filter', async () => {
    const t = exporting('payments');
    expect(await t.repo.payments(WINDOW)).toEqual([ROW]);
    expect(t.asked()).toEqual([...within('paid_at'), ['order', 'paid_at'], ['order', 'id']]);
  });

  it('payments: each filter of the page narrows them', async () => {
    const t = exporting('payments');
    await t.repo.payments(WINDOW, { studentId: 's1', method: 'cash', kind: 'refund' });
    expect(t.asked().filter(([method]) => method === 'eq')).toEqual([
      ['eq', 'subscription.student_id', 's1'],
      ['eq', 'method', 'cash'],
      ['eq', 'kind', 'refund'],
    ]);
  });

  it('students by code, and the pay of one month', async () => {
    const students = exporting('students');
    expect(await students.repo.students()).toEqual([ROW]);
    expect(students.asked()).toEqual([['order', 'code_seq']]);
    const payouts = exporting('teacher_payouts');
    expect(await payouts.repo.payouts('2027-01-01')).toEqual([ROW]);
    expect(payouts.asked()).toEqual([
      ['eq', 'month', '2027-01-01'],
      ['order', 'id'],
    ]);
  });
});
