import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { requestOf } from '@/common/jobs/work';
import { WorkJob } from '@/common/jobs/work/jobs';
import { WorkTakers } from '@/common/jobs/work/takers';
import { type Way, WAYS } from '@/common/jobs/work/testing/ways';
import { FakeWorkStore } from '@/common/jobs/work/testing/work-store.fake';
import { reportPaper } from '@/modules/reporting/report-pdf/paper/report-paper.work';
import {
  newWorld,
  PAYLOAD,
  paperProcess,
} from '@/modules/reporting/report-pdf/paper/testing/report-paper.world';
import { timerPrints } from '@/modules/reporting/report-pdf/paper/timer-prints';

/** One report that waits, and a worker that is started with WORK_OFF as the test sets it. */
async function setup(way: Way) {
  const w = newWorld();
  const store = new FakeWorkStore(() => Date.now());
  await store.add([requestOf(reportPaper, PAYLOAD)]);
  const worker = async (off: string) => {
    vi.stubEnv('WORK_OFF', off);
    const takers = new WorkTakers([reportPaper.kind]);
    takers.register(paperProcess(w).taker);
    const job = new WorkJob(way.make({ store }), takers);
    job.onApplicationBootstrap();
    await job.kick();
    await job.beforeApplicationShutdown();
  };
  return { w, store, worker };
}

afterEach(() => vi.unstubAllEnvs());

describe.each(WAYS)(
  'report.paper, $name: WORK_OFF there and back, with a report that waits',
  (way) => {
    beforeEach(() => vi.stubEnv('APP_ROLE', way.role));

    it('switched off: its item is left as it is, and the timer is the one that prints', async () => {
      const { w, store, worker } = await setup(way);
      await worker('report.paper');
      expect(timerPrints()).toBe(true);
      expect(store.rows[0]).toMatchObject({ state: 'open', tries: 0 });
      expect(w.printed).toEqual([]);
    });

    it('switched on after the timer printed it: the item ends, nothing is printed or sent', async () => {
      const { w, store, worker } = await setup(way);
      await worker('report.paper');
      w.row.status = 'ready';
      await worker('');
      expect(timerPrints()).toBe(false);
      expect(store.rows[0]?.state).toBe('done');
      expect([w.printed, w.sent.size]).toEqual([[], 0]);
    });

    it('switched on after the timer failed it: it ends as failed at once, and the cause stays', async () => {
      const { w, store, worker } = await setup(way);
      await worker('report.paper');
      const error = "browserType.launch: Executable doesn't exist at /chromium";
      Object.assign(w.row, { status: 'failed', error });
      await worker('');
      expect(store.rows[0]).toMatchObject({ state: 'failed', code: 'given_up_before', tries: 1 });
      expect([w.row.error, w.printed]).toEqual([error, []]);
    });

    it('switched on while the timer had it in hand: printed and told once', async () => {
      const { w, store, worker } = await setup(way);
      await worker('report.paper');
      w.row.status = 'rendering';
      await worker('');
      expect(w.row.status).toBe('ready');
      expect([store.rows[0]?.state, w.printed.length, w.sent.size]).toEqual(['done', 1, 1]);
    });
  },
);
