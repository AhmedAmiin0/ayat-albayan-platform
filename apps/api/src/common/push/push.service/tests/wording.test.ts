import { describe, expect, it, vi } from 'vitest';
import { fakePushDb, fakeWeb, flushPushes, pushService } from '@/common/push/push.fakes';
import { lockScreenText } from '@/common/push/dispatch/push.lock-screen';
import type { PushTransport } from '@/common/push/push.service';

const event = {
  kind: 'lesson_rescheduled' as const,
  subject: 'lesson-1:t2',
  vars: { student: 'سهيلة أحمد', teacher: 'هدى سمير', when: 'الأحد 17 يناير 18:00' },
  wording: { title: 'حلقة بديلة لك', body: 'تدرّس {student} بدل {teacher}، {when}' },
  profileIds: ['t2'],
};

/** One kind, words of its own: a stand-in is a changed lesson, but not a moved one (docs/81 §5). */
describe('a push with words of its own', () => {
  it('fills the slots of the given words in the bell row, and keeps the kind', async () => {
    const { db, writes } = fakePushDb([{ id: 't2', role: 'teacher', push_tokens: [] }]);
    const pushes = pushService(db, { transport: vi.fn<PushTransport>(), web: fakeWeb().web });
    await pushes.notifyProfiles(event);
    await flushPushes();
    expect(writes[0]?.value).toMatchObject({
      kind: 'lesson_rescheduled',
      title: 'حلقة بديلة لك',
      body: 'تدرّس سهيلة أحمد بدل هدى سمير، الأحد 17 يناير 18:00',
    });
  });

  it('the lock screen says the same words with first names only', async () => {
    const { db } = fakePushDb([{ id: 't2', role: 'teacher', push_tokens: [] }]);
    const { web, send } = fakeWeb();
    await pushService(db, { transport: vi.fn<PushTransport>(), web }).notifyProfiles(event);
    await flushPushes();
    expect(send).toHaveBeenCalledWith(
      't2',
      expect.objectContaining({
        title: 'حلقة بديلة لك',
        body: 'تدرّس سهيلة بدل هدى، الأحد 17 يناير 18:00',
      }),
    );
  });

  it('a phone number in the given words is masked on the lock screen', () => {
    const wording = { title: 'حلقة', body: '{text}' };
    const shown = lockScreenText({
      kind: 'lesson_rescheduled',
      vars: { text: 'رقمي +201000000123' },
      wording,
    });
    expect(shown.body).toBe('رقمي •••0123');
  });
});
