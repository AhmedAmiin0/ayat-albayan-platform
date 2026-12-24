import { beforeEach, describe, expect, it } from 'vitest';
import {
  NOW,
  PHONE,
  staffText,
  windowFakes,
} from '@/modules/messaging/whatsapp/sender/window/window.fakes';

// A closed chat reopens from the number the person last wrote to (ReopenLine decides; null: chat).

let f = windowFakes();
const at = (row = staffText()) => ({ row, now: NOW, line: 'chat' as const });
const queued = (): unknown => f.repo.queueReopen.mock.calls.at(0)?.at(0);

describe("WindowHold: the automatic reopen leaves from the chat's own number", () => {
  beforeEach(() => {
    f = windowFakes();
  });

  it('last wrote to notifications, approved there: the reopen is stamped notifications', async () => {
    f.reopenLine.from.mockResolvedValue({ line: 'notifications' });
    await expect(f.hold.due(at())).resolves.toBe('waiting');
    expect(queued()).toMatchObject({ template_key: 'welcome_greeting', line: 'notifications' });
    expect(f.reopenLine.from).toHaveBeenCalledWith({
      phone: PHONE,
      template: expect.objectContaining({ key: 'welcome_greeting' }),
      teacher: false,
    });
  });

  it('module mode: stamped with the notifications number too', async () => {
    f.reopenLine.from.mockResolvedValue({ line: 'notifications', number_id: 'n-2' });
    await f.hold.due(at());
    expect(queued()).toMatchObject({ line: 'notifications', number_id: 'n-2' });
  });

  it("last wrote to chat or not approved on notifications (null): the template's line", async () => {
    await f.hold.due(at());
    expect(queued()).not.toHaveProperty('line', 'notifications');
    expect(queued()).not.toHaveProperty('number_id');
  });

  it("a teacher's held text asks for a chat reopen", async () => {
    await f.hold.due(at(staffText({ sent_by_teacher_id: 't0000000-0000-4000-8000-000000000001' })));
    expect(f.reopenLine.from).toHaveBeenCalledWith(expect.objectContaining({ teacher: true }));
  });

  it('the same dedup key and audit line, whichever number it leaves from', async () => {
    f.reopenLine.from.mockResolvedValue({ line: 'notifications' });
    await f.hold.due(at());
    expect(queued()).toMatchObject({ dedup_key: `reopen:${PHONE}:2026-11-03` });
    expect(f.audit.record).toHaveBeenCalledOnce();
  });
});
