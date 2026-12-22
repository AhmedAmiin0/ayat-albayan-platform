import { describe, expect, it } from 'vitest';
import {
  inboundsOf,
  reopenOf,
  windowFakes,
} from '@/modules/messaging/whatsapp/sender/window/window.fakes';

// A held text is released by an answer on EITHER messaging number after its hold began, and
// leaves from the number answered on; a teacher's text keeps its chat number.

const A = '+966500000001';
const NOW = new Date('2026-11-03T10:00:00Z');
const HELD_AT = '2026-11-03T07:59:00Z';
const held = (over: Record<string, unknown> = {}) => ({
  id: 'h1',
  phone_e164: A,
  created_at: HELD_AT,
  scheduled_for: HELD_AT,
  expires_at: '2026-11-10T00:00:00Z',
  error_text: null,
  sent_by_teacher_id: null,
  ...over,
});

function run(inbounds: Parameters<typeof inboundsOf>[1], row = held()) {
  const f = windowFakes();
  f.repo.waiting.mockResolvedValue([row] as never);
  f.repo.reopens.mockResolvedValue([
    reopenOf({ phone_e164: A, created_at: '2026-11-03T07:59:30Z' }),
  ]);
  f.lineRepo.inbounds.mockResolvedValue(inboundsOf(A, inbounds));
  return { f, done: f.release.run(NOW) };
}

describe('WindowRelease: the number the person answers on', () => {
  it('an answer on the notifications number: released from notifications', async () => {
    const { f, done } = run({ notifications: '2026-11-03T09:00:00Z' });
    await expect(done).resolves.toBe(1);
    expect(f.repo.release).toHaveBeenCalledWith(['h1'], 'notifications');
    expect(f.repo.release).not.toHaveBeenCalledWith(['h1']);
  });

  it('an answer on the chat number: released from chat, as before', async () => {
    const { f, done } = run({ chat: '2026-11-03T09:00:00Z' });
    await done;
    expect(f.repo.release).toHaveBeenCalledExactlyOnceWith(['h1']);
  });

  it('both answered: the newer one; the same instant: chat', async () => {
    const later = run({ chat: '2026-11-03T08:30:00Z', notifications: '2026-11-03T09:00:00Z' });
    await later.done;
    expect(later.f.repo.release).toHaveBeenCalledWith(['h1'], 'notifications');
    const same = run({ chat: '2026-11-03T09:00:00Z', notifications: '2026-11-03T09:00:00Z' });
    await same.done;
    expect(same.f.repo.release).toHaveBeenCalledExactlyOnceWith(['h1']);
  });

  it('an answer before the hold began releases nothing (never into a closed window)', async () => {
    const { f, done } = run({
      chat: '2026-11-02T09:00:00Z',
      notifications: '2026-11-03T07:00:00Z',
    });
    await expect(done).resolves.toBe(0);
    expect(f.repo.release).toHaveBeenCalledExactlyOnceWith([]);
  });

  it("a teacher's held text: only a chat answer releases it (its pinned number)", async () => {
    const teacher = held({ sent_by_teacher_id: 't0000000-0000-4000-8000-000000000001' });
    const onNotifications = run({ notifications: '2026-11-03T09:00:00Z' }, teacher);
    await expect(onNotifications.done).resolves.toBe(0);
    const onChat = run(
      { chat: '2026-11-03T09:00:00Z', notifications: '2026-11-03T09:30:00Z' },
      teacher,
    );
    await onChat.done;
    expect(onChat.f.repo.release).toHaveBeenCalledExactlyOnceWith(['h1']);
  });

  it('a row held before this change (stamped chat) follows the answer the same way', async () => {
    const { f, done } = run({ notifications: '2026-11-03T09:00:00Z' }, held({ error_text: null }));
    await done;
    expect(f.repo.release).toHaveBeenCalledWith(['h1'], 'notifications');
  });

  it('an answer more than 24 h old releases nothing: its window is closed again', async () => {
    const f = windowFakes();
    f.repo.waiting.mockResolvedValue([held()] as never);
    f.lineRepo.inbounds.mockResolvedValue(inboundsOf(A, { notifications: '2026-11-03T09:00:00Z' }));
    await expect(f.release.run(new Date('2026-11-04T09:30:00Z'))).resolves.toBe(0);
    expect(f.repo.release).toHaveBeenCalledExactlyOnceWith([]);
  });

  it('a concurrent pass already released it: the compare-and-set moves nothing, counted 0', async () => {
    const { f } = run({ notifications: '2026-11-03T09:00:00Z' });
    f.repo.release.mockResolvedValue(0);
    await expect(f.release.run(NOW)).resolves.toBe(0);
  });
});
