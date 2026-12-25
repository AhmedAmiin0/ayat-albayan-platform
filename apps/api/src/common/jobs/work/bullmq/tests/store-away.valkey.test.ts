import { describe, expect, it, vi } from 'vitest';
import { bullmqHarness, storeUrl } from '@/common/jobs/work/testing/bullmq-harness';
import { DONE, gate, probeTaker } from '@/common/jobs/work/testing/probe.work';
import { storeGate } from '@/common/jobs/work/testing/store-gate';

const url = storeUrl();

async function world() {
  const door = await storeGate(url);
  return { door, h: bullmqHarness(url, door.url) };
}

/** A real turn takes a moment, so two at once would be seen. */
function counting() {
  const hand = { now: 0, most: 0 };
  const taker = probeTaker(async () => {
    hand.now += 1;
    hand.most = Math.max(hand.most, hand.now);
    await new Promise((resolve) => setTimeout(resolve, 20));
    hand.now -= 1;
    return DONE;
  });
  return { hand, taker };
}

describe('BullmqDelivery and a store that fails', () => {
  it('away at the start: the table feeds the taker, and tickets go out once it is back', async () => {
    const { door, h } = await world();
    await door.shut();
    const { taker } = counting();
    const first = await h.ask({ payload: { n: 1 } });
    const process = h.process();
    process.start([taker]);
    await process.look('paper');
    expect(h.row(first).state).toBe('done');
    await door.open();
    const second = await h.ask({ payload: { n: 2 } });
    await h.connected(1);
    await process.look('paper');
    expect(h.row(second).state).toBe('done');
    expect(h.store.named).toEqual([second]);
    expect(taker.take).toHaveBeenCalledTimes(2);
    await expect(process.stop(1_000)).resolves.toBe('stopped');
  });

  it('gone with an item in hand: that one ends once, the next comes from the table', async () => {
    const { door, h } = await world();
    const { opened, open } = gate();
    const taker = probeTaker(() => opened.then(() => DONE));
    const process = h.process();
    process.start([taker]);
    await h.connected(1);
    const first = await h.ask({ payload: { n: 1 } });
    const looking = process.look('paper');
    await vi.waitFor(() => expect(taker.take).toHaveBeenCalled());
    expect(h.store.named).toEqual([first]);
    await door.shut();
    open();
    await vi.waitFor(() => expect(h.row(first).state).toBe('done'));
    const second = await h.ask({ payload: { n: 2 } });
    const next = process.look('paper');
    await vi.waitFor(() => expect(h.row(second).state).toBe('done'));
    await expect(process.stop(3_000)).resolves.toBe('stopped');
    await Promise.all([looking, next]);
    expect(h.store.named).toEqual([first]);
    expect(taker.take).toHaveBeenCalledTimes(2);
  });

  it('silent: it is given two seconds, then the table feeds the taker', async () => {
    const { door, h } = await world();
    const { taker } = counting();
    const process = h.process();
    process.start([taker]);
    await h.connected(1);
    door.silence();
    const id = await h.ask({});
    const since = Date.now();
    await process.look('paper');
    expect(h.row(id).state).toBe('done');
    expect(Date.now() - since).toBeLessThan(3_000);
    await expect(process.stop(3_000)).resolves.toBe('stopped');
  });

  it('lost its disk: every item is still done once, one at a time over two processes', async () => {
    const { h } = await world();
    const { taker, hand } = counting();
    const processes = [h.process(), h.process()];
    for (const p of processes) p.start([taker]);
    await h.connected(2);
    for (const n of [1, 2, 3, 4, 5, 6]) await h.ask({ payload: { n } });
    const looking = processes.map((p) => p.look('paper'));
    await vi.waitFor(() => expect(h.store.named.length).toBeGreaterThan(0));
    await h.forget();
    await Promise.all(looking);
    await Promise.all(processes.map((p) => p.look('paper')));
    await Promise.all(processes.map((p) => p.stop(1_000)));
    expect(taker.take).toHaveBeenCalledTimes(6);
    expect(hand.most).toBe(1);
    expect(new Set(h.store.rows.map((r) => r.state))).toEqual(new Set(['done']));
  });
});
