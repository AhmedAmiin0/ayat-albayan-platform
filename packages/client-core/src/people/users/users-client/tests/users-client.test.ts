import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { userKeys } from '../user.keys';
import { usersClient } from '../users-client';

const ID = '6f1c2b8e-0d0a-4c8e-9a51-2a6b0f6d9e11';
const DETAIL = {
  id: ID,
  email: 'a@b.co',
  full_name: 'x',
  phone_e164: null,
  role: 'assistant',
  role_id: null,
  role_key: null,
  status: 'active',
  disabled_at: null,
  last_sign_in_at: null,
  created_at: '2026-11-01T00:00:00.000Z',
  linked: null,
  locale: 'ar',
  tz: 'Asia/Riyadh',
  disabled_reason: null,
};

describe('usersClient', () => {
  it('keys each read under the users root and reads its route', async () => {
    const api = answeringCall([]);
    const client = usersClient(api.call);
    expect(client.roleOptionsQuery.queryKey).toEqual(userKeys.roleOptions());
    expect(client.candidatesQuery('student', 'a').queryKey).toEqual(
      userKeys.candidates('student', 'a'),
    );
    expect(client.userQuery(ID).queryKey).toEqual(userKeys.detail(ID));
    await client.roleOptionsQuery.queryFn();
    await client.candidatesQuery('student', 'a').queryFn();
    expect(api.reads()).toEqual([
      { method: 'GET', path: '/users/role-options' },
      { method: 'GET', path: '/users/link-candidates?kind=student&q=a' },
    ]);
    const one = answeringCall(DETAIL);
    await usersClient(one.call).userQuery(ID).queryFn();
    expect(one.reads()).toEqual([{ method: 'GET', path: `/users/${ID}` }]);
  });

  it('sends each write with the body its form gives', async () => {
    const api = answeringCall(undefined);
    const client = usersClient(api.call);
    await client.updateUser({ id: ID, body: { full_name: 'x' } });
    await client.disableUser({ id: ID, reason: 'left' });
    await client.enableUser(ID);
    await client.resetPassword({ id: ID, body: { credential: 'link' } });
    await client.signOutUser(ID);
    await client.deleteUser(ID);
    expect(api.writes()).toEqual([
      { method: 'PATCH', path: `/users/${ID}`, body: { full_name: 'x' } },
      { method: 'POST', path: `/users/${ID}/disable`, body: { reason: 'left' } },
      { method: 'POST', path: `/users/${ID}/enable` },
      { method: 'POST', path: `/users/${ID}/reset-password`, body: { credential: 'link' } },
      { method: 'POST', path: `/users/${ID}/sign-out` },
      { method: 'DELETE', path: `/users/${ID}` },
    ]);
  });
});
