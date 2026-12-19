import type { RoomEventReport, RoomJoinResult } from '@ab/schedule';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import type { MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';
import { fakeClient, type FakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { installRoomEvents } from '@ab/web-kit/classroom/room/livekit/room-events';
import { useRoom } from '@ab/web-kit/classroom/room/livekit/use-room';

// Test data only: the clients of a first join that fails, stalls or is left while connecting.

const JOIN: RoomJoinResult = {
  url: 'wss://lk.test',
  token: 'tok',
  room: 'lesson-1',
  role: 'teacher',
};

export const rejecting = (): FakeClient => {
  const c = fakeClient({ status: 'connecting' });
  c.connect.mockRejectedValue(new Error('boom'));
  return c;
};

type Stalled = FakeClient & { finish: (fails: MediaFailure[]) => void };

/** connect() does not settle until `finish`, as if the media connected late. */
export const stalled = (): Stalled => {
  const c = fakeClient({ status: 'connecting' });
  const handle: Stalled = { ...c, finish: () => undefined };
  c.connect.mockImplementation(
    () =>
      new Promise<MediaFailure[]>((ok) => {
        handle.finish = ok;
      }),
  );
  return handle;
};

/**
 * As livekit-room's client does: subscribe() does not replay the snapshot, and a refused connect
 * reports the room as ended first (livekit emits Disconnected before it rejects).
 */
export const likeLivekit = (c: FakeClient): FakeClient => {
  const subscribe: FakeClient['subscribe'] = (listener) => {
    let replayed = false;
    const off = c.subscribe((s) => {
      if (replayed) listener(s);
    });
    replayed = true;
    return off;
  };
  return { ...c, subscribe };
};

export const endedThenRefused = (): FakeClient => {
  const c = fakeClient({ status: 'connecting' });
  c.connect.mockImplementation(async () => {
    await Promise.resolve();
    c.push({ status: 'ended' });
    throw new Error('boom');
  });
  return likeLivekit(c);
};

/** Still connecting; disconnect() cancels the join the way livekit does (reason Cancelled). */
export const leavable = (): FakeClient => {
  const c = fakeClient({ status: 'connecting' });
  const cancelled = Object.assign(new Error('Client initiated disconnect'), {
    reasonName: 'Cancelled',
  });
  let cancel: (error: Error) => void = () => undefined;
  c.connect.mockImplementation(
    () =>
      new Promise<MediaFailure[]>((_ok, no) => {
        cancel = no;
      }),
  );
  c.disconnect.mockImplementation(() => {
    cancel(cancelled);
    c.push({ status: 'ended' });
  });
  return c;
};

export function start(...clients: FakeClient[]) {
  const make = vi.fn<() => FakeClient>();
  clients.forEach((c) => make.mockReturnValueOnce(c));
  const { result } = renderHook(() => useRoom(JOIN, make));
  return { make, result };
}

/** The trace lines this file's tests sent, as `event:reason`. */
export function traceLines(): () => string[] {
  let sent: RoomEventReport[] = [];
  beforeEach(() => {
    sent = [];
    installRoomEvents((r) => Promise.resolve(sent.push(r)));
  });
  afterEach(() => {
    installRoomEvents(() => Promise.resolve());
    vi.useRealTimers();
  });
  return () => sent.map((r) => `${r.event}:${r.reason ?? ''}`);
}

// Trace lines leave on a microtask, which fake timers do not run.
export const flush = () => act(() => Promise.resolve());
export const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
