import type { UserCreate } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../core/http';
import { answeringCall } from '../../../core/http/testing/answering-call';
import { userCalls } from './users-api';

const ID = '6f1c2b8e-0d0a-4c8e-9a51-2a6b0f6d9e11';
const view = {
  id: ID,
  email: 'a@b.co',
  full_name: 'سارة',
  phone_e164: null,
  role: 'assistant',
  role_id: null,
  role_key: null,
  status: 'active',
  disabled_at: null,
  last_sign_in_at: null,
  created_at: '2026-11-01T00:00:00.000Z',
  linked: null,
};
const detail = { ...view, locale: 'ar', tz: 'Asia/Riyadh', disabled_reason: null };
const issued = { user: detail, credential: { kind: 'password', value: 'secret-1' } };
const create: UserCreate = {
  email: 'n@b.co',
  full_name: 'علي',
  role: 'sales',
  credential: 'generate',
};

describe('user calls', () => {
  it('reads the page with its filters, blank ones left out', async () => {
    const page = { items: [view], total: 1, page: 2, pageSize: 20 };
    const api = answeringCall(page);
    const query = { page: 2, pageSize: 20, q: '', role: 'sales', status: undefined };
    await expect(userCalls(api.call).list(query)).resolves.toEqual(page);
    expect(api.reads()).toEqual([{ method: 'GET', path: '/users?page=2&pageSize=20&role=sales' }]);
  });

  it('reads the role options, the link candidates and one user', async () => {
    const options = answeringCall([]);
    await userCalls(options.call).roleOptions();
    expect(options.reads()).toEqual([{ method: 'GET', path: '/users/role-options' }]);
    const found = answeringCall([{ kind: 'student', id: ID, name: 'أحمد', code: 'AB-0001' }]);
    await userCalls(found.call).linkCandidates({ kind: 'student', q: 'أ' });
    const candidates = '/users/link-candidates?kind=student&q=%D8%A3';
    expect(found.reads()).toEqual([{ method: 'GET', path: candidates }]);
    const one = answeringCall(detail);
    await expect(userCalls(one.call).read(ID)).resolves.toEqual(detail);
    expect(one.reads()).toEqual([{ method: 'GET', path: `/users/${ID}` }]);
  });

  it('sends create, update, disable and reset with their bodies', async () => {
    const api = answeringCall(issued);
    const calls = userCalls(api.call);
    await expect(calls.create(create)).resolves.toEqual(issued);
    await calls.resetPassword(ID, { credential: 'link' });
    api.onWrite(() => detail);
    await calls.update(ID, { full_name: 'سارة علي' });
    await calls.disable(ID, { reason: 'left' });
    await calls.enable(ID);
    expect(api.writes()).toEqual([
      { method: 'POST', path: '/users', body: create },
      { method: 'POST', path: `/users/${ID}/reset-password`, body: { credential: 'link' } },
      { method: 'PATCH', path: `/users/${ID}`, body: { full_name: 'سارة علي' } },
      { method: 'POST', path: `/users/${ID}/disable`, body: { reason: 'left' } },
      { method: 'POST', path: `/users/${ID}/enable` },
    ]);
  });

  it('answers nothing for sign-out and delete', async () => {
    const api = answeringCall(undefined);
    await expect(userCalls(api.call).signOut(ID)).resolves.toBeUndefined();
    await expect(userCalls(api.call).remove(ID)).resolves.toBeUndefined();
    expect(api.writes()).toEqual([
      { method: 'POST', path: `/users/${ID}/sign-out` },
      { method: 'DELETE', path: `/users/${ID}` },
    ]);
  });

  it('throws bad_response for a user with an unknown role', async () => {
    const api = answeringCall({ ...detail, role: 'owner' });
    const error = await userCalls(api.call)
      .read(ID)
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ body: { code: 'bad_response', path: `/users/${ID}` } });
  });
});
