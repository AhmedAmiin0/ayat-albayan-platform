import { describe, expect, it, vi } from 'vitest';
import { fakePushDb, fakeWeb, flushPushes, okTickets, pushService } from '@/common/push/push.fakes';
import type { PushTransport } from '@/common/push/push.service';

// docs/79 §3, §5: the call is data-only on the phone that reported the call screen; the token in
// the call's data reaches the devices only, never the bell row.

const CALL = 'ExponentPushToken[call]';
const PLAIN = 'ExponentPushToken[plain]';
const guardian = { id: 'g1', role: 'guardian', push_tokens: [CALL, PLAIN] };
const call = {
  kind: 'lesson_call' as const,
  subject: 'ring:r-1',
  vars: { caller: 'أبرار' },
  data: { lessonId: 'l-1', ringId: 'r-1' },
  deviceData: { token: 'secret-token', ringSeconds: '30' },
  profileIds: ['g1'],
};

type Bindings = NonNullable<Parameters<typeof fakePushDb>[1]>['bindings'];
const bindings: Bindings = [
  { token: CALL, profile_id: 'g1', session_id: 'live', call_screen: true },
  { token: PLAIN, profile_id: 'g1', session_id: 'live', ring_channel: true },
];

async function send(opts: { bindings?: Bindings } = { bindings }) {
  const { db, writes } = fakePushDb([guardian], opts);
  const transport = vi.fn<PushTransport>(async (m) => okTickets(m.length));
  await pushService(db, { transport, web: fakeWeb().web }).notifyProfiles(call);
  await flushPushes();
  const messages = transport.mock.calls.flatMap(([m]) => m);
  return { messages, rows: writes.filter((w) => w.op === 'upsert').map((w) => w.value) };
}

describe('the lesson call per device', () => {
  it('data-only on the call-screen phone, loud and visible on lesson_ring elsewhere', async () => {
    const { messages } = await send();
    expect(messages.map((m) => [m.to, m.title ?? null, m.channelId ?? null, m.priority])).toEqual([
      [CALL, null, null, 'high'],
      [PLAIN, 'أبرار يرنّ عليك', 'lesson_ring', 'high'],
    ]);
  });

  it('the device data carries the token and the ring time; the bell row never does', async () => {
    const { messages, rows } = await send();
    for (const m of messages)
      expect(m.data).toMatchObject({ token: 'secret-token', ringId: 'r-1' });
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain('secret-token');
    expect(rows[0]).toMatchObject({
      data: { kind: 'lesson_call', lessonId: 'l-1', ringId: 'r-1' },
    });
  });

  it('a call-screen binding of another profile never makes this phone silent', async () => {
    const other: Bindings = [
      { token: CALL, profile_id: 'someone', session_id: 'live', call_screen: true },
      { token: CALL, profile_id: 'g1', session_id: 'live' },
    ];
    const { messages } = await send({ bindings: other });
    expect(messages.map((m) => [m.to, m.channelId])).toEqual([[CALL, 'default']]);
  });
});
