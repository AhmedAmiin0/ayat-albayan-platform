import { describe, expect, it, vi } from 'vitest';
import { CRM_CONTACTS_LIVE_EVENT, CRM_INBOX_LIVE_EVENT, CRM_LIVE_JOINED } from '../../../templates';
import { createInboxLive } from '../../live-store';
import { connectInboxLive, type LiveChannel, type LiveClient } from '../live-connect';

type Handler = (m: { payload?: unknown }) => void;

function fakeClient() {
  const handlers = new Map<string, Handler>();
  const statuses: ((status: string) => void)[] = [];
  const channel: LiveChannel = {
    on: vi.fn((_type, filter: { event: string }, cb: Handler) => {
      handlers.set(filter.event, cb);
      return channel;
    }),
    subscribe: vi.fn((cb: (status: string) => void) => {
      statuses.push(cb);
      return channel;
    }),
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
  return { client, handlers, statuses };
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

describe('connectInboxLive: a lesson given to another teacher', () => {
  it('goes to the lessons target alone, until the connection stops', async () => {
    const { client, handlers } = fakeClient();
    const targets = {
      chat: vi.fn(),
      list: vi.fn(),
      badge: vi.fn(),
      crm: vi.fn(),
      lessons: vi.fn(),
    };
    const live = connectInboxLive(client, createInboxLive(), targets);
    await flush();
    const change = () =>
      handlers.get('stand_in_changed')?.({ payload: { kind: 'lesson.stand_in_set' } });
    change();
    live.stop();
    change();
    expect(targets.lessons.mock.calls).toEqual([[{ kind: 'lesson.stand_in_set' }]]);
    expect(targets.crm).not.toHaveBeenCalled();
  });
});

describe('connectInboxLive: joining again', () => {
  it('each join hands the crm target the joined signal, so the contacts reads refresh', async () => {
    const { client, statuses } = fakeClient();
    const crm = vi.fn();
    connectInboxLive(client, createInboxLive(), {
      chat: vi.fn(),
      list: vi.fn(),
      badge: vi.fn(),
      crm,
    });
    await flush();
    statuses[0]?.('SUBSCRIBED');
    expect(crm).toHaveBeenCalledWith(CRM_LIVE_JOINED);
  });
});
