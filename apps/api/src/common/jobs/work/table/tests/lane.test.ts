import { describe, expect, it, vi } from 'vitest';
import { DONE, gate, probeTaker } from '@/common/jobs/work/testing/probe.work';
import { tableHarness } from '@/common/jobs/work/testing/table-harness';

describe('TableDelivery: what the table can do to a lane', () => {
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

  it('a lane that stops with an item in hand frees what its takers keep open, once', async () => {
    const h = tableHarness();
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
    const h = tableHarness();
    const taker = probeTaker();
    const process = h.process();
    process.start([taker]);
    await process.stop(1_000);
    expect(taker.idle).not.toHaveBeenCalled();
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
