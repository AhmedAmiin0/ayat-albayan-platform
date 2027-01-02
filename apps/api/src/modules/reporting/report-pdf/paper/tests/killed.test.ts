import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { requestOf } from '@/common/jobs/work';
import { type Way, WAYS } from '@/common/jobs/work/testing/ways';
import { FakeWorkStore } from '@/common/jobs/work/testing/work-store.fake';
import type { FakePolicyInput } from '@/modules/messaging/notification-rules/policy/policy.fakes';
import { reportPaper } from '@/modules/reporting/report-pdf/paper/report-paper.work';
import { mortal } from '@/modules/reporting/report-pdf/paper/testing/mortal';
import {
  edit,
  newWorld,
  PAYLOAD,
  paperProcess,
} from '@/modules/reporting/report-pdf/paper/testing/report-paper.world';
import type { Through } from '@/modules/reporting/report-pdf/paper/testing/report-paper.world.types';

/** Past every hold: the turn's limit and its slack. */
const HOLD_OVER_MS = 5 * 60_000;
/** claim, wanted, start, print, wanted, store, wanted, message, ready, finish. */
const CALLS = 10;
const POINTS = Array.from({ length: CALLS + 1 }, (_, i) => i);

function setup(way: Way) {
  const clock = { ms: Date.parse('2026-12-24T12:00:00Z') };
  const w = newWorld();
  const store = new FakeWorkStore(() => clock.ms);
  const ask = () => store.add([requestOf(reportPaper, { ...PAYLOAD, round: w.row.round })]);
  const run = (through?: Through, rules?: FakePolicyInput) => {
    const wrap: Through = through ?? ((part) => part);
    const delivery = way.make({ store: wrap(store), now: () => new Date(clock.ms) });
    delivery.start([paperProcess(w, { through: wrap, rules }).taker]);
    return delivery;
  };
  /** Runs one process until its `steps`-th call from the claim on and leaves it as it is. */
  const killAfter = async (steps: number, rules?: FakePolicyInput) => {
    void run(mortal(way.asks + steps), rules).look('paper');
    await new Promise((resolve) => setImmediate(resolve));
  };
  /** Until nothing is held any more. */
  const pass = () => void (clock.ms += HOLD_OVER_MS);
  const another = async () => {
    pass();
    await run().look('paper');
  };
  return { w, store, ask, killAfter, another, pass };
}

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval'] }));
afterEach(() => vi.useRealTimers());

describe.each(WAYS)('report.paper, $name: the process is killed at any point', (way) => {
  it.each(POINTS)('after call %i: not lost, told once, and never printed once ready', async (n) => {
    const { w, store, ask, killAfter, another } = setup(way);
    await ask();
    await killAfter(n);
    const before = { status: w.row.status, printed: w.printed.length };
    await another();
    expect(w.row).toMatchObject({ status: 'ready', path: 's1/l1.pdf' });
    expect(w.sent.size).toBe(1);
    expect(w.printed.length - before.printed).toBe(before.status === 'ready' ? 0 : 1);
    expect(store.rows.map((r) => r.state)).toEqual(['done']);
  });

  it('the points cover the whole way: the last one is a process that was finished', async () => {
    const { w, store, ask, killAfter } = setup(way);
    await ask();
    await killAfter(CALLS - 1);
    expect([w.row.status, store.rows[0]?.state]).toEqual(['ready', 'open']);
    const whole = setup(way);
    await whole.ask();
    await whole.killAfter(CALLS);
    expect(whole.store.rows[0]?.state).toBe('done');
  });

  it.each(POINTS)('after call %i, and edited after that: the new text, told once', async (n) => {
    const { w, ask, killAfter, another } = setup(way);
    await ask();
    await killAfter(n);
    edit(w, 'second');
    await ask();
    await another();
    expect(w.row.status).toBe('ready');
    expect(w.stored.at(-1)).toBe('second');
    expect(w.sent.size).toBe(1);
  });

  it('killed in every try: given up after the third, and the report shows it failed', async () => {
    const { w, store, ask, killAfter, another, pass } = setup(way);
    await ask();
    for (const _ of reportPaper.pausesMs) {
      await killAfter(4);
      pass();
    }
    await killAfter(4);
    await another();
    expect(store.rows[0]).toMatchObject({ state: 'failed', tries: 3 + 1, code: 'stopped_midway' });
    expect(w.row).toMatchObject({ status: 'failed', error: 'stopped_midway' });
    expect(w.sent.size).toBe(0);
  });

  it('killed after the report was marked failed: the item still ends as failed', async () => {
    const { w, store, ask, killAfter, another, pass } = setup(way);
    await ask();
    for (const _ of [...reportPaper.pausesMs, 'last try']) {
      await killAfter(4);
      pass();
    }
    await killAfter(2);
    expect([w.row.status, store.rows[0]?.state]).toEqual(['failed', 'open']);
    await another();
    expect(store.rows[0]).toMatchObject({ state: 'failed', code: 'stopped_midway' });
  });

  it('refused for good, and its end is lost: the item still ends as failed', async () => {
    const { w, store, ask, another, killAfter, pass } = setup(way);
    await ask();
    Object.assign(store.rows[0] ?? {}, { waits: 49 });
    await killAfter(3, { fail: true });
    expect([w.row.status, store.rows[0]?.state]).toEqual(['failed', 'open']);
    pass();
    await another();
    expect(store.rows[0]).toMatchObject({ state: 'failed', code: 'given_up_before' });
    expect(w.row.error).toBe('rules_unread');
  });

  it('killed in the third try when the report was ready: done, and nothing is given up', async () => {
    const { w, store, ask, killAfter, another, pass } = setup(way);
    await ask();
    for (const _ of reportPaper.pausesMs) {
      await killAfter(4);
      pass();
    }
    await killAfter(CALLS - 1);
    expect([w.row.status, store.rows[0]?.state]).toEqual(['ready', 'open']);
    await another();
    expect(store.rows[0]).toMatchObject({ state: 'done', tries: 3 + 1 });
    expect(w.sent.size).toBe(1);
  });
});
