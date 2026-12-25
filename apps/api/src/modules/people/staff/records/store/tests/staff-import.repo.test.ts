import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { StaffImportRepo } from '@/modules/people/staff/records/store/staff-import.repo';
import { ID } from '@/modules/people/staff/records/tests/staff-records.rows';

describe('StaffImportRepo', () => {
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
