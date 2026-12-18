import { describe, expect, it } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { markUnregistered } from './push-unregistered.repo';

const OLD = 'ExponentPushToken[old]';
const NEW = 'ExponentPushToken[new]';
const MARK = { profileId: 'a1', tokens: [OLD, NEW], before: '2026-12-17T18:16:00.000Z' };

function setup(answer: FakeResult) {
  const { db, calls } = fakeDb({ push_device_sessions: [answer] });
  const on = (table: string) =>
    calls.filter((c) => c.table === table).map((c) => [c.method, c.args]);
  return { db, on };
}

describe('markUnregistered (R-MOB-01: FCM said DeviceNotRegistered)', () => {
  it('marks only this profile’s unmarked bindings claimed at or before the push', async () => {
    const { db, on } = setup({ data: [{ token: OLD }] });
    expect(await markUnregistered(db, MARK)).toEqual([OLD]);
    expect(on('push_device_sessions')).toEqual([
      ['update', [{ unregistered_at: expect.stringMatching(/^\d{4}-\d\d-\d\dT/) }]],
      ['eq', ['profile_id', 'a1']],
      ['in', ['token', [OLD, NEW]]],
      ['lte', ['created_at', '2026-12-17T18:16:00.000Z']],
      ['is', ['unregistered_at', null]],
      ['select', ['token']],
    ]);
  });

  it('never deletes a binding and never touches the profile', async () => {
    const { db, on } = setup({ data: [] });
    await markUnregistered(db, MARK);
    expect(on('push_device_sessions').map(([op]) => op)).not.toContain('delete');
    expect(on('profiles')).toEqual([]);
  });

  it('a binding claimed afresh since, or marked already, is left as it is: nothing marked', async () => {
    const { db } = setup({ data: [] });
    expect(await markUnregistered(db, MARK)).toEqual([]);
  });

  it('a failed write throws', async () => {
    const { db } = setup({ error: { message: 'boom' } });
    await expect(markUnregistered(db, MARK)).rejects.toThrow();
  });
});
