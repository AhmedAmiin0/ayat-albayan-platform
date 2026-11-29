import type { RoleCreate } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../core/http';
import { answeringCall } from '../../../core/http/testing/answering-call';
import { roleCalls } from './roles-api';

const ID = '6f1c2b8e-0d0a-4c8e-9a51-2a6b0f6d9e11';
const role = {
  id: ID,
  key: 'custom-0a1b2c3d',
  name_ar: 'مشرف',
  name_en: null,
  base_role: 'assistant',
  is_system: false,
  permissions: ['students.read'],
  users: 1,
};
const staffUser = { id: ID, full_name: 'سارة', role: 'assistant', role_id: ID };
const create: RoleCreate = { name_ar: 'مشرف', base_role: 'assistant', permissions: [] };

describe('role calls', () => {
  it('reads GET /roles and GET /roles/staff-users', async () => {
    const roles = answeringCall([role]);
    await expect(roleCalls(roles.call).list()).resolves.toEqual([role]);
    expect(roles.reads()).toEqual([{ method: 'GET', path: '/roles' }]);
    const users = answeringCall([staffUser]);
    await expect(roleCalls(users.call).staffUsers()).resolves.toEqual([staffUser]);
    expect(users.reads()).toEqual([{ method: 'GET', path: '/roles/staff-users' }]);
  });

  it('sends POST /roles, PATCH /roles/:id and POST /roles/:id/reset', async () => {
    const api = answeringCall(role);
    const calls = roleCalls(api.call);
    await calls.create(create);
    await calls.update(ID, { permissions: [] });
    await calls.reset(ID);
    expect(api.writes()).toEqual([
      { method: 'POST', path: '/roles', body: create },
      { method: 'PATCH', path: `/roles/${ID}`, body: { permissions: [] } },
      { method: 'POST', path: `/roles/${ID}/reset` },
    ]);
  });

  it('sends DELETE /roles/:id and PATCH /users/:id/role with the role id', async () => {
    const api = answeringCall(staffUser);
    await roleCalls(api.call).assign(ID, { role_id: ID });
    const assigned = { method: 'PATCH', path: `/users/${ID}/role`, body: { role_id: ID } };
    expect(api.writes()).toEqual([assigned]);
    api.onWrite(() => undefined);
    await expect(roleCalls(api.call).remove(ID)).resolves.toBeUndefined();
    expect(api.writes().at(-1)).toEqual({ method: 'DELETE', path: `/roles/${ID}` });
  });

  it('throws bad_response for a role with an unknown permission', async () => {
    const api = answeringCall([{ ...role, permissions: ['nope'] }]);
    const failure = await roleCalls(api.call)
      .list()
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response', path: '/roles' } });
  });
});
