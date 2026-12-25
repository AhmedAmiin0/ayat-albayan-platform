import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { beatAfter } from '@/common/jobs/testing/beat-after.test-util';
import { WorkJob, WorkUpkeepJob } from '@/common/jobs/work/jobs';
import { WorkRepo } from '@/common/jobs/work/repo';
import { TableDelivery } from '@/common/jobs/work/table';
import { WorkTakers } from '@/common/jobs/work/takers';
import { PROBE_KIND, probeTaker } from '@/common/jobs/work/testing/probe.work';

// The real jobs, lane and repo over a database that answers with an error, as in production.

type Answers = Parameters<typeof fakeDb>[0];

const LANE = { firstMs: 30_000, beat: 'WorkJob:paper' };
const UPKEEP_FIRST_MS = 120_000;
const AWAY = { error: { message: 'canceling statement due to statement timeout' } };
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

function takersOf(taker = probeTaker()) {
  const takers = new WorkTakers([PROBE_KIND]);
  takers.register(taker);
  return takers;
}

function laneBeat(answers: Answers, taker = probeTaker()) {
  const store = new WorkRepo(fakeDb(answers).db);
  const job = new WorkJob(new TableDelivery({ store }), takersOf(taker));
  return beatAfter(job, LANE.firstMs, LANE.beat);
}

beforeEach(() => vi.stubEnv('APP_ROLE', 'all'));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('what the heartbeat says of heavy work', () => {
  it('a look that finds nothing is a success of its lane', async () => {
    const beat = await laneBeat({ 'rpc:claim_work': [{ data: [] }] });
    expect(beat).toMatchObject({ lastOkAt: expect.any(Number), lastError: null });
  });

  it('a look that the database refuses is no success', async () => {
    const beat = await laneBeat({ 'rpc:claim_work': [AWAY] });
    expect(beat).toMatchObject({
      lastOkAt: null,
      lastError: expect.stringContaining('statement timeout'),
    });
  });

  it('an end that could not be written is no success', async () => {
    const answers = { 'rpc:claim_work': [{ data: [ITEM] }], 'rpc:finish_work': [AWAY] };
    const beat = await laneBeat(answers);
    expect(beat).toMatchObject({
      lastOkAt: null,
      lastError: expect.stringContaining('statement timeout'),
    });
  });

  it('a try that failed and comes again is no fault of the lane', async () => {
    const answers = {
      'rpc:claim_work': [{ data: [ITEM] }, { data: [] }],
      'rpc:finish_work': [{ data: true }],
    };
    const beat = await laneBeat(
      answers,
      probeTaker(() => Promise.reject(new Error('no browser'))),
    );
    expect(beat).toMatchObject({ lastOkAt: expect.any(Number), lastError: null });
  });

  it('work that could not even be given up shows as the last error of its lane', async () => {
    const answers = {
      'rpc:claim_work': [{ data: [{ ...ITEM, tries: 9 }] }, { data: [] }],
      'rpc:finish_work': [{ data: true }],
    };
    const taker = probeTaker();
    taker.gaveUp.mockRejectedValue(new Error('report not marked'));
    const beat = await laneBeat(answers, taker);
    expect(beat?.lastError).toContain('could not be given up: report not marked');
  });

  it('an upkeep that the database refuses is no success', async () => {
    const { db } = fakeDb({
      'rpc:clean_work_items': [AWAY],
      'rpc:work_health': [{ data: [] }],
    });
    const beat = await beatAfter(new WorkUpkeepJob(new WorkRepo(db), takersOf()), UPKEEP_FIRST_MS);
    expect(beat).toMatchObject({
      lastOkAt: null,
      lastError: expect.stringContaining('statement timeout'),
    });
  });
});
