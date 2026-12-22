import { afterEach, describe, expect, it, vi } from 'vitest';
import { PHONE, threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { threadReactable } from '@/modules/messaging/inbox/reactions/reaction-line';
import type { ThreadsRepo } from '@/modules/messaging/inbox/threads/threads.repo';

// The reaction row shows only where the reaction can leave: on the line the next reply takes.
// Prod's two lines: chat on kapso, notifications on the crm (which has no reaction call).

const NOW = new Date('2026-12-22T10:00:00Z');
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000).toISOString();
const LINES = {
  WA_PROVIDER: 'crm',
  WACRM_API_BASE: 'http://wa-stub.test/crm/api/v1',
  WACRM_API_KEY: 'crm-key-fake',
  WA_CHAT_PROVIDER: 'kapso',
  WA_CHAT_PHONE_NUMBER_ID: 'c-phone',
  WA_CHAT_WABA_ID: 'c-waba',
  KAPSO_API_BASE: 'http://wa-stub.test/kapso',
  KAPSO_API_KEY: 'kapso-key-fake',
};

/** Both windows are open; the family wrote to each this many hours ago. */
const reactable = (chat: number, notifications: number) => {
  for (const [k, v] of Object.entries(LINES)) vi.stubEnv(k, v);
  const thread = threadRow({
    last_chat_inbound_at: hoursAgo(chat),
    last_notifications_inbound_at: hoursAgo(notifications),
  });
  const queries = { thread: async () => thread, numberWindows: async () => [] };
  return threadReactable(queries as unknown as ThreadsRepo, PHONE, NOW);
};

afterEach(() => vi.unstubAllEnvs());

describe('threadReactable', () => {
  it('chat written to last: the chat line reacts', async () => {
    expect(await reactable(1, 3)).toBe(true);
  });

  it('notifications written to last: no reactions from the crm line', async () => {
    expect(await reactable(3, 1)).toBe(false);
  });
});
