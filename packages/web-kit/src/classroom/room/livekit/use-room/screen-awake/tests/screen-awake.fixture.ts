import type { RoomEventReport, RoomJoinResult } from '@ab/schedule';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import type { RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import { installRoomEvents } from '@ab/web-kit/classroom/room/livekit/room-events';
import { useScreenAwake } from '@ab/web-kit/classroom/room/livekit/use-room/screen-awake/use-screen-awake';

const JOIN: Pick<RoomJoinResult, 'room' | 'token' | 'role'> = {
  room: 'lesson-1',
  token: 'tok',
  role: 'teacher',
};

export interface FakeLock {
  release: ReturnType<typeof vi.fn<() => Promise<void>>>;
}

/** A fake Screen Wake Lock API: each request grants a new lock unless refused. */
export function fakeLocks() {
  const locks: FakeLock[] = [];
  const request = vi.fn(() => {
    const lock: FakeLock = { release: vi.fn(() => Promise.resolve()) };
    locks.push(lock);
    return Promise.resolve(lock);
  });
  const refuse = () =>
    request.mockImplementationOnce(() => Promise.reject(new Error('NotAllowedError')));
  return { locks, request, refuse };
}

export function mount(request: () => Promise<FakeLock>, status: RoomStatus) {
  return renderHook((s: RoomStatus) => useScreenAwake({ status: s, join: JOIN, request }), {
    initialProps: status,
  });
}

/** Settles the lock requests and trace lines, which resolve on microtasks. */
export const flush = () => act(() => Promise.resolve().then(() => Promise.resolve()));

/** The room events this file's tests traced. */
export function traced(): () => string[] {
  let sent: RoomEventReport[] = [];
  beforeEach(() => {
    sent = [];
    installRoomEvents((r) => Promise.resolve(sent.push(r)));
  });
  afterEach(() => installRoomEvents(() => Promise.resolve()));
  return () => sent.map((r) => r.event);
}

let visibility: DocumentVisibilityState = 'visible';

/** Hides or shows the page as a phone does when its screen goes off or another app opens. */
export function setVisibility(state: DocumentVisibilityState): void {
  visibility = state;
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
}
