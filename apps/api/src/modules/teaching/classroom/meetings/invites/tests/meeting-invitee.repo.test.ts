import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { MeetingInviteeRepo } from '@/modules/teaching/classroom/meetings/invites/meeting-invitee.repo';

const DUPLICATE = { status: 409, body: { message: 'duplicate' } };
const FAILED = { status: 500, body: 'db error XX000: boom' };
describe('MeetingInviteeQueries.teacherStudentIds (owner 2026-10-15)', () => {
  it('the teacher’s own students, never the not-subscribed ones (new, trial, pending_subscription)', async () => {
    const f = fakeDb({ teachers: [{ data: { id: 't1' } }], students: [{ data: [{ id: 's1' }] }] });
    expect(await new MeetingInviteeRepo(f.db).teacherStudentIds('p1')).toEqual(['s1']);
    expect(f.argsOf('students', 'eq')).toEqual(['teacher_id', 't1']);
    expect(f.argsOf('students', 'not')).toEqual([
      'status',
      'in',
      '(new,trial,pending_subscription)',
    ]);
  });

  it('no teacher row → no students read', async () => {
    const f = fakeDb({ teachers: [{ data: null }] });
    expect(await new MeetingInviteeRepo(f.db).teacherStudentIds('p1')).toEqual([]);
    expect(f.calls.some((c) => c.table === 'students')).toBe(false);
  });
});

describe('MeetingInviteeQueries.guardianByPhone (a typed number)', () => {
  it('a family’s second number is that family (name and tz); unknown → null', async () => {
    const family = { id: 'g1', name: 'أم سهيلة', tz: 'Asia/Riyadh', phone_e164: '+966551110000' };
    const f = fakeDb({ guardian_phones: [{ data: { guardian: family } }, { data: null }] });
    const q = new MeetingInviteeRepo(f.db);
    expect(await q.guardianByPhone('+966552220000')).toEqual({
      id: 'g1',
      name: 'أم سهيلة',
      tz: 'Asia/Riyadh',
    });
    expect(await q.guardianByPhone('+966559990000')).toBeNull();
  });
});

describe('MeetingInviteeRepo.isTeacher: whose app opens a /join/ link', () => {
  const asked = (f: ReturnType<typeof fakeDb>) =>
    f.calls.filter((c) => c.table === 'teachers' && c.method !== 'limit').map((c) => c.args);

  it('an active teacher with an enabled teacher login, by the login or the number', async () => {
    const f = fakeDb({ teachers: [{ data: [{ id: 't1' }] }] });
    const invitee = { profile_id: 'p1', phone_e164: null };
    expect(await new MeetingInviteeRepo(f.db).isTeacher(invitee)).toBe(true);
    expect(asked(f)).toContainEqual(['profile_id', 'p1']);
    expect(asked(f)).toContainEqual(['status', 'active']);
    expect(asked(f)).toContainEqual(['login.role', 'teacher']);
    expect(asked(f)).toContainEqual(['login.disabled_at', null]);
    const typed = fakeDb({ teachers: [{ data: [] }] });
    const number = { profile_id: null, phone_e164: '+201000000101' };
    expect(await new MeetingInviteeRepo(typed.db).isTeacher(number)).toBe(false);
    expect(asked(typed)).toContainEqual(['phone_e164', '+201000000101']);
  });

  it('an invitee with neither is nobody’s teacher, with no read', async () => {
    const f = fakeDb({});
    const invitee = { profile_id: null, phone_e164: null };
    expect(await new MeetingInviteeRepo(f.db).isTeacher(invitee)).toBe(false);
    expect(f.trips).toEqual([]);
  });
});

describe('MeetingInviteeRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ profiles: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new MeetingInviteeRepo(db).staff({ q: 'x' }))).toEqual(
      DUPLICATE,
    );
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ profiles: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new MeetingInviteeRepo(db).staff({ q: 'x' }))).toEqual(FAILED);
  });
});
