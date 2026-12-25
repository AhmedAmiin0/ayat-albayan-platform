import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BeatBook, jobBeats, staleNames } from '@/common/jobs/beats';
import { WorkUpkeepJob } from '@/common/jobs/work/jobs';
import { WorkTakers } from '@/common/jobs/work/takers';
import { PROBE_KIND, probeTaker } from '@/common/jobs/work/testing/probe.work';
import type { WorkUpkeep } from '@/common/jobs/work/work.types';

const MINUTE = 60_000;
/** The first pass is 2 minutes after boot, the next ones 10, 20, 30… minutes after it. */
const BOOT = Date.parse('2026-12-24T12:00:00Z');

/** The heartbeats of the real job, on the test's clock instead of the machine's. */
function beatsOnThisClock(): BeatBook {
  const book = new BeatBook(() => Date.now());
  vi.spyOn(jobBeats, 'register').mockImplementation((plan) => book.register(plan));
  vi.spyOn(jobBeats, 'begin').mockImplementation((name) => book.begin(name));
  vi.spyOn(jobBeats, 'ok').mockImplementation((name) => book.ok(name));
  vi.spyOn(jobBeats, 'fail').mockImplementation((name, e) => book.fail(name, e));
  return book;
}

/** Minutes from when the item could first run until the job counts as stopped. */
async function minutesUntilAlarm(dueAt: number): Promise<number> {
  const waits = { kind: PROBE_KIND, waiting: 1, held: 0, failed: 0 };
  const due = () => (Date.now() < dueAt ? null : new Date(dueAt).toISOString());
  const repo: WorkUpkeep = {
    clean: () => Promise.resolve({ late: 0, removed: 0 }),
    health: () => Promise.resolve([{ ...waits, oldest_due_at: due() }]),
  };
  const takers = new WorkTakers([PROBE_KIND]);
  takers.register(probeTaker());
  const book = beatsOnThisClock();
  const job = new WorkUpkeepJob(repo, takers);
  job.onApplicationBootstrap();
  const passed = () => (Date.now() - dueAt) / MINUTE;
  while (staleNames(book.list(), Date.now()).length === 0 && passed() < 180) {
    await vi.advanceTimersByTimeAsync(MINUTE);
  }
  await job.beforeApplicationShutdown();
  return passed();
}

beforeEach(() => {
  vi.stubEnv('APP_ROLE', 'all');
  vi.useFakeTimers({ now: BOOT });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it.each([
  ['just after a pass', 61],
  ['between two passes', 65],
  ['just before a pass', 69],
])('work nobody takes, due %s, is an alarm within the hour (docs/09)', async (_when, minute) => {
  const minutes = await minutesUntilAlarm(BOOT + minute * MINUTE);
  expect(minutes).toBeGreaterThan(45);
  expect(minutes).toBeLessThanOrEqual(61);
});
