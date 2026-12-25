import type { StaffPatch } from '@ab/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { staffApp, type StaffApp } from '@/modules/people/staff/records/tests/staff-records.fakes';
import { ID, person } from '@/modules/people/staff/records/tests/staff-records.rows';

// Whose row it is decides who reads its papers as their own (docs/81-hr.md §4).

const NEXT_LOGIN = 'a0000000-0000-4000-8000-000000000007';
const NEXT_TEACHER = 'f5000000-0000-4000-8000-000000000002';
const REFUSED = {
  status: 403,
  body: { code: 'permission_not_held', permission: 'staff.papers' },
};

const OWN = person();
const TEACHER = person({ teacher_id: ID.teacher, profile_id: ID.login });
const WITHOUT_LOGIN = person({ teacher_id: ID.teacher });
const ONLY_LOGIN = person({ profile_id: ID.login });

type Links = Pick<StaffPatch, 'teacher_id' | 'profile_id' | 'own_name'>;

describe('giving a staff row another login', () => {
  let t: StaffApp;
  beforeAll(async () => {
    t = await staffApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.reset();
    t.members.insert.mockResolvedValue(ID.member);
    t.people.person.mockResolvedValue(OWN);
    t.holds('staff.read', 'staff.write');
  });

  const token = 'person' as const;
  const patch = (links: Links) =>
    t.call({
      ...{ method: 'PATCH', url: `/hr/staff/${ID.member}`, token },
      body: { ...links, version: 1 },
    });

  it.each([
    ['a login to somebody without a link', OWN, { profile_id: NEXT_LOGIN }],
    ['a teacher to somebody without a link', OWN, { teacher_id: ID.teacher }],
    ['another login', ONLY_LOGIN, { profile_id: NEXT_LOGIN }],
    ['another teacher', TEACHER, { teacher_id: NEXT_TEACHER }],
    ['the login of a teacher who had none', WITHOUT_LOGIN, { profile_id: NEXT_LOGIN }],
    ['another login beside the same teacher', TEACHER, { ...TEACHER, profile_id: NEXT_LOGIN }],
  ])('staff.write alone is refused: %s', async (_, stored, { teacher_id, profile_id }: Links) => {
    t.people.person.mockResolvedValue(stored);
    expect(await patch({ teacher_id, profile_id })).toMatchObject(REFUSED);
    expect(t.members.linkProblem).not.toHaveBeenCalled();
    expect(t.members.update).not.toHaveBeenCalled();
    expect(t.audit.record).not.toHaveBeenCalled();
  });

  it('goes through with staff.papers', async () => {
    t.holds('staff.read', 'staff.write', 'staff.papers');
    expect((await patch({ profile_id: NEXT_LOGIN })).status).toBe(200);
    expect(t.members.update).toHaveBeenCalledOnce();
  });

  it.each([
    ['clearing the links', { teacher_id: null, profile_id: null, own_name: 'هدى سمير' }],
    ['the same teacher again', { teacher_id: ID.teacher }],
    ['the same login again', { profile_id: ID.login }],
  ])('needs nothing more for %s', async (_, links: Links) => {
    t.people.person.mockResolvedValue(TEACHER);
    expect((await patch(links)).status).toBe(200);
    expect(t.members.update).toHaveBeenCalledOnce();
  });

  it('a new person may be given a login: there are no papers yet', async () => {
    const added = { method: 'POST', url: '/hr/staff', body: { profile_id: NEXT_LOGIN } } as const;
    expect((await t.call({ ...added, token })).status).toBe(201);
    expect(t.members.insert).toHaveBeenCalledOnce();
  });
});
