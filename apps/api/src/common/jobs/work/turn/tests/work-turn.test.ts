import { describe, expect, it, vi } from 'vitest';
import { DONE, PROBE_KIND, probeTaker } from '@/common/jobs/work/testing/probe.work';
import type { ProbeTaker } from '@/common/jobs/work/testing/probe.work.types';
import { aClaimedItem } from '@/common/jobs/work/testing/work-item.builder';
import { WorkStopped } from '@/common/jobs/work/turn/work-stopped';
import { runTurn } from '@/common/jobs/work/turn/work-turn';

const NOW = new Date('2026-12-24T12:00:00Z');
const tried = (n: number, code?: string) => aClaimedItem().tried(n, code).build();

const turn = (taker: ProbeTaker, item = tried(1), stopping?: AbortSignal) =>
  runTurn({
    taker,
    item,
    stopping: stopping ?? new AbortController().signal,
    restMs: 30_000,
    now: () => NOW,
    random: () => 0.5,
  });

describe('runTurn: one try of one item', () => {
  it('a payload the spec does not know is never handed over and never tried again', async () => {
    const taker = probeTaker();
    await expect(turn(taker, aClaimedItem().of(PROBE_KIND, { n: 'x' }).build())).resolves.toEqual({
      state: 'failed',
      code: 'bad_payload',
    });
    expect(taker.take).not.toHaveBeenCalled();
    expect(taker.gaveUp).not.toHaveBeenCalled();
  });

  it('a taker that does not end in time: its signal is cut and the try is used', async () => {
    const seen: AbortSignal[] = [];
    const taker = probeTaker(({ signal }) => (seen.push(signal), new Promise(() => undefined)));
    await expect(turn(taker)).resolves.toEqual({
      state: 'retry',
      code: 'too_long',
      wait_ms: 10_000,
    });
    expect(seen[0]?.aborted).toBe(true);
  });

  it('an end that breaks the shape counts as a thrown error', async () => {
    const taker = probeTaker(() => Promise.resolve({ state: 'failed', code: 'Ünïcode text' }));
    await expect(turn(taker)).resolves.toMatchObject({ state: 'retry', code: 'threw' });
  });

  it('a taker that throws before its first await counts the same', async () => {
    const taker = probeTaker(() => {
      throw new Error('at once');
    });
    await expect(turn(taker)).resolves.toMatchObject({ state: 'retry', code: 'threw' });
  });

  it('a stop gives the item back, even when the taker throws because of it', async () => {
    const stop = new AbortController();
    const taker = probeTaker(
      ({ signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new Error('cut off')));
        }),
    );
    const running = turn(taker, tried(3), stop.signal);
    stop.abort(new WorkStopped());
    await expect(running).resolves.toEqual({ state: 'returned' });
    expect(taker.gaveUp).not.toHaveBeenCalled();
  });

  it('a process that stops already starts no taker and gives the item back', async () => {
    const taker = probeTaker(() => new Promise(() => undefined));
    await expect(turn(taker, tried(1), AbortSignal.abort(new WorkStopped()))).resolves.toEqual({
      state: 'returned',
    });
    expect(taker.take).not.toHaveBeenCalled();
  });

  it('gaveUp that throws is asked again later, and the item keeps its code', async () => {
    const taker = probeTaker(() => Promise.reject(new Error('down')));
    taker.gaveUp.mockRejectedValue(new Error('db away'));
    await expect(turn(taker, tried(3))).resolves.toEqual({
      state: 'retry',
      code: 'threw',
      wait_ms: 60_000,
    });
    taker.gaveUp.mockResolvedValue(true);
    await expect(turn(taker, tried(4, 'threw'))).resolves.toEqual({
      state: 'failed',
      code: 'threw',
    });
    expect(taker.take).toHaveBeenCalledTimes(1);
  });

  it('gaveUp gets the job it is about', async () => {
    const taker = probeTaker();
    await turn(taker, tried(4));
    const job = { item: 7, attempt: 4, payload: { n: 1 } };
    expect(taker.gaveUp).toHaveBeenCalledWith(expect.objectContaining(job), 'stopped_midway');
  });

  it('nothing left to give up: the last try did its work, so the item ends as done', async () => {
    const taker = probeTaker();
    taker.gaveUp.mockResolvedValue(false);
    await expect(turn(taker, tried(4))).resolves.toEqual({ state: 'done' });
  });

  it('a done item ends as done', async () => {
    const take = vi.fn(() => Promise.resolve(DONE));
    await expect(turn(probeTaker(take))).resolves.toEqual(DONE);
  });
});
