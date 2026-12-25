import { Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bullmqHarness, storeUrl } from '@/common/jobs/work/testing/bullmq-harness';
import { DONE, gate, probeTaker } from '@/common/jobs/work/testing/probe.work';
import { storeGate } from '@/common/jobs/work/testing/store-gate';

const url = storeUrl();
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

afterEach(() => vi.restoreAllMocks());

describe('BullmqDelivery and a store that answers with an error', () => {
  it('with a ticket in hand: told once, and not asked again before the next round', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const h = bullmqHarness(url);
    const { opened, open } = gate();
    const process = h.process();
    process.start([probeTaker(() => opened.then(() => DONE))]);
    await h.connected(1);
    const id = await h.ask({});
    const looking = process.look('paper');
    await vi.waitFor(() => expect(h.store.named).toEqual([id]));
    await h.readOnly(true);
    const before = await h.refusals();
    open();
    await pause(500);
    const asked = (await h.refusals()) - before;
    expect(asked).toBeGreaterThan(0);
    expect(asked).toBeLessThanOrEqual(3);
    const lines = warn.mock.calls.map(([line]) => String(line));
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.length).toBeLessThanOrEqual(2);
    expect(h.row(id).state).toBe('done');
    await process.stop(1_000);
    await looking;
  });

  it('full while nothing is in hand: one line, the table feeds the taker, then tickets again', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const h = bullmqHarness(url);
    const process = h.process();
    process.start([probeTaker()]);
    await h.connected(1);
    await h.full(true);
    for (const n of [1, 2, 3]) {
      await h.ask({ payload: { n } });
      await process.look('paper');
    }
    expect(new Set(h.store.rows.map((r) => r.state))).toEqual(new Set(['done']));
    expect(h.store.named).toEqual([]);
    const lines = warn.mock.calls.map(([line]) => String(line));
    expect(lines.filter((line) => line.includes('goes on from the table'))).toHaveLength(1);
    await h.full(false);
    const id = await h.ask({ payload: { n: 4 } });
    await process.look('paper');
    await expect(process.stop(1_000)).resolves.toBe('stopped');
    expect(h.store.named).toEqual([id]);
  });

  it('one late answer while it connects: tickets go out all the same', async () => {
    const door = await storeGate(url);
    door.lateInfo(2_500);
    await door.shut();
    await door.open();
    const h = bullmqHarness(url, door.url);
    const process = h.process();
    process.start([probeTaker()]);
    await pause(3_000);
    const id = await h.ask({});
    await process.look('paper');
    await expect(process.stop(1_000)).resolves.toBe('stopped');
    expect(h.store.named).toContain(id);
  });
});

describe('BullmqDelivery between two processes on a real store', () => {
  it('one that rests leaves the tickets to the one that is well', async () => {
    const h = bullmqHarness(url);
    const refused = probeTaker(() => Promise.resolve({ state: 'later', code: 'busy' }));
    const well = probeTaker();
    const [resting, healthy] = [h.process(), h.process()];
    resting.start([refused]);
    await h.connected(1);
    await h.ask({ payload: { n: 1 } });
    await resting.look('paper');
    expect(refused.take).toHaveBeenCalledTimes(1);
    healthy.start([well]);
    await h.connected(2);
    for (const n of [2, 3, 4]) await h.ask({ payload: { n } });
    await resting.look('paper');
    expect(well.take).toHaveBeenCalledTimes(3);
    expect(refused.take).toHaveBeenCalledTimes(1);
    await Promise.all([resting.stop(1_000), healthy.stop(1_000)]);
  });
});
