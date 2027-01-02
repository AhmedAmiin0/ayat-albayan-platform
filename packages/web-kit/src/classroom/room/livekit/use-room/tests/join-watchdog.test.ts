import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { EMPTY_SNAPSHOT } from '@ab/web-kit/classroom/room/components/room-types';
import {
  CONNECT_TIMEOUT_MS,
  faultEvent,
  faultReason,
  faultText,
  unanswered,
  watchConnect,
} from '@ab/web-kit/classroom/room/livekit/use-room/join-watchdog';
import type { JoinFault } from '@ab/web-kit/classroom/room/livekit/use-room/use-room.types';

function watch(connect: () => Promise<void>, stalled = true) {
  const onFault = vi.fn();
  const whenOpen = (arm: () => void) => arm();
  const stop = watchConnect({ connect, whenOpen, stalled: () => stalled, onFault });
  return { onFault, stop };
}
const never = () => new Promise<void>(() => undefined);
const later = () => Promise.resolve();

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('watchConnect', () => {
  it('reports a timeout at the deadline while the server has not answered', () => {
    const { onFault } = watch(never);
    vi.advanceTimersByTime(CONNECT_TIMEOUT_MS - 1);
    expect(onFault).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onFault).toHaveBeenCalledExactlyOnceWith({ kind: 'timeout' });
  });

  it('starts the deadline when the engine opens: its download is not the server being slow', () => {
    const onFault = vi.fn();
    let opened: () => void = () => undefined;
    const whenOpen = (arm: () => void) => void (opened = arm);
    watchConnect({ connect: never, stalled: () => true, onFault, whenOpen });
    vi.advanceTimersByTime(CONNECT_TIMEOUT_MS);
    expect(onFault).not.toHaveBeenCalled();
    opened();
    vi.advanceTimersByTime(CONNECT_TIMEOUT_MS);
    expect(onFault).toHaveBeenCalledExactlyOnceWith({ kind: 'timeout' });
  });

  it('reports nothing at the deadline once the server answered', () => {
    const { onFault } = watch(never, false);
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

  it('reports nothing of a join that connected', async () => {
    const { onFault } = watch(() => Promise.resolve(), false);
    await later();
    vi.advanceTimersByTime(CONNECT_TIMEOUT_MS);
    expect(onFault).not.toHaveBeenCalled();
  });

  it('reports nothing after the stop', async () => {
    const { onFault, stop } = watch(() => Promise.reject(new Error('late')));
    stop();
    await later();
    vi.advanceTimersByTime(CONNECT_TIMEOUT_MS);
    expect(onFault).not.toHaveBeenCalled();
  });

  it('a join that fails after the deadline gave up on it is still one fault', async () => {
    let finish: (error: Error) => void = () => undefined;
    const { onFault } = watch(() => new Promise<void>((_ok, no) => void (finish = no)));
    vi.advanceTimersByTime(CONNECT_TIMEOUT_MS);
    finish(new Error('late'));
    await later();
    expect(onFault).toHaveBeenCalledExactlyOnceWith({ kind: 'timeout' });
  });
});

describe('unanswered: what the deadline counts as stalled', () => {
  it.each([
    { label: 'connecting, no answer yet', status: 'connecting', signalled: false, stalled: true },
    { label: 'answered, media connecting', status: 'connecting', signalled: true, stalled: false },
    { label: 'connected', status: 'connected', signalled: true, stalled: false },
    { label: 'already ended', status: 'ended', signalled: false, stalled: false },
  ] as const)('$label', ({ status, signalled, stalled }) => {
    expect(unanswered({ ...EMPTY_SNAPSHOT, status, signalled })).toBe(stalled);
  });
});

describe('a fault in words and codes', () => {
  const AT = { url: 'wss://lk.test', side: 'staff' } as const;
  const failed = (error: unknown): JoinFault => ({ kind: 'error', error });
  const named = Object.assign(new Error('x'), { name: 'NotAllowedError' });

  it.each([
    { label: 'a timeout', fault: { kind: 'timeout' } as const, reason: 'timeout' },
    { label: 'a livekit reason', fault: failed({ reasonName: 'Cancelled' }), reason: 'Cancelled' },
    { label: 'an error name', fault: failed(named), reason: 'NotAllowedError' },
    { label: 'no shape at all', fault: failed('gone'), reason: 'unknown' },
  ])('$label', ({ fault, reason }) => {
    expect(faultReason(fault)).toBe(reason);
  });

  it('a timeout is connect_timeout, any other fault connect_failed', () => {
    expect(faultEvent({ kind: 'timeout' })).toBe('connect_timeout');
    expect(faultEvent(failed(named))).toBe('connect_failed');
  });

  it('a stalled join reads as a server out of reach, a refused one as connect_failed', () => {
    const { server_unreachable, connect_failed } = t.classroom.error;
    expect(faultText(AT, { kind: 'timeout' })).toBe(server_unreachable);
    expect(faultText(AT, failed(new Error('boom')))).toBe(connect_failed);
  });

  it('a download that failed reads by the device being online or not, at that moment', () => {
    const lost = failed({ reasonName: 'EngineLoad' });
    expect(faultText(AT, lost)).toBe(t.classroom.error.engine_load);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValueOnce(false);
    expect(faultText(AT, lost)).toBe(t.classroom.error.engine_load_offline);
  });
});
