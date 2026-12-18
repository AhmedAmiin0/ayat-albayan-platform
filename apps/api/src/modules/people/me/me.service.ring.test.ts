import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { MeService } from './me.service';

// docs/76 §5: a phone that created the lesson_ring channel says so; only its binding is marked.

const A = 'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]';
const answers = () => ({
  'rpc:claim_push_device': [{ data: 'bound' }],
  profiles: [{ data: { push_tokens: [A] } }, { data: [] }],
  push_device_sessions: [{}],
});

describe('MeService.addPushToken: the ring channel', () => {
  it('ringChannel true: stores ring_channel = true on that token’s binding of the caller only', async () => {
    const { db, calls } = fakeDb(answers());
    await new MeService(db).addPushToken({ userId: 'u-1', token: A, sessionId: 's-1', ringChannel: true });
    const ring = calls.filter((c) => c.table === 'push_device_sessions').map((c) => [c.method, c.args]);
    expect(ring).toEqual([
      ['update', [{ ring_channel: true, call_screen: false, full_screen_ok: false }]],
      ['eq', ['token', A]],
      ['eq', ['profile_id', 'u-1']],
    ]);
  });

  it('absent or false: stored as false (a reinstall without the channel stops getting it)', async () => {
    for (const ringChannel of [undefined, false]) {
      const { db, argsOf } = fakeDb(answers());
      await new MeService(db).addPushToken({ userId: 'u-1', token: A, sessionId: 's-1', ringChannel });
      expect(argsOf('push_device_sessions', 'update')).toEqual([
        { ring_channel: false, call_screen: false, full_screen_ok: false },
      ]);
    }
  });
});
