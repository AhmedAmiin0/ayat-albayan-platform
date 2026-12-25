import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { conflict } from '@/common/http/errors';
import {
  staffApp,
  USERS,
  type StaffApp,
} from '@/modules/people/staff/records/tests/staff-records.fakes';
import { departmentRow, ID } from '@/modules/people/staff/records/tests/staff-records.rows';

const LIST = '/hr/departments';
const ONE = `${LIST}/${ID.department}`;
const PHOTO = 'https://files.test/photo.jpg';
const LEADER = { id: ID.leader, name: 'سلمى نور', teacher_id: ID.teacher, profile_id: null };
const MEMBER = { id: ID.member, name: 'هدى سمير', teacher_id: null, profile_id: null };
const ROW = departmentRow({ leader_id: ID.leader, people: 9, face_ids: [ID.member, ID.leader] });
const SHOWN = {
  ...{ id: ID.department, name: 'التدريس', position: 0, active: true, people: 9 },
  leader: { id: ID.leader, name: 'سلمى نور', avatar_url: PHOTO },
  faces: [
    { id: ID.member, name: 'هدى سمير', avatar_url: null },
    { id: ID.leader, name: 'سلمى نور', avatar_url: PHOTO },
  ],
};

describe('the departments', () => {
  let t: StaffApp;
  beforeAll(async () => {
    t = await staffApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.reset();
    t.departments.all.mockResolvedValue({ items: [ROW], without: 1 });
    t.people.named.mockResolvedValue([LEADER, MEMBER]);
    t.photos.ofTeachers.mockResolvedValue(new Map([[ID.teacher, PHOTO]]));
  });

  const list = (token: 'admin' | 'person' = 'admin') => t.call({ method: 'GET', url: LIST, token });
  const add = (body: object) => t.call({ method: 'POST', url: LIST, body });
  const patch = (body: object) => t.call({ method: 'PATCH', url: ONE, body });
  const line = { actorId: USERS.admin.id, entity: 'staff_departments', entityId: ID.department };
  const isRefused = (status: number, code: string) => ({ status, body: { code } });

  it('lists each with its leader, faces and number, reading all the people once', async () => {
    const other = departmentRow({ id: ID.other, name: 'المبيعات', active: false, position: 1 });
    t.departments.all.mockResolvedValue({ items: [ROW, other], without: 1 });
    const { status, body } = await list();
    expect(status).toBe(200);
    expect(body).toEqual({
      items: [
        SHOWN,
        {
          ...{ id: ID.other, name: 'المبيعات', position: 1, active: false },
          ...{ people: 0, leader: null, faces: [] },
        },
      ],
      without: 1,
    });
    expect(t.people.named).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['staff.read', 200],
    ['settings.read', 200],
    ['staff.papers', 403],
  ] as const)('%s reads them: %i', async (key, status) => {
    t.holds(key);
    expect((await list('person')).status).toBe(status);
  });

  it('adds one after the last and logs which fields were given', async () => {
    t.departments.insert.mockResolvedValue(ID.department);
    expect(await add({ name: '  التدريس ' })).toEqual({ status: 201, body: SHOWN });
    expect(t.departments.insert).toHaveBeenCalledWith({ name: 'التدريس' }, USERS.admin.id);
    expect(t.audit.record.mock.calls).toEqual([
      [{ ...line, action: 'staff.department_create', after: { fields: ['name'] } }],
    ]);
  });

  it('changes only what was sent', async () => {
    expect(await patch({ active: false })).toMatchObject({ status: 200, body: SHOWN });
    expect(t.departments.update).toHaveBeenCalledWith(ID.department, { active: false });
    expect(t.audit.record.mock.calls).toEqual([
      [{ ...line, action: 'staff.department_update', after: { fields: ['active'] } }],
    ]);
  });

  it('passes on a taken name and a leader who would lead themselves, and logs neither', async () => {
    t.departments.insert.mockRejectedValue(conflict('department_name_taken'));
    expect(await add({ name: 'التدريس' })).toMatchObject(isRefused(409, 'department_name_taken'));
    t.departments.update.mockRejectedValue(conflict('manager_circle'));
    const circle = await patch({ leader_id: ID.leader });
    expect(circle).toMatchObject(isRefused(409, 'manager_circle'));
    expect(t.audit.record).not.toHaveBeenCalled();
  });

  it('is 404 for a department that is not there', async () => {
    t.departments.update.mockResolvedValue(false);
    expect(await patch({ name: 'اسم' })).toMatchObject(isRefused(404, 'department_not_found'));
    expect(t.audit.record).not.toHaveBeenCalled();
  });

  it('refuses an empty name and a change of nothing', async () => {
    for (const refused of [add({ name: '  ' }), patch({})])
      expect((await refused).status).toBe(400);
    expect(t.departments.insert).not.toHaveBeenCalled();
    expect(t.departments.update).not.toHaveBeenCalled();
  });
});
