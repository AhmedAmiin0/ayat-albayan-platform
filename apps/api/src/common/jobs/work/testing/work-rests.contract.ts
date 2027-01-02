import { describe, expect, it, vi } from 'vitest';
import type { WorkEnd } from '@/common/jobs/work/work.schemas';
import { DONE, probeTaker } from './probe.work';
import type { WorkHarnessFactory } from './work-delivery.contract.types';

const SECOND = 1_000;
const BUSY: WorkEnd = { state: 'later', code: 'busy' };

/** Answers in this order, and stays busy after the last. */
const answering = (...ends: WorkEnd[]) => probeTaker(() => Promise.resolve(ends.shift() ?? BUSY));

/** What every WorkDelivery adapter must do between its items: rest, let go, give back. */
export function workRestsContract(name: string, make: WorkHarnessFactory): void {
  /** A started process with items 1 to `items`, and a look after `seconds`: takes so far. */
  const lane = async (taker: ReturnType<typeof probeTaker>, items: number) => {
    const h = make();
    for (let n = 1; n <= items; n += 1) await h.ask({ payload: { n } });
    const process = h.process();
    process.start([taker]);
    const lookAfter = async (seconds: number) => {
      h.passTime(seconds * SECOND);
      await process.look('paper');
      return taker.take.mock.calls.length;
    };
    return { h, process, lookAfter };
  };

  describe(`WorkDelivery contract, rests: ${name}`, () => {
    it('rests after a refusal: no other item is asked until it is over, longer each time', async () => {
      const { process, lookAfter } = await lane(answering(BUSY), 2);
      expect(await lookAfter(0)).toBe(1);
      expect(await lookAfter(0)).toBe(1);
      expect(await lookAfter(30)).toBe(2);
      expect(await lookAfter(30)).toBe(2);
      expect(await lookAfter(30)).toBe(3);
      await process.stop(SECOND);
    });

    it('one item that works ends the row of refusals', async () => {
      const { process, lookAfter } = await lane(answering(BUSY, DONE, BUSY), 3);
      expect(await lookAfter(0)).toBe(1);
      expect(await lookAfter(30)).toBe(3);
      expect(await lookAfter(30)).toBe(4);
      await process.stop(SECOND);
    });

    it('an item that waits for its own time says nothing about the service', async () => {
      const planned: WorkEnd = { state: 'planned', wait_ms: 3_600 * SECOND };
      const { process, lookAfter } = await lane(answering(BUSY, planned, BUSY), 3);
      expect(await lookAfter(0)).toBe(1);
      expect(await lookAfter(30)).toBe(3);
      expect(await lookAfter(30)).toBe(3);
      expect(await lookAfter(30)).toBe(4);
      await process.stop(SECOND);
    });

    it('an item that waits for its own time keeps no word of an earlier error', async () => {
      const taker = answering({ state: 'planned', wait_ms: 600 * SECOND });
      taker.take.mockRejectedValueOnce(new Error('down'));
      const { h, process, lookAfter } = await lane(taker, 1);
      await lookAfter(0);
      expect(h.row(1).code).toBe('threw');
      expect(await lookAfter(60)).toBe(2);
      await process.stop(SECOND);
      expect(h.row(1)).toMatchObject({ state: 'open', code: null });
    });

    it('errors with planned waits in between never use the tries up', async () => {
      const taker = probeTaker(() => Promise.resolve({ state: 'planned', wait_ms: SECOND }));
      const { h, process, lookAfter } = await lane(taker, 1);
      for (const _ of [1, 2, 3, 4]) {
        taker.take.mockRejectedValueOnce(new Error('down'));
        await lookAfter(120);
        await lookAfter(120);
      }
      await process.stop(SECOND);
      expect(taker.take).toHaveBeenCalledTimes(8);
      expect(taker.gaveUp).not.toHaveBeenCalled();
      expect(h.row(1)).toMatchObject({ state: 'open', tries: 0 });
    });

    it('tells its takers when the lane is empty, once, and not when there was nothing', async () => {
      const taker = probeTaker();
      const { h, process, lookAfter } = await lane(taker, 0);
      expect(await lookAfter(0)).toBe(0);
      expect(taker.idle).not.toHaveBeenCalled();
      await h.ask({ payload: { n: 1 } });
      await h.ask({ payload: { n: 2 } });
      expect(await lookAfter(0)).toBe(2);
      await process.stop(SECOND);
      expect(taker.idle).toHaveBeenCalledTimes(1);
    });

    it('what cannot end before the stop is given back, no try used', async () => {
      const hung = probeTaker(() => new Promise(() => undefined));
      const taker = { ...hung, spec: { ...hung.spec, limitMs: 10 * SECOND } };
      const { h, process } = await lane(taker, 1);
      const looking = process.look('paper');
      await vi.waitFor(() => expect(taker.take).toHaveBeenCalled());
      await expect(process.stop(SECOND)).resolves.toBe('stopped');
      await looking;
      expect(h.row(1)).toMatchObject({ state: 'open', tries: 0, token: null, code: null });
      expect(taker.gaveUp).not.toHaveBeenCalled();
    });
  });
}
