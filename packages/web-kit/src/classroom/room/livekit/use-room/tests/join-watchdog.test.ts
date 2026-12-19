import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MediaFailure, RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import {
  CONNECT_TIMEOUT_MS,
  faultEvent,
  faultReason,
  faultText,
  watchConnect,
} from '@ab/web-kit/classroom/room/livekit/use-room/join-watchdog';

function watch(connect: () => Promise<MediaFailure[]>, status: RoomStatus = 'connecting') {
  const onFault = vi.fn();
  const onJoined = vi.fn();
  const stop = watchConnect({ connect, status: () => status, onJoined, onFault });
  return { onFault, onJoined, stop };
}
const never = () => new Promise<MediaFailure[]>(() => undefined);
const later = () => Promise.resolve();

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('watchConnect', () => {
  it('reports a timeout at the deadline while still connecting', () => {
    const { onFault } = watch(never);
    vi.advanceTimersByTime(CONNECT_TIMEOUT_MS - 1);
    expect(onFault).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onFault).toHaveBeenCalledExactlyOnceWith({ kind: 'timeout' });
  });

  it('reports nothing at the deadline once connected', () => {
    const { onFault } = watch(never, 'connected');
    vi.advanceTimersByTime(CONNECT_TIMEOUT_MS);
    expect(onFault).not.toHaveBeenCalled();
  });

  it('reports a rejection once, and the deadline after it adds nothing', async () => {
    const error = new Error('boom');
    const { onFault } = watch(() => Promise.reject(error));
    await later();
    vi.advanceTimersByTime(CONNECT_TIMEOUT_MS);
    expect(onFault).toHaveBeenCalledExactlyOnceWith({ kind: 'error', error });
  });

  it('hands the media failures of a join that connected on', async () => {
    const { onJoined, onFault } = watch(() => Promise.resolve([]), 'connected');
    await later();
    expect(onJoined).toHaveBeenCalledWith([]);
    expect(onFault).not.toHaveBeenCalled();
  });

  it('reports nothing after the stop', async () => {
    const { onFault, stop } = watch(() => Promise.reject(new Error('late')));
    stop();
    await later();
    vi.advanceTimersByTime(CONNECT_TIMEOUT_MS);
    expect(onFault).not.toHaveBeenCalled();
  });
});

describe('a fault in words and codes', () => {
  it.each([
    ['a timeout', { kind: 'timeout' } as const, 'timeout', 'connect_timeout'],
    ['livekit reason', { kind: 'error', error: { reasonName: 'ServerUnreachable' } } as const, 'ServerUnreachable', 'connect_failed'],
    ['an error name', { kind: 'error', error: Object.assign(new Error('x'), { name: 'NotAllowedError' }) } as const, 'NotAllowedError', 'connect_failed'],
    ['no shape at all', { kind: 'error', error: 'gone' } as const, 'unknown', 'connect_failed'],
  ])('%s', (_label, fault, reason, event) => {
    expect(faultReason(fault)).toBe(reason);
    expect(faultEvent(fault)).toBe(event);
  });

  it('a stalled join reads as a server that cannot be reached, a refused one as connect_failed', () => {
    expect(faultText('wss://lk.test', { kind: 'timeout' })).toBe(t.classroom.error.server_unreachable);
    const refused = { kind: 'error', error: new Error('boom') } as const;
    expect(faultText('wss://lk.test', refused)).toBe(t.classroom.error.connect_failed);
  });
});
