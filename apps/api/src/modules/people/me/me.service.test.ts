import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { MeService } from './me.service';

const A = 'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]';
const B = 'ExponentPushToken[bbbbbbbbbbbbbbbbbbbbbb]';

describe('MeService push tokens (R-MOB-01)', () => {
  it('add: appends to the caller’s own profile row', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:claim_push_device': [{ data: 'bound' }], profiles: [{ data: { push_tokens: [A] } }, {}] });
    await new MeService(db).addPushToken({ userId: 'admin-1', token: B, sessionId: 'sess-1' });
    expect(argsOf('profiles', 'eq')).toEqual(['id', 'admin-1']);
    expect(argsOf('profiles', 'update')).toEqual([{ push_tokens: [A, B] }]);
  });

  it('add: takes the token off any other profile (a handed-over phone)', async () => {
    const other = { id: 'admin-2', push_tokens: [A, B] };
    const { db, calls } = fakeDb({ 'rpc:claim_push_device': [{ data: 'bound' }], profiles: [{ data: { push_tokens: [] } }, {}, { data: [other] }, {}] });
    await new MeService(db).addPushToken({ userId: 'admin-1', token: A, sessionId: 'sess-1' });
    expect(calls).toContainEqual({ table: 'profiles', method: 'contains', args: ['push_tokens', [A]] });
    expect(calls).toContainEqual({ table: 'profiles', method: 'neq', args: ['id', 'admin-1'] });
    const writes = calls.filter((c) => c.method === 'update' || c.method === 'eq').map((c) => c.args);
    expect(writes.slice(-2)).toEqual([[{ push_tokens: [B] }], ['id', 'admin-2']]);
  });

  it('add: a token already stored writes nothing (idempotent)', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:claim_push_device': [{ data: 'bound' }], profiles: [{ data: { push_tokens: [A] } }] });
    await new MeService(db).addPushToken({ userId: 'admin-1', token: A, sessionId: 'sess-1' });
    expect(argsOf('profiles', 'update')).toBeUndefined();
  });

  it('remove: drops the token; an unknown one writes nothing', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:claim_push_device': [{ data: 'bound' }], profiles: [{ data: { push_tokens: [A, B] } }, {}] });
    await new MeService(db).removePushToken('admin-1', A);
    expect(argsOf('profiles', 'update')).toEqual([{ push_tokens: [B] }]);

    const other = fakeDb({ 'rpc:claim_push_device': [{ data: 'bound' }], profiles: [{ data: { push_tokens: [B] } }] });
    await new MeService(other.db).removePushToken('admin-1', A);
    expect(other.argsOf('profiles', 'update')).toBeUndefined();
  });

  it('404 when the caller has no profile row', async () => {
    const { db } = fakeDb({ 'rpc:claim_push_device': [{ data: 'bound' }], profiles: [{ data: null }] });
    await expect(new MeService(db).addPushToken({ userId: 'ghost', token: A, sessionId: 'sess-1' })).rejects.toBeInstanceOf(NotFoundException);
  });

  it('a failed write surfaces as an error', async () => {
    const { db } = fakeDb({
      'rpc:claim_push_device': [{ data: 'bound' }],
      profiles: [{ data: { push_tokens: [] } }, { error: { code: 'XX000', message: 'boom' } }],
    });
    await expect(new MeService(db).addPushToken({ userId: 'admin-1', token: A, sessionId: 'sess-1' })).rejects.toThrow(/boom/);
  });

  it('add: binds the token to the caller’s session (its end removes the token server-side)', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:claim_push_device': [{ data: 'bound' }], profiles: [{ data: { push_tokens: [] } }, {}] });
    await new MeService(db).addPushToken({ userId: 'admin-1', token: A, sessionId: 'sess-1' });
    expect(argsOf('rpc:claim_push_device', 'rpc')).toEqual([
      {
        p_token: A,
        p_profile: 'admin-1',
        p_session: 'sess-1',
        p_new_hash: expect.stringMatching(/^[0-9a-f]{64}$/),
        p_presented: null,
        p_fp: null,
      },
    ]);
  });

  it('add: 401 with no session to bind to, or one that just ended; nothing stored', async () => {
    const none = fakeDb({});
    await expect(new MeService(none.db).addPushToken({ userId: 'admin-1', token: A, sessionId: null })).rejects.toBeInstanceOf(UnauthorizedException);
    expect(none.calls).toEqual([]);
    const gone = fakeDb({ 'rpc:claim_push_device': [{ data: 'no_session' }] });
    await expect(new MeService(gone.db).addPushToken({ userId: 'admin-1', token: A, sessionId: 'dead' })).rejects.toBeInstanceOf(UnauthorizedException);
    expect(gone.argsOf('profiles', 'update')).toBeUndefined();
  });

  it('remove: also drops the caller’s own binding of that token', async () => {
    const { db, calls } = fakeDb({ 'rpc:claim_push_device': [{ data: 'bound' }], profiles: [{ data: { push_tokens: [A] } }, {}] });
    await new MeService(db).removePushToken('admin-1', A);
    const binding = calls.filter((c) => c.table === 'push_device_sessions').map((c) => [c.method, ...c.args]);
    expect(binding).toEqual([['delete'], ['eq', 'token', A], ['eq', 'profile_id', 'admin-1']]);
  });
});
