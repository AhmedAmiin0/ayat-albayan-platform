import { describe, expect, it, vi } from 'vitest';
import { fakePushDb, fakeWeb, flushPushes, okTickets, pushService } from '@/common/push/push.fakes';
import type { PushTransport } from '@/common/push/push.service/push.service';

const STUDENT = '3f1c2a5e-8b7d-4c1e-9a2b-1d2e3f4a5b6c';
const target = {
  kind: 'new_student' as const,
  subject: 'lesson-1',
  vars: { student: 'سهيلة', when: 'الأحد 4 أكتوبر 17:00' },
  data: { lessonId: 'lesson-1', studentId: STUDENT },
  profileIds: ['t1', 't1', 'a1'],
};
// Synthetic values only (the repo is public).
const PHONE = '+201000000123';
const SLASHED = '0100/000/0123';
const chat = (text: string) => ({
  ...target,
  kind: 'channel_message' as const,
  vars: { student: 'سهيلة', name: 'أم سهيلة', text },
});
const profiles = [
  { id: 't1', role: 'teacher', push_tokens: ['ExponentPushToken[t]'] },
  { id: 'a1', role: 'admin', push_tokens: [] },
];

describe('PushService.notifyProfiles (R-NOT-01, R-NOT-03)', () => {
  it('one row per distinct profile, the app push, and one web push per new row with the role’s path', async () => {
    const { db, writes } = fakePushDb(profiles);
    const transport = vi.fn<PushTransport>(async (m) => okTickets(m.length));
    const { web, send } = fakeWeb();
    await pushService(db, { transport, web }).notifyProfiles(target);
    await flushPushes();
    const rows = writes.filter((w) => w.op === 'upsert').map((w) => w.value);
    expect(rows).toEqual([
      expect.objectContaining({
        profile_id: 't1',
        kind: 'new_student',
        dedup_key: 'new_student:lesson-1:t1',
        title: 'طالب جديد في حلقاتك',
      }),
      expect.objectContaining({ profile_id: 'a1', dedup_key: 'new_student:lesson-1:a1' }),
    ]);
    expect(rows[0]).toMatchObject({
      body: 'سهيلة: أول حلقة الأحد 4 أكتوبر 17:00',
      data: { kind: 'new_student', lessonId: 'lesson-1', studentId: STUDENT },
    });
    expect(transport).toHaveBeenCalledTimes(1);
    expect(send.mock.calls).toEqual([
      [
        't1',
        {
          title: 'طالب جديد في حلقاتك',
          body: 'سهيلة: أول حلقة الأحد 4 أكتوبر 17:00',
          url: '/teacher/calendar',
          tag: 'new_student:lesson-1',
          urgency: 'normal',
        },
      ],
      ['a1', expect.objectContaining({ url: `/admin/students/${STUDENT}` })],
    ]);
  });

  it('no profiles = no read at all', async () => {
    const { db } = fakePushDb(profiles);
    await pushService(db, { transport: vi.fn<PushTransport>(), web: fakeWeb().web }).notifyProfiles(
      { ...target, profileIds: [] },
    );
    expect(db.from).not.toHaveBeenCalled();
  });

  it('a failure for one profile does not stop the next', async () => {
    const { db, writes } = fakePushDb(profiles);
    const { web, send } = fakeWeb();
    send.mockRejectedValueOnce(new Error('boom'));
    await expect(
      pushService(db, { transport: vi.fn<PushTransport>(), web }).notifyProfiles(target),
    ).resolves.toBeUndefined();
    await flushPushes();
    expect(writes.filter((w) => w.op === 'upsert')).toHaveLength(2);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('one event, two readers: the teacher’s row has no number, the admin’s has it', async () => {
    const { db, writes } = fakePushDb(profiles);
    await pushService(db).notifyProfiles(chat(`رقمي ${PHONE}`));
    expect(writes.filter((w) => w.op === 'upsert').map((w) => w.value)).toEqual([
      expect.objectContaining({ profile_id: 't1', body: 'أم سهيلة: رقمي •••' }),
      expect.objectContaining({ profile_id: 'a1', body: `أم سهيلة: رقمي ${PHONE}` }),
    ]);
  });

  it('a number written with slashes is masked in what a teacher’s device shows', async () => {
    const { db } = fakePushDb(profiles);
    const transport = vi.fn<PushTransport>(async (m) => okTickets(m.length));
    const { web, send } = fakeWeb();
    await pushService(db, { transport, web }).notifyProfiles(chat(`رقمي ${SLASHED}`));
    await flushPushes();
    expect(transport.mock.calls[0]?.[0][0]?.body).toBe('أم سهيلة: رقمي •••');
    expect(send.mock.calls).toEqual([
      ['t1', expect.objectContaining({ body: 'أم سهيلة: رقمي •••' })],
      ['a1', expect.objectContaining({ body: `أم سهيلة: رقمي ${SLASHED}` })],
    ]);
  });

  it('an e-mail address with many digits is hidden whole on a teacher’s device', async () => {
    const { db, writes } = fakePushDb(profiles);
    const { web, send } = fakeWeb();
    const event = {
      ...chat('راسلني user.1234567@example.com أو ٠١٠٠٠٠٠٠١٢٣'),
      title: 'من a1234567@example.com',
    };
    await pushService(db, { transport: vi.fn<PushTransport>(), web }).notifyProfiles(event);
    await flushPushes();
    expect(send.mock.calls[0]).toEqual([
      't1',
      expect.objectContaining({ title: 'من •••', body: 'أم سهيلة: راسلني ••• أو •••' }),
    ]);
    const [row] = writes.filter((w) => w.op === 'upsert').map((w) => w.value);
    expect(row).toMatchObject({ body: 'أم سهيلة: راسلني user.•••@example.com أو •••' });
  });
});
