import { describe, expect, it, vi } from 'vitest';
import { CHECK_INTERVAL_MS, createUpdateChecker, isCheckDue } from '../update-check';
import type { UpdateFetch } from '../update-check.types';

const MINUTE = 60_000;

function setup(answers: (UpdateFetch | Error)[] = ['none']) {
  let at = 1_000_000;
  const queue = [...answers];
  const fetchIfAvailable = vi.fn(async (): Promise<UpdateFetch> => {
    const next = queue.length > 1 ? queue.shift() : queue[0];
    if (next instanceof Error) throw next;
    return next ?? 'none';
  });
  const checker = createUpdateChecker({ source: { fetchIfAvailable }, now: () => at });
  return { checker, fetchIfAvailable, wait: (ms: number) => (at += ms) };
}

describe('isCheckDue: at most one check every 10 minutes', () => {
  it('is due before the first check', () => {
    expect(isCheckDue({ lastAt: null, now: 5 })).toBe(true);
  });

  it('is not due inside the interval and is due exactly at it', () => {
    expect(isCheckDue({ lastAt: 0, now: CHECK_INTERVAL_MS - 1 })).toBe(false);
    expect(isCheckDue({ lastAt: 0, now: CHECK_INTERVAL_MS })).toBe(true);
  });

  it('is due again when the device clock went back', () => {
    expect(isCheckDue({ lastAt: 10 * MINUTE, now: 5 * MINUTE })).toBe(true);
  });
});

describe('createUpdateChecker.onActive', () => {
  it('checks the first time the app is active and says nothing is ready when there is no update', async () => {
    const { checker, fetchIfAvailable } = setup(['none']);
    expect(await checker.onActive()).toBe(false);
    expect(fetchIfAvailable).toHaveBeenCalledTimes(1);
  });

  it('does not check again inside 10 minutes, then checks again after', async () => {
    const { checker, fetchIfAvailable, wait } = setup(['none']);
    await checker.onActive();
    wait(9 * MINUTE);
    await checker.onActive();
    expect(fetchIfAvailable).toHaveBeenCalledTimes(1);
    wait(MINUTE);
    await checker.onActive();
    expect(fetchIfAvailable).toHaveBeenCalledTimes(2);
  });

  it('reports ready once a download finished and never checks again after it', async () => {
    const { checker, fetchIfAvailable, wait } = setup(['ready']);
    expect(await checker.onActive()).toBe(true);
    wait(60 * MINUTE);
    expect(await checker.onActive()).toBe(true);
    expect(fetchIfAvailable).toHaveBeenCalledTimes(1);
  });

  it('swallows a network error, reports nothing ready and still waits the interval', async () => {
    const { checker, fetchIfAvailable, wait } = setup([new Error('Network request failed')]);
    await expect(checker.onActive()).resolves.toBe(false);
    wait(MINUTE);
    await checker.onActive();
    expect(fetchIfAvailable).toHaveBeenCalledTimes(1);
  });

  it('a check that failed does not stop a later one from succeeding', async () => {
    const { checker, wait } = setup([new Error('offline'), 'ready']);
    await checker.onActive();
    wait(CHECK_INTERVAL_MS);
    expect(await checker.onActive()).toBe(true);
  });

  it('a second activation while a check is in flight starts no second check', async () => {
    const { checker, fetchIfAvailable } = setup(['ready']);
    const first = checker.onActive();
    const second = checker.onActive();
    expect(await first).toBe(true);
    expect(await second).toBe(false);
    expect(fetchIfAvailable).toHaveBeenCalledTimes(1);
  });
});
