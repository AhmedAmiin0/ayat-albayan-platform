import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { jobBeats } from '@/common/jobs/beats';
import { fakePolicy } from '@/modules/messaging/notification-rules/policy/policy.fakes';
import { ReportPdfJob } from './report-pdf.job';
import type { ReportPdfPublisher } from './report-pdf.publisher';
import type { ReportPdfRepo } from './report-pdf.repo';

const MINUTE = 60_000;

function setup() {
  const hasWork = vi.fn(async () => false);
  const queries = { hasWork } as unknown as ReportPdfRepo;
  const job = new ReportPdfJob(queries, {} as ReportPdfPublisher, fakePolicy());
  const register = vi.spyOn(jobBeats, 'register');
  return { job, hasWork, register };
}

beforeEach(() => vi.useFakeTimers());
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('ReportPdfJob: the timer prints only while WORK_OFF switches report.paper off', () => {
  it.each(['', 'push.send'])(
    'WORK_OFF=«%s»: no timer, no heartbeat, a kick does nothing',
    async (off) => {
      vi.stubEnv('WORK_OFF', off);
      const { job, hasWork, register } = setup();
      job.onApplicationBootstrap();
      await vi.advanceTimersByTimeAsync(5 * MINUTE);
      await job.kick();
      expect(hasWork).not.toHaveBeenCalled();
      expect(register).not.toHaveBeenCalled();
    },
  );

  it('WORK_OFF=report.paper: its timer and its kick work as before', async () => {
    vi.stubEnv('WORK_OFF', 'push.send, report.paper');
    const { job, hasWork, register } = setup();
    await job.kick();
    expect(hasWork).toHaveBeenCalledTimes(1);
    job.onApplicationBootstrap();
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(hasWork.mock.calls.length).toBeGreaterThan(1);
    expect(register).toHaveBeenCalledWith(expect.objectContaining({ name: 'ReportPdfJob' }));
    await job.beforeApplicationShutdown();
  });
});
