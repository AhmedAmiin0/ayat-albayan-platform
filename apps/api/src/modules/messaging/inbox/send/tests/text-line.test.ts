import { afterEach, describe, expect, it, vi } from 'vitest';
import { setNumbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import { threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import type { ThreadWindow } from '@/modules/messaging/inbox/send/send-number';
import { NUMBERS } from '@/modules/messaging/inbox/send/send-number.fakes';
import { textLine } from '@/modules/messaging/inbox/send/text-line';

// After the 24 h window a staff text on a Graph chat line (meta or kapso) is queued marked
// awaiting_reply (the sender sends the reopen template first). Fakes only: no Kapso, no WhatsApp.

const NOW = new Date('2026-10-31T10:00:00Z');
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000).toISOString();
const old = hoursAgo(30);
const closed = threadRow({ last_inbound_at: old, last_notifications_inbound_at: old });
const openChat = threadRow({ last_inbound_at: hoursAgo(1), last_chat_inbound_at: hoursAgo(1) });
const LINES = {
  WA_API_BASE: 'http://wa-stub.test',
  WA_PHONE_NUMBER_ID: 'n-phone',
  WA_WABA_ID: 'n-waba',
  WA_ACCESS_TOKEN: 'meta-token-fake',
  WA_CHAT_PHONE_NUMBER_ID: 'c-phone',
  WA_CHAT_WABA_ID: 'c-waba',
  KAPSO_API_BASE: 'http://wa-stub.test/kapso',
  KAPSO_API_KEY: 'kapso-key-fake',
  WACRM_API_BASE: 'http://wa-stub.test/crm/api/v1',
  WACRM_API_KEY: 'crm-key-fake',
};
const chatOn = (provider: 'meta' | 'kapso' | 'crm') => {
  for (const [k, v] of Object.entries({ ...LINES, WA_CHAT_PROVIDER: provider })) vi.stubEnv(k, v);
};
const noWindows = async (): Promise<ThreadWindow[]> => [];
const at = { now: NOW, windows: noWindows };
const code = (e: unknown) => (e as { getResponse(): { code: string } }).getResponse().code;
const status = (e: unknown) => (e as { getStatus(): number }).getStatus();

afterEach(() => {
  setNumbersOverlay(null);
  vi.unstubAllEnvs();
});

describe('textLine', () => {
  it.each(['kapso', 'meta'] as const)('%s chat line, every window closed: held on chat', async (p) => {
    chatOn(p);
    const want = { line: 'chat', error_code: 'awaiting_reply' };
    expect(await textLine(closed, at)).toEqual(want);
  });

  it('an open window: the usual line, never marked (a plain send)', async () => {
    chatOn('kapso');
    expect(await textLine(openChat, at)).toEqual({ line: 'chat' });
  });

  it('a crm chat line keeps 409 session_closed', async () => {
    chatOn('crm');
    const e = await textLine(closed, at).catch((x: unknown) => x);
    expect([status(e), code(e)]).toEqual([409, 'session_closed']);
  });

  it('no thread (the number never wrote): 409 even on kapso', async () => {
    chatOn('kapso');
    const e = await textLine(null, at).catch((x: unknown) => x);
    expect([status(e), code(e)]).toEqual([409, 'session_closed']);
  });

  it.each(['kapso', 'meta'] as const)('module mode, %s: the default chat number', async (p) => {
    chatOn(p);
    // A meta chat number has its own token in module mode (no borrowing from the other line).
    vi.stubEnv('WA_CHAT_ACCESS_TOKEN', 'chat-token-fake');
    setNumbersOverlay({ values: {}, numberIds: { chat: 'num-chat' }, numbers: NUMBERS });
    const want = { line: 'chat', number_id: 'num-chat', error_code: 'awaiting_reply' };
    expect(await textLine(closed, at)).toEqual(want);
  });
});
