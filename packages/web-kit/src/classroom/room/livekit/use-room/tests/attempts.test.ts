import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CONNECT_TIMEOUT_MS } from '@ab/web-kit/classroom/room/livekit/use-room/join-watchdog';
import {
  endedThenRefused,
  flush,
  leavable,
  likeLivekit,
  stalled,
  start,
  tick,
  traceLines,
} from './join-clients.fixture';

const events = traceLines();

describe('useRoom: leaving while the first join still connects', () => {
  it('is a leave: no failure, no automatic rejoin, the room reads ended', async () => {
    const { make, result } = start(leavable());
    act(() => result.current.leave());
    await flush();
    expect(make).toHaveBeenCalledOnce();
    expect(result.current.failure).toBeNull();
    expect(result.current.snap.status).toBe('ended');
    expect(events()).toEqual([]);
  });
});

describe('useRoom: the snapshot during an automatic retry', () => {
  it('reads connecting, not the refused client ended, while the instant retry joins', async () => {
    const { make, result } = start(endedThenRefused(), likeLivekit(stalled()));
    await waitFor(() => expect(make).toHaveBeenCalledTimes(2));
    expect(result.current.failure).toBeNull();
    expect(result.current.snap.status).toBe('connecting');
  });

  it('reads connecting while the page-back retry joins after a stalled last attempt', () => {
    vi.useFakeTimers();
    const clients = [stalled(), stalled(), stalled()].map(likeLivekit);
    const { make, result } = start(...clients);
    tick(CONNECT_TIMEOUT_MS);
    tick(CONNECT_TIMEOUT_MS);
    expect(result.current.failure).not.toBeNull();
    act(() => void window.dispatchEvent(new Event('online')));
    expect(make).toHaveBeenCalledTimes(3);
    expect(result.current.failure).toBeNull();
    expect(result.current.snap.status).toBe('connecting');
  });
});

describe('useRoom: a try that was given up', () => {
  it('its camera that fails later is no trouble of the room that is open now', async () => {
    const first = endedThenRefused();
    const { make, result } = start(first, stalled());
    await waitFor(() => expect(make).toHaveBeenCalledTimes(2));
    act(() => first.fail({ device: 'cam', error: new DOMException('held', 'NotReadableError') }));
    await flush();
    expect(result.current.troubles).toEqual([]);
    expect(events().filter((line) => line.startsWith('camera'))).toEqual([]);
  });
});

describe('useRoom: a slow join the server answered', () => {
  it('is not cut at the deadline: answered at 10 s, connected at 25 s', async () => {
    vi.useFakeTimers();
    const slow = stalled();
    const { make, result } = start(slow);
    tick(10_000);
    act(() => slow.push({ signalled: true }));
    tick(15_000);
    act(() => {
      slow.push({ status: 'connected' });
      slow.finish();
    });
    await flush();
    expect(make).toHaveBeenCalledOnce();
    expect(result.current.failure).toBeNull();
    expect(result.current.snap.status).toBe('connected');
    expect(events()).toEqual([]);
  });
});
