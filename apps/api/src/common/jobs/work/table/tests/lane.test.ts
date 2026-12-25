import { afterEach, describe, expect, it, vi } from 'vitest';
import { DONE, gate, probeTaker } from '@/common/jobs/work/testing/probe.work';
import { tableHarness } from '@/common/jobs/work/testing/table-harness';

afterEach(() => vi.useRealTimers());

describe('TableDelivery: what the table can do to a lane', () => {
  it('looks by itself: what a dead process held, and what comes later, needs no call', async () => {
    vi.useFakeTimers();
    const h = tableHarness();
    const taker = probeTaker();
    const first = await h.ask({ payload: { n: 1 } });
    await h.dieWithOne();
    const process = h.process();
    process.start([taker]);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(taker.take).not.toHaveBeenCalled();
    h.passTime(60_000);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(h.row(first).state).toBe('done');
    const second = await h.ask({ payload: { n: 2 } });
    await vi.advanceTimersByTimeAsync(5_000);
    expect(h.row(second).state).toBe('done');
    await process.stop(1_000);
  });

  it('holds an item longer than the longest turn of its lane, so nobody else gets it', async () => {
    const h = tableHarness();
    const claim = vi.spyOn(h.store, 'claim');
    const process = h.process();
    const [quick, slow] = [probeTaker(), probeTaker(undefined, 'probe.second')];
    process.start([quick, { ...slow, spec: { ...slow.spec, limitMs: 120_000 } }]);
    await process.look('paper');
    await process.stop(1_000);
    expect(claim.mock.calls[0]?.[0].holdMs).toBeGreaterThan(120_000);
  });

  it('a clock set back while the lane rests does not make the rest longer', async () => {
    const h = tableHarness();
    await h.ask({});
    const process = h.process();
    process.start([probeTaker(() => Promise.resolve({ state: 'later', code: 'busy' }))]);
    await process.look('paper');
    await process.look('paper');
    expect(h.store.claims).toBe(1);
    h.passTime(-6 * 3_600_000);
    await process.look('paper');
    expect(h.store.claims).toBe(2);
    await process.stop(1_000);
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
