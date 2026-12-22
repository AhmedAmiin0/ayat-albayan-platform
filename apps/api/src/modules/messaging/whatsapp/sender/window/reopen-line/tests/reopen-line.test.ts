import { afterEach, describe, expect, it, vi } from 'vitest';
import { setNumbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import type { LineTemplates } from '@/modules/messaging/whatsapp/sender/window/reopen-line/line-templates';
import { ReopenLine } from '@/modules/messaging/whatsapp/sender/window/reopen-line/reopen-line';
import type { ReopenLineRepo } from '@/modules/messaging/whatsapp/sender/window/reopen-line/reopen-line.repo';

const PHONE = '+966500000001';
const WELCOME = { key: 'welcome_greeting', meta_name: 'welcome_greeting', language: 'ar' };
const ON_NOTIFICATIONS = {
  last_chat_inbound_at: '2026-12-01T08:00:00Z',
  last_notifications_inbound_at: '2026-12-02T08:00:00Z',
};
const ON_CHAT = { ...ON_NOTIFICATIONS, last_chat_inbound_at: '2026-12-03T08:00:00Z' };

function fakes(inbounds = ON_NOTIFICATIONS) {
  const repo = {
    inbounds: vi.fn(async () => new Map([[PHONE, inbounds]])),
    teacherWaiting: vi.fn(async () => false),
  };
  const templates = { approved: vi.fn(async () => true) };
  const line = new ReopenLine(
    repo as unknown as ReopenLineRepo,
    templates as unknown as LineTemplates,
  );
  return { repo, templates, line };
}
const ask = { phone: PHONE, template: WELCOME, teacher: false };

afterEach(() => setNumbersOverlay(null));

describe('ReopenLine.from: the reopen leaves from the number the closed chat was on', () => {
  it('last wrote to notifications, approved there: from notifications', async () => {
    const f = fakes();
    await expect(f.line.from(ask)).resolves.toEqual({ line: 'notifications' });
    expect(f.templates.approved).toHaveBeenCalledWith('notifications', WELCOME);
  });

  it('module mode: stamped with the notifications line default number', async () => {
    setNumbersOverlay({
      values: {},
      numberIds: { notifications: 'n-2', chat: 'n-1' },
      numbers: [],
    });
    await expect(fakes().line.from(ask)).resolves.toEqual({
      line: 'notifications',
      number_id: 'n-2',
    });
  });

  it('last wrote to chat, or nothing known: null (from chat, as before)', async () => {
    const f = fakes(ON_CHAT);
    await expect(f.line.from(ask)).resolves.toBeNull();
    expect(f.templates.approved).not.toHaveBeenCalled();
    const none = fakes();
    none.repo.inbounds.mockResolvedValue(new Map());
    await expect(none.line.from(ask)).resolves.toBeNull();
  });

  it('not approved on the notifications number (or it is off): null', async () => {
    const f = fakes();
    f.templates.approved.mockResolvedValue(false);
    await expect(f.line.from(ask)).resolves.toBeNull();
  });

  it("a teacher's text, or a teacher's held text waiting for a chat answer: null", async () => {
    await expect(fakes().line.from({ ...ask, teacher: true })).resolves.toBeNull();
    const f = fakes();
    f.repo.teacherWaiting.mockResolvedValue(true);
    await expect(f.line.from(ask)).resolves.toBeNull();
    expect(f.repo.teacherWaiting).toHaveBeenCalledWith(PHONE);
  });

  it('a failed read: null (chat), never throws', async () => {
    const f = fakes();
    f.repo.inbounds.mockRejectedValue(new Error('db down'));
    await expect(f.line.from(ask)).resolves.toBeNull();
  });
});
