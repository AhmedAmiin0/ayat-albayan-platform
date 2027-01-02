import { describe, expect, it } from 'vitest';
import { errorCode } from '@/common/http/errors';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { StaffMembersRepo } from '@/modules/people/staff/records/store/staff-members.repo';

const M1 = 'f4000000-0000-4000-8000-000000000001';
const ACTOR = 'a0000000-0000-4000-8000-000000000001';

const violates = (code: string, constraint: string): FakeResult => ({
  error: { code, message: `new row violates constraint "${constraint}"` },
});
const raised = (message: string): FakeResult => ({ error: { code: 'P0001', message } });

const insertWith = (result: FakeResult) =>
  new StaffMembersRepo(fakeDb({ staff_members: [result] }).db).insert({ own_name: 'أحد' }, ACTOR);
const answerOf = async (write: Promise<unknown>) => {
  const error: unknown = await write.then(() => undefined).catch((e: unknown) => e);
  const status = error instanceof Object && 'getStatus' in error ? error.getStatus : undefined;
  return [typeof status === 'function' ? status.call(error) : 500, errorCode(error)];
};

describe('StaffMembersRepo', () => {
  it.each([
    ['staff_members_teacher_id_key', [409, 'person_taken']],
    ['staff_members_profile_id_key', [409, 'person_taken']],
    ['staff_members_one_person', [409, 'person_taken']],
    ['staff_members_applicant_id_key', [409, 'person_taken']],
    ['staff_members_manager_check', [409, 'manager_circle']],
    ['staff_members_days_check', [400, 'end_before_start']],
    ['staff_members_department_id_fkey', [404, 'department_not_found']],
    ['staff_members_manager_id_fkey', [404, 'staff_not_found']],
    ['staff_members_teacher_id_fkey', [404, 'person_not_found']],
    ['staff_members_profile_id_fkey', [404, 'person_not_found']],
    ['staff_members_applicant_id_fkey', [404, 'person_not_found']],
  ])('answers %s with its own code', async (constraint, answer) => {
    expect(await answerOf(insertWith(violates('23505', constraint)))).toEqual(answer);
  });

  it.each(['login_mismatch', 'manager_circle'])('answers a raised %s with 409', async (code) => {
    expect(await answerOf(insertWith(raised(code)))).toEqual([409, code]);
  });

  it('changes a row only over the version that was read, and raises it', async () => {
    const { db, calls } = fakeDb({ staff_members: [{ data: [{ id: M1 }] }, { data: [] }] });
    const repo = new StaffMembersRepo(db);
    const change = { id: M1, version: 4, patch: { job_title: 'محاسبة' } };
    expect(await repo.update(change)).toBe(true);
    expect(await repo.update(change)).toBe(false);
    expect(calls.slice(0, 4).map((c) => [c.method, ...c.args])).toEqual([
      ['update', { job_title: 'محاسبة', version: 5 }],
      ['eq', 'id', M1],
      ['eq', 'version', 4],
      ['select', 'id'],
    ]);
  });

  it.each([
    ['holds a contract, paper or opening', 'staff_papers_member_id_fkey'],
    ['leads a department', 'staff_departments_leader_id_fkey'],
  ])('says a row is not empty when it %s', async (_when, named) => {
    const held = violates('23503', named);
    const { db } = fakeDb({ staff_members: [held] });
    expect(await answerOf(new StaffMembersRepo(db).remove(M1))).toEqual([409, 'not_empty']);
  });

  it.each([true, false])('ends the work only over the version that was read: %s', async (data) => {
    const { db, argsOf } = fakeDb({ 'rpc:staff_end_work': [{ data }] });
    const end = { id: M1, version: 4, day: '2026-12-31', kind: 'resigned' as const };
    expect(await new StaffMembersRepo(db).end(end)).toBe(data);
    expect(argsOf('rpc:staff_end_work', 'rpc')).toEqual([
      { p_member: M1, p_version: 4, p_day: '2026-12-31', p_kind: 'resigned' },
    ]);
  });

  it('takes an end back only over the version that was read', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:staff_undo_end': [{ data: true }] });
    expect(await new StaffMembersRepo(db).undoEnd({ id: M1, version: 4 })).toBe(true);
    expect(argsOf('rpc:staff_undo_end', 'rpc')).toEqual([{ p_member: M1, p_version: 4 }]);
  });

  it('asks the database whether a teacher and a login are one person', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:staff_link_problem': [{ data: 'login_mismatch' }] });
    const link = { teacher_id: 't', profile_id: 'p' };
    expect(await new StaffMembersRepo(db).linkProblem(link)).toBe('login_mismatch');
    expect(argsOf('rpc:staff_link_problem', 'rpc')).toEqual([{ p_teacher: 't', p_login: 'p' }]);
  });
});
