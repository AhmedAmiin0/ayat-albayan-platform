import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PushSessionsRepo } from './push-sessions.repo';

describe('PushSessionsRepo', () => {
  it('asks push_live_sessions for the given ids', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:push_live_sessions': [{ data: ['a'] }] });
    const res = await new PushSessionsRepo(db).liveSessionIds(['a', 'b']);
    expect(argsOf('rpc:push_live_sessions', 'rpc')).toEqual([{ p_ids: ['a', 'b'] }]);
    expect(res.data).toEqual(['a']);
  });

  it('reads the device bindings of the given tokens', async () => {
    const { db, argsOf } = fakeDb({ push_device_sessions: [{ data: [] }] });
    await new PushSessionsRepo(db).deviceBindings(['t1']);
    expect(argsOf('push_device_sessions', 'in')).toEqual(['token', ['t1']]);
  });
});
