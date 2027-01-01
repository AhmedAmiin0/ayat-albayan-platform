import { portalMeetingRoutes } from '@ab/shared';
import { QueryClient } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { channelKey } from '../channels';
import { joinedIn, threadLive } from './thread-live.store';
import { watchThread } from './watch-thread';

const CARD = { type: 'meeting_invite', meeting_id: 'a1111111-1111-4111-8111-111111111111' };
const MEETING_READ = portalMeetingRoutes.running.key.all;

function watched(studentId: string) {
  const ref = { audience: 'portal', studentId } as const;
  const fired = {
    status: (_status: string): void => undefined,
    row: (_payload?: unknown): void => undefined,
  };
  const channel = {
    on: (_type: string, _filter: unknown, row: typeof fired.row) => {
      fired.row = row;
      return channel;
    },
    subscribe: (status: typeof fired.status) => {
      fired.status = status;
      return channel;
    },
  };
  const realtime = { channel: () => channel, removeChannel: async () => 'ok' };
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const onLive = vi.fn();
  const watch = { ref, channelId: 'c1', onLive };
  const leave = watchThread(realtime, client, watch);
  const refreshed = () => invalidate.mock.calls.map(([filters]) => filters?.queryKey);
  const joined = () => joinedIn(threadLive.getState(), ref);
  return { fired, onLive, leave, refreshed, joined, thread: channelKey('portal', studentId) };
}

it('a message re-reads the thread; a card also the reads it makes stale', () => {
  const { fired, refreshed, thread } = watched('w1');
  fired.row();
  expect(refreshed()).toEqual([thread]);
  fired.row({ eventType: 'UPDATE', new: { kind: 'card', card: { ...CARD, starts_at: null } } });
  expect(refreshed()).toContainEqual(MEETING_READ);
});

it('each join, not its repeats or a drop, reads again the meeting that may have ended', () => {
  const { fired, onLive, refreshed, thread } = watched('w2');
  const reads = () => refreshed().filter((key) => key === MEETING_READ).length;
  fired.status('SUBSCRIBED');
  fired.status('SUBSCRIBED');
  expect(reads()).toBe(1);
  fired.status('CHANNEL_ERROR');
  expect(reads()).toBe(1);
  fired.status('SUBSCRIBED');
  expect(reads()).toBe(2);
  expect(refreshed()).not.toContainEqual(thread);
  expect(onLive.mock.calls).toEqual([[true], [true], [false], [true]]);
});

it('counts the thread as joined until it leaves', () => {
  const { fired, onLive, leave, joined } = watched('w3');
  expect(joined()).toBe(0);
  fired.status('SUBSCRIBED');
  expect(joined()).toBe(1);
  leave();
  expect(joined()).toBe(0);
  expect(onLive).toHaveBeenLastCalledWith(false);
});
