import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { featureRoot } from '@/common/infra/test-root';
import { PushModule } from './push.module';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER, type TokenVerifier } from '@/common/auth/auth.guard';
import type { PermissionResolver } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { NotificationsRepo } from './notifications.repo';

const USERS: Record<string, AuthUser> = {
  teacher: { id: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed', email: null, role: 'teacher' },
  sales: { id: '2b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed', email: null, role: 'sales' },
  admin: { id: '5b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed', email: null, role: 'admin' },
  guardian: { id: '3b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed', email: null, role: 'guardian' },
  // A custom role whose grants leave out notifications.push.
  noBell: { id: '4b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed', email: null, role: 'teacher' },
};
const resolver: PermissionResolver = async (u) =>
  u.id === USERS.noBell?.id ? ['self.teacher'] : systemResolver(u);
const verify: TokenVerifier = async (token) => {
  const user = USERS[token];
  if (!user) throw new Error('bad token');
  return user;
};
const q = { list: vi.fn(), readMine: vi.fn(), subscribe: vi.fn(), unsubscribe: vi.fn() };
const ID = '7a8b9c0d-1e2f-4a3b-8c4d-5e6f7a8b9c0d';
/** Synthetic (the repo is public). */
const PHONE = '+201000000123';

describe('/me/notifications (R-NOT-01)', () => {
  let app: NestFastifyApplication;
  const call = (o: { method: 'GET' | 'POST'; url: string; token?: string; payload?: object }) =>
    app.inject({ method: o.method, url: o.url, payload: o.payload, headers: { authorization: `Bearer ${o.token ?? 'teacher'}` } });

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [featureRoot(PushModule)] })
      .overrideProvider(PERMISSION_RESOLVER)
      .useValue(resolver)
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(verify)
      .overrideProvider(NotificationsRepo)
      .useValue(q)
      .compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(() => app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    q.list.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20, unread: 0 });
  });

  it('lists the caller’s own rows, whatever the query names', async () => {
    const res = await call({ method: 'GET', url: `/me/notifications?page=2&pageSize=10&profileId=${ID}` });
    expect(res.statusCode).toBe(200);
    expect(q.list).toHaveBeenCalledWith(USERS['teacher']?.id, { page: 2, pageSize: 10 }, 'teacher');
    await call({ method: 'GET', url: '/me/notifications', token: 'sales' });
    expect(q.list).toHaveBeenLastCalledWith(USERS['sales']?.id, { page: 1, pageSize: 20 }, 'sales');
  });

  it('an old row with a number is masked for a teacher, whole for sales', async () => {
    const row = {
      id: ID, kind: 'channel_message', title: 'رسالة في محادثة سهيلة', body: `رقمي ${PHONE}`,
      data: { studentId: ID }, created_at: '2026-12-16T10:00:00+00:00', read_at: null,
    };
    q.list.mockResolvedValue({ items: [row], total: 1, page: 1, pageSize: 20, unread: 1 });
    const items = async (token: string) =>
      (await call({ method: 'GET', url: '/me/notifications', token })).json().items;
    expect(await items('teacher')).toEqual([{ ...row, body: 'رقمي •••' }]);
    expect(await items('sales')).toEqual([row]);
  });

  it('an old row’s data loses the phone for a teacher and keeps what her apps open', async () => {
    const opens = { kind: 'channel_message', studentId: ID, startsAt: '2026-12-16T10:00:00+00:00' };
    const row = {
      id: ID, kind: 'channel_message', title: 'رسالة في محادثة سهيلة', body: 'السلام عليكم',
      data: { ...opens, phone: PHONE, callerName: `أم سهيلة ${PHONE}` },
      created_at: '2026-12-16T10:00:00+00:00', read_at: null,
    };
    q.list.mockResolvedValue({ items: [row], total: 1, page: 1, pageSize: 20, unread: 1 });
    const read = async (token: string) =>
      (await call({ method: 'GET', url: '/me/notifications', token })).json().items;
    expect(await read('teacher')).toEqual([{ ...row, data: { ...opens, callerName: 'أم سهيلة •••' } }]);
    for (const token of ['sales', 'admin', 'guardian']) expect(await read(token)).toEqual([row]);
  });

  it('400 on a bad page size', async () => {
    expect((await call({ method: 'GET', url: '/me/notifications?pageSize=500' })).statusCode).toBe(400);
    expect(q.list).not.toHaveBeenCalled();
  });

  it('marks the given ids or all, always for the caller only', async () => {
    expect((await call({ method: 'POST', url: '/me/notifications/read', payload: { ids: [ID] } })).statusCode).toBe(204);
    expect(q.readMine).toHaveBeenCalledWith(USERS['teacher']?.id, [ID]);
    expect((await call({ method: 'POST', url: '/me/notifications/read' })).statusCode).toBe(204);
    expect(q.readMine).toHaveBeenLastCalledWith(USERS['teacher']?.id, undefined);
  });

  it('400 on bad ids or extra fields', async () => {
    for (const payload of [{ ids: [] }, { ids: ['x'] }, { ids: [ID], profileId: ID }]) {
      expect((await call({ method: 'POST', url: '/me/notifications/read', payload })).statusCode).toBe(400);
    }
    expect(q.readMine).not.toHaveBeenCalled();
  });

  it('403 without notifications.push (a custom role)', async () => {
    expect((await call({ method: 'GET', url: '/me/notifications', token: 'noBell' })).statusCode).toBe(403);
    expect((await call({ method: 'POST', url: '/me/notifications/read', token: 'noBell' })).statusCode).toBe(403);
    expect(q.list).not.toHaveBeenCalled();
  });

  it('a guardian reads their own bell (the portal roles’ fixed grant, docs/50 §5.6)', async () => {
    const res = await call({ method: 'GET', url: '/me/notifications', token: 'guardian' });
    expect(res.statusCode).toBe(200);
    expect(q.list).toHaveBeenCalledWith(USERS.guardian?.id, expect.anything(), 'guardian');
  });
});
