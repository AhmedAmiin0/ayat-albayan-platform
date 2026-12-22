import { describe, expect, it, vi } from 'vitest';
import { CRM_CONTACTS_LIVE_EVENT, CRM_INBOX_LIVE_EVENT } from '../../../templates';
import { createInboxLive } from '../../live-store';
import { connectInboxLive, type LiveChannel, type LiveClient } from '../live-connect';

type Handler = (m: { payload?: unknown }) => void;

function fakeClient() {
  const handlers = new Map<string, Handler>();
  const channel: LiveChannel = {
    on: vi.fn((_type, filter: { event: string }, cb: Handler) => {
      handlers.set(filter.event, cb);
      return channel;
    }),
    subscribe: vi.fn(() => channel),
  };
  const client = {
    channel: vi.fn(() => channel),
    removeChannel: vi.fn(() => Promise.resolve('ok')),
    getChannels: vi.fn(() => []),
    realtime: {
      setAuth: vi.fn(() => Promise.resolve()),
      disconnect: vi.fn(() => Promise.resolve()),
    },
  } satisfies LiveClient;
  return { client, handlers };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('connectInboxLive: the crm events', () => {
  it('hands an inbox and a contacts change to the same crm target', async () => {
    const { client, handlers } = fakeClient();
    const crm = vi.fn();
    connectInboxLive(client, createInboxLive(), {
      chat: vi.fn(),
      list: vi.fn(),
      badge: vi.fn(),
      crm,
    });
    await flush();
    handlers.get(CRM_INBOX_LIVE_EVENT)?.({ payload: { kind: 'conversation.note_added' } });
    handlers.get(CRM_CONTACTS_LIVE_EVENT)?.({ payload: { kind: 'contact.updated' } });
    expect(crm.mock.calls).toEqual([
      [{ kind: 'conversation.note_added' }],
      [{ kind: 'contact.updated' }],
    ]);
  });

  it('drops a contacts change once stopped', async () => {
    const { client, handlers } = fakeClient();
    const crm = vi.fn();
    const live = connectInboxLive(client, createInboxLive(), {
      chat: vi.fn(),
      list: vi.fn(),
      badge: vi.fn(),
      crm,
    });
    await flush();
    live.stop();
    handlers.get(CRM_CONTACTS_LIVE_EVENT)?.({ payload: {} });
    expect(crm).not.toHaveBeenCalled();
  });
});
