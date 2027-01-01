import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { earning, TEACHER } from './earnings.fakes';
import { EarningsRepo } from './earnings.repo';

const V = 'v_teacher_countable_earnings';
const err = (code: string, message: string) => ({ code, message });

describe('EarningsQueries', () => {
  it('sessions: the teacher’s rows, the unpaid alias is earned + partially_paid, newest first', async () => {
    const { db, calls } = fakeDb({ [V]: [{ data: [], count: 0 }] });
    await new EarningsRepo(db).sessions(TEACHER, { status: 'unpaid', page: 2, pageSize: 10 });
    const on = (m: string) => calls.filter((c) => c.method === m).map((c) => c.args);
    expect(on('eq')).toEqual([['teacher_id', TEACHER]]);
    expect(on('in')).toEqual([['status', ['earned', 'partially_paid']]]);
    expect(on('range')).toEqual([[10, 19]]);
  });

  it('forPayment: ticked ids stay inside the teacher’s own rows; no ids → unpaid only', async () => {
    const a = fakeDb({ [V]: [{ data: [] }] });
    await new EarningsRepo(a.db).forPayment(TEACHER, ['x']);
    expect(a.calls.filter((c) => c.method === 'eq').map((c) => c.args)).toEqual([['teacher_id', TEACHER]]);
    expect(a.argsOf(V, 'in')).toEqual(['id', ['x']]);
    const b = fakeDb({ [V]: [{ data: [] }] });
    await new EarningsRepo(b.db).forPayment(TEACHER, undefined);
    expect(b.argsOf(V, 'in')).toEqual(['status', ['earned', 'partially_paid']]);
  });

  it('money reads every page of 1000', async () => {
    const page = Array.from({ length: 1000 }, (_, i) => ({
      id: String(i),
      amount: 1,
      paid_amount: 0,
    }));
    const { db } = fakeDb({ [V]: [{ data: page }, { data: [earning(1)] }] });
    expect(await new EarningsRepo(db).money(TEACHER)).toHaveLength(1001);
  });

  it('balance, sessions and allocation read only the countable view (subscribed students)', async () => {
    const t = 'teacher_session_earnings';
    const a = fakeDb({ [V]: [{ data: [] }, { data: [], count: 0 }, { data: [] }] });
    const q = new EarningsRepo(a.db);
    await q.money(TEACHER);
    await q.sessions(TEACHER, { page: 1, pageSize: 10 });
    await q.forPayment(TEACHER, undefined);
    expect([...new Set(a.calls.filter((c) => c.method === 'select').map((c) => c.table))]).toEqual([V]);
    expect(a.calls.some((c) => c.table === t)).toBe(false);
  });

  it('sessions attach the student names of the page lessons', async () => {
    const { db } = fakeDb({
      [V]: [{ data: [earning(1)], count: 1 }],
      lesson_students: [{ data: [{ lesson_id: earning(1).lesson_id, student: { name: 'سهيلة' } }] }],
    });
    const page = await new EarningsRepo(db).sessions(TEACHER, { page: 1, pageSize: 10 });
    expect(page.items[0]?.lesson?.lesson_students).toEqual([{ student: { name: 'سهيلة' } }]);
  });

  it('record maps the raised codes to HTTP errors', async () => {
    const q = (e: ReturnType<typeof err>) => new EarningsRepo(fakeDb({ 'rpc:record_teacher_payment': [{ error: e }] }).db).record({});
    await expect(q(err('P0001', 'overpayment'))).rejects.toMatchObject({ status: 409 });
    await expect(q(err('P0001', 'allocation_mismatch'))).rejects.toMatchObject({ status: 400 });
    await expect(q(err('P0001', 'earning_not_found'))).rejects.toMatchObject({ status: 404 });
    await expect(q(err('XX000', 'boom'))).rejects.toThrow('db error');
  });

  it('record returns the payment id and whether it was a replay', async () => {
    const { db } = fakeDb({ 'rpc:record_teacher_payment': [{ data: { payment_id: 'p', replayed: true } }] });
    expect(await new EarningsRepo(db).record({})).toEqual({ payment_id: 'p', replayed: true });
  });

  it('addReceipt writes only on a payment that has none', async () => {
    const t = 'teacher_payments';
    const { db, argsOf } = fakeDb({ [t]: [{ data: null }, { error: err('XX000', 'boom') }] });
    const repo = new EarningsRepo(db);
    await repo.addReceipt('p', 't/late.png');
    expect(argsOf(t, 'update')).toEqual([{ receipt_path: 't/late.png' }]);
    expect(argsOf(t, 'eq')).toEqual(['id', 'p']);
    expect(argsOf(t, 'is')).toEqual(['receipt_path', null]);
    await expect(repo.addReceipt('p', 't/late.png')).rejects.toThrow('db error');
  });

  it('paidOnLessons sums piasters per lesson, in chunks of 100 ids', async () => {
    const ids = Array.from({ length: 150 }, (_, i) => `l${i}`);
    const rows = [{ data: [{ lesson_id: 'l1', paid_amount: 0.1 }] }, { data: [{ lesson_id: 'l1', paid_amount: 0.2 }] }];
    const { db, trips } = fakeDb({ teacher_session_earnings: rows });
    expect(await new EarningsRepo(db).paidOnLessons(ids)).toEqual(new Map([['l1', 30]]));
    expect(trips).toHaveLength(2);
  });
});
