import { describe, expect, it } from 'vitest';
import { DONE, gate, PROBE_KIND, probeTaker } from './probe.work';
import type { WorkHarnessFactory } from './work-delivery.contract.types';

const DAY = 86_400_000;
const SECOND_KIND = 'probe.second';

/** What every WorkDelivery adapter must do with several items, kinds and processes. */
export function workLanesContract(name: string, make: WorkHarnessFactory): void {
  describe(`WorkDelivery contract, lanes: ${name}`, () => {
    it('two processes: one item at a time in a lane of one, and each item once', async () => {
      const h = make();
      const hand = { now: 0, most: 0 };
      const taker = probeTaker(async () => {
        hand.now += 1;
        hand.most = Math.max(hand.most, hand.now);
        await new Promise((resolve) => setTimeout(resolve, 2));
        hand.now -= 1;
        return DONE;
      });
      for (const n of [1, 2, 3, 4]) await h.ask({ payload: { n } });
      const processes = [h.process(), h.process()];
      for (const p of processes) p.start([taker]);
      await Promise.all(processes.map((p) => p.look('paper')));
      await Promise.all(processes.map((p) => p.look('paper')));
      await Promise.all(processes.map((p) => p.stop(1_000)));
      expect(hand.most).toBe(1);
      expect(taker.take).toHaveBeenCalledTimes(4);
    });

    it('the first taker goes first, also when its item came last', async () => {
      const h = make();
      const order: string[] = [];
      const noting = (kind: string) =>
        probeTaker(() => Promise.resolve(order.push(kind)).then(() => DONE), kind);
      await h.ask({ kind: SECOND_KIND });
      await h.ask({ kind: PROBE_KIND });
      const process = h.process();
      process.start([noting(PROBE_KIND), noting(SECOND_KIND)]);
      await process.look('paper');
      await process.stop(1_000);
      expect(order).toEqual([PROBE_KIND, SECOND_KIND]);
    });

    it('a kind without a taker waits, and is taken once one is there', async () => {
      const h = make();
      const id = await h.ask({ kind: SECOND_KIND });
      const old = h.process();
      old.start([probeTaker()]);
      await old.look('paper');
      await old.stop(1_000);
      expect(h.row(id)).toMatchObject({ state: 'open', tries: 0 });
      const process = h.process();
      process.start([probeTaker(undefined, SECOND_KIND)]);
      h.passTime(DAY);
      await process.look('paper');
      await process.stop(1_000);
      expect(h.row(id).state).toBe('done');
    });

    it('stop lets the item in hand end, and takes nothing new', async () => {
      const h = make();
      const { opened, open } = gate();
      const entered = gate();
      const taker = probeTaker(() => (entered.open(), opened.then(() => DONE)));
      const first = await h.ask({ payload: { n: 1 } });
      const second = await h.ask({ payload: { n: 2 } });
      const process = h.process();
      process.start([taker]);
      const looking = process.look('paper');
      await entered.opened;
      const stopping = process.stop(5_000);
      open();
      await expect(stopping).resolves.toBe('stopped');
      await looking;
      expect(h.row(first).state).toBe('done');
      expect(h.row(second)).toMatchObject({ state: 'open', tries: 0 });
    });

    it('a lane that stops with an item in hand frees what its takers keep open, once', async () => {
      const h = make();
      const { opened, open } = gate();
      const entered = gate();
      const taker = probeTaker(() => (entered.open(), opened.then(() => DONE)));
      await h.ask({});
      const process = h.process();
      process.start([taker]);
      const looking = process.look('paper');
      await entered.opened;
      const stopping = process.stop(5_000);
      expect(taker.idle).not.toHaveBeenCalled();
      open();
      await Promise.all([stopping, looking]);
      expect(taker.idle).toHaveBeenCalledTimes(1);
    });

    it('a lane that took nothing has nothing to free when it stops', async () => {
      const h = make();
      const taker = probeTaker();
      const process = h.process();
      process.start([taker]);
      await process.stop(1_000);
      expect(taker.idle).not.toHaveBeenCalled();
    });

    it('nothing is taken before start or after stop, and a new start takes again', async () => {
      const h = make();
      const taker = probeTaker();
      const id = await h.ask({});
      const process = h.process();
      await process.look('paper');
      process.start([taker]);
      await process.stop(1_000);
      await process.look('paper');
      expect(h.row(id)).toMatchObject({ state: 'open', tries: 0 });
      process.start([taker]);
      await process.look('paper');
      await process.stop(1_000);
      expect(h.row(id).state).toBe('done');
    });
  });
}
