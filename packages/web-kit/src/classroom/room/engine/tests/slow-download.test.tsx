import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { RoomJoinResult } from '@ab/schedule';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom';
import { CONNECT_TIMEOUT_MS } from '@ab/web-kit/classroom/room/livekit/use-room/join-watchdog';
import { ENGINE_LOAD_MS } from '@ab/web-kit/classroom/room/engine/lazy-room';
import { loading, TOKEN, URL } from './loading-room.fixture';

const JOIN: RoomJoinResult = { url: URL, token: TOKEN, room: 'lesson-1', role: 'teacher' };
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function openSlowly() {
  const { room, client, arrive } = loading();
  client.connect.mockReturnValue(new Promise(() => undefined));
  const make = vi.fn(() => room);
  render(<ClassroomRoom join={JOIN} make={make} />);
  return { client, make, arrive };
}

it('gives the server its full time after a slow download: the join is not cut and retried', async () => {
  const { client, make, arrive } = openSlowly();
  await pass(ENGINE_LOAD_MS - 1);
  arrive();
  await pass(CONNECT_TIMEOUT_MS - 1);
  act(() => client.push({ status: 'connected', signalled: true }));
  await pass(CONNECT_TIMEOUT_MS);
  expect(make).toHaveBeenCalledOnce();
  expect(client.connect).toHaveBeenCalledOnce();
  expect(screen.queryByText(t.classroom.joining)).toBeNull();
});

it('still gives up on a server that never answers after it', async () => {
  const { make, arrive } = openSlowly();
  await pass(ENGINE_LOAD_MS - 1);
  arrive();
  await pass(CONNECT_TIMEOUT_MS);
  expect(make).toHaveBeenCalledTimes(2);
});
