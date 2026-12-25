import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { conflict } from '@/common/http/errors';
import {
  staffApp,
  USERS,
  type StaffApp,
} from '@/modules/people/staff/records/tests/staff-records.fakes';
import { ID, person } from '@/modules/people/staff/records/tests/staff-records.rows';

const URL = `/hr/staff/${ID.member}`;
const PHONE = '+966500000102';
const ACTOR = USERS.admin.id;

describe('writing a staff file', () => {
  let t: StaffApp;
  beforeAll(async () => {
    t = await staffApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.reset();
    t.people.person.mockResolvedValue(person());
    t.members.insert.mockResolvedValue(ID.member);
  });

  const create = (body: object) => t.call({ method: 'POST', url: '/hr/staff', body });
  const patch = (body: object) => t.call({ method: 'PATCH', url: URL, body });
  const remove = () => t.call({ method: 'DELETE', url: URL });
  const nothingWritten = () => {
    for (const write of [t.members.insert, t.members.update, t.members.remove, t.audit.record])
      expect(write).not.toHaveBeenCalled();
  };

  it('adds a teacher and answers the new file', async () => {
    const added = await create({ teacher_id: ID.teacher, department_id: ID.department });
    expect(added).toMatchObject({ status: 201, body: { id: ID.member, version: 1 } });
    const link = { teacher_id: ID.teacher, profile_id: null };
    expect(t.members.linkProblem).toHaveBeenCalledWith(link);
    const row = { teacher_id: ID.teacher, department_id: ID.department };
    expect(t.members.insert).toHaveBeenCalledWith(row, ACTOR);
  });

  it('adds somebody with neither link without asking about one', async () => {
    expect((await create({ own_name: 'خالد يونس', own_phone_e164: PHONE })).status).toBe(201);
    expect(t.members.linkProblem).not.toHaveBeenCalled();
  });

  it.each([
    ['not_found', { status: 404, body: { code: 'person_not_found' } }],
    ['login_mismatch', { status: 409, body: { code: 'login_mismatch' } }],
  ] as const)('refuses a link that is %s and writes nothing', async (problem, answer) => {
    t.members.linkProblem.mockResolvedValue(problem);
    expect(await create({ teacher_id: ID.teacher, profile_id: ID.login })).toMatchObject(answer);
    expect(await patch({ profile_id: ID.login, version: 1 })).toMatchObject(answer);
    nothingWritten();
  });

  it('answers the conflict of a person who is on file already', async () => {
    t.members.insert.mockRejectedValue(conflict('person_taken'));
    const refused = { status: 409, body: { code: 'person_taken' } };
    expect(await create({ profile_id: ID.login })).toMatchObject(refused);
    expect(t.audit.record).not.toHaveBeenCalled();
  });

  it('changes only what was sent, over the version that was read', async () => {
    expect((await patch({ job_title: 'محاسبة', manager_id: null, version: 1 })).status).toBe(200);
    expect(t.members.update).toHaveBeenCalledWith({
      ...{ id: ID.member, version: 1, patch: { job_title: 'محاسبة', manager_id: null } },
    });
    expect(t.members.linkProblem).not.toHaveBeenCalled();
  });

  it('of two people who save at once the second is told, and nothing is logged for them', async () => {
    t.members.update.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    const save = () => patch({ job_title: 'محاسبة', version: 1 });
    const answers = await Promise.all([save(), save()]);
    expect(answers.map((a) => a.status).toSorted()).toEqual([200, 409]);
    expect(answers.find((a) => a.status === 409)?.body.code).toBe('changed');
    expect(t.audit.record).toHaveBeenCalledOnce();
  });

  it('deletes an empty row, and says when it is not empty', async () => {
    expect(await remove()).toEqual({ status: 204, body: null });
    expect(t.members.remove).toHaveBeenCalledWith(ID.member);
    t.members.remove.mockRejectedValue(conflict('not_empty'));
    expect(await remove()).toMatchObject({ status: 409, body: { code: 'not_empty' } });
    expect(t.audit.record).toHaveBeenCalledOnce();
  });

  it('writes down who changed which fields, and no value', async () => {
    await create({ own_name: 'خالد يونس', own_phone_e164: PHONE });
    await patch({ own_phone_e164: PHONE, version: 1 });
    await remove();
    const lines = t.audit.record.mock.calls.map(([line]) => line);
    const about = { actorId: ACTOR, entity: 'staff_members', entityId: ID.member };
    expect(lines).toEqual([
      { ...about, action: 'staff.create', after: { fields: ['own_name', 'own_phone_e164'] } },
      { ...about, action: 'staff.update', after: { fields: ['own_phone_e164'] } },
      { ...about, action: 'staff.delete' },
    ]);
  });

  it('answers 404 for a file that is not there and 400 for a change that says nothing', async () => {
    expect(await patch({ version: 1 })).toMatchObject({ status: 400 });
    t.people.person.mockResolvedValue(null);
    const gone = { status: 404, body: { code: 'staff_not_found' } };
    expect(await patch({ job_title: 'محاسبة', version: 1 })).toMatchObject(gone);
    expect(await remove()).toMatchObject(gone);
    nothingWritten();
  });

  it('staff.read alone writes nothing', async () => {
    t.holds('staff.read');
    const token = 'person' as const;
    const body = { job_title: 'محاسبة', version: 1 };
    const tried = [
      t.call({ method: 'POST', url: '/hr/staff', body: { own_name: 'خالد يونس' }, token }),
      t.call({ method: 'PATCH', url: URL, body, token }),
      t.call({ method: 'DELETE', url: URL, token }),
    ];
    expect((await Promise.all(tried)).map((a) => a.status)).toEqual([403, 403, 403]);
    nothingWritten();
  });
});
