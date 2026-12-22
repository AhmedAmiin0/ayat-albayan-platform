import { afterEach, describe, expect, it, vi } from 'vitest';
import { PHONE, threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import {
  NOW,
  reactionHarness,
  request,
  target,
} from '@/modules/messaging/inbox/reactions/reaction.fakes';
import { threadReactable } from '@/modules/messaging/inbox/reactions/reaction-line';
import type { ThreadsRepo } from '@/modules/messaging/inbox/threads/threads.repo';

// The reaction row shows while a line that can react is open, whichever was written to last.
// Prod's two lines: chat on kapso, notifications on the crm (which has no reaction call).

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

/** The family wrote to each line this many hours ago. */
const wroteAt = (chat: number, notifications: number) => {
  for (const [k, v] of Object.entries(LINES)) vi.stubEnv(k, v);
  return threadRow({
    last_chat_inbound_at: hoursAgo(chat),
    last_notifications_inbound_at: hoursAgo(notifications),
  });
};
const reactable = (chat: number, notifications: number) => {
  const thread = wroteAt(chat, notifications);
  const queries = { thread: async () => thread, numberWindows: async () => [] };
  return threadReactable(queries as unknown as ThreadsRepo, PHONE, NOW);
};

afterEach(() => vi.unstubAllEnvs());

describe('threadReactable', () => {
  it('chat still open, notifications written to last: chat messages keep their reactions', async () => {
    expect(await reactable(3, 1)).toBe(true);
  });

  it('only notifications open: no reactions from the crm line', async () => {
    expect(await reactable(30, 1)).toBe(false);
  });
});

describe('a reaction beside a newer notifications message', () => {
  it('leaves from the line of the message it reacts to', async () => {
    const h = reactionHarness(target({ line: 'chat' }));
    h.threads.thread.mockResolvedValue(wroteAt(3, 1));
    await h.service.react(request(), NOW);
    expect(h.outbox.send).toHaveBeenCalledWith(expect.objectContaining({ line: 'chat' }));
  });
});
