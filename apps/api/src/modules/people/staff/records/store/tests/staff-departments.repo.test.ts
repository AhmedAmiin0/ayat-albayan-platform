import { DEPARTMENT_FACES_MAX } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { StaffDepartmentsRepo } from '@/modules/people/staff/records/store/staff-departments.repo';
import { departmentRow, ID } from '@/modules/people/staff/records/tests/staff-records.rows';

const CLOCK = { now: new Date('2026-12-22T09:00:00.000Z'), tz: 'Asia/Riyadh' };
const TABLE = 'staff_departments';

describe('StaffDepartmentsRepo', () => {
  it('reads every department with its people in one call', async () => {
    const all = { items: [departmentRow()], without: 2 };
    const { db, argsOf, trips } = fakeDb({ 'rpc:staff_departments_read': [{ data: all }] });
    expect(await new StaffDepartmentsRepo(db).all(CLOCK)).toEqual(all);
    expect(argsOf('rpc:staff_departments_read', 'rpc')).toEqual([
      { p_now: '2026-12-22T09:00:00.000Z', p_tz: 'Asia/Riyadh', p_faces: DEPARTMENT_FACES_MAX },
    ]);
    expect(trips).toHaveLength(1);
  });

  it('names the departments somebody leads, by position', async () => {
    const led = [{ id: ID.department, name: 'التدريس' }];
    const { db, argsOf } = fakeDb({ [TABLE]: [{ data: led }] });
    expect(await new StaffDepartmentsRepo(db).ledBy(ID.leader)).toEqual(led);
    expect(argsOf(TABLE, 'eq')).toEqual(['leader_id', ID.leader]);
    expect(argsOf(TABLE, 'order')).toEqual(['position']);
  });

  it.each([
    [{ position: 4 }, 5],
    [null, 0],
  ])('puts a new one after the last (%o)', async (last, position) => {
    const { db, argsOf } = fakeDb({ [TABLE]: [{ data: last }, { data: { id: ID.department } }] });
    const added = await new StaffDepartmentsRepo(db).insert({ name: 'التدريس' }, ID.login);
    expect(added).toBe(ID.department);
    expect(argsOf(TABLE, 'insert')).toEqual([{ name: 'التدريس', position, created_by: ID.login }]);
  });

  it('says whether the one to change was there', async () => {
    const found = fakeDb({ [TABLE]: [{ data: { id: ID.department } }] });
    const missing = fakeDb({ [TABLE]: [{ data: null }] });
    const change = { active: false };
    expect(await new StaffDepartmentsRepo(found.db).update(ID.department, change)).toBe(true);
    expect(await new StaffDepartmentsRepo(missing.db).update(ID.nobody, change)).toBe(false);
  });

  it.each([
    [
      { code: '23505', message: 'violates constraint "staff_departments_name_key"' },
      'department_name_taken',
    ],
    [{ code: 'P0001', message: 'manager_circle' }, 'manager_circle'],
  ])('answers %o with 409 and its own code', async (error, code) => {
    const { db } = fakeDb({ [TABLE]: [{ error }] });
    const changing = new StaffDepartmentsRepo(db).update(ID.department, { name: 'اسم' });
    await expect(changing).rejects.toMatchObject({ status: 409, response: { code } });
  });

  it('is 404 when the leader is no staff row', async () => {
    const error = {
      code: '23503',
      message: 'violates constraint "staff_departments_leader_id_fkey"',
    };
    const { db } = fakeDb({ [TABLE]: [{ error }] });
    const changing = new StaffDepartmentsRepo(db).update(ID.department, { leader_id: ID.nobody });
    const gone = { status: 404, response: { code: 'staff_not_found' } };
    await expect(changing).rejects.toMatchObject(gone);
  });
});
