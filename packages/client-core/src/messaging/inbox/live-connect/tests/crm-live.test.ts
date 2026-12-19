import { describe, expect, it, vi } from 'vitest';
import { connectInboxLive, type LiveChannel, type LiveClient } from '../live-connect';
import { createInboxLive } from '../../live-store';

type Listener = (m: { payload?: unknown }) => void;

function fakeClient() {
  const events = new Map<string, Listener>();
  const channel: LiveChannel = {
    on: vi.fn((_type, filter: { event: string }, cb: Listener) => {
      events.set(filter.event, cb);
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
  return { client, events };
}

const flush = () => new Promise((r) => setTimeout(r, 0));
const PAYLOAD = { kind: 'conversation.assigned', payload: { conversation_id: 'x' } };

describe('connectInboxLive: the crm inbox event on the same channel', () => {
  it('hands crm_inbox_changed payloads to the crm target, never to the thread store', async () => {
    const { client, events } = fakeClient();
    const crm = vi.fn();
    const t = { chat: vi.fn(), list: vi.fn(), badge: vi.fn(), crm };
    connectInboxLive(client, createInboxLive(), t);
    await flush();
    events.get('crm_inbox_changed')?.({ payload: PAYLOAD });
    expect(crm).toHaveBeenCalledWith(PAYLOAD);
    expect(t.list).not.toHaveBeenCalled();
    expect(client.channel).toHaveBeenCalledTimes(1);
  });

  it('without a crm target the event is ignored; a stopped connection drops late events', async () => {
    const { client, events } = fakeClient();
    const crm = vi.fn();
    const conn = connectInboxLive(client, createInboxLive(), {
      chat: vi.fn(),
      list: vi.fn(),
      badge: vi.fn(),
    });
    await flush();
    expect(() => events.get('crm_inbox_changed')?.({ payload: PAYLOAD })).not.toThrow();
    const other = fakeClient();
    const stopped = connectInboxLive(other.client, createInboxLive(), {
      chat: vi.fn(),
      list: vi.fn(),
      badge: vi.fn(),
      crm,
    });
    await flush();
    stopped.stop();
    other.events.get('crm_inbox_changed')?.({ payload: PAYLOAD });
    expect(crm).not.toHaveBeenCalled();
    conn.stop();
  });
});
