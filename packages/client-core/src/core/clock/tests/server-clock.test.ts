import { afterEach, describe, expect, it, vi } from 'vitest';
import { currentServerNow, learnServerTime, serverNow } from '..';
import { serverClock } from '../server-clock.store';

const DEVICE = Date.parse('2026-10-03T10:00:00.000Z');
const HOUR = 3_600_000;

afterEach(() => serverClock.setState({ offsetMs: 0 }));

describe('server clock (R16: «now» is the server time)', () => {
  it('reads the device clock until an answer tells the server time', () => {
    expect(serverNow(DEVICE).toISOString()).toBe('2026-10-03T10:00:00.000Z');
  });

  it('learns the offset from a Date header and applies it to later device times', () => {
    learnServerTime('Sat, 03 Oct 2026 12:00:00 GMT', DEVICE);
    expect(serverNow(DEVICE + HOUR).toISOString()).toBe('2026-10-03T13:00:00.000Z');
  });

  it('learns a server behind the device too', () => {
    learnServerTime('Sat, 03 Oct 2026 07:00:00 GMT', DEVICE);
    expect(serverClock.getState().offsetMs).toBe(-3 * HOUR);
  });

  it('keeps the offset when the header is missing or not a date', () => {
    learnServerTime('Sat, 03 Oct 2026 12:00:00 GMT', DEVICE);
    learnServerTime(null, DEVICE);
    learnServerTime('yesterday-ish', DEVICE);
    expect(serverClock.getState().offsetMs).toBe(2 * HOUR);
  });

  it('ignores the whole-second rounding and trip time of each answer', () => {
    learnServerTime('Sat, 03 Oct 2026 10:00:01 GMT', DEVICE);
    expect(serverClock.getState().offsetMs).toBe(0);
    learnServerTime('Sat, 03 Oct 2026 10:00:59 GMT', DEVICE);
    expect(serverClock.getState().offsetMs).toBe(0);
  });

  it('moves once the skew reaches a minute', () => {
    learnServerTime('Sat, 03 Oct 2026 10:01:00 GMT', DEVICE);
    expect(serverClock.getState().offsetMs).toBe(60_000);
  });
});

describe('currentServerNow (a handler or mutation reads «now» when it runs)', () => {
  afterEach(() => vi.useRealTimers());

  it('is the device time plus the learned offset at the moment of the call', () => {
    vi.useFakeTimers({ now: DEVICE });
    learnServerTime('Sat, 03 Oct 2026 12:00:00 GMT', DEVICE);
    vi.setSystemTime(DEVICE + HOUR);
    expect(currentServerNow().toISOString()).toBe('2026-10-03T13:00:00.000Z');
  });
});
