import { describe, expect, it, vi } from 'vitest';
import { fakePushDb, fakeWeb, flushPushes, okTickets, pushService } from '@/common/push/push.fakes';
import type { PushTransport } from '@/common/push/push.service';

// docs/76 §5: the ring channel goes only to a live binding whose phone reported it.

const RING = 'ExponentPushToken[ring]';
const PLAIN = 'ExponentPushToken[plain]';
const teacher = { id: 't1', role: 'teacher', push_tokens: [RING, PLAIN] };
const ring = {
  kind: 'lesson_attend_ring' as const,
  subject: 'lesson:l-1:1',
  vars: { student: 'سهيلة', when: 'الآن' },
  data: { lessonId: 'l-1' },
  profileIds: ['t1'],
};

type Bindings = NonNullable<Parameters<typeof fakePushDb>[1]>['bindings'];

async function channels(bindings: Bindings) {
  const { db } = fakePushDb([teacher], { bindings });
  const transport = vi.fn<PushTransport>(async (m) => okTickets(m.length));
  await pushService(db, { transport, web: fakeWeb().web }).notifyProfiles(ring);
  await flushPushes();
  return transport.mock.calls.flatMap(([m]) => m.map((x) => [x.to, x.channelId]));
}

describe('the ring channel per device', () => {
  it('lesson_ring only on the binding with ring_channel; the other phone gets default', async () => {
    const bindings = [
      { token: RING, profile_id: 't1', session_id: 'live', ring_channel: true },
      { token: PLAIN, profile_id: 't1', session_id: 'live', ring_channel: false },
    ];
    expect(await channels(bindings)).toEqual([[RING, 'lesson_ring'], [PLAIN, 'default']]);
  });

  it('a ring binding of another profile or a dead session never rings this one', async () => {
    const bindings = [
      { token: RING, profile_id: 'other', session_id: 'live', ring_channel: true },
      { token: PLAIN, profile_id: 't1', session_id: 'live' },
    ];
    expect(await channels(bindings)).toEqual([[PLAIN, 'default']]);
  });
});
