import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { learnServerTime, measuredServerNow, watchServerClock } from '..';
import { serverClock } from '../server-clock.store';

const DEVICE = Date.parse('2026-10-03T10:00:00.000Z');
const START = serverClock.getInitialState();
const learn = (time: string) => learnServerTime(`Sat, 03 Oct 2026 ${time} GMT`, DEVICE);
const now = () => measuredServerNow().toISOString().slice(11, 23);

beforeEach(() => {
  serverClock.setState(START);
  vi.useFakeTimers({ now: DEVICE });
});
afterEach(() => {
  serverClock.setState(START);
  vi.useRealTimers();
});

describe('measuredServerNow: never ahead of the server, also under a minute of skew', () => {
  it('reads the device clock until an answer tells the time', () => {
    expect(now()).toBe('10:00:00.000');
  });

  it.each([
    ['a device 59 s fast', '09:59:01', '09:59:01.000'],
    ['a device 2 s fast, on the first answer', '09:59:58', '09:59:58.000'],
    ['a device 59 s slow', '10:00:59', '10:00:59.000'],
    ['a device an hour slow', '11:00:00', '11:00:00.000'],
  ])('%s', (_name, date, seen) => {
    learn(date);
    expect(now()).toBe(seen);
  });

  it('moves on with the device’s own time', () => {
    learn('09:59:30');
    vi.setSystemTime(DEVICE + 1_500);
    expect(now()).toBe('09:59:31.500');
  });

  it('a slower answer never turns it back; a faster one corrects it', () => {
    learn('09:59:30');
    learn('09:59:25');
    expect(now()).toBe('09:59:30.000');
    learn('09:59:31');
    expect(now()).toBe('09:59:31.000');
  });

  it('more than 5 s back is the device’s clock set anew: followed', () => {
    learn('09:59:30');
    learn('09:59:24');
    expect(now()).toBe('09:59:24.000');
  });

  it('a skew of a minute moves the whole offset and starts from it', () => {
    learn('09:59:30');
    learn('10:02:00');
    expect(serverClock.getState()).toEqual({ offsetMs: 120_000, slipMs: 0 });
    learn('10:01:58');
    expect(now()).toBe('10:02:00.000');
  });

  it('an answer without a date changes nothing', () => {
    learn('09:59:30');
    learnServerTime(null, DEVICE);
    expect(now()).toBe('09:59:30.000');
  });
});

describe('watchServerClock', () => {
  it('tells of each correction and of nothing else, until it is stopped', () => {
    const told = vi.fn();
    const stop = watchServerClock(told);
    learn('09:59:30');
    expect(told).toHaveBeenCalledTimes(1);
    learn('09:59:30');
    learn('09:59:28');
    expect(told).toHaveBeenCalledTimes(1);
    learn('11:00:00');
    expect(told).toHaveBeenCalledTimes(2);
    stop();
    learn('12:00:00');
    expect(told).toHaveBeenCalledTimes(2);
  });

  it('looks again two seconds after the start and after the last answer: «now» lags by as much', () => {
    const told = vi.fn();
    const stop = watchServerClock(told);
    vi.advanceTimersByTime(1_999);
    expect(told).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(told).toHaveBeenCalledTimes(1);
    learn('10:00:00');
    told.mockClear();
    vi.advanceTimersByTime(1_500);
    learn('10:00:00');
    vi.advanceTimersByTime(1_999);
    expect(told).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(told).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_000);
    expect(told).toHaveBeenCalledTimes(1);
    learn('10:00:00');
    stop();
    vi.advanceTimersByTime(5_000);
    expect(told).toHaveBeenCalledTimes(1);
  });
});
