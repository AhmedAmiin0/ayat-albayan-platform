import { afterEach, describe, expect, it, vi } from 'vitest';
import { setNumbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import { threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import type { ThreadWindow } from '@/modules/messaging/inbox/send/send-number';
import { NUMBERS } from '@/modules/messaging/inbox/send/send-number.fakes';
import { sendLine, textLine } from '@/modules/messaging/inbox/send/text-line';

// A staff send leaves from the number the family last wrote to while its window is open
// (docs/23c decision 6). Fakes only: no Kapso, no CRM, no WhatsApp.

const NOW = new Date('2026-11-21T10:00:00Z');
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000).toISOString();
const notifOnly = threadRow({
  last_inbound_at: hoursAgo(1),
  last_chat_inbound_at: hoursAgo(30),
  last_notifications_inbound_at: hoursAgo(1),
});
const wroteAt = (chat: number, notifications: number) =>
  threadRow({
    last_inbound_at: hoursAgo(Math.min(chat, notifications)),
    last_chat_inbound_at: hoursAgo(chat),
    last_notifications_inbound_at: hoursAgo(notifications),
  });
const LINES = {
  WA_PROVIDER: 'crm',
  WACRM_API_BASE: 'http://wa-stub.test/crm/api/v1',
  WACRM_API_KEY: 'crm-key-fake',
  WA_API_BASE: 'http://wa-stub.test',
  WA_CHAT_PHONE_NUMBER_ID: 'c-phone',
  WA_CHAT_WABA_ID: 'c-waba',
  KAPSO_API_BASE: 'http://wa-stub.test/kapso',
  KAPSO_API_KEY: 'kapso-key-fake',
  WA_ACCESS_TOKEN: 'meta-token-fake',
};
const chatOn = (provider: 'meta' | 'kapso') => {
  for (const [k, v] of Object.entries({ ...LINES, WA_CHAT_PROVIDER: provider })) vi.stubEnv(k, v);
};
const notifWindow = (numberId: string | null): ThreadWindow[] => [
  { numberId, line: 'notifications', lastInboundAt: hoursAgo(1) },
];
const chatWindow = (hours: number): ThreadWindow[] => [
  { numberId: 'num-chat', line: 'chat', lastInboundAt: hoursAgo(hours) },
];
const moduleMode = () => {
  chatOn('kapso');
  setNumbersOverlay({ values: {}, numberIds: { chat: 'num-chat' }, numbers: NUMBERS });
};
const legacy = { now: NOW, windows: async (): Promise<ThreadWindow[]> => [] };

afterEach(() => {
  setNumbersOverlay(null);
  vi.unstubAllEnvs();
});

describe('a staff send follows the number the family last wrote to', () => {
  it('both windows open, notifications written to last: leaves from notifications', async () => {
    chatOn('kapso');
    expect(await textLine(wroteAt(3, 1), legacy)).toEqual({ line: 'notifications' });
  });

  it('both windows open, chat written to last: leaves from chat', async () => {
    chatOn('kapso');
    expect(await textLine(wroteAt(1, 3), legacy)).toEqual({ line: 'chat' });
  });

  it('both written to at the same instant: chat', async () => {
    chatOn('kapso');
    expect(await textLine(wroteAt(1, 1), legacy)).toEqual({ line: 'chat' });
  });

  it.each(['kapso', 'meta'] as const)('%s chat line, only notifications open', async (p) => {
    chatOn(p);
    expect(await textLine(notifOnly, legacy)).toEqual({ line: 'notifications' });
  });

  it('every window closed: held on chat, even with notifications written to last', async () => {
    chatOn('kapso');
    const held = { line: 'chat', error_code: 'awaiting_reply' };
    expect(await textLine(wroteAt(40, 30), legacy)).toEqual(held);
  });

  it('about one message (a reaction, a correction): its own line, whatever came last', async () => {
    chatOn('kapso');
    const about = (line: string | null) => ({ ...legacy, about: { line } });
    expect(await sendLine(wroteAt(3, 1), about('chat'))).toEqual({ line: 'chat' });
    expect(await sendLine(wroteAt(1, 3), about('notifications'))).toEqual({ line: 'notifications' });
    expect(await sendLine(wroteAt(3, 1), about(null))).toEqual({ line: 'chat' });
  });

  it('about a message whose number is closed: held or refused there, never moved', async () => {
    chatOn('kapso');
    const aboutChat = { ...legacy, about: { line: 'chat' } };
    const held = { line: 'chat', error_code: 'awaiting_reply' };
    expect(await textLine(notifOnly, aboutChat)).toEqual(held);
    await expect(sendLine(notifOnly, aboutChat)).rejects.toMatchObject({
      response: { code: 'session_closed' },
    });
  });

  it('module mode, about one message: its own number only', async () => {
    moduleMode();
    const windows = async () => [...chatWindow(3), ...notifWindow('num-notif')];
    const about = { line: 'chat', number_id: 'num-chat' };
    const from = await sendLine(wroteAt(3, 1), { now: NOW, windows, about });
    expect(from).toEqual({ line: 'chat', number_id: 'num-chat' });
  });

  it.each([null, 'num-notif'])('module mode (%s): the notifications number', async (id) => {
    moduleMode();
    const at = { now: NOW, windows: async () => [...chatWindow(3), ...notifWindow(id)] };
    const want = { line: 'notifications', number_id: 'num-notif' };
    expect(await textLine(wroteAt(3, 1), at)).toEqual(want);
  });

  it('module mode, chat written to last: the chat number', async () => {
    moduleMode();
    const at = { now: NOW, windows: async () => [...notifWindow('num-notif'), ...chatWindow(0.5)] };
    expect(await textLine(wroteAt(0.5, 1), at)).toEqual({ line: 'chat', number_id: 'num-chat' });
  });

  it('no chat line at all: the notifications window still answers (a single line)', async () => {
    for (const [k, v] of Object.entries(LINES)) vi.stubEnv(k, v);
    vi.stubEnv('WA_CHAT_PHONE_NUMBER_ID', '');
    expect(await sendLine(notifOnly, legacy)).toEqual({});
  });
});
