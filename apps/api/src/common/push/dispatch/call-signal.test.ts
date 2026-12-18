import { describe, expect, it, vi } from 'vitest';
import { fakePushDb, okTickets } from '@/common/push/push.fakes';
import type { PushTransport } from '@/common/push/push.service';
import { CallSignal } from './call-signal';
import { CallSignalRepo } from './call-signal.repo';

// docs/79 §2: the cancel stops the ringing on every phone of the callee that draws the call
// itself; no bell row, nothing for a phone that only got the visible push.

const CALL = 'ExponentPushToken[call]';
const PLAIN = 'ExponentPushToken[plain]';
const RING_ID = '00000000-0000-4000-8000-0000000000e1';
const guardian = { id: 'g1', role: 'guardian', push_tokens: [CALL, PLAIN] };
const bindings = [
  { token: CALL, profile_id: 'g1', session_id: 'live', call_screen: true },
  { token: PLAIN, profile_id: 'g1', session_id: 'live' },
];

function signal(transport = vi.fn<PushTransport>(async (m) => okTickets(m.length))) {
  const { db, writes } = fakePushDb([guardian], { bindings });
  return { cancel: new CallSignal(new CallSignalRepo(db), transport), transport, writes };
}

describe('CallSignal.cancel', () => {
  it('a data-only cancel to the call-screen phones only, and no bell row', async () => {
    const { cancel, transport, writes } = signal();
    await cancel.cancel({ ringId: RING_ID, profileIds: ['g1'] });
    expect(transport.mock.calls).toEqual([
      [
        [
          {
            to: CALL,
            data: { kind: 'lesson_call_cancel', ringId: RING_ID },
            priority: 'high',
            ttl: 60,
          },
        ],
      ],
    ]);
    expect(writes).toEqual([]);
  });

  it('nobody to stop: no Expo call', async () => {
    const { cancel, transport } = signal();
    await cancel.cancel({ ringId: RING_ID, profileIds: [] });
    await cancel.cancel({ ringId: RING_ID, profileIds: ['stranger'] });
    expect(transport).not.toHaveBeenCalled();
  });

  it('never throws: a failed Expo call is only logged', async () => {
    const { cancel } = signal(vi.fn<PushTransport>(async () => Promise.reject(new Error('down'))));
    await expect(cancel.cancel({ ringId: RING_ID, profileIds: ['g1'] })).resolves.toBeUndefined();
  });
});
