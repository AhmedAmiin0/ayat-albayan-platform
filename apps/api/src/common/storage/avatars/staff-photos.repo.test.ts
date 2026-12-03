import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { StaffPhotosRepo } from './staff-photos.repo';

describe('StaffPhotosRepo', () => {
  it('reads the record photos of linked logins only when a photo is set', async () => {
    const { db, argsOf } = fakeDb({ teachers: [{ data: [] }] });
    await new StaffPhotosRepo(db).recordPhotosOfLogins(['p1']);
    expect(argsOf('teachers', 'in')).toEqual(['profile_id', ['p1']]);
    expect(argsOf('teachers', 'not')).toEqual(['avatar_path', 'is', null]);
  });

  it('reads one teacher login and one profile role by id', async () => {
    const { db, argsOf } = fakeDb({ teachers: [{ data: null }], profiles: [{ data: null }] });
    const repo = new StaffPhotosRepo(db);
    await repo.teacherLogin('t1');
    await repo.profileRole('p1');
    expect(argsOf('teachers', 'eq')).toEqual(['id', 't1']);
    expect(argsOf('profiles', 'eq')).toEqual(['id', 'p1']);
  });

  it('gives each slot the owner it was asked for', () => {
    const repo = new StaffPhotosRepo(fakeDb({}).db);
    expect(repo.teacherSlot('t1').owns('teachers/t1/avatar-1.png')).toBe(true);
    expect(repo.profileSlot('p1').owns('p1/avatar-1.png')).toBe(true);
  });
});
