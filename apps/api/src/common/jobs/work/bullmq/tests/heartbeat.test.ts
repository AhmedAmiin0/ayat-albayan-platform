import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type FakeResult, fakeDb } from '@/common/db/testing/fake-db';
import { jobBeats } from '@/common/jobs/beats';
import { beatAfter } from '@/common/jobs/testing/beat-after.test-util';
import { BullmqDelivery } from '@/common/jobs/work/bullmq';
import { WorkJob } from '@/common/jobs/work/jobs';
import { WorkRepo } from '@/common/jobs/work/repo';
import { WorkTakers } from '@/common/jobs/work/takers';
import { PROBE_KIND, probeTaker } from '@/common/jobs/work/testing/probe.work';
import { FakeTicketStore } from '@/common/jobs/work/testing/ticket-store.fake';

// The real job, lane and repo; only the database's answers and the ticket store are made up.

const FIRST_MS = 5_000;
const AWAY = { error: { message: 'canceling statement due to statement timeout' } };
const REFUSED = { lastOkAt: null, lastError: expect.stringContaining('statement timeout') };
const FINE = { lastOkAt: expect.any(Number), lastError: null };
const DUE = { data: [{ id: 7, kind: PROBE_KIND, tries: 0, waits: 0 }] };
const NONE = { data: [] };
const ITEM = {
  id: 7,
  kind: PROBE_KIND,
  payload: { n: 1 },
  tries: 1,
  waits: 0,
  token: '5a1e2b3c-4d5e-4f60-8a71-b2c3d4e5f607',
  code: null,
  first_due_at: '2026-12-24T12:00:00.123456+00:00',
};

/** The first round and the interval's first fall together, so each answer is given twice. */
const twice = (answer: FakeResult) => [answer, answer];

function laneOf(answers: Parameters<typeof fakeDb>[0], silent = false) {
  const takers = new WorkTakers([PROBE_KIND]);
  takers.register(probeTaker());
  const store = new WorkRepo(fakeDb(answers).db);
  const tickets = Object.assign(new FakeTicketStore(), { silent });
  const job = new WorkJob(new BullmqDelivery({ store, tickets, fills: true }), takers);
  return { job, tickets };
}

function beatOf(due: FakeResult, silentWith?: FakeResult) {
  const claims = twice(silentWith ?? {});
  const answers = { 'rpc:due_work': twice(due), 'rpc:claim_work': claims };
  return beatAfter(laneOf(answers, silentWith !== undefined).job, FIRST_MS, 'WorkJob:paper');
}

interface Rounds extends Partial<Record<'rpc:claim_work' | 'rpc:finish_work', FakeResult[]>> {
  /** What each round finds due; the tickets are handed on after the first two, at 5 s. */
  due: FakeResult[];
  silent?: boolean;
}

/** A ticket that breaks off does not keep the store from handing on the next one. */
async function handOnAll(tickets: FakeTicketStore): Promise<void> {
  const left = tickets.tickets.length;
  await tickets.handOn().catch(() => undefined);
  if (tickets.tickets.length < left) await handOnAll(tickets);
}

async function afterTickets({ due, silent, ...take }: Rounds) {
  const untilLast = FIRST_MS * (due.length - 1);
  const { job, tickets } = laneOf({ ...take, 'rpc:due_work': due }, silent);
  const timed = {
    onApplicationBootstrap: () => {
      job.onApplicationBootstrap();
      setTimeout(() => void handOnAll(tickets), FIRST_MS + 1);
    },
    beforeApplicationShutdown: () => job.beforeApplicationShutdown(),
  };
  const ok = vi.spyOn(jobBeats, 'ok');
  const beat = await beatAfter(timed, untilLast, 'WorkJob:paper');
  return { error: beat?.lastError, goodRounds: ok.mock.calls.length };
}

beforeEach(() => vi.stubEnv('APP_ROLE', 'all'));
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('what the heartbeat says of a lane that shares its work', () => {
  it('a round that offers what is due is a success', async () => {
    expect(await beatOf(DUE)).toMatchObject(FINE);
  });

  it('a round that the database refuses is no success', async () => {
    expect(await beatOf(AWAY)).toMatchObject(REFUSED);
  });

  it('a silent ticket store alone is one: the table gives the work', async () => {
    expect(await beatOf(DUE, { data: [] })).toMatchObject(FINE);
  });

  it('a silent ticket store and a table that refuses are none', async () => {
    expect(await beatOf(DUE, AWAY)).toMatchObject(REFUSED);
  });
});

describe('what it says once the store has handed tickets on', () => {
  const CLAIMED = { data: [ITEM] };
  const WRITTEN = { data: true };
  const TWO = { data: [7, 8].map((id) => ({ id, kind: PROBE_KIND, tries: 0, waits: 0 })) };
  const TIMEOUT = expect.stringContaining('statement timeout');

  it('no round is a success while the database refuses every claim', async () => {
    const claims = { 'rpc:claim_work': [AWAY, AWAY, AWAY] };
    const said = await afterTickets({ ...claims, due: [DUE, DUE, DUE, DUE] });
    expect(said).toEqual({ error: TIMEOUT, goodRounds: 2 });
  });

  it('an end that could not be written fails the next round, though nothing is due', async () => {
    const take = { 'rpc:claim_work': [CLAIMED], 'rpc:finish_work': [AWAY] };
    const said = await afterTickets({ ...take, due: [DUE, DUE, NONE, NONE] });
    expect(said).toEqual({ error: TIMEOUT, goodRounds: 3 });
  });

  it('it does so too when the next ticket finds the lane full', async () => {
    const take = { 'rpc:claim_work': [CLAIMED, NONE, NONE, NONE], 'rpc:finish_work': [AWAY] };
    const said = await afterTickets({ ...take, due: [TWO, TWO, TWO] });
    expect(said).toEqual({ error: TIMEOUT, goodRounds: 2 });
  });

  it('one refusal costs one round while another process works what is due', async () => {
    const claims = { 'rpc:claim_work': [AWAY, NONE, NONE] };
    const said = await afterTickets({ ...claims, due: [DUE, DUE, DUE, DUE, DUE] });
    expect(said).toEqual({ error: TIMEOUT, goodRounds: 4 });
  });

  it('a refusal in a round that takes from the table is told by that round alone', async () => {
    const take = { 'rpc:claim_work': [CLAIMED], 'rpc:finish_work': [AWAY] };
    const said = await afterTickets({ ...take, due: [DUE, NONE, NONE], silent: true });
    expect(said).toEqual({ error: TIMEOUT, goodRounds: 2 });
  });

  it('a ticket that the database answers is no fault', async () => {
    const take = { 'rpc:claim_work': [CLAIMED], 'rpc:finish_work': [WRITTEN] };
    const said = await afterTickets({ ...take, due: [DUE, DUE, NONE] });
    expect(said).toEqual({ error: null, goodRounds: 3 });
  });
});
