import type { RoomEventReport, RoomJoinResult } from '@ab/schedule';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { fakeClient, type FakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { installRoomEvents } from '@ab/web-kit/classroom/room/livekit/room-events';
import { useRoom } from '@ab/web-kit/classroom/room/livekit/use-room';
import { CONNECT_TIMEOUT_MS } from '@ab/web-kit/classroom/room/livekit/use-room/join-watchdog';

// livekit-client never retries a first join, and one stalled with no signalling at all (12-19).
const JOIN: RoomJoinResult = { url: 'wss://lk.test', token: 'tok', room: 'lesson-1', role: 'teacher' };

const rejecting = (): FakeClient => {
  const c = fakeClient({ status: 'connecting' });
  c.connect.mockRejectedValue(new Error('boom'));
  return c;
};
const stalled = (): FakeClient => {
  const c = fakeClient({ status: 'connecting' });
  c.connect.mockImplementation(() => new Promise(() => undefined));
  return c;
};

function start(...clients: FakeClient[]) {
  const make = vi.fn<() => FakeClient>();
  clients.forEach((c) => make.mockReturnValueOnce(c));
  const { result } = renderHook(() => useRoom(JOIN, make));
  return { make, result };
}

let sent: RoomEventReport[] = [];
const events = () => sent.map((r) => `${r.event}:${r.reason ?? ''}`);
// Trace lines leave on a microtask, which fake timers do not run.
const flush = () => act(() => Promise.resolve());

beforeEach(() => {
  sent = [];
  installRoomEvents((r) => Promise.resolve(sent.push(r)));
});
afterEach(() => {
  installRoomEvents(() => Promise.resolve());
  vi.useRealTimers();
});

describe('useRoom: a failed first join', () => {
  it('is retried once at once on a new client with the same token, and connects', async () => {
    const first = rejecting();
    const second = fakeClient();
    const { make, result } = start(first, second);
    await waitFor(() => expect(make).toHaveBeenCalledTimes(2));
    expect(second.connect).toHaveBeenCalledWith('wss://lk.test', 'tok');
    expect(first.disconnect).toHaveBeenCalled();
    expect(result.current.failure).toBeNull();
    expect(result.current.snap.status).toBe('connected');
    await waitFor(() => expect(events()).toEqual(['connect_failed:Error', 'auto_retry:Error']));
  });

  it('counts as failed while still connecting after the deadline, then retries', async () => {
    vi.useFakeTimers();
    const { make, result } = start(stalled(), fakeClient());
    act(() => vi.advanceTimersByTime(CONNECT_TIMEOUT_MS - 1));
    expect(make).toHaveBeenCalledOnce();
    act(() => vi.advanceTimersByTime(1));
    expect(make).toHaveBeenCalledTimes(2);
    expect(result.current.snap.status).toBe('connected');
    await flush();
    expect(events()).toEqual(['connect_timeout:timeout', 'auto_retry:timeout']);
  });

  it('is not timed out once connected, while the mic prompt still waits', () => {
    vi.useFakeTimers();
    const asking = fakeClient();
    asking.connect.mockImplementation(() => new Promise(() => undefined));
    const { make, result } = start(asking);
    act(() => vi.advanceTimersByTime(CONNECT_TIMEOUT_MS * 2));
    expect(make).toHaveBeenCalledOnce();
    expect(result.current.failure).toBeNull();
  });

  it('shows the failed screen after the retry stalls too, and drops the stalled client', () => {
    vi.useFakeTimers();
    const last = stalled();
    const { make, result } = start(stalled(), last);
    act(() => vi.advanceTimersByTime(CONNECT_TIMEOUT_MS));
    act(() => vi.advanceTimersByTime(CONNECT_TIMEOUT_MS));
    expect(make).toHaveBeenCalledTimes(2);
    expect(result.current.failure).toBe(t.classroom.error.server_unreachable);
    expect(last.disconnect).toHaveBeenCalled();
  });
});

describe('useRoom: the failed screen', () => {
  it('tries once more when the network comes back, and connects', async () => {
    const { make, result } = start(rejecting(), rejecting(), fakeClient());
    await waitFor(() => expect(result.current.failure).toBe(t.classroom.error.connect_failed));
    act(() => void window.dispatchEvent(new Event('online')));
    await waitFor(() => expect(make).toHaveBeenCalledTimes(3));
    expect(result.current.failure).toBeNull();
    expect(result.current.snap.status).toBe('connected');
    await waitFor(() => expect(events().at(-1)).toBe('auto_retry:online'));
  });

  it('tries once more when the tab shows again, not while it is hidden', async () => {
    const shown = vi.spyOn(Document.prototype, 'visibilityState', 'get').mockReturnValue('hidden');
    const { make, result } = start(rejecting(), rejecting(), fakeClient());
    await waitFor(() => expect(result.current.failure).not.toBeNull());
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(make).toHaveBeenCalledTimes(2);
    shown.mockReturnValue('visible');
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    await waitFor(() => expect(make).toHaveBeenCalledTimes(3));
    shown.mockRestore();
  });

  it('stays failed after that one more try fails, whatever comes back', async () => {
    const { make, result } = start(rejecting(), rejecting(), rejecting(), fakeClient());
    await waitFor(() => expect(result.current.failure).not.toBeNull());
    act(() => {
      window.dispatchEvent(new Event('online'));
      window.dispatchEvent(new Event('online'));
    });
    await waitFor(() => expect(make).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(result.current.failure).not.toBeNull());
    act(() => void window.dispatchEvent(new Event('online')));
    expect(make).toHaveBeenCalledTimes(3);
  });
});
