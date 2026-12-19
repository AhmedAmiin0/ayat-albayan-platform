import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { MeService } from './me.service';

// docs/79 §3: a phone says it has the call screen and may show it over the lock screen; only its
// own binding is marked, and an app without the module stores false (it gets the visible push).

const A = 'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]';
const answers = () => ({
  'rpc:claim_push_device': [{ data: 'bound' }],
  profiles: [{ data: { push_tokens: [A] } }, { data: [] }],
  push_device_sessions: [{}],
});
const add = (db: ReturnType<typeof fakeDb>['db'], flags: object) =>
  new MeService(db).addPushToken({ userId: 'u-1', token: A, sessionId: 's-1', ...flags });

describe('MeService.addPushToken: the call screen flags', () => {
  it('stores call_screen and full_screen_ok on that token’s binding of the caller', async () => {
    const { db, calls } = fakeDb(answers());
    await add(db, { callScreen: true, fullScreenOk: true });
    const marks = calls
      .filter((c) => c.table === 'push_device_sessions')
      .map((c) => [c.method, c.args]);
    expect(marks).toEqual([
      ['update', [{ ring_channel: false, call_screen: true, full_screen_ok: true }]],
      ['eq', ['token', A]],
      ['eq', ['profile_id', 'u-1']],
    ]);
  });

  it('absent: both false, so an older app never gets a silent call', async () => {
    const { db, argsOf } = fakeDb(answers());
    await add(db, {});
    expect(argsOf('push_device_sessions', 'update')).toEqual([
      { ring_channel: false, call_screen: false, full_screen_ok: false },
    ]);
  });

  it('the call screen without the full-screen grant: the banner fallback', async () => {
    const { db, argsOf } = fakeDb(answers());
    await add(db, { callScreen: true, fullScreenOk: false });
    expect(argsOf('push_device_sessions', 'update')).toEqual([
      { ring_channel: false, call_screen: true, full_screen_ok: false },
    ]);
  });
});
