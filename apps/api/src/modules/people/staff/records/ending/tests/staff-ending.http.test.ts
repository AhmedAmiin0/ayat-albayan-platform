import type { StaffOpenItem } from '@ab/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { badRequest } from '@/common/http/errors';
import {
  staffApp,
  USERS,
  type StaffApp,
} from '@/modules/people/staff/records/tests/staff-records.fakes';
import { ID, person } from '@/modules/people/staff/records/tests/staff-records.rows';

const FILE = `/hr/staff/${ID.member}`;
const TEACHER = person({ teacher_id: ID.teacher, profile_id: ID.login });
const ENDED = person({ ...TEACHER, ended_on: '2026-12-31', end_kind: 'resigned', version: 2 });
const END = { ended_on: '2026-12-31', end_kind: 'resigned', version: 1 } as const;

const COUNTS: Record<StaffOpenItem, number> = {
  ...{ students: 6, lessons: 14, login: 1, papers: 3, leave: 1, pay: 2 },
};

describe('the end of somebody’s work', () => {
  let t: StaffApp;
  beforeAll(async () => {
    t = await staffApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.reset();
    t.people.person.mockResolvedValue(TEACHER);
    t.openWork.count.mockImplementation((item) => Promise.resolve(COUNTS[item]));
  });

  const open = (token: 'admin' | 'person' = 'admin') =>
    t.call({ method: 'GET', url: `${FILE}/ending`, token });
  const end = (body: object = END) => t.call({ method: 'POST', url: `${FILE}/end`, body });
  const undo = (version = 2) => t.call({ method: 'DELETE', url: `${FILE}/end?version=${version}` });
  const line = { actorId: USERS.admin.id, entity: 'staff_members', entityId: ID.member };

  it('lists what is still open and where to find it', async () => {
    const items = Object.entries(COUNTS).map(([item, count]) => ({ item, count }));
    expect(await open()).toEqual({
      status: 200,
      body: { teacher_id: ID.teacher, profile_id: ID.login, open: items },
    });
  });

  it('leaves out what is done, and says nothing is open with an empty list', async () => {
    t.openWork.count.mockImplementation((item) => Promise.resolve(item === 'login' ? 1 : 0));
    expect((await open()).body.open).toEqual([{ item: 'login', count: 1 }]);
    t.openWork.count.mockResolvedValue(0);
    expect((await open()).body.open).toEqual([]);
  });

  it.each([
    [['staff.write'], []],
    [['staff.write', 'staff.papers'], ['papers']],
    [['staff.write', 'staff.leave'], ['leave']],
    [['staff.write', 'staffpay.read'], ['pay']],
  ] as const)('with %o it asks for papers, leave and pay only by their key', async (keys, more) => {
    t.holds(...keys);
    const { body } = await open('person');
    const shown = body.open.map((row: { item: string }) => row.item);
    expect(shown).toEqual(['students', 'lessons', 'login', ...more]);
    expect(t.openWork.count).toHaveBeenCalledTimes(shown.length);
  });

  it('writes the last day over the version that was read and answers the file', async () => {
    t.people.person.mockResolvedValueOnce(TEACHER).mockResolvedValue(ENDED);
    const answer = { ended_on: '2026-12-31', end_kind: 'resigned', version: 2 };
    expect(await end()).toMatchObject({ status: 201, body: answer });
    expect(t.members.end).toHaveBeenCalledWith({
      ...{ id: ID.member, version: 1, day: '2026-12-31', kind: 'resigned' },
    });
    expect(t.audit.record.mock.calls).toEqual([[{ ...line, action: 'staff.end' }]]);
  });

  it('is 409 changed over an old version, and nothing is logged', async () => {
    t.members.end.mockResolvedValue(false);
    expect(await end()).toMatchObject({ status: 409, body: { code: 'changed' } });
    expect(t.audit.record).not.toHaveBeenCalled();
  });

  it('refuses a last day before the first one and a kind there is not', async () => {
    t.members.end.mockRejectedValue(badRequest('end_before_start'));
    const early = await end({ ...END, ended_on: '2025-01-01' });
    expect(early).toMatchObject({ status: 400, body: { code: 'end_before_start' } });
    t.members.end.mockClear();
    expect((await end({ ...END, end_kind: 'fired' })).status).toBe(400);
    expect(t.members.end).not.toHaveBeenCalled();
  });

  it('takes back the end that was read; once it is gone, asking again is harmless', async () => {
    t.people.person.mockResolvedValueOnce(ENDED);
    expect(await undo()).toMatchObject({ status: 200, body: { ended_on: null } });
    expect(t.members.undoEnd).toHaveBeenCalledWith({ id: ID.member, version: 2 });
    t.members.undoEnd.mockResolvedValue(false);
    expect(await undo()).toMatchObject({ status: 200, body: { ended_on: null } });
    expect(t.audit.record.mock.calls).toEqual([[{ ...line, action: 'staff.end_undo' }]]);
  });

  it('is 409 changed when somebody set another end since, which stays', async () => {
    t.people.person.mockResolvedValue({ ...ENDED, ended_on: '2027-02-28', version: 4 });
    t.members.undoEnd.mockResolvedValue(false);
    expect(await undo()).toMatchObject({ status: 409, body: { code: 'changed' } });
    expect(t.audit.record).not.toHaveBeenCalled();
  });

  it.each(['', '?version=two'])(
    'does not take an end back without its version: «%s»',
    async (q) => {
      const asked = await t.call({ method: 'DELETE', url: `${FILE}/end${q}` });
      expect(asked.status).toBe(400);
      expect(t.members.undoEnd).not.toHaveBeenCalled();
    },
  );

  it('is 404 for somebody who is not there', async () => {
    t.people.person.mockResolvedValue(null);
    const gone = { status: 404, body: { code: 'staff_not_found' } };
    for (const tried of [open(), end(), undo()]) expect(await tried).toMatchObject(gone);
    expect(t.openWork.count).not.toHaveBeenCalled();
    expect(t.members.end).not.toHaveBeenCalled();
    expect(t.members.undoEnd).not.toHaveBeenCalled();
  });
});
