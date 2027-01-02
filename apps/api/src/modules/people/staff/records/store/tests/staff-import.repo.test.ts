import { describe, expect, it } from 'vitest';
import { MAX_ROWS } from '@/common/db/read-all';
import { fakeDb } from '@/common/db/testing/fake-db';
import { StaffImportRepo } from '@/modules/people/staff/records/store/staff-import.repo';
import { ID } from '@/modules/people/staff/records/tests/staff-records.rows';

describe('StaffImportRepo', () => {
  it('reads who has no file yet, with the end of the number and nothing more of it', async () => {
    const person = {
      ...{ teacher_id: ID.teacher, profile_id: null, name: 'هدى سمير' },
      ...{ role: 'teacher', active: true, phone_tail: '0105' },
    };
    const row = { ...person, phone_e164: '+966500000105' };
    const { db } = fakeDb({ 'rpc:staff_candidates': [{ data: [row] }] });
    expect(await new StaffImportRepo(db).candidates()).toEqual([person]);
  });

  it('reads the files without an account in one bounded read', async () => {
    const file = { id: ID.member, name: 'سمر طارق' };
    const { db, calls, trips } = fakeDb({ staff_members: [{ data: [file] }] });
    expect(await new StaffImportRepo(db).withoutAccount()).toEqual([file]);
    expect(trips).toEqual(['staff_members']);
    expect(calls.map(({ method, args }) => [method, ...args])).toEqual([
      ['select', 'id, name:own_name'],
      ['is', 'teacher_id', null],
      ['is', 'profile_id', null],
      ['order', 'id'],
      ['limit', MAX_ROWS],
    ]);
  });

  it('sends everybody in one call and reads who was added and who was not', async () => {
    const skipped = [{ teacher_id: null, profile_id: ID.login, reason: 'already_there' }];
    const result = { added: [ID.member], skipped };
    const { db, argsOf, trips } = fakeDb({ 'rpc:staff_import': [{ data: result }] });
    const people = [{ teacher_id: ID.teacher }, { profile_id: ID.login }];
    expect(await new StaffImportRepo(db).add(people, 'actor')).toEqual(result);
    expect(argsOf('rpc:staff_import', 'rpc')).toEqual([{ p_people: people, p_actor: 'actor' }]);
    expect(trips).toHaveLength(1);
  });

  it('refuses an answer that is not what the function promises', async () => {
    const { db } = fakeDb({ 'rpc:staff_import': [{ data: { added: ['x'], skipped: [] } }] });
    await expect(new StaffImportRepo(db).add([], 'actor')).rejects.toMatchObject({ status: 500 });
  });
});
