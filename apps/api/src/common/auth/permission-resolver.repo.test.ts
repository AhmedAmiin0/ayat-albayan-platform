import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PermissionResolverRepo } from './permission-resolver.repo';

describe('PermissionResolverRepo', () => {
  it('reads one profile by id', async () => {
    const { db, argsOf } = fakeDb({ profiles: [{ data: { role: 'admin' } }] });
    const res = await new PermissionResolverRepo(db).profile('u1');
    expect(argsOf('profiles', 'eq')).toEqual(['id', 'u1']);
    expect(res.data).toEqual({ role: 'admin' });
  });

  it('reads the custom role when the profile holds one', async () => {
    const { db, calls } = fakeDb({ roles: [{ data: null }] });
    await new PermissionResolverRepo(db).heldRole({ role: 'teacher', role_id: 'r9' });
    const eqs = calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(eqs).toEqual([['id', 'r9']]);
  });

  it('reads the system role of the base role otherwise', async () => {
    const { db, calls } = fakeDb({ roles: [{ data: null }] });
    await new PermissionResolverRepo(db).heldRole({ role: 'teacher', role_id: null });
    const eqs = calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(eqs).toEqual([
      ['is_system', true],
      ['base_role', 'teacher'],
    ]);
  });
});
