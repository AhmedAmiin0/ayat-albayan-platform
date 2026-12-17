import { afterEach, describe, expect, it, vi } from 'vitest';
import { setNumbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import { chatOn, closed, hoursAgo, moduleMode, NOW, notifOpen } from './teacher-line.fakes';
import type { ThreadWindow } from '@/modules/messaging/inbox/send/send-number';
import { pinnedLine } from '@/modules/messaging/inbox/send/teacher-line';
import type { ChatNumber } from '@/modules/messaging/inbox/send/send-line.types';

// docs/71 Part 2: a teacher's sends leave from the number the admin chose; after the window
// the text waits behind the reopen template (AWAITING_REPLY), never a 409.

const windowsOf = (rows: ThreadWindow[]) => async () => rows;
const at = (pinned: ChatNumber, rows: ThreadWindow[] = []) => ({
  now: NOW,
  windows: windowsOf(rows),
  pinned,
});
const code = (e: unknown) => (e as { getResponse(): { code: string } }).getResponse().code;
const status = (e: unknown) => (e as { getStatus(): number }).getStatus();
const SECOND: ChatNumber = { id: 'num-chat-2', purpose: 'chat' };
const NOTIF: ChatNumber = { id: 'num-notif', purpose: 'notifications' };
const CHAT_DEFAULT_PIN: ChatNumber = { id: 'num-chat', purpose: 'chat' };

afterEach(() => {
  setNumbersOverlay(null);
  vi.unstubAllEnvs();
});

describe('pinnedLine: module mode, the chosen wa_numbers row', () => {
  it('its window open: that number and its purpose line, a plain send', async () => {
    moduleMode();
    const rows = [{ numberId: 'num-chat-2', line: 'chat' as const, lastInboundAt: hoursAgo(1) }];
    expect(await pinnedLine(closed, at(SECOND, rows))).toEqual({
      line: 'chat',
      number_id: 'num-chat-2',
    });
  });

  it('the chat default number, its window closed: held on it (its reopen leaves from it)', async () => {
    moduleMode();
    expect(await pinnedLine(closed, at(CHAT_DEFAULT_PIN))).toEqual({
      line: 'chat',
      number_id: 'num-chat',
      error_code: 'awaiting_reply',
    });
  });

  it('another number, its window closed: null, never held where no reopen can go', async () => {
    moduleMode();
    const rows = [{ numberId: 'num-chat', line: 'chat' as const, lastInboundAt: hoursAgo(1) }];
    expect(await pinnedLine(closed, at(SECOND, rows))).toBeNull();
  });

  it('a notifications number: its unstamped history opens its window', async () => {
    moduleMode();
    const rows = [{ numberId: null, line: 'notifications' as const, lastInboundAt: hoursAgo(2) }];
    expect(await pinnedLine(notifOpen, at(NOTIF, rows))).toEqual({
      line: 'notifications',
      number_id: 'num-notif',
    });
  });

  it('a disabled or unknown number cannot send: null (the usual pick decides)', async () => {
    moduleMode();
    expect(await pinnedLine(closed, at({ id: 'num-off', purpose: 'chat' }))).toBeNull();
    expect(await pinnedLine(closed, at({ id: 'gone', purpose: 'chat' }))).toBeNull();
  });
});

describe('pinnedLine: legacy comms, the number’s purpose line', () => {
  it('a notifications number with its window open leaves from notifications', async () => {
    chatOn('kapso');
    expect(await pinnedLine(notifOpen, at(NOTIF))).toEqual({ line: 'notifications' });
  });

  it('a chat number after the window: held on chat', async () => {
    chatOn('kapso');
    expect(await pinnedLine(closed, at(SECOND))).toEqual({
      line: 'chat',
      error_code: 'awaiting_reply',
    });
  });

  it('a notifications number after the window: null (the reopen leaves from chat)', async () => {
    chatOn('kapso');
    expect(await pinnedLine(closed, at(NOTIF))).toBeNull();
  });

  it('a crm line after the window keeps 409 session_closed; no thread is 409 too', async () => {
    chatOn('crm');
    const e = await pinnedLine(closed, at(SECOND)).catch((x: unknown) => x);
    expect([status(e), code(e)]).toEqual([409, 'session_closed']);
    const none = await pinnedLine(null, at(NOTIF)).catch((x: unknown) => x);
    expect([status(none), code(none)]).toEqual([409, 'session_closed']);
  });

  it('a purpose line that is not configured: null', async () => {
    vi.stubEnv('WA_API_BASE', 'http://wa-stub.test');
    expect(await pinnedLine(closed, at(SECOND))).toBeNull();
  });
});
