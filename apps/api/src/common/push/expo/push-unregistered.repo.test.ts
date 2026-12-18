import { describe, expect, it } from 'vitest';
import { callsOf, chainDb } from '@/modules/messaging/reminders/chain-db.fake';
import { markUnregistered } from './push-unregistered.repo';

const OLD = 'ExponentPushToken[old]';
const NEW = 'ExponentPushToken[new]';
const MARK = { profileId: 'a1', tokens: [OLD, NEW], before: '2026-12-17T18:16:00.000Z' };

describe('markUnregistered (R-MOB-01: FCM said DeviceNotRegistered)', () => {
  it('marks only this profile’s unmarked bindings claimed at or before the push', async () => {
    const { db, log } = chainDb({ push_device_sessions: [{ data: [{ token: OLD }] }] });
    expect(await markUnregistered(db, MARK)).toEqual([OLD]);
    expect(callsOf(log, 'push_device_sessions')).toEqual([
      ['update', [{ unregistered_at: expect.stringMatching(/^\d{4}-\d\d-\d\dT/) }]],
      ['eq', ['profile_id', 'a1']],
      ['in', ['token', [OLD, NEW]]],
      ['lte', ['created_at', '2026-12-17T18:16:00.000Z']],
      ['is', ['unregistered_at', null]],
      ['select', ['token']],
    ]);
  });

  it('never deletes a binding and never touches the profile', async () => {
    const { db, log } = chainDb();
    await markUnregistered(db, MARK);
    expect(callsOf(log, 'push_device_sessions').map(([op]) => op)).not.toContain('delete');
    expect(callsOf(log, 'profiles')).toEqual([]);
  });

  it('a binding claimed afresh since, or marked already, is left as it is: nothing marked', async () => {
    const { db } = chainDb({ push_device_sessions: [{ data: [] }] });
    expect(await markUnregistered(db, MARK)).toEqual([]);
  });

  it('a failed write throws', async () => {
    const { db } = chainDb({ push_device_sessions: [{ data: null, error: { message: 'boom' } }] });
    await expect(markUnregistered(db, MARK)).rejects.toThrow();
  });
});
