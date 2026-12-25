import { describe, expect, it, vi } from 'vitest';
import { bullmqHarness, storeUrl } from '@/common/jobs/work/testing/bullmq-harness';
import { gate, probeTaker } from '@/common/jobs/work/testing/probe.work';
import { storeGate } from '@/common/jobs/work/testing/store-gate';

const url = storeUrl();
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** Two seconds of waiting for a silent store, and then long enough to see who comes back. */
const LONG_MS = 15_000;

async function world() {
  const door = await storeGate(url);
  return { door, h: bullmqHarness(url, door.url) };
}

// A worker that loses its lease stops its lanes and lives on; it starts them again with the lease.
describe('BullmqDelivery that stops while its process lives on', () => {
  it('a stop that took too long takes nothing from the lanes started after it', async () => {
    const h = bullmqHarness(url);
    const { opened, open } = gate();
    const finish = h.store.finish.bind(h.store);
    const late = vi.spyOn(h.store, 'finish');
    late.mockImplementationOnce((item, end) => opened.then(() => finish(item, end)));
    const process = h.process();
    process.start([probeTaker()]);
    await h.connected(1);
    const first = await h.ask({ payload: { n: 1 } });
    const looking = process.look('paper');
    await vi.waitFor(() => expect(late).toHaveBeenCalled());
    await expect(process.stop(300)).resolves.toBe('timed-out');
    process.start([probeTaker()]);
    open();
    await looking;
    await vi.waitFor(() => expect(h.row(first).state).toBe('done'));
    await pause(500);
    const second = await h.ask({ payload: { n: 2 } });
    await process.look('paper');
    expect(h.store.named).toEqual([first, second]);
    expect(h.row(second).state).toBe('done');
    await expect(process.stop(1_000)).resolves.toBe('stopped');
  });

  it('stopped while the store is silent: no connection stays', { timeout: LONG_MS }, async () => {
    const { door, h } = await world();
    const process = h.process();
    process.start([probeTaker()]);
    await h.connected(1);
    door.silence();
    await expect(process.stop(5_000)).resolves.toBe('stopped');
    await pause(3_000);
    expect(door.inside()).toBe(0);
  });

  it(
    'the same with an item in hand: it ends once, and no connection stays',
    { timeout: LONG_MS },
    async () => {
      const { door, h } = await world();
      const { opened, open } = gate();
      const taker = probeTaker(() => opened.then(() => ({ state: 'done' })));
      const process = h.process();
      process.start([taker]);
      await h.connected(1);
      const id = await h.ask({});
      const looking = process.look('paper');
      await vi.waitFor(() => expect(taker.take).toHaveBeenCalled());
      door.silence();
      const stopping = process.stop(5_000);
      open();
      await expect(stopping).resolves.toBe('stopped');
      await looking;
      expect(h.row(id).state).toBe('done');
      await pause(3_000);
      expect(door.inside()).toBe(0);
    },
  );

  it.each([0, 1, 2, 5])('stopped %i ms after its start: no connection stays', async (ms) => {
    const { door, h } = await world();
    const process = h.process();
    process.start([probeTaker()]);
    await pause(ms);
    await expect(process.stop(1_000)).resolves.toBe('stopped');
    await pause(500);
    expect(door.inside()).toBe(0);
  });

  it('stopped while the store is away: nobody knocks once it is back', async () => {
    const { door, h } = await world();
    await door.shut();
    const process = h.process();
    process.start([probeTaker()]);
    await pause(200);
    await expect(process.stop(1_000)).resolves.toBe('stopped');
    await door.open();
    await pause(3_000);
    expect(door.visits()).toBe(0);
  });
});
