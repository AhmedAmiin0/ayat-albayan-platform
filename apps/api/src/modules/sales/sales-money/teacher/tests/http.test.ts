import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { STUDENT_ID } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { resetMocks, SALES_A, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { salesMoneyApp } from '@/modules/sales/sales-money/tests/sales-money.test-app';
import { badRequest, conflict } from '@/common/http/errors';
import { CREATE, salesDefaults } from '@/modules/sales/sales-money/tests/sales-money.fakes';
import { SalesMoney } from '@/modules/sales/sales-money/sales-money.service';
import { SalesTeacherAssign } from '@/modules/sales/sales-money/teacher/sales-teacher-assign';

const TEACHER = '7a000000-0000-4000-8000-000000000001';

// Saved via assign_student_teacher (audited, no-op when unchanged), own students only.
describe('POST /sales/subscriptions with teacherId; GET /sales/subscriptions/teachers', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof salesMoneyApp>>['call'];
  let assign: MockInstance<SalesTeacherAssign['assign']>;
  let ensure: MockInstance<SalesTeacherAssign['ensure']>;
  let options: MockInstance<SalesTeacherAssign['options']>;
  let subscribe: MockInstance<SalesMoney['subscribe']>;

  beforeAll(async () => {
    ({ app, m, call } = await salesMoneyApp());
    const service = app.get(SalesTeacherAssign);
    assign = vi.spyOn(service, 'assign').mockResolvedValue(true);
    options = vi.spyOn(service, 'options').mockResolvedValue([{ id: TEACHER, name: 'أبرار' }]);
    ensure = vi.spyOn(service, 'ensure').mockResolvedValue(undefined);
    subscribe = vi.spyOn(app.get(SalesMoney), 'subscribe');
  });
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    salesDefaults(m);
    assign.mockClear();
    ensure.mockClear();
    subscribe.mockClear();
  });

  it('a teacher gone inactive: 400 teacher_not_found before any package is made', async () => {
    ensure.mockRejectedValueOnce(badRequest('teacher_not_found'));
    const res = await call({ method: 'POST', url: '/sales/subscriptions', token: 'salesA', body: { ...CREATE, teacherId: TEACHER } });
    expect([res.statusCode, res.json().code]).toEqual([400, 'teacher_not_found']);
    expect(subscribe).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
  });

  it('a man for a girl: 409 gender_rule before any package is made (R-OPEN)', async () => {
    ensure.mockRejectedValueOnce(conflict('gender_rule'));
    const res = await call({ method: 'POST', url: '/sales/subscriptions', token: 'salesA', body: { ...CREATE, teacherId: TEACHER } });
    expect([res.statusCode, res.json().code]).toEqual([409, 'gender_rule']);
    expect(ensure).toHaveBeenLastCalledWith({ studentId: STUDENT_ID, teacherId: TEACHER });
    expect(subscribe).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
  });

  it('the choices for one student: hers only, and the student reaches the list', async () => {
    const url = `/sales/subscriptions/teachers?studentId=${STUDENT_ID}`;
    expect((await call({ method: 'GET', url, token: 'salesA' })).statusCode).toBe(200);
    expect(options).toHaveBeenLastCalledWith({ studentId: STUDENT_ID });
    options.mockClear();
    const other = await call({ method: 'GET', url, token: 'salesB' });
    expect([other.statusCode, other.json().code]).toEqual([403, 'not_your_student']);
    expect(options).not.toHaveBeenCalled();
  });

  it('the package is made, then her pick is saved as the student’s teacher, she is the actor', async () => {
    const res = await call({ method: 'POST', url: '/sales/subscriptions', token: 'salesA', body: { ...CREATE, teacherId: TEACHER } });
    expect(res.statusCode).toBe(201);
    expect(assign).toHaveBeenCalledWith({ studentId: STUDENT_ID, teacherId: TEACHER, actorId: SALES_A.id });
  });

  it('no teacherId (an older app): the package only, the teacher stays', async () => {
    expect((await call({ method: 'POST', url: '/sales/subscriptions', token: 'salesA', body: CREATE })).statusCode).toBe(201);
    expect(assign).not.toHaveBeenCalled();
  });

  it('another assistant’s student: 403 not_your_student, nothing assigned; a bad id is 400', async () => {
    const res = await call({ method: 'POST', url: '/sales/subscriptions', token: 'salesB', body: { ...CREATE, teacherId: TEACHER } });
    expect([res.statusCode, res.json().code]).toEqual([403, 'not_your_student']);
    // A refused teacher would tell that she is a girl.
    expect(ensure).not.toHaveBeenCalled();
    expect((await call({ method: 'POST', url: '/sales/subscriptions', token: 'salesA', body: { ...CREATE, teacherId: 'x' } })).statusCode).toBe(400);
    expect(assign).not.toHaveBeenCalled();
  });

  it('the choices: the active teachers, names only; the subscribe permission guards them', async () => {
    const res = await call({ method: 'GET', url: '/sales/subscriptions/teachers', token: 'salesA' });
    expect([res.statusCode, res.json()]).toEqual([200, [{ id: TEACHER, name: 'أبرار' }]]);
    expect((await call({ method: 'GET', url: '/sales/subscriptions/teachers', token: 'teacher' })).statusCode).toBe(403);
  });
});
