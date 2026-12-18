import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LeaseLoop } from '@/modules/platform/worker-lease/lease-loop';

// docs/09 «Worker handover»: one worker at a time runs the jobs; the lease decides which.

const timing = { ttlMs: 15_000, renewMs: 5_000, waitMs: 2_000, marginMs: 3_000 };

function loopWith(take: () => Promise<boolean>) {
  const gate = { open: vi.fn(async () => undefined), close: vi.fn(async () => undefined) };
  const release = vi.fn(async () => undefined);
  const takes = vi.fn(take);
  return { loop: new LeaseLoop({ take: takes, release, gate, timing }), gate, release, takes };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('LeaseLoop', () => {
  it('a free lease at boot opens the gate before start() settles, and says so', async () => {
    const { loop, gate } = loopWith(async () => true);
    await loop.start();
    expect(gate.open).toHaveBeenCalledTimes(1);
    expect(Logger.prototype.log).toHaveBeenCalledWith('worker lease taken');
  });

  it('held by another: the gate stays shut and it asks every waitMs until it is free', async () => {
    let free = false;
    const { loop, gate, takes } = loopWith(async () => free);
    await loop.start();
    await vi.advanceTimersByTimeAsync(timing.waitMs);
    expect([takes.mock.calls.length, gate.open.mock.calls.length]).toEqual([2, 0]);
    free = true;
    await vi.advanceTimersByTimeAsync(timing.waitMs);
    expect(gate.open).toHaveBeenCalledTimes(1);
  });

  it('renews every renewMs while held; a refused renewal closes the gate at once', async () => {
    let mine = true;
    const { loop, gate, takes } = loopWith(async () => mine);
    await loop.start();
    await vi.advanceTimersByTimeAsync(timing.renewMs * 2);
    expect([takes.mock.calls.length, gate.close.mock.calls.length]).toEqual([3, 0]);
    mine = false;
    await vi.advanceTimersByTimeAsync(timing.renewMs);
    expect(gate.close).toHaveBeenCalledTimes(1);
    expect(gate.open).toHaveBeenCalledTimes(1);
  });

  it('unanswered renewals close the gate ttl − margin after the last good ask, then reopen', async () => {
    let answer: () => Promise<boolean> = async () => true;
    const { loop, gate } = loopWith(() => answer());
    await loop.start();
    answer = async () => Promise.reject(new Error('fetch failed'));
    await vi.advanceTimersByTimeAsync(timing.ttlMs - timing.marginMs - 100);
    expect(gate.close).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(100);
    expect(gate.close).toHaveBeenCalledTimes(1);
    answer = async () => true;
    await vi.advanceTimersByTimeAsync(timing.renewMs);
    expect(gate.open).toHaveBeenCalledTimes(2);
  });

  it('sealed (shutdown began): a waiting worker stops asking; a holder keeps renewing', async () => {
    const waiting = loopWith(async () => false);
    await waiting.loop.start();
    waiting.loop.seal();
    await vi.advanceTimersByTimeAsync(timing.waitMs * 5);
    expect(waiting.takes).toHaveBeenCalledTimes(1);
    const holder = loopWith(async () => true);
    await holder.loop.start();
    holder.loop.seal();
    await vi.advanceTimersByTimeAsync(timing.renewMs * 2);
    expect(holder.takes).toHaveBeenCalledTimes(3);
    expect(holder.gate.close).not.toHaveBeenCalled();
  });

  it('stop waits for the ask in flight, then releases and never asks or opens again', async () => {
    let answer: (held: boolean) => void = () => undefined;
    const { loop, gate, release, takes } = loopWith(
      () => new Promise<boolean>((resolve) => (answer = resolve)),
    );
    const started = loop.start();
    const stopped = loop.stop();
    await vi.advanceTimersByTimeAsync(0);
    expect(release).not.toHaveBeenCalled();
    answer(true);
    await Promise.all([started, stopped]);
    expect([release.mock.calls.length, gate.open.mock.calls.length]).toEqual([1, 0]);
    await vi.advanceTimersByTimeAsync(timing.ttlMs * 4);
    expect([takes.mock.calls.length, gate.close.mock.calls.length]).toEqual([1, 0]);
  });

  it('stop before any start releases nothing (a process that never asked: api, all)', async () => {
    const { loop, release } = loopWith(async () => true);
    await loop.stop();
    expect(release).not.toHaveBeenCalled();
  });

  it('a release the database refuses is logged, never thrown (the lease then lapses)', async () => {
    const { loop, release } = loopWith(async () => true);
    release.mockRejectedValueOnce(new Error('fetch failed'));
    await loop.start();
    await expect(loop.stop()).resolves.toBeUndefined();
    expect(Logger.prototype.warn).toHaveBeenCalledWith(
      'worker lease not released (it lapses): fetch failed',
    );
  });
});
