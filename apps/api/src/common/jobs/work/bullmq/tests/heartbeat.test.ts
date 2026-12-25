import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type FakeResult, fakeDb } from '@/common/db/testing/fake-db';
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

/** The first round and the interval's first fall together, so each answer is given twice. */
const twice = (answer: FakeResult) => [answer, answer];

function beatOf(due: FakeResult, silentWith?: FakeResult) {
  const takers = new WorkTakers([PROBE_KIND]);
  takers.register(probeTaker());
  const claims = twice(silentWith ?? {});
  const { db } = fakeDb({ 'rpc:due_work': twice(due), 'rpc:claim_work': claims });
  const store = new WorkRepo(db);
  const tickets = Object.assign(new FakeTicketStore(), { silent: silentWith !== undefined });
  const job = new WorkJob(new BullmqDelivery({ store, tickets, fills: true }), takers);
  return beatAfter(job, FIRST_MS, 'WorkJob:paper');
}

beforeEach(() => vi.stubEnv('APP_ROLE', 'all'));
afterEach(() => {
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
