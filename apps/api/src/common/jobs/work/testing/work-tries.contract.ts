import { describe, expect, it } from 'vitest';
import type { WorkEnd } from '@/common/jobs/work/work.schemas';
import { DONE, probeTaker } from './probe.work';
import type { WorkHarnessFactory } from './work-delivery.contract.types';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const down = () => Promise.reject(new Error('down'));

/** What every WorkDelivery adapter must do with one item: tries, refusals, dead processes. */
export function workTriesContract(name: string, make: WorkHarnessFactory): void {
  describe(`WorkDelivery contract, tries: ${name}`, () => {
    it('hands an item to its taker once, however often it looks', async () => {
      const h = make();
      const taker = probeTaker();
      const id = await h.ask({ payload: { n: 7 } });
      const process = h.process();
      process.start([taker]);
      await process.look('paper');
      await process.look('paper');
      await process.stop(1_000);
      expect(taker.take).toHaveBeenCalledTimes(1);
      expect(taker.take).toHaveBeenCalledWith(
        expect.objectContaining({ item: id, attempt: 1, payload: { n: 7 } }),
      );
      expect(h.row(id)).toMatchObject({ state: 'done', token: null });
    });

    it('a thrown error is one try: again after its pause, given up after the last', async () => {
      const h = make();
      const taker = probeTaker(down);
      const id = await h.ask({});
      const process = h.process();
      process.start([taker]);
      await process.look('paper');
      await process.look('paper');
      expect(taker.take).toHaveBeenCalledTimes(1);
      expect(h.row(id)).toMatchObject({ state: 'open', tries: 1, code: 'threw' });
      for (const _ of [1, 2, 3]) {
        h.passTime(2 * MINUTE);
        await process.look('paper');
      }
      await process.stop(1_000);
      expect(taker.take).toHaveBeenCalledTimes(3);
      expect(taker.gaveUp).toHaveBeenCalledTimes(1);
      expect(taker.gaveUp).toHaveBeenCalledWith(expect.objectContaining({ item: id }), 'threw');
      expect(h.row(id)).toMatchObject({ state: 'failed', code: 'threw' });
    });

    it('a process that dies with an item in hand: another one takes it when the hold ends', async () => {
      const h = make();
      const taker = probeTaker();
      const id = await h.ask({});
      await h.dieWithOne();
      const process = h.process();
      process.start([taker]);
      await process.look('paper');
      expect(taker.take).not.toHaveBeenCalled();
      h.passTime(MINUTE);
      await process.look('paper');
      await process.stop(1_000);
      expect(taker.take).toHaveBeenCalledWith(expect.objectContaining({ attempt: 2 }));
      expect(h.row(id).state).toBe('done');
    });

    it('an item that kills the process in every try is given up, not tried a fourth time', async () => {
      const h = make();
      const taker = probeTaker();
      const id = await h.ask({});
      for (const _ of [1, 2, 3]) {
        await h.dieWithOne();
        h.passTime(MINUTE);
      }
      const process = h.process();
      process.start([taker]);
      await process.look('paper');
      await process.stop(1_000);
      expect(taker.take).not.toHaveBeenCalled();
      expect(taker.gaveUp).toHaveBeenCalledWith(expect.anything(), 'stopped_midway');
      expect(h.row(id)).toMatchObject({ state: 'failed', code: 'stopped_midway' });
    });

    it('later uses no try; the fiftieth round gives the item up', async () => {
      const h = make();
      const taker = probeTaker(() => Promise.resolve({ state: 'later', code: 'busy' }));
      const id = await h.ask({});
      const process = h.process();
      process.start([taker]);
      const round = async () => {
        await process.look('paper');
        h.passTime(5 * MINUTE);
      };
      for (let n = 1; n <= 49; n += 1) await round();
      expect(h.row(id)).toMatchObject({ state: 'open', tries: 0, waits: 49 });
      await round();
      await process.stop(1_000);
      expect(taker.gaveUp).toHaveBeenCalledWith(expect.anything(), 'busy');
      expect(h.row(id)).toMatchObject({ state: 'failed', code: 'busy' });
    });

    it('an old item is not given up at its first refusal, but after a day of them', async () => {
      const h = make();
      const taker = probeTaker(() => Promise.resolve({ state: 'later', code: 'busy' }));
      const id = await h.ask({});
      h.passTime(3 * DAY);
      const process = h.process();
      process.start([taker]);
      await process.look('paper');
      expect(h.row(id)).toMatchObject({ state: 'open', waits: 1 });
      h.passTime(DAY - MINUTE);
      await process.look('paper');
      expect(h.row(id)).toMatchObject({ state: 'open', waits: 2 });
      h.passTime(5 * MINUTE);
      await process.look('paper');
      await process.stop(1_000);
      expect(h.row(id)).toMatchObject({ state: 'failed', code: 'busy' });
    });

    it('planned waits for its time and uses no try', async () => {
      const h = make();
      const ends: WorkEnd[] = [{ state: 'planned', wait_ms: 10 * MINUTE }, DONE];
      const taker = probeTaker(() => Promise.resolve(ends.shift() ?? DONE));
      const id = await h.ask({});
      const process = h.process();
      process.start([taker]);
      await process.look('paper');
      h.passTime(9 * MINUTE);
      await process.look('paper');
      expect(taker.take).toHaveBeenCalledTimes(1);
      h.passTime(MINUTE);
      await process.look('paper');
      await process.stop(1_000);
      expect(taker.take).toHaveBeenLastCalledWith(expect.objectContaining({ attempt: 1 }));
      expect(h.row(id).state).toBe('done');
    });
  });
}
