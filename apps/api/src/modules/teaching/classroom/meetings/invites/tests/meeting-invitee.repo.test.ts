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

describe('MeetingInviteeRepo.teachersAmong: whose app opens a /join/ link', () => {
  const NUMBER = '+201000000101';
  const teacher = { profile_id: 'p1', phone_e164: '+201000000109' };
  const asked = (f: ReturnType<typeof fakeDb>) => f.calls.map((c) => c.args);

  it('active teachers with an enabled teacher login, by login or number, in one read', async () => {
    const f = fakeDb({ teachers: [{ data: [teacher, { profile_id: 'p9', phone_e164: NUMBER }] }] });
    const people = { profileIds: ['p1', 'p2'], phones: [NUMBER, '+201000000102'] };
    const found = await new MeetingInviteeRepo(f.db).teachersAmong(people);
    const known = [...people.profileIds, ...people.phones].map((key) => found.has(key));
    expect(known).toEqual([true, false, true, false]);
    expect(f.trips).toEqual(['teachers']);
    const either = `profile_id.in.(p1,p2),phone_e164.in.(${NUMBER},+201000000102)`;
    expect(f.argsOf('teachers', 'or')).toEqual([either]);
    expect(asked(f)).toContainEqual(['status', 'active']);
    expect(asked(f)).toContainEqual(['login.role', 'teacher']);
    expect(asked(f)).toContainEqual(['login.disabled_at', null]);
    expect(f.argsOf('teachers', 'limit')).toEqual([4]);
  });

  it('a teacher with no number on record is found by the login alone', async () => {
    const f = fakeDb({ teachers: [{ data: [{ profile_id: 'p1', phone_e164: null }] }] });
    const people = { profileIds: ['p1'], phones: [] };
    expect(await new MeetingInviteeRepo(f.db).teachersAmong(people)).toEqual(new Set(['p1']));
    expect(f.argsOf('teachers', 'or')).toEqual(['profile_id.in.(p1)']);
  });

  it('nobody to ask about: nobody’s teacher, with no read', async () => {
    const f = fakeDb({});
    const nobody = { profileIds: [], phones: [] };
    expect(await new MeetingInviteeRepo(f.db).teachersAmong(nobody)).toEqual(new Set());
    expect(f.trips).toEqual([]);
  });

  it('a failed read rejects: an unknown answer is never «not a teacher»', async () => {
    const { db } = fakeDb({ teachers: [{ error: PG_ERRORS.other }] });
    const people = { profileIds: ['p1'], phones: [] };
    expect(await answerOfRejection(new MeetingInviteeRepo(db).teachersAmong(people))).toEqual(
      FAILED,
    );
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
