import { describe, expect, it, vi } from 'vitest';
import { DONE, probeTaker } from '@/common/jobs/work/testing/probe.work';
import { tableHarness } from '@/common/jobs/work/testing/table-harness';

const busy = () => Promise.resolve({ state: 'later', code: 'busy' } as const);

describe('TableDelivery: what a lane does between its items', () => {
  it('rests after a refusal: the next item is not asked either, until the rest is over', async () => {
    const h = tableHarness();
    const taker = probeTaker(busy);
    await h.ask({ payload: { n: 1 } });
    await h.ask({ payload: { n: 2 } });
    const process = h.process();
    process.start([taker]);
    await process.look('paper');
    await process.look('paper');
    expect(taker.take).toHaveBeenCalledTimes(1);
    h.passTime(30_000);
    await process.look('paper');
    expect(taker.take).toHaveBeenCalledTimes(2);
    h.passTime(30_000);
    await process.look('paper');
    expect(taker.take).toHaveBeenCalledTimes(2);
    h.passTime(30_000);
    await process.look('paper');
    await process.stop(1_000);
    expect(taker.take).toHaveBeenCalledTimes(3);
  });

  it('one item that works ends the row of refusals', async () => {
    const h = tableHarness();
    const answers = [busy, () => Promise.resolve(DONE), busy];
    const taker = probeTaker(() => (answers.shift() ?? busy)());
    for (const n of [1, 2, 3]) await h.ask({ payload: { n } });
    const process = h.process();
    process.start([taker]);
    await process.look('paper');
    h.passTime(30_000);
    await process.look('paper');
    expect(taker.take).toHaveBeenCalledTimes(3);
    h.passTime(30_000);
    await process.look('paper');
    await process.stop(1_000);
    expect(taker.take).toHaveBeenCalledTimes(4);
  });

  it('tells its takers when the lane is empty, once, and not when there was nothing', async () => {
    const h = tableHarness();
    const taker = probeTaker();
    const process = h.process();
    process.start([taker]);
    await process.look('paper');
    expect(taker.idle).not.toHaveBeenCalled();
    await h.ask({ payload: { n: 1 } });
    await h.ask({ payload: { n: 2 } });
    await process.look('paper');
    await process.stop(1_000);
    expect(taker.take).toHaveBeenCalledTimes(2);
    expect(taker.idle).toHaveBeenCalledTimes(1);
  });

  it('a database that is away: look never throws, and the next look works', async () => {
    const h = tableHarness();
    const taker = probeTaker();
    const id = await h.ask({});
    vi.spyOn(h.store, 'claim').mockRejectedValueOnce(new Error('db away'));
    const process = h.process();
    process.start([taker]);
    await expect(process.look('paper')).resolves.toBeUndefined();
    expect(h.row(id).state).toBe('open');
    await process.look('paper');
    await process.stop(1_000);
    expect(h.row(id).state).toBe('done');
  });

  it('an end that could not be written: the item is taken again when its hold is over', async () => {
    const h = tableHarness();
    const taker = probeTaker();
    const id = await h.ask({});
    vi.spyOn(h.store, 'finish').mockRejectedValueOnce(new Error('db away'));
    const process = h.process();
    process.start([taker]);
    await process.look('paper');
    expect(h.row(id)).toMatchObject({ state: 'open', tries: 1 });
    h.passTime(60_000);
    await process.look('paper');
    await process.stop(1_000);
    expect(taker.take).toHaveBeenCalledTimes(2);
    expect(h.row(id).state).toBe('done');
  });

  it('what cannot end before the stop is given back, no try used', async () => {
    const h = tableHarness();
    const taker = probeTaker(() => new Promise(() => undefined));
    const id = await h.ask({});
    const process = h.process();
    process.start([taker]);
    const looking = process.look('paper');
    await vi.waitFor(() => expect(taker.take).toHaveBeenCalled());
    await expect(process.stop(50)).resolves.toBe('stopped');
    await looking;
    expect(h.row(id)).toMatchObject({ state: 'open', tries: 0, token: null, code: null });
    expect(taker.gaveUp).not.toHaveBeenCalled();
  });

  it('without open kinds it asks the table for nothing', async () => {
    const h = tableHarness();
    const process = h.process();
    process.start([]);
    await process.look('paper');
    await process.stop(1_000);
    expect(h.store.claims).toBe(0);
  });
});
